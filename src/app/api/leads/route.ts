import { NextRequest, NextResponse, after } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase/server";
import { generateOllamaReply } from "@/lib/ollama/ollama";
import {
  Agent,
  LeadIntent,
  LeadUrgency,
  ServiceItem,
  TranscriptMessage,
} from "@/types/database";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

function extractServices(
  raw: { items?: ServiceItem[] } | ServiceItem[] | null | undefined,
): ServiceItem[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.items)) return raw.items;
  return [];
}

function parsePriceToNumber(price?: string | number | null): number | null {
  if (price == null) return null;
  if (typeof price === "number") return Number.isFinite(price) ? price : null;
  const match = String(price).match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const parsed = parseFloat(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      agentId,
      visitorName,
      visitorPhone,
      visitorEmail,
      serviceInterest,
      locationPreference,
      preferredWindow,
      intentCategory = "booking_request",
      urgency = "normal",
      bookedViaLink = false,
      transcript = [],
    } = body as {
      agentId: string;
      visitorName: string;
      visitorPhone?: string;
      visitorEmail?: string;
      serviceInterest?: string;
      locationPreference?: string;
      preferredWindow?: string;
      intentCategory?: LeadIntent;
      urgency?: LeadUrgency;
      bookedViaLink?: boolean;
      transcript?: TranscriptMessage[];
    };

    if (!agentId || !visitorName?.trim()) {
      return NextResponse.json(
        { error: "agentId and visitorName are required" },
        { status: 400 },
      );
    }

    const { data: agent, error: agentError } = await supabaseAdmin
      .from("agents")
      .select("*")
      .eq("id", agentId)
      .single<Agent>();

    if (agentError || !agent) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    if (agent.require_service_selection && !serviceInterest?.trim()) {
      return NextResponse.json(
        { error: "Service selection is required for this location." },
        { status: 400 },
      );
    }

    const services = extractServices(agent.services_offered);
    const matchedService = serviceInterest?.trim()
      ? services.find(
          (s) => s.name.toLowerCase() === serviceInterest.trim().toLowerCase(),
        )
      : undefined;

    const initialEstimatedValue: number | null = parsePriceToNumber(
      matchedService?.price,
    );

    const resolvedLocation =
      locationPreference?.trim() || agent.address || "Not specified";

    const fallbackSummary = `${visitorName.trim()} inquired about ${serviceInterest || "an appointment"} (${preferredWindow || "flexible timing"}) for ${resolvedLocation}.`;
    const fallbackGuide = `• Call or text ${visitorName.trim()} at ${visitorPhone || visitorEmail || "provided contact"} to confirm availability for ${serviceInterest || "their requested service"}.\n• Verify location details (${resolvedLocation}) and share any pre-visit policies.`;

    // 1. Save immediately so the visitor gets an instant (<400ms) confirmation
    const { data: lead, error: insertError } = await supabaseAdmin
      .from("leads")
      .insert({
        agent_id: agent.id,
        visitor_name: visitorName.trim(),
        visitor_phone: visitorPhone?.trim() || null,
        visitor_email: visitorEmail?.trim() || null,
        source: "web_intake",
        intent_category: intentCategory,
        urgency,
        status: bookedViaLink ? "booked" : "needs_followup",
        service_interest: serviceInterest?.trim() || null,
        location_preference: locationPreference?.trim() || null,
        preferred_window: preferredWindow?.trim() || null,
        booked_via_link: bookedViaLink,
        estimated_value: initialEstimatedValue,
        ai_summary: fallbackSummary,
        followup_guide: fallbackGuide,
        transcript,
      })
      .select()
      .single();

    if (insertError || !lead) {
      console.error("Supabase lead insert error:", insertError);
      return NextResponse.json(
        { error: "Failed to save lead" },
        { status: 500 },
      );
    }

    // 2. Run Ollama triage + Resend notification in the background after response
    after(async () => {
      let aiSummary = fallbackSummary;
      let followupGuide = fallbackGuide;
      let estimatedValue = initialEstimatedValue;

      const transcriptText = transcript.length
        ? transcript
            .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
            .join("\n")
        : `Visitor submitted after-hours intake form for ${serviceInterest || "general inquiry"}.`;

      const menuContext = services.length
        ? services
            .map((s) => `${s.name}${s.price ? ` (${s.price})` : ""}`)
            .join(", ")
        : "Not listed";

      try {
        const triageRaw = await generateOllamaReply(
          [
            {
              role: "system",
              content: `You are an operations triage assistant for ${agent.business_name}. Menu: ${menuContext}.
Return JSON with:
- "ai_summary": 1-2 sentence summary of client request, location, and policy/pricing context.
- "followup_guide": 2-3 short action bullets separated by newlines (single string, NOT an array).
- "estimated_value": number or null (USD revenue estimate).`,
            },
            {
              role: "user",
              content: `Visitor: ${visitorName} | Phone: ${visitorPhone || "N/A"} | Email: ${visitorEmail || "N/A"}
Service: ${serviceInterest || "Not specified"} | Location: ${resolvedLocation} | Window: ${preferredWindow || "Flexible"}
Notes: ${transcriptText}`,
            },
          ],
          undefined,
          { jsonMode: true, maxTokens: 220 },
        );

        const parsed = JSON.parse(triageRaw);
        if (parsed.ai_summary) aiSummary = String(parsed.ai_summary).trim();

        if (Array.isArray(parsed.followup_guide)) {
          followupGuide = parsed.followup_guide
            .map((item: unknown) => `• ${String(item).trim()}`)
            .join("\n");
        } else if (
          typeof parsed.followup_guide === "string" &&
          parsed.followup_guide.trim()
        ) {
          followupGuide = parsed.followup_guide.trim();
        }

        if (
          estimatedValue === null &&
          parsed.estimated_value != null &&
          Number.isFinite(Number(parsed.estimated_value)) &&
          Number(parsed.estimated_value) > 0
        ) {
          estimatedValue = Number(parsed.estimated_value);
        }

        await supabaseAdmin
          .from("leads")
          .update({
            ai_summary: aiSummary,
            followup_guide: followupGuide,
            estimated_value: estimatedValue,
          })
          .eq("id", lead.id);
      } catch (triageErr) {
        console.warn("Background Ollama triage skipped:", triageErr);
      }

      if (resend && agent.notification_email) {
        const valueLine =
          estimatedValue != null && estimatedValue > 0
            ? `\nEstimated Value: $${estimatedValue.toLocaleString()}`
            : "";

        await resend.emails
          .send({
            from: "Front Desk OS <onboarding@resend.dev>",
            to: agent.notification_email,
            subject: `[After-Hours Lead] ${visitorName} — ${serviceInterest || "New Inquiry"}${estimatedValue ? ` ($${estimatedValue})` : ""}`,
            text: `New lead captured for ${agent.business_name}\n\nName: ${visitorName}\nPhone: ${visitorPhone || "N/A"}\nEmail: ${visitorEmail || "N/A"}\nLocation / Address: ${resolvedLocation}\nService: ${serviceInterest || "N/A"}${valueLine}\nPreferred Window: ${preferredWindow || "N/A"}\n\nAI Summary:\n${aiSummary}\n\nFront-Desk Follow-Up Guide:\n${followupGuide}`,
          })
          .catch((e) => console.warn("Resend email skipped/failed:", e));
      }
    });

    return NextResponse.json({ lead });
  } catch (err) {
    console.error("Leads API error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
