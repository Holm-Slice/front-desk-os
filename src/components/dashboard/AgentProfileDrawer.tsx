"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Plus,
  Trash2,
  Save,
  ExternalLink,
  Building2,
  Clock,
  Sparkles,
} from "lucide-react";
import { Agent, ServiceItem } from "@/types/database";

interface AgentProfileDrawerProps {
  agent: Agent | null;
  onClose: () => void;
  onAgentUpdated: (updated: Agent) => void;
}

function normalizeServices(
  raw: { items?: ServiceItem[] } | ServiceItem[] | null | undefined,
): ServiceItem[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.items)) return raw.items;
  return [];
}

function sanitizeSlugInput(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/--+/g, "-");
}

export default function AgentProfileDrawer({
  agent,
  onClose,
  onAgentUpdated,
}: AgentProfileDrawerProps) {
  const router = useRouter();

  const [businessName, setBusinessName] = useState("");
  const [slug, setSlug] = useState("");
  const [vertical, setVertical] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [bookingUrl, setBookingUrl] = useState("");
  const [notificationEmail, setNotificationEmail] = useState("");

  const [hoursOfOperation, setHoursOfOperation] = useState("");
  const [policies, setPolicies] = useState("");
  const [salesHook, setSalesHook] = useState("");
  const [requireServiceSelection, setRequireServiceSelection] = useState(false);

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!agent) return;
    setBusinessName(agent.business_name || "");
    setSlug(agent.slug || "");
    setVertical(agent.vertical || "wellness_spa");
    setAddress(agent.address || "");
    setPhone(agent.phone || "");
    setEmail(agent.email || "");
    setBookingUrl(agent.booking_url || "");
    setNotificationEmail(agent.notification_email || "");

    setHoursOfOperation(agent.hours_of_operation || "");
    setPolicies(agent.policies || "");
    setSalesHook(agent.sales_hook || "");
    setRequireServiceSelection(Boolean(agent.require_service_selection));

    setServices(
      normalizeServices(agent.services_offered).map((s) => ({
        name: s.name || "",
        price: s.price || "",
        duration: s.duration || "",
        description: s.description || "",
      })),
    );
    setError(null);
    setSavedBanner(false);
  }, [agent]);

  if (!agent) return null;

  function handleAddService() {
    setServices((prev) => [
      ...prev,
      { name: "", price: "", duration: "", description: "" },
    ]);
  }

  function handleServiceChange(
    index: number,
    field: keyof ServiceItem,
    value: string,
  ) {
    setServices((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function handleRemoveService(index: number) {
    setServices((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!agent || !businessName.trim() || !slug.trim() || saving) return;

    setSaving(true);
    setError(null);
    setSavedBanner(false);

    try {
      const res = await fetch(`/api/agents/${agent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_name: businessName,
          slug: slug.replace(/^-+|-+$/g, ""),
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
          services_offered: services,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save business profile");
      }

      onAgentUpdated(data.agent);
      setSlug(data.agent.slug);
      setSavedBanner(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl border-l border-slate-200">
        {/* Drawer Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Agent Profile Editor
            </p>
            <div className="mt-0.5 flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-slate-900">
                {agent.business_name}
              </h2>
              <a
                href={`/intake/${agent.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-200 transition"
              >
                <span>/intake/{agent.slug}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSave}
          className="flex-1 overflow-y-auto px-6 pt-6 pb-8 space-y-8"
        >
          {/* Section 1: Core Brand & Contact Info */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <Building2 className="h-4 w-4 text-indigo-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                1. Core Brand & Contact Info
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Business Name *
                </label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g., 715"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Industry Vertical
                </label>
                <input
                  type="text"
                  value={vertical}
                  onChange={(e) => setVertical(e.target.value)}
                  placeholder="e.g., med_spa, hair_salon, restaurant"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Portal URL Slug *
              </label>
              <div className="mt-1 flex items-center rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm focus-within:border-indigo-500 focus-within:bg-white">
                <span className="text-slate-400 select-none">/intake/</span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(sanitizeSlugInput(e.target.value))}
                  placeholder="715"
                  className="w-full bg-transparent font-medium text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Street Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="715 Massachusetts St, Lawrence, KS 66044"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Main Phone Line
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(785) 856-7150"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Public Business Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="info@business.com"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Direct Booking URL
                </label>
                <input
                  type="url"
                  value={bookingUrl}
                  onChange={(e) => setBookingUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Lead Alert Email (Resend)
                </label>
                <input
                  type="email"
                  value={notificationEmail}
                  onChange={(e) => setNotificationEmail(e.target.value)}
                  placeholder="frontdesk@business.com"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Hours, Policies & Sales Hook */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <Clock className="h-4 w-4 text-indigo-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                2. Hours, Policies & Pitch Hook
              </h3>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Hours of Operation
              </label>
              <textarea
                rows={2}
                value={hoursOfOperation}
                onChange={(e) => setHoursOfOperation(e.target.value)}
                placeholder="Mon-Fri 9am-6pm, Sat 10am-4pm"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Cancellation / Booking Policies
              </label>
              <textarea
                rows={2}
                value={policies}
                onChange={(e) => setPolicies(e.target.value)}
                placeholder="24-hour cancellation notice required..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Outreach Sales Hook
              </label>
              <textarea
                rows={2}
                value={salesHook}
                onChange={(e) => setSalesHook(e.target.value)}
                placeholder="1-sentence value prop for cold outreach to this prospect..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={requireServiceSelection}
                onChange={(e) => setRequireServiceSelection(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <span>
                <strong className="text-slate-900">
                  Require Service Selection
                </strong>{" "}
                — Visitor must choose a service before submitting an after-hours
                inquiry
              </span>
            </label>
          </section>

          {/* Section 3: Services / Menu Items Manager */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  3. Services / Menu Items ({services.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={handleAddService}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </button>
            </div>

            {services.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <p className="text-xs font-medium text-slate-600">
                  No services or menu items configured yet.
                </p>
                <button
                  type="button"
                  onClick={handleAddService}
                  className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add First Service / Menu Item
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {services.map((svc, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Item #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveService(idx)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-6">
                        <input
                          type="text"
                          value={svc.name}
                          onChange={(e) =>
                            handleServiceChange(idx, "name", e.target.value)
                          }
                          placeholder="Service / Dish Name *"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={svc.price || ""}
                          onChange={(e) =>
                            handleServiceChange(idx, "price", e.target.value)
                          }
                          placeholder="Price (e.g. $120)"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={svc.duration || ""}
                          onChange={(e) =>
                            handleServiceChange(idx, "duration", e.target.value)
                          }
                          placeholder="Duration (60 min)"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <input
                      type="text"
                      value={svc.description || ""}
                      onChange={(e) =>
                        handleServiceChange(idx, "description", e.target.value)
                      }
                      placeholder="Short description (optional)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {savedBanner && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              Saved changes to {businessName} (/intake/{slug}) — live portal
              updated!
            </div>
          )}

          {/* Sticky Footer Actions */}
          <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-slate-200 bg-white pt-4 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving || !businessName.trim() || !slug.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Profile Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
