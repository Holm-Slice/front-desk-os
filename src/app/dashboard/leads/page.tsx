import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import {
  supabaseAdmin,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { Agent, Lead } from "@/types/database";
import LeadsDashboardClient from "@/components/LeadsDashboardClient";

async function LeadsDataLoader() {
  await connection();

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: leads }, { data: agents }] = await Promise.all([
    supabaseAdmin
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabaseAdmin
      .from("agents")
      .select("*")
      .order("business_name", { ascending: true }),
  ]);

  return (
    <LeadsDashboardClient
      initialLeads={(leads as Lead[]) || []}
      agents={(agents as Agent[]) || []}
    />
  );
}

export default function DashboardLeadsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-10 text-sm text-slate-500">
          Loading front-desk triage queue...
        </div>
      }
    >
      <LeadsDataLoader />
    </Suspense>
  );
}
