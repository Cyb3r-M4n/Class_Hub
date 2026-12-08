import Link from "next/link";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function ConcernsPage() {
  const user = await requireClassHubUser();
  const supabase = await createSupabaseServerClient();
  const { data: concerns } = await supabase.from("concerns").select("id, titre, reference, statut, created_at").order("created_at", { ascending: false }).limit(50);

  return <main className="workspace-page"><WorkspaceHeader user={user} active="/concerns" /><header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8"><div><Link href="/dashboard" className="text-sm text-[#718198] hover:text-blue-700">← Retour au tableau de bord</Link><h1 className="mt-2 text-3xl font-bold tracking-tight">Préoccupations</h1></div><Link href="/concerns/new" className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Nouvelle demande</Link></header>
    <section className="mx-auto max-w-4xl"><p className="mb-5 text-sm text-[#5e7189]">Les demandes restent visibles uniquement par leur auteur et les personnes autorisées à les suivre.</p><div className="space-y-3">{(concerns ?? []).length ? concerns!.map((item) => <article key={item.id} className="rounded-xl border border-[#e1e8f0] bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">{item.titre}</h2><span className="rounded bg-blue-50 px-2 py-1 text-xs text-blue-800">{item.statut}</span></div><p className="mt-2 text-sm text-[#718198]">Référence {item.reference} · {new Date(item.created_at).toLocaleDateString("fr-FR")}</p></article>) : <p className="rounded-xl border border-[#e1e8f0] bg-white p-8 text-center text-sm text-[#718198]">Aucune préoccupation accessible pour le moment.</p>}</div></section></main>;
}
