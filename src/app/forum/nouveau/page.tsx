import Link from "next/link";
import { redirect } from "next/navigation";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createForumTopicAction } from "@/features/forum/actions";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";
export default async function NewForumTopicPage() {
  const user = await requireClassHubUser();
  const supabase = await createSupabaseServerClient();
  const { data: categories } = await supabase.from("forum_categories").select("id, nom").order("nom");
  if (!categories?.length) redirect("/forum?error=no-categories");
  return <main className="workspace-page"><WorkspaceHeader user={user} active="/forum" /><section className="mx-auto max-w-2xl py-8"><Link href="/forum" className="text-sm text-blue-700">← Retour au forum</Link><h1 className="my-5 text-3xl font-bold">Nouveau sujet</h1><form action={createForumTopicAction} className="space-y-4 rounded-xl border bg-white p-6"><div><label htmlFor="titre" className="text-sm font-semibold">Titre</label><input id="titre" name="titre" required minLength={4} maxLength={200} className="mt-1 w-full rounded-lg border p-3"/></div><div><label htmlFor="categorie_id" className="text-sm font-semibold">Catégorie</label><select id="categorie_id" name="categorie_id" required className="mt-1 w-full rounded-lg border p-3">{categories.map((category)=><option key={category.id} value={category.id}>{category.nom}</option>)}</select></div><button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Créer le sujet</button></form></section></main>;
}
