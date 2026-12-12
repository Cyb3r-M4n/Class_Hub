import Link from "next/link";
import { notFound } from "next/navigation";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createForumReplyAction, markForumReplyAsSolutionAction, reportForumTopicAction } from "@/features/forum/actions";
import { canAccessRole } from "@/lib/permissions";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";
export default async function ForumTopicPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; success?: string }> }) {
  const user = await requireClassHubUser();
  const [{ id }, notice] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createSupabaseServerClient();
  const [{ data: topic }, { data: replies }] = await Promise.all([
    supabase.from("forum_topics").select("id, titre, categorie_id, auteur_id, est_resolu, est_verrouille, created_at").eq("id", id).maybeSingle(),
    supabase.from("forum_replies").select("id, contenu, est_solution, created_at").eq("topic_id", id).order("created_at"),
  ]);
  if (!topic) notFound();
  const { data: category } = await supabase.from("forum_categories").select("nom").eq("id", topic.categorie_id).maybeSingle();
  return <main className="workspace-page"><WorkspaceHeader user={user} active="/forum" /><section className="mx-auto max-w-3xl py-8"><Link href="/forum" className="text-sm text-blue-700">← Retour au forum</Link><article className="my-5 rounded-xl border bg-white p-6"><p className="text-xs font-semibold uppercase tracking-wide text-blue-700">{category?.nom ?? "Discussion"}</p><h1 className="mt-2 text-2xl font-bold">{topic.titre}</h1><p className="mt-2 text-sm text-[#718198]">Publié le {new Date(topic.created_at).toLocaleDateString("fr-FR")}{topic.est_resolu ? " · Résolu" : ""}{topic.est_verrouille ? " · Verrouillé" : ""}</p></article>
    {notice.error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{notice.error === "locked" ? "Ce sujet est verrouillé." : "Cette action n’a pas pu être effectuée."}</p>}{notice.success === "reported" && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Signalement transmis à la modération.</p>}{notice.success === "solution-marked" && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">La réponse a été marquée comme solution.</p>}
    <h2 id="reponses" className="mb-3 text-xl font-bold">Réponses</h2><div className="space-y-3">{(replies ?? []).length ? replies!.map((reply) => <article key={reply.id} className="rounded-xl border bg-white p-5"><p className="whitespace-pre-wrap text-sm leading-6">{reply.contenu}</p><p className="mt-3 text-xs text-[#718198]">{new Date(reply.created_at).toLocaleString("fr-FR")}{reply.est_solution ? " · Solution" : ""}</p>{(topic.auteur_id === user.id || canAccessRole(user.role, "MODERATOR")) && !reply.est_solution && !topic.est_resolu && <form action={markForumReplyAsSolutionAction.bind(null, id, reply.id)} className="mt-3"><button type="submit" className="text-sm font-semibold text-emerald-700 hover:underline">Marquer comme solution</button></form>}</article>) : <p className="rounded-xl border bg-white p-5 text-sm text-[#718198]">Pas encore de réponse.</p>}</div>
    {!topic.est_verrouille && <form action={createForumReplyAction.bind(null, id)} className="mt-6 space-y-3 rounded-xl border bg-white p-5"><label htmlFor="contenu" className="font-semibold">Ta réponse</label><textarea id="contenu" name="contenu" required maxLength={5000} rows={5} className="w-full rounded-lg border p-3"/><button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Répondre</button></form>}
    <details className="mt-5 rounded-xl border bg-white p-5"><summary className="cursor-pointer text-sm font-medium">Signaler ce sujet</summary><form action={reportForumTopicAction.bind(null, id)} className="mt-3 space-y-3"><label htmlFor="raison" className="text-sm">Explique brièvement le problème</label><textarea id="raison" name="raison" required maxLength={500} rows={3} className="w-full rounded-lg border p-3"/><button className="text-sm font-semibold text-red-700 hover:underline">Envoyer le signalement</button></form></details></section></main>;
}
