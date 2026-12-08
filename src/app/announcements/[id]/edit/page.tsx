import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateAnnouncementAction } from "@/features/announcements/actions";
import { canAccessRole } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/label";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";
export default async function EditAnnouncementPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireClassHubUser();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: item } = await supabase.from("announcements").select("*").eq("id", id).maybeSingle();
  if (!item) notFound();
  if (item.auteur_id !== user.id && !canAccessRole(user.role, "MODERATOR")) redirect("/announcements?error=forbidden");
  return <main className="workspace-page"><WorkspaceHeader user={user} active="/announcements" /><section className="mx-auto max-w-2xl py-8"><Link href="/announcements" className="text-sm text-blue-700">← Retour aux annonces</Link><h1 className="my-5 text-3xl font-bold">Modifier l’annonce</h1><form action={updateAnnouncementAction.bind(null, id)} className="space-y-4 rounded-xl border bg-white p-6"><div><Label htmlFor="titre">Titre</Label><Input id="titre" name="titre" required maxLength={200} defaultValue={item.titre}/></div><div><Label htmlFor="contenu">Contenu</Label><textarea id="contenu" name="contenu" required maxLength={5000} rows={7} defaultValue={item.contenu} className="mt-1 w-full rounded-lg border p-3"/></div><div><Label htmlFor="categorie">Catégorie</Label><select id="categorie" name="categorie" defaultValue={item.categorie} className="mt-1 w-full rounded-lg border p-3"><option value="GENERALE">Générale</option><option value="PEDAGOGIQUE">Pédagogique</option><option value="ADMINISTRATIVE">Administrative</option><option value="URGENTE">Urgente</option></select></div><Button type="submit">Enregistrer</Button></form></section></main>;
}
