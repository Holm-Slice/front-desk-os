import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-emerald-500/30">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]" />
            <span className="text-sm font-semibold tracking-tight text-white">
              Front Desk OS
            </span>
          </div>
          <Link
            href="/dashboard/leads"
            className="rounded-lg border border-slate-800 bg-slate-900/90 px-3.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
          >
            Operator Console →
          </Link>
        </div>
      </header>

      {/* Main Hero & Feature Grid */}
      <main className="mx-auto w-full max-w-5xl px-6 py-16 sm:py-24">
        <div className="max-w-2xl">
          <p className="mb-3 inline-flex items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            After-Hours & Overflow Client Capture
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.15]">
            Never lose a client inquiry when the front desk steps away.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-400 sm:text-lg">
            Front Desk OS gives independent salons, studios, clinics, and
            hospitality teams a branded, mobile-first intake portal for missed
            calls, nights, and weekends—turning raw inquiries into structured
            follow-up briefs for your staff.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/intake/715"
              className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-medium text-slate-950 transition hover:bg-emerald-400"
            >
              View Live Client Portal Demo
            </Link>
            <Link
              href="/dashboard/leads"
              className="rounded-lg border border-slate-800 bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-700 hover:bg-slate-800"
            >
              Open Triage Queue
            </Link>
          </div>
        </div>

        {/* 3-Column Value Breakdown */}
        <div className="mt-16 grid gap-6 border-t border-slate-800/80 pt-12 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              01 · Branded Intake
            </p>
            <h2 className="mt-2 text-base font-medium text-white">
              Custom Client Portals
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Tailored intake flows matched to your business voice, services,
              and hours—accessible in one tap from SMS auto-replies or QR codes.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              02 · Instant Triage
            </p>
            <h2 className="mt-2 text-base font-medium text-white">
              Structured Lead Briefs
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Every after-hours submission is organized by urgency, service
              request, and contact preference so morning staff know who to call
              first.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              03 · Staff Augment
            </p>
            <h2 className="mt-2 text-base font-medium text-white">
              Built to Support Your Team
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Designed to eliminate voicemail tag and weekend backlog—giving
              your front desk clear next-step scripts instead of cold callbacks.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-6 py-6 text-xs text-slate-500 sm:flex-row">
          <span>Front Desk OS · Client Intake & Triage Platform</span>
          <span>Built by Develop Mental LLC</span>
        </div>
      </footer>
    </div>
  );
}
