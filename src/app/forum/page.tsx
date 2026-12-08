import Link from "next/link";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";
export default async function ForumPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireClassHubUser();
  const { q } = await searchParams;
  const supabase = await createSupabaseServerClient();
  let query = supabase.from("forum_topics").select("id, titre, categorie_id, est_resolu, est_verrouille, updated_at").order("updated_at", { ascending: false }).limit(50);
  if (q?.trim()) query = query.ilike("titre", `%${q.trim().replace(/[,%]/g, " ")}%`);
  const [{ data: topics }, { data: categories }] = await Promise.all([
    query,
    supabase.from("forum_categories").select("id, nom").order("nom"),
  ]);
  const categoryNames = new Map((categories ?? []).map((category) => [category.id, category.nom]));
  return <main className="workspace-page"><WorkspaceHeader user={user} active="/forum" /><header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8"><div><Link href="/dashboard" className="text-sm text-[#718198] hover:text-blue-700">← Retour au tableau de bord</Link><h1 className="mt-2 text-3xl font-bold tracking-tight">Forum d’entraide</h1></div><Link href="/forum/nouveau" className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Nouveau sujet</Link></header>
    <section className="mx-auto max-w-4xl"><form className="mb-5 flex gap-2"><label className="sr-only" htmlFor="q">Rechercher un sujet</label><input id="q" name="q" defaultValue={q} placeholder="Rechercher un sujet…" className="w-full rounded-lg border border-[#d7e1ed] bg-white px-3 py-2"/><button className="rounded-lg border px-4 py-2 text-sm">Rechercher</button></form><div className="divide-y rounded-xl border border-[#e1e8f0] bg-white">{(topics ?? []).length ? topics!.map((topic) => <Link key={topic.id} href={`/forum/${topic.id}`} className="block p-5 hover:bg-[#f8fafc]"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{topic.titre}</h2>{topic.est_resolu && <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">Résolu</span>}{topic.est_verrouille && <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Verrouillé</span>}</div><p className="mt-2 text-sm text-[#718198]">{categoryNames.get(topic.categorie_id) ?? "Discussion"} · Mise à jour le {new Date(topic.updated_at).toLocaleDateString("fr-FR")}</p></Link>) : <p className="p-8 text-center text-sm text-[#718198]">Aucun sujet trouvé. Lance la première discussion.</p>}</div></section></main>;
}
