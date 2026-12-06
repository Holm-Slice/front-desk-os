import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const to = String(body.to || "").trim();
    const subject = String(body.subject || "").trim();
    const message = String(body.message || "").trim();
    const businessName = String(body.businessName || "Prospect").trim();

    if (!to || !subject || !message) {
      return NextResponse.json(
        { error: "Recipient email, subject, and message are required." },
        { status: 400 },
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "RESEND_API_KEY is not configured in .env.local — use Copy Pitch for now.",
        },
        { status: 500 },
      );
    }

    const resend = new Resend(apiKey);
    const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

    const { data, error } = await resend.emails.send({
      from: `Front-Desk OS <${fromEmail}>`,
      to: [to],
      subject,
      text: message,
    });

    if (error) {
      console.error("Resend outreach error:", error);
      return NextResponse.json(
        { error: error.message || "Failed to send email via Resend" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      sent: true,
      id: data?.id || null,
      businessName,
    });
  } catch (err) {
    console.error("Outreach route error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to send outreach email",
      },
      { status: 500 },
    );
  }
}
