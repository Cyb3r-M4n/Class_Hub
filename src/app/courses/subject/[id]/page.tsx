import Link from "next/link";
import { notFound } from "next/navigation";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";
export default async function SubjectCoursesPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireClassHubUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createSupabaseServerClient();
  const [{ data: subject }, { data: documents }] = await Promise.all([
    supabase.from("subjects").select("id, nom, code").eq("id", id).maybeSingle(),
    supabase.from("documents").select("id, titre, type_document, fichier_nom, created_at").eq("subject_id", id).eq("statut_validation", "VALIDATED").order("created_at", { ascending: false }).limit(50),
  ]);
  if (!subject) notFound();
  return <main className="workspace-page"><WorkspaceHeader user={user} active="/courses" /><section className="mx-auto max-w-5xl py-8"><Link href="/courses" className="text-sm text-blue-700">← Retour à la bibliothèque</Link><h1 className="mt-3 text-3xl font-bold">{subject.nom}</h1><p className="mt-1 text-sm text-[#718198]">{subject.code}</p><div className="mt-6 divide-y rounded-xl border border-[#e1e8f0] bg-white">{(documents ?? []).length ? documents!.map((doc) => <article key={doc.id} className="flex flex-wrap items-center justify-between gap-3 p-5"><div><h2 className="font-semibold">{doc.titre}</h2><p className="mt-1 text-sm text-[#718198]">{doc.type_document} · {new Date(doc.created_at).toLocaleDateString("fr-FR")}</p></div><Link href={`/courses/document/${doc.id}/download`} className="text-sm font-semibold text-blue-700 hover:underline">Télécharger</Link></article>) : <p className="p-8 text-center text-sm text-[#718198]">Aucun document validé pour cette matière.</p>}</div></section></main>;
}
