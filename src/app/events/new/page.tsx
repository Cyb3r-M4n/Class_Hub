import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/label";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createEventAction } from "@/features/events/actions";
import Link from "next/link";
import { redirect } from "next/navigation";
import { canAccessRole } from "@/lib/permissions";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function NewEventPage() {
  const user = await requireClassHubUser();
  if (!canAccessRole(user.role, "TEACHER")) redirect("/events?error=forbidden");

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/events" />
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/events" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour aux événements
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Nouvel événement</h1>
        </div>
      </header>

      <section className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-[#e1e8f0] bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142b4a] mb-6">Créer un événement</h2>
          <p className="text-sm text-[#718198] mb-6">
            Ajoutez un examen, une réunion, une présentation ou un atelier.
          </p>
          <form action={createEventAction} className="space-y-4">
            <div>
              <Label htmlFor="titre">Titre</Label>
              <Input id="titre" name="titre" placeholder="Ex: Examen de bases de données" required maxLength={200} />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                name="description"
                rows={4}
                required
                maxLength={5000}
                className="mt-1.5 w-full rounded-lg border border-[#d7e1ed] bg-white px-3.5 py-2.5 text-sm text-[#142b4a] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <Label htmlFor="date_debut">Date et heure de début</Label>
              <Input id="date_debut" name="date_debut" type="datetime-local" required />
            </div>
            <div>
              <Label htmlFor="date_fin">Date et heure de fin (optionnel)</Label>
              <Input id="date_fin" name="date_fin" type="datetime-local" />
            </div>
            <div>
              <Label htmlFor="lieu">Lieu ou modalité</Label>
              <Input id="lieu" name="lieu" placeholder="Ex: Salle A101 ou En ligne" />
            </div>
            <div>
              <Label htmlFor="categorie">Catégorie</Label>
              <Input id="categorie" name="categorie" placeholder="Ex: Examen, Réunion, Atelier" required maxLength={100} />
            </div>
            <div className="flex items-center gap-2">
              <input id="inscription_requise" name="inscription_requise" type="checkbox" className="rounded border-[#d7e1ed] text-blue-700 focus:ring-blue-500" />
              <Label htmlFor="inscription_requise" className="text-sm text-[#5e7189]">
                Inscription requise
              </Label>
            </div>
            <div className="flex justify-end">
              <Button type="submit">Créer l&apos;événement</Button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}
