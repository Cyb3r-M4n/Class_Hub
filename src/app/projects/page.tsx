import Link from "next/link";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const user = await requireClassHubUser();
  const supabase = await createSupabaseServerClient();
  const { data: projects } = await supabase.from("projects").select("id, titre, description, categorie, lien_github, statut_moderation, created_at").order("created_at", { ascending: false }).limit(50);
  return <main className="workspace-page"><WorkspaceHeader user={user} active="/projects" /><header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8"><div><Link href="/dashboard" className="text-sm text-[#718198] hover:text-blue-700">← Retour au tableau de bord</Link><h1 className="mt-2 text-3xl font-bold tracking-tight">Projets étudiants</h1></div><Link href="/projects/new" className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Présenter un projet</Link></header>
    <section className="mx-auto max-w-6xl"><div className="grid gap-4 md:grid-cols-2">{(projects ?? []).length ? projects!.map((project) => <article key={project.id} className="rounded-xl border border-[#e1e8f0] bg-white p-6"><div className="flex items-start justify-between gap-3"><h2 className="text-lg font-bold">{project.titre}</h2>{project.statut_moderation === "PENDING" && <span className="text-xs text-amber-700">En modération</span>}</div><p className="mt-2 text-xs font-medium uppercase tracking-wide text-blue-700">{project.categorie}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#5e7189]">{project.description}</p>{project.lien_github && <a className="mt-4 inline-block text-sm text-blue-700 hover:underline" href={project.lien_github} target="_blank" rel="noreferrer">Voir le dépôt GitHub →</a>}</article>) : <p className="rounded-xl border border-[#e1e8f0] bg-white p-8 text-center text-sm text-[#718198] md:col-span-2">Aucun projet accessible pour le moment.</p>}</div></section></main>;
}
