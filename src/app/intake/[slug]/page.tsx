import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Agent } from "@/types/database";
import IntakePortalClient from "@/components/IntakePortalClient";

async function IntakeDataLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;

  const { data: agent, error } = await supabaseAdmin
    .from("agents")
    .select("*")
    .eq("slug", slug)
    .single<Agent>();

  if (error || !agent) {
    notFound();
  }

  return <IntakePortalClient agent={agent} />;
}

export default function IntakePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-10 text-sm text-slate-500">
          Loading front-desk concierge...
        </div>
      }
    >
      <IntakeDataLoader params={params} />
    </Suspense>
  );
}
