"use client";

import { useState, useEffect } from "react";
import {
  X,
  Phone,
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  ExternalLink,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from "lucide-react";
import { Agent, Lead, LeadStatus } from "@/types/database";

interface LeadTriageDrawerProps {
  lead: Lead | null;
  agent: Agent | null;
  onClose: () => void;
  onLeadUpdated: (updated: Lead) => void;
}

function parseFollowUpSteps(raw?: string | null): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // Fall through to newline splitting
    }
  }
  return trimmed
    .split(/\n+/)
    .map((line) => line.replace(/^[-•*\d.)\s]+/, "").trim())
    .filter(Boolean);
}

export default function LeadTriageDrawer({
  lead,
  agent,
  onClose,
  onLeadUpdated,
}: LeadTriageDrawerProps) {
  const [staffNotes, setStaffNotes] = useState("");
  const [savingStatus, setSavingStatus] = useState<LeadStatus | "notes" | null>(
    null,
  );
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    setStaffNotes(lead?.staff_notes || "");
    setShowTranscript(false);
  }, [lead]);

  if (!lead) return null;

  const displayAddress =
    lead.location_preference || agent?.address || "Address not on file";
  const followUpSteps = parseFollowUpSteps(lead.followup_guide);

  async function copyText(label: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1800);
  }

  async function handleUpdate(nextStatus?: LeadStatus, markContacted = false) {
    if (!lead) return;
    setSavingStatus(nextStatus || "notes");

    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(nextStatus ? { status: nextStatus } : {}),
          staff_notes: staffNotes,
          markContacted,
        }),
      });

      const data = await res.json();
      if (res.ok && data.lead) {
        onLeadUpdated(data.lead);
      }
    } finally {
      setSavingStatus(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs">
      <div className="flex-1" onClick={onClose} aria-hidden="true" />

      <aside className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl border-l border-slate-200">
        {/* Top Header */}
        <div className="flex items-start justify-between border-b border-slate-200 bg-slate-900 px-6 py-5 text-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                {lead.source.replace("_", " ")}
              </span>
              {lead.urgency === "high" && (
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-200">
                  <AlertTriangle className="h-3 w-3" />
                  Urgent
                </span>
              )}
              <span className="text-xs text-slate-400">
                {new Date(lead.created_at).toLocaleString([], {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-bold">{lead.visitor_name}</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {agent?.business_name || "Assigned Business"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white transition"
            aria-label="Close drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Triage Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Contact & Service Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Direct Contact
              </span>
              <div className="mt-1.5 space-y-1.5 text-sm">
                {lead.visitor_phone ? (
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={`tel:${lead.visitor_phone}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      <Phone className="h-3.5 w-3.5 text-emerald-600" />
                      {lead.visitor_phone}
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText("phone", lead.visitor_phone!)}
                      className="text-slate-400 hover:text-slate-700"
                      title="Copy phone"
                    >
                      {copiedField === "phone" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No phone provided</p>
                )}

                {lead.visitor_email && (
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={`mailto:${lead.visitor_email}`}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-700 hover:text-indigo-600 truncate"
                    >
                      <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{lead.visitor_email}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText("email", lead.visitor_email!)}
                      className="text-slate-400 hover:text-slate-700 shrink-0"
                      title="Copy email"
                    >
                      {copiedField === "email" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Requested Service & Window
              </span>
              <p className="mt-1.5 text-sm font-semibold text-slate-900">
                {lead.service_interest || "General Inquiry"}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {lead.preferred_window || "Flexible timing"}
                </p>
                {lead.estimated_value != null &&
                  Number(lead.estimated_value) > 0 && (
                    <span className="inline-flex items-center rounded-md bg-emerald-100/80 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      Est. ${Number(lead.estimated_value).toLocaleString()}
                    </span>
                  )}
              </div>
            </div>
          </div>

          {/* AI Evaluation Card */}
          <section className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-900">
              <FileText className="h-4 w-4 text-indigo-600" />
              AI Inquiry Evaluation
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-800">
              {lead.ai_summary}
            </p>
          </section>

          {/* Staff Follow-Up Guide */}
          <section className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-950">
              <ClipboardCheck className="h-4 w-4 text-emerald-600" />
              Front-Desk Follow-Up Guide
            </div>
            {followUpSteps.length > 1 ? (
              <ul className="mt-2 list-disc pl-5 space-y-1.5 text-sm leading-relaxed text-slate-800">
                {followUpSteps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                {followUpSteps[0] || lead.followup_guide}
              </p>
            )}
          </section>

          {/* Verified Business Location & Policy Reference Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Location & Policy Reference (For Callback)
              </span>
              {agent?.booking_url && (
                <a
                  href={agent.booking_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Open Scheduler
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            <div className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">
                    Location / Address:
                  </strong>{" "}
                  {displayAddress}
                </span>
              </div>
              {displayAddress !== "Address not on file" && (
                <button
                  type="button"
                  onClick={() => copyText("address", displayAddress)}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 shrink-0"
                >
                  {copiedField === "address" ? "Copied" : "Copy Address"}
                </button>
              )}
            </div>

            {agent?.policies && (
              <p className="text-xs text-slate-600">
                <strong className="text-slate-800">Key Policies:</strong>{" "}
                {agent.policies}
              </p>
            )}
          </section>

          {/* Expandable Call / Intake Notes */}
          {Array.isArray(lead.transcript) && lead.transcript.length > 0 && (
            <section className="rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setShowTranscript((prev) => !prev)}
                className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600 hover:bg-slate-50"
              >
                <span>Raw Call / Intake Notes ({lead.transcript.length})</span>
                {showTranscript ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
              {showTranscript && (
                <div className="border-t border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
                  {lead.transcript.map((item, idx) => (
                    <div key={idx} className="leading-relaxed">
                      <span className="font-bold uppercase text-slate-700">
                        {item.role === "user" ? "Caller" : "Receptionist"}:{" "}
                      </span>
                      <span className="text-slate-600">{item.content}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Staff Internal Notes */}
          <section>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Staff Notes
            </label>
            <textarea
              rows={3}
              value={staffNotes}
              onChange={(e) => setStaffNotes(e.target.value)}
              placeholder="e.g., Left voicemail at 9:15 AM, offered Thursday 2 PM slot..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </section>
        </div>

        {/* Sticky Bottom Disposition Bar */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={savingStatus !== null}
            onClick={() => handleUpdate(undefined, true)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
          >
            {savingStatus === "notes" ? "Saving..." : "Save Note / Log Attempt"}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={savingStatus !== null}
              onClick={() => handleUpdate("closed", true)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Close Lead
            </button>
            <button
              type="button"
              disabled={savingStatus !== null}
              onClick={() => handleUpdate("booked", true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {savingStatus === "booked" ? "Updating..." : "Mark Booked"}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
