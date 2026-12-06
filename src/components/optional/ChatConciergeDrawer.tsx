"use client";

import { useState, useRef, useEffect } from "react";
import {
  X,
  Send,
  Calendar,
  PhoneCall,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Clock,
  ShieldCheck,
} from "lucide-react";
import {
  Agent,
  LeadIntent,
  ServiceItem,
  TranscriptMessage,
} from "@/types/database";

interface TriageDrawerProps {
  agent: Agent;
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "chat" | "capture";
  preselectedService?: string;
}

function getServiceNames(servicesOffered: Agent["services_offered"]): string[] {
  if (!servicesOffered) return [];
  const list: ServiceItem[] = Array.isArray(servicesOffered)
    ? servicesOffered
    : Array.isArray(servicesOffered.items)
      ? servicesOffered.items
      : [];
  return list.map((s) => s.name).filter(Boolean);
}

export default function TriageDrawer({
  agent,
  isOpen,
  onClose,
  initialMode = "chat",
  preselectedService = "",
}: TriageDrawerProps) {
  const [activeTab, setActiveTab] = useState<"chat" | "capture">(initialMode);
  const [messages, setMessages] = useState<TranscriptMessage[]>([
    {
      role: "assistant",
      content: `Hi there! I'm the after-hours & weekend front-desk assistant for ${agent.business_name}. Ask me about services, hours, or policies—or I can set up a priority callback with our front desk.`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);

  // Lead Capture Form State
  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [serviceInterest, setServiceInterest] = useState(preselectedService);
  const [preferredWindow, setPreferredWindow] = useState("");
  const [intentCategory, setIntentCategory] =
    useState<LeadIntent>("booking_request");
  const [bookedViaLink, setBookedViaLink] = useState(false);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const serviceOptions = getServiceNames(agent.services_offered);

  useEffect(() => {
    setActiveTab(initialMode);
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (preselectedService) {
      setServiceInterest(preselectedService);
    }
  }, [preselectedService]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  if (!isOpen) return null;

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    const userMsg: TranscriptMessage = {
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: agent.slug,
          messages: nextMessages.map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      });

      const data = await res.json();
      const replyText =
        data.reply ||
        data.error ||
        "I'm having trouble connecting right now—tap 'Request Follow-Up' above and our team will reach right out.";

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: replyText,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I couldn't reach the server right now. Switch to 'Request Follow-Up' above so our front desk can follow up directly.",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!visitorName.trim() || isSubmittingLead) return;

    setIsSubmittingLead(true);
    setSubmitError(null);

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
          preferredWindow,
          intentCategory,
          urgency: intentCategory === "urgent_issue" ? "high" : "normal",
          bookedViaLink,
          transcript: messages,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save inquiry");
      }

      setLeadSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Something went wrong",
      );
    } finally {
      setIsSubmittingLead(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      {/* Backdrop click to close */}
      <div className="flex-1" onClick={onClose} aria-hidden="true" />

      {/* Slide-Over Panel */}
      <aside className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-2xl border-l border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-medium uppercase tracking-wider text-emerald-300">
                24/7 Front-Desk Concierge
              </span>
            </div>
            <h2 className="mt-0.5 text-lg font-semibold leading-tight">
              {agent.business_name}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white transition"
            aria-label="Close drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("chat")}
            className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition ${
              activeTab === "chat"
                ? "bg-white text-slate-900 shadow-xs border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles className="h-4 w-4 text-indigo-600" />
            Ask AI Receptionist
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("capture")}
            className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition ${
              activeTab === "capture"
                ? "bg-white text-slate-900 shadow-xs border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <PhoneCall className="h-4 w-4 text-emerald-600" />
            Request Follow-Up
          </button>
        </div>

        {/* TAB 1: AI Receptionist Chat */}
        {activeTab === "chat" && (
          <>
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-slate-900 text-white rounded-br-xs"
                        : "bg-white text-slate-800 border border-slate-200 shadow-2xs rounded-bl-xs"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {isSending && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-bl-xs border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
                    Checking {agent.business_name}'s info...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Handoff Banner */}
            <div className="border-t border-slate-200 bg-indigo-50/70 px-4 py-2.5 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-700">
                Ready to book or want a callback from staff?
              </span>
              <div className="flex items-center gap-2">
                {agent.booking_url && (
                  <a
                    href={agent.booking_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-slate-800 border border-slate-300 hover:bg-slate-100"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Book Online
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab("capture")}
                  className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  Leave Details
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Chat Input */}
            <form
              onSubmit={handleSendMessage}
              className="border-t border-slate-200 bg-white p-4 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about services, hours, or cancellation policy..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 transition"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </>
        )}

        {/* TAB 2: Front-Desk Handoff / Lead Capture Form */}
        {activeTab === "capture" && (
          <div className="flex-1 overflow-y-auto p-6">
            {leadSubmitted ? (
              <div className="flex h-full flex-col items-center justify-center text-center px-4">
                <div className="rounded-full bg-emerald-100 p-3 text-emerald-700">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-xl font-semibold text-slate-900">
                  Sent to {agent.business_name}'s Front Desk
                </h3>
                <p className="mt-2 text-sm text-slate-600 max-w-sm">
                  We've packaged your request and conversation notes so their
                  team can follow up with you directly
                  {preferredWindow ? ` regarding ${preferredWindow}` : ""}.
                </p>
                {agent.booking_url && !bookedViaLink && (
                  <a
                    href={agent.booking_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    <Calendar className="h-4 w-4" />
                    Or Lock In a Time Online Now
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setLeadSubmitted(false);
                    setActiveTab("chat");
                  }}
                  className="mt-4 text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Back to conversation
                </button>
              </div>
            ) : (
              <form onSubmit={handleLeadSubmit} className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Your chat notes are automatically summarized for the front
                    desk so you don't have to repeat yourself when they call or
                    text back.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={visitorPhone}
                      onChange={(e) => setVisitorPhone(e.target.value)}
                      placeholder="(555) 234-5678"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={visitorEmail}
                      onChange={(e) => setVisitorEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                    How Can We Help?
                  </label>
                  <select
                    value={intentCategory}
                    onChange={(e) =>
                      setIntentCategory(e.target.value as LeadIntent)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="booking_request">
                      Book / Reschedule an Appointment
                    </option>
                    <option value="consultation">
                      New Client Consultation
                    </option>
                    <option value="pricing_policy">
                      Pricing or Policy Question
                    </option>
                    <option value="urgent_issue">
                      Time-Sensitive / Urgent Request
                    </option>
                    <option value="general_faq">Other Question</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Service of Interest
                  </label>
                  {serviceOptions.length > 0 ? (
                    <select
                      value={serviceInterest}
                      onChange={(e) => setServiceInterest(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">Select a service (optional)</option>
                      {serviceOptions.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                      <option value="Not sure / Consultation">
                        Not sure — need guidance
                      </option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={serviceInterest}
                      onChange={(e) => setServiceInterest(e.target.value)}
                      placeholder="e.g., Cut & Color, 60-min Massage, Consultation"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Preferred Day / Time Window
                  </label>
                  <div className="relative mt-1">
                    <Clock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={preferredWindow}
                      onChange={(e) => setPreferredWindow(e.target.value)}
                      placeholder="e.g., Weekday mornings or Saturday after 11am"
                      className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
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
                      I already booked online and just want to leave a note for
                      staff
                    </span>
                  </label>
                )}

                {submitError && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!visitorName.trim() || isSubmittingLead}
                  className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 transition"
                >
                  {isSubmittingLead
                    ? "Sending to Front Desk..."
                    : "Send to Front Desk Team"}
                </button>
              </form>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
