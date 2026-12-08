import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/label";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createAnnouncementAction } from "@/features/announcements/actions";
import { canAccessRole } from "@/lib/permissions";
import Link from "next/link";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function NewAnnouncementPage() {
  const user = await requireClassHubUser();

  if (!canAccessRole(user.role, "TEACHER")) {
    return (
      <main className="workspace-page">
        <WorkspaceHeader user={user} active="/announcements" />
        <section className="mx-auto max-w-2xl py-12">
          <div className="rounded-xl border border-[#e1e8f0] bg-white p-8 text-center">
            <h1 className="text-xl font-bold text-[#142b4a]">Accès non autorisé</h1>
            <p className="mt-3 text-[#5e7189]">
              Vous n&apos;avez pas le rôle nécessaire pour publier des annonces.
            </p>
            <Link href="/dashboard" className="mt-6 inline-block text-blue-700 hover:underline">
              Retour au tableau de bord
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/announcements" />
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/announcements" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour aux annonces
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Nouvelle annonce</h1>
        </div>
      </header>

      <section className="mx-auto max-w-2xl">
        <form action={createAnnouncementAction} className="space-y-6">
          <div className="rounded-xl border border-[#e1e8f0] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#142b4a] mb-6">Contenu de l&apos;annonce</h2>

            <div className="space-y-4">
              <div>
                <Label htmlFor="titre">Titre</Label>
                <Input id="titre" name="titre" placeholder="Ex: Rentrée universitaire" required maxLength={200} />
              </div>

              <div>
                <Label htmlFor="contenu">Contenu</Label>
                <textarea
                  id="contenu"
                  name="contenu"
                  rows={6}
                  required
                  maxLength={5000}
                  className="mt-1.5 w-full rounded-lg border border-[#d7e1ed] bg-white px-3.5 py-2.5 text-sm text-[#142b4a] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <Label htmlFor="categorie">Catégorie</Label>
                <select id="categorie" name="categorie" required className="mt-1.5 w-full rounded-lg border border-[#d7e1ed] bg-white px-3.5 py-2.5 text-sm text-[#142b4a] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100">
                  <option value="GENERALE">Générale</option>
                  <option value="PEDAGOGIQUE">Pédagogique</option>
                  <option value="ADMINISTRATIVE">Administrative</option>
                  <option value="URGENTE">Urgente</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit">Publier l&apos;annonce</Button>
          </div>
        </form>
      </section>
    </main>
  );
}
