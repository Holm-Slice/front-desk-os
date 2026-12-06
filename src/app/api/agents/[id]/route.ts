import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { ServiceItem } from "@/types/database";

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json(
        { error: "Agent ID is required" },
        { status: 400 },
      );
    }

    const body = await req.json();

    const businessName = String(body.business_name || "").trim();
    if (!businessName) {
      return NextResponse.json(
        { error: "Business name is required" },
        { status: 400 },
      );
    }

    const rawSlug = body.slug ? String(body.slug) : businessName;
    const slug = slugify(rawSlug);
    if (!slug) {
      return NextResponse.json(
        { error: "A valid URL slug is required" },
        { status: 400 },
      );
    }

    // Prevent collisions with another business's intake portal URL
    const { data: existingSlug } = await supabaseAdmin
      .from("agents")
      .select("id")
      .eq("slug", slug)
      .neq("id", id)
      .maybeSingle();

    if (existingSlug) {
      return NextResponse.json(
        { error: `The URL slug "/intake/${slug}" is already in use.` },
        { status: 409 },
      );
    }

    const vertical =
      String(body.vertical || "wellness_spa")
        .trim()
        .toLowerCase() || "wellness_spa";

    const address = body.address ? String(body.address).trim() : null;
    const phone = body.phone ? String(body.phone).trim() : null;
    const email = body.email ? String(body.email).trim() : null;
    const bookingUrl = body.booking_url
      ? String(body.booking_url).trim()
      : null;
    const notificationEmail = body.notification_email
      ? String(body.notification_email).trim()
      : null;
    const hoursOfOperation = body.hours_of_operation
      ? String(body.hours_of_operation).trim()
      : null;
    const policies = body.policies ? String(body.policies).trim() : null;
    const salesHook = body.sales_hook ? String(body.sales_hook).trim() : null;
    const requireServiceSelection = Boolean(body.require_service_selection);

    const servicesOffered: ServiceItem[] = Array.isArray(body.services_offered)
      ? body.services_offered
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

    const systemPrompt = `You are the after-hours and weekend front-desk concierge for ${businessName}. Help prospective and returning clients with service details, hours (${hoursOfOperation || "standard business hours"}), location (${address || "our main location"}), and policies (${policies || "standard booking policies"}), and capture their preferred day/time window so front-desk staff can confirm their appointment promptly.`;

    const { data: updatedAgent, error } = await supabaseAdmin
      .from("agents")
      .update({
        business_name: businessName,
        slug,
        vertical,
        address,
        phone,
        email,
        booking_url: bookingUrl,
        notification_email: notificationEmail,
        hours_of_operation: hoursOfOperation,
        policies,
        sales_hook: salesHook,
        require_service_selection: requireServiceSelection,
        services_offered: servicesOffered,
        system_prompt: systemPrompt,
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !updatedAgent) {
      console.error("Agent update error:", error);
      return NextResponse.json(
        { error: error?.message || "Failed to update business profile" },
        { status: 500 },
      );
    }

    return NextResponse.json({ agent: updatedAgent });
  } catch (err) {
    console.error("Agent PATCH error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to update business profile",
      },
      { status: 500 },
    );
  }
}
