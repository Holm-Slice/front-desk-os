"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface OnboardResult {
  intakeUrl: string;
  agent: {
    id: string;
    slug: string;
    business_name: string;
    vertical: string;
    address: string | null;
    services_offered: Array<{ name: string; price?: string | null }>;
    require_service_selection: boolean;
  };
}

export default function OnboardProspectModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [notificationEmail, setNotificationEmail] = useState("");
  const [requireService, setRequireService] = useState<"auto" | "yes" | "no">(
    "auto",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OnboardResult | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setCopied(false);

    try {
      const res = await fetch("/api/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          notificationEmail: notificationEmail.trim() || undefined,
          ...(requireService === "auto"
            ? {}
            : { requireServiceSelection: requireService === "yes" }),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to onboard website URL");
      }

      setResult(data);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function handleCopyLink() {
    if (!result) return;
    const fullUrl = `${window.location.origin}${result.intakeUrl}`;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function resetAndClose() {
    setOpen(false);
    setError(null);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setResult(null);
          setError(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 transition cursor-pointer"
      >
        <span>+ Onboard Prospect URL</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Onboard Business via Website URL
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Crawls homepage + service/menu subpages via Crawl4AI and
                  provisions a live intake portal with Qwen 2.5.
                </p>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
                  Prospect Website URL *
                </label>
                <input
                  type="text"
                  required
                  placeholder="https://example-medspa.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  disabled={loading}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
                    Alert Email (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="owner@business.com"
                    value={notificationEmail}
                    onChange={(e) => setNotificationEmail(e.target.value)}
                    disabled={loading}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
                    Require Service Pick
                  </label>
                  <select
                    value={requireService}
                    onChange={(e) =>
                      setRequireService(e.target.value as "auto" | "yes" | "no")
                    }
                    disabled={loading}
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="auto">Auto (Clinics / Med Spas)</option>
                    <option value="yes">Required (*)</option>
                    <option value="no">Optional</option>
                  </select>
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200">
                  {error}
                </div>
              )}

              {result && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="inline-block rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                        Provisioned • {result.agent.vertical}
                      </span>
                      <h3 className="mt-1 text-base font-semibold text-white">
                        {result.agent.business_name}
                      </h3>
                      {result.agent.address && (
                        <p className="text-xs text-slate-400">
                          {result.agent.address}
                        </p>
                      )}
                    </div>
                    <div className="text-right text-xs text-slate-300">
                      <span className="font-semibold text-emerald-300">
                        {result.agent.services_offered?.length || 0}
                      </span>{" "}
                      services extracted
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={result.intakeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition"
                    >
                      Open Live Intake Portal →
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition cursor-pointer"
                    >
                      {copied ? "Copied!" : `Copy ${result.intakeUrl}`}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Crawling & Extracting (~15–25s)...
                    </>
                  ) : (
                    "Generate Intake Portal"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
