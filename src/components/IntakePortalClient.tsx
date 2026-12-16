"use client";

import { useRef, useState } from "react";
import {
  MapPin,
  Clock,
  PhoneCall,
  Calendar,
  ShieldAlert,
  CheckCircle2,
  Building2,
  ArrowDown,
  Sparkles,
  Check,
} from "lucide-react";
import { Agent, FaqItem, LeadIntent, ServiceItem } from "@/types/database";

function normalizeList<T>(raw: { items?: T[] } | T[] | null | undefined): T[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.items)) return raw.items;
  return [];
}

export default function IntakePortalClient({ agent }: { agent: Agent }) {
  const services = normalizeList<ServiceItem>(agent.services_offered);
  const faqs = normalizeList<FaqItem>(agent.faqs);
  const isServiceRequired = Boolean(agent.require_service_selection);
  const formSectionRef = useRef<HTMLDivElement | null>(null);

  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [intentCategory, setIntentCategory] =
    useState<LeadIntent>("booking_request");
  const [serviceInterest, setServiceInterest] = useState("");
  const [locationPreference, setLocationPreference] = useState(
    agent.address || "",
  );
  const [preferredWindow, setPreferredWindow] = useState("");
  const [notes, setNotes] = useState("");
  const [bookedViaLink, setBookedViaLink] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function scrollToForm() {
    formSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function handleSelectServiceFromList(serviceName: string) {
    setServiceInterest(serviceName);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      scrollToForm();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!visitorName.trim() || isSubmitting) return;
    if (isServiceRequired && !serviceInterest.trim()) {
      setError("Please select a service before submitting.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: agent.id,
          visitorName,
          visitorPhone,
          visitorEmail,
          serviceInterest,
          locationPreference,
          preferredWindow,
          intentCategory,
          urgency: intentCategory === "urgent_issue" ? "high" : "normal",
          bookedViaLink,
          transcript: notes.trim()
            ? [
                {
                  role: "user",
                  content: notes.trim(),
                  timestamp: new Date().toISOString(),
                },
              ]
            : [],
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit inquiry");

      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Concierge Bar */}
      <div className="sticky top-0 z-30 bg-slate-900 px-4 py-2.5 text-slate-300 shadow-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 text-xs">
          <p className="truncate">
            After-Hours & Weekend Front-Desk Concierge —{" "}
            <span className="font-semibold text-white">
              {agent.business_name}
            </span>
          </p>
          <button
            type="button"
            onClick={scrollToForm}
            className="lg:hidden inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 transition cursor-pointer"
          >
            <span>Request Follow-Up</span>
            <ArrowDown className="h-3 w-3" />
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Verified Business Reference (Location, Hours, Services, Policies) */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 capitalize">
                {agent.vertical.replace(/_/g, " ")}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                24/7 Priority Intake Active
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              {agent.business_name}
            </h1>

            <div className="space-y-3 text-sm text-slate-700">
              {agent.address && (
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-indigo-600 shrink-0 mt-1" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Location / Address
                    </p>
                    <p className="font-medium text-slate-900">
                      {agent.address}
                    </p>
                  </div>
                </div>
              )}

              {agent.hours_of_operation && (
                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-indigo-600 shrink-0 mt-1" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Hours of Operation
                    </p>
                    <p className="leading-relaxed">
                      {agent.hours_of_operation}
                    </p>
                  </div>
                </div>
              )}

              {agent.phone && (
                <div className="flex items-start gap-2.5">
                  <PhoneCall className="h-4 w-4 text-indigo-600 shrink-0 mt-1" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Main Front Desk Line
                    </p>
                    <a
                      href={`tel:${agent.phone}`}
                      className="font-medium text-slate-900 hover:text-indigo-600 transition"
                    >
                      {agent.phone}
                    </a>
                  </div>
                </div>
              )}
            </div>

            {agent.booking_url && (
              <div className="pt-2">
                <a
                  href={agent.booking_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition"
                >
                  <Calendar className="h-4 w-4" />
                  Book Directly Online
                </a>
              </div>
            )}

            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" />
              <span>
                Direct handoff to{" "}
                <strong className="text-slate-800">
                  {agent.business_name}
                </strong>
                's front desk — no app or account required.
              </span>
            </div>
          </div>

          {agent.policies && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed text-amber-950">
                <span className="font-bold">Policies & Notice: </span>
                {agent.policies}
              </div>
            </div>
          )}

          {services.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Available Services
                </h2>
                <span className="text-[11px] font-medium text-slate-400">
                  Tap to select
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {services.map((svc, i) => {
                  const isSelected = serviceInterest === svc.name;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSelectServiceFromList(svc.name)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-3 text-left transition cursor-pointer ${
                        isSelected
                          ? "bg-indigo-50/80 text-indigo-900"
                          : "hover:bg-slate-50 hover:text-indigo-600"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-slate-900">
                            {svc.name}
                          </p>
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                          )}
                        </div>
                        {svc.duration && (
                          <p className="text-xs text-slate-500">
                            {svc.duration}
                          </p>
                        )}
                        {svc.description && (
                          <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                            {svc.description}
                          </p>
                        )}
                      </div>
                      {svc.price && (
                        <span
                          className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold ${
                            isSelected
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {svc.price}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {faqs.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Quick Answers
              </h2>
              <div className="space-y-3">
                {faqs.map((faq, i) => (
                  <div key={i} className="text-xs space-y-1">
                    <p className="font-semibold text-slate-900">
                      {faq.question}
                    </p>
                    <p className="text-slate-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Structured After-Hours Follow-Up Request Card */}
        <div
          id="intake-form"
          ref={formSectionRef}
          className="lg:col-span-6 scroll-mt-14"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Logged for {agent.business_name}'s Front Desk
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  Our system has prepared a summary and follow-up guide for
                  their team so they can reach back out
                  {preferredWindow ? ` for ${preferredWindow}` : ""} without you
                  having to repeat any details.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setVisitorName("");
                    setNotes("");
                  }}
                  className="mt-2 inline-flex rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Submit Another Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Request Priority Front-Desk Follow-Up
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Need help outside business hours or want staff to confirm
                    availability? Leave your preferences below.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="visitor_name"
                    autoComplete="name"
                    required
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="Jordan Taylor"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      name="visitor_phone"
                      autoComplete="tel"
                      value={visitorPhone}
                      onChange={(e) => setVisitorPhone(e.target.value)}
                      placeholder="(555) 234-5678"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Email Address
                    </label>
                    <input
                      type="email"
                      name="visitor_email"
                      autoComplete="email"
                      value={visitorEmail}
                      onChange={(e) => setVisitorEmail(e.target.value)}
                      placeholder="jordan@example.com"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Location / Address Preference
                  </label>
                  <div className="relative mt-1">
                    <Building2 className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      name="branch_preference_note"
                      autoComplete="one-time-code"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      value={locationPreference}
                      onChange={(e) => setLocationPreference(e.target.value)}
                      placeholder="Confirm street address or preferred branch"
                      className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Reason for Outreach
                    </label>
                    <select
                      value={intentCategory}
                      onChange={(e) =>
                        setIntentCategory(e.target.value as LeadIntent)
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="booking_request">Book / Reschedule</option>
                      <option value="consultation">
                        New Client Consultation
                      </option>
                      <option value="pricing_policy">
                        Pricing / Policy Question
                      </option>
                      <option value="urgent_issue">
                        Urgent / Same-Day Request
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Service {isServiceRequired ? "*" : ""}
                    </label>
                    {services.length > 0 ? (
                      <select
                        name="service_interest"
                        required={isServiceRequired}
                        value={serviceInterest}
                        onChange={(e) => setServiceInterest(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="">
                          {isServiceRequired
                            ? "Select a service (required)..."
                            : "Select service..."}
                        </option>
                        {services.map((s, idx) => (
                          <option
                            key={`${s.name || "service"}-${idx}`}
                            value={s.name}
                          >
                            {s.name} {s.price ? `($${s.price})` : ""}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        name="service_interest"
                        required={isServiceRequired}
                        value={serviceInterest}
                        onChange={(e) => setServiceInterest(e.target.value)}
                        placeholder={
                          isServiceRequired
                            ? "Requested service (required)"
                            : "Requested service"
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Preferred Day & Time Window
                  </label>
                  <input
                    type="text"
                    name="schedule_window_note"
                    autoComplete="one-time-code"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    value={preferredWindow}
                    onChange={(e) => setPreferredWindow(e.target.value)}
                    placeholder="e.g., Tomorrow after 3:00 PM or Saturday morning"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Additional Details for Staff
                  </label>
                  <textarea
                    rows={3}
                    name="additional_inquiry_notes"
                    autoComplete="one-time-code"
                    data-lpignore="true"
                    data-1p-ignore="true"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Specific provider request, directions needed, or policy questions..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {agent.booking_url && (
                  <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-xs text-slate-700 cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={bookedViaLink}
                      onChange={(e) => setBookedViaLink(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    />
                    <span>
                      I already booked via the online link and just want staff
                      to confirm
                    </span>
                  </label>
                )}

                {error && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!visitorName.trim() || isSubmitting}
                  className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer"
                >
                  {isSubmitting
                    ? "Generating Staff Handoff..."
                    : "Send Request to Front Desk"}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
