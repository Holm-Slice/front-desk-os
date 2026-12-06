import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { crawlWebsiteMarkdown } from "@/lib/crawl4ai/crawl";
import { generateOllamaReply } from "@/lib/ollama/ollama";
import { FaqItem, ServiceItem } from "@/types/database";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      url,
      verticalOverride,
      notificationEmail,
      requireServiceSelection,
      customSlug,
    } = body as {
      url: string;
      verticalOverride?: string;
      notificationEmail?: string;
      requireServiceSelection?: boolean;
      customSlug?: string;
    };

    if (!url?.trim()) {
      return NextResponse.json({ error: "url is required" }, { status: 400 });
    }

    const normalizedUrl = url.startsWith("http")
      ? url.trim()
      : `https://${url.trim()}`;

    // 1. Scrape business website (homepage + service/menu subpages) via Crawl4AI
    const markdown = await crawlWebsiteMarkdown(normalizedUrl);

    // 2. Extract structured agent profile via qwen2.5:7b
    const extractionRaw = await generateOllamaReply(
      [
        {
          role: "system",
          content: `You are an onboarding data engineer extracting structured business profiles from scraped website markdown (homepage + service/menu subpages) for an after-hours front-desk concierge platform.
Return ONLY valid JSON with these exact keys:
- "business_name": string (clean human-readable brand name, e.g. "715" or "Lawrence Wellness Spa" — NEVER a raw domain like "example.com")
- "vertical": string (one of: "med_spa", "massage_therapy", "hair_salon", "nail_studio", "holistic_clinic", "wellness_spa", "restaurant", or concise lowercase snake_case category)
- "phone": string or null
- "email": string or null
- "address": string or null (full street address if present)
- "hours_of_operation": string or null (concise schedule summary)
- "booking_url": string or null (direct online booking/scheduler URL if found)
- "policies": string or null (cancellation, deposit, late arrival, reservation, or intake policies)
- "services_offered": array of objects { "name": string, "price": string | null, "duration": string | null, "description": string | null } (extract up to 18 core services, treatments, or menu items with prices/durations when listed)
- "faqs": array of objects { "question": string, "answer": string } (3 to 6 helpful client FAQs derived from the pages)
- "sales_hook": string (REQUIRED: 1 punchy, specific sentence explaining how capturing missed after-hours and weekend inquiries recovers high-value bookings for this exact business)`,
        },
        {
          role: "user",
          content: `Source URL: ${normalizedUrl}\n\nScraped Website Markdown:\n${markdown}`,
        },
      ],
      undefined,
      { jsonMode: true, maxTokens: 1400 },
    );

    const extracted = JSON.parse(extractionRaw);

    const businessName =
      String(extracted.business_name || "").trim() ||
      new URL(normalizedUrl).hostname.replace(/^www\./, "");

    const vertical = (
      verticalOverride?.trim() ||
      String(extracted.vertical || "wellness_spa").trim()
    ).toLowerCase();

    const baseSlug = slugify(customSlug?.trim() || businessName);

    // Check if an agent with this source_url or slug already exists so re-crawls update cleanly
    const { data: existingByUrl } = await supabaseAdmin
      .from("agents")
      .select("id, slug")
      .eq("source_url", normalizedUrl)
      .maybeSingle();

    let finalSlug = existingByUrl?.slug || baseSlug;
    if (!existingByUrl) {
      const { data: slugCollision } = await supabaseAdmin
        .from("agents")
        .select("id")
        .eq("slug", baseSlug)
        .maybeSingle();

      if (slugCollision) {
        finalSlug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
      }
    }

    const services: ServiceItem[] = Array.isArray(extracted.services_offered)
      ? extracted.services_offered
          .filter(
            (s: ServiceItem) =>
              s && typeof s.name === "string" && s.name.trim(),
          )
          .map((s: ServiceItem) => ({
            name: s.name.trim(),
            price: s.price ? String(s.price).trim() : null,
            duration: s.duration ? String(s.duration).trim() : null,
            description: s.description ? String(s.description).trim() : null,
          }))
      : [];

    const faqs: FaqItem[] = Array.isArray(extracted.faqs)
      ? extracted.faqs
          .filter((f: FaqItem) => f && f.question && f.answer)
          .map((f: FaqItem) => ({
            question: String(f.question).trim(),
            answer: String(f.answer).trim(),
          }))
      : [];

    const salesHook =
      String(extracted.sales_hook || "").trim() ||
      `Capture missed after-hours and weekend inquiries for ${businessName} with instant AI intake and prioritized morning follow-up.`;

    const shouldRequireService =
      typeof requireServiceSelection === "boolean"
        ? requireServiceSelection
        : ["med_spa", "aesthetic_clinic", "holistic_clinic"].includes(vertical);

    const systemPrompt = `You are the after-hours and weekend front-desk concierge for ${businessName}. Help prospective and returning clients with service details, hours (${extracted.hours_of_operation || "standard business hours"}), location (${extracted.address || "our main location"}), and policies (${extracted.policies || "standard booking policies"}), and capture their preferred day/time window so front-desk staff can confirm their appointment promptly.`;

    const payload = {
      slug: finalSlug,
      status: "active",
      vertical,
      business_name: businessName,
      source_url: normalizedUrl,
      phone: extracted.phone ? String(extracted.phone).trim() : null,
      email: extracted.email ? String(extracted.email).trim() : null,
      address: extracted.address ? String(extracted.address).trim() : null,
      hours_of_operation: extracted.hours_of_operation
        ? String(extracted.hours_of_operation).trim()
        : null,
      services_offered: services,
      faqs,
      sales_hook: salesHook,
      booking_url: extracted.booking_url
        ? String(extracted.booking_url).trim()
        : null,
      notification_email: notificationEmail?.trim() || null,
      system_prompt: systemPrompt,
      policies: extracted.policies ? String(extracted.policies).trim() : null,
      require_service_selection: shouldRequireService,
    };

    const query = existingByUrl
      ? supabaseAdmin
          .from("agents")
          .update(payload)
          .eq("id", existingByUrl.id)
          .select()
          .single()
      : supabaseAdmin.from("agents").insert(payload).select().single();

    const { data: agent, error: dbError } = await query;

    if (dbError || !agent) {
      console.error("Agent upsert error:", dbError);
      return NextResponse.json(
        { error: dbError?.message || "Failed to save onboarded agent" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      agent,
      intakeUrl: `/intake/${agent.slug}`,
    });
  } catch (err) {
    console.error("Onboard API error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to onboard website URL",
      },
      { status: 500 },
    );
  }
}
