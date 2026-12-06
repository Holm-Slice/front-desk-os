"use client";

import { useEffect, useState } from "react";
import { X, Copy, Check, Send, Sparkles, ExternalLink } from "lucide-react";
import { Agent, ServiceItem } from "@/types/database";

interface OutreachPitchModalProps {
  agent: Agent | null;
  onClose: () => void;
}

function getServiceCount(
  raw: { items?: ServiceItem[] } | ServiceItem[] | null | undefined,
): number {
  if (!raw) return 0;
  if (Array.isArray(raw)) return raw.length;
  if (Array.isArray(raw.items)) return raw.items.length;
  return 0;
}

function getSubjectPresets(businessName: string): string[] {
  return [
    `Quick after-hours booking preview for ${businessName}`,
    `Built an after-hours concierge preview for ${businessName}`,
    `${businessName} — quick after-hours & weekend inquiry preview`,
  ];
}

function buildDefaultPitch(agent: Agent, origin: string) {
  const portalUrl = `${origin}/intake/${agent.slug}`;
  const serviceCount = getServiceCount(agent.services_offered);

  const hookLine = agent.sales_hook?.trim()
    ? agent.sales_hook.trim()
    : `Help ${agent.business_name} capture after-hours and weekend inquiries without adding work for your front desk.`;

  const detailsLine =
    serviceCount > 0
      ? `I went ahead and loaded your ${serviceCount} services, hours, and location details into a live preview portal so you can see how it works for visitors browsing after hours:`
      : `I went ahead and set up a live preview portal with your hours and location details so you can see how it captures after-hours and weekend inquiries for your team:`;

  const subjects = getSubjectPresets(agent.business_name);
  const subject = subjects[0];

  const body = `Hi ${agent.business_name} team,

I'm a local developer here in Lawrence building a lightweight after-hours & weekend front-desk concierge for local service businesses.

${hookLine}

${detailsLine}
${portalUrl}

Instead of losing weekend website visitors to voicemail or scattered DMs, it collects their preferred service, day/time window, and contact info—then hands your morning staff a clean summary and follow-up guide.

Happy to drop by or send a 60-second walkthrough if you'd like to test it with your team. No pressure either way!

Best,
Taylor Holm`;

  return { subject, body, portalUrl, subjects };
}

export default function OutreachPitchModal({
  agent,
  onClose,
}: OutreachPitchModalProps) {
  const [recipientEmail, setRecipientEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [subjectPresets, setSubjectPresets] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [portalUrl, setPortalUrl] = useState("");

  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!agent) return;
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";
    const draft = buildDefaultPitch(agent, origin);
    setRecipientEmail(agent.email || agent.notification_email || "");
    setSubject(draft.subject);
    setSubjectPresets(draft.subjects);
    setMessage(draft.body);
    setPortalUrl(draft.portalUrl);
    setCopiedAll(false);
    setCopiedLink(false);
    setError(null);
    setSentSuccess(null);
  }, [agent]);

  if (!agent) return null;

  function handleCopyFullPitch() {
    const combined = `Subject: ${subject}\n\n${message}`;
    navigator.clipboard.writeText(combined);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  }

  function handleCopyLink() {
    navigator.clipboard.writeText(portalUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  async function handleSendEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!recipientEmail.trim() || sending || !agent) return;

    setSending(true);
    setError(null);
    setSentSuccess(null);

    try {
      const res = await fetch("/api/outreach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipientEmail.trim(),
          subject,
          message,
          businessName: agent.business_name,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to send pitch email");
      }

      setSentSuccess(`Pitch sent to ${recipientEmail.trim()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send email");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Cold-Outreach Pitch Generator</span>
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900">
              {agent.business_name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSendEmail} className="p-6 space-y-4">
          {/* Live Demo Link Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs">
            <div className="truncate font-medium text-indigo-950">
              Demo URL:{" "}
              <a
                href={portalUrl}
                target="_blank"
                rel="noreferrer"
                className="underline font-semibold text-indigo-700 hover:text-indigo-900"
              >
                {portalUrl}
              </a>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3 w-3" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy URL
                  </>
                )}
              </button>
              <a
                href={portalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                <span>Preview</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Recipient Email (for Resend)
              </label>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="owner@business.com"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Subject Line
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Quick Subject Line Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">
              Presets:
            </span>
            {subjectPresets.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSubject(preset)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                  subject === preset
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Option {idx + 1}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Outreach Message
            </label>
            <textarea
              rows={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {sentSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              {sentSuccess}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleCopyFullPitch}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition cursor-pointer"
            >
              {copiedAll ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied Subject & Body!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-500" />
                  Copy Full Pitch
                </>
              )}
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={sending || !recipientEmail.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {sending ? "Sending..." : "Send via Resend"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
