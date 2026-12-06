import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Phone,
  Building2,
  SlidersHorizontal,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between">
      {/* Top Bar — matches LeadsDashboardClient header */}
      <header className="border-b border-slate-200 bg-white px-6 py-5">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Front Desk OS
            </p>
            <p className="mt-0.5 text-sm font-medium text-slate-600">
              After-Hours & Overflow Client Capture
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/intake/715"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <span>Live Intake Demo</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
            </Link>

            <Link
              href="/dashboard/leads"
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition"
            >
              <span>Triage Queue</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl px-6 py-12 sm:py-16 space-y-10">
        {/* Hero Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10 shadow-xs">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Built for Independent Service Teams
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl sm:leading-[1.15]">
              Never lose a client because you are busy working.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Front Desk OS gives salons, studios, clinics, and hospitality
              teams a branded mobile intake portal for missed calls, nights, and
              weekends—turning raw inquiries into structured follow-up briefs
              for your morning staff.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/intake/715"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
              >
                <span>Open Live Client Portal</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>

              <Link
                href="/dashboard/leads"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <span>View Staff Triage Queue</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 3-Column Workflow Cards */}
        <section className="grid gap-5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600">
              <Building2 className="h-4 w-4" />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-indigo-600">
              01 · Branded Intake
            </p>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              Custom Client Portals
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Tailored intake flows matched to your business voice, services,
              and hours—accessible in one tap from SMS auto-replies or QR codes.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600">
              <Clock className="h-4 w-4" />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-indigo-600">
              02 · Instant Triage
            </p>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              Structured Lead Briefs
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Every after-hours submission is organized by urgency, service
              request, and contact preference so morning staff know who to call
              first.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-indigo-600">
              03 · Staff Augment
            </p>
            <h2 className="mt-1 text-base font-bold text-slate-900">
              Built to Support Your Team
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Eliminates voicemail tag and weekend backlog—giving your front
              desk clear next-step scripts instead of cold callbacks.
            </p>
          </div>
        </section>

        {/* Quick-Access Bar */}
        <section className="rounded-xl border border-slate-200 bg-white px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-sm text-slate-600">
            <Phone className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>
              Want to see how a business configures its services, tone, and
              intake link?
            </span>
          </div>
          <Link
            href="/dashboard/leads"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Explore Business Profiles & Triage</span>
          </Link>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 text-xs text-slate-500 sm:flex-row">
          <span>Front Desk OS · After-Hours & Overflow Client Capture</span>
          <span>Develop Mental LLC</span>
        </div>
      </footer>
    </div>
  );
}
