"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Phone,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  Building2,
  ArrowUpDown,
  ExternalLink,
  SlidersHorizontal,
  Mail,
  LogOut,
} from "lucide-react";
import { Agent, Lead, LeadStatus } from "@/types/database";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import LeadTriageDrawer from "./LeadTriageDrawer";
import OnboardProspectModal from "./dashboard/OnboardingProspectModal";
import AgentProfileDrawer from "./dashboard/AgentProfileDrawer";
import OutreachPitchModal from "./dashboard/OutreachPitchModal";

interface Props {
  initialLeads: Lead[];
  agents: Agent[];
}

export default function LeadsDashboardClient({ initialLeads, agents }: Props) {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [agentList, setAgentList] = useState<Agent[]>(agents);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"active" | LeadStatus>(
    "active",
  );
  const [sortBy, setSortBy] = useState<"newest" | "value_desc">("newest");
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [pitchingAgent, setPitchingAgent] = useState<Agent | null>(null);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const agentMap = new Map(agentList.map((a) => [a.id, a]));
  const selectedAgent =
    selectedAgentId !== "all" ? agentMap.get(selectedAgentId) || null : null;

  const filteredLeads = leads
    .filter((lead) => {
      if (selectedAgentId !== "all" && lead.agent_id !== selectedAgentId)
        return false;
      if (statusFilter === "active") {
        return lead.status === "new" || lead.status === "needs_followup";
      }
      return lead.status === statusFilter;
    })
    .sort((a, b) => {
      if (sortBy === "value_desc") {
        const valA = Number(a.estimated_value ?? 0);
        const valB = Number(b.estimated_value ?? 0);
        if (valB !== valA) return valB - valA;
      }
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });

  function handleLeadUpdated(updated: Lead) {
    setLeads((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
    setActiveLead(updated);
  }

  function handleAgentUpdated(updated: Agent) {
    setAgentList((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
    setEditingAgent(updated);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white px-6 py-5">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Front-Desk Triage Queue
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              After-Hours & Weekend Follow-Ups
            </h1>
          </div>

          {/* Business Selector + Edit Profile + Pitch Email + Onboard Modal Trigger + Sign Out */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-slate-400" />
              <select
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">
                  All Locations / Businesses ({agentList.length})
                </option>
                {agentList.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.business_name}
                  </option>
                ))}
              </select>
            </div>

            {selectedAgent && (
              <>
                <button
                  type="button"
                  onClick={() => setEditingAgent(selectedAgent)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Edit Profile</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPitchingAgent(selectedAgent)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Pitch Email</span>
                </button>

                <a
                  href={`/intake/${selectedAgent.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                  title={`Open /intake/${selectedAgent.slug}`}
                >
                  <span>Intake Page</span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                </a>
              </>
            )}

            <OnboardProspectModal />

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-500" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8 space-y-6">
        {/* Filter Tabs & Sort Control */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "active", label: "Needs Action" },
                { key: "booked", label: "Booked" },
                { key: "closed", label: "Closed" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  statusFilter === tab.key
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "newest" | "value_desc")
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="newest">Sort: Most Recent</option>
              <option value="value_desc">Sort: Highest Est. Value ($)</option>
            </select>
          </div>
        </div>

        {/* Triage Queue List */}
        {filteredLeads.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-base font-semibold text-slate-800">
              No leads in this view
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Submit a test inquiry via{" "}
              <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                /intake/[slug]
              </code>{" "}
              to see AI summaries and follow-up guides populate here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
            {filteredLeads.map((lead) => {
              const agent = agentMap.get(lead.agent_id) || null;
              const address = lead.location_preference || agent?.address;

              return (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => setActiveLead(lead)}
                  className="flex w-full flex-col md:flex-row md:items-center md:justify-between gap-4 p-5 text-left hover:bg-slate-50/90 transition"
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      {lead.status === "booked" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Booked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                          <AlertCircle className="h-3.5 w-3.5" />
                          Needs Follow-Up
                        </span>
                      )}

                      {lead.estimated_value != null &&
                        Number(lead.estimated_value) > 0 && (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                            Est. $
                            {Number(lead.estimated_value).toLocaleString()}
                          </span>
                        )}

                      <span className="text-base font-bold text-slate-900">
                        {lead.visitor_name}
                      </span>

                      {lead.visitor_phone && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                          <Phone className="h-3 w-3 text-slate-400" />
                          {lead.visitor_phone}
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-700 line-clamp-2">
                      {lead.ai_summary}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                      {agent && (
                        <span className="font-semibold text-slate-700">
                          {agent.business_name}
                        </span>
                      )}
                      {address && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {address}
                        </span>
                      )}
                      {lead.preferred_window && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {lead.preferred_window}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 shrink-0">
                    Open Follow-Up Guide
                    <ArrowUpRight className="h-4 w-4" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

      <LeadTriageDrawer
        lead={activeLead}
        agent={activeLead ? agentMap.get(activeLead.agent_id) || null : null}
        onClose={() => setActiveLead(null)}
        onLeadUpdated={handleLeadUpdated}
      />

      <AgentProfileDrawer
        agent={editingAgent}
        onClose={() => setEditingAgent(null)}
        onAgentUpdated={handleAgentUpdated}
      />

      <OutreachPitchModal
        agent={pitchingAgent}
        onClose={() => setPitchingAgent(null)}
      />
    </div>
  );
}
