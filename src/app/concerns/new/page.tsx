import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/label";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createConcernAction } from "@/features/concerns/actions";
import Link from "next/link";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function NewConcernPage() {
  const user = await requireClassHubUser();

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/concerns" />
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/concerns" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour aux préoccupations
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Nouvelle préoccupation</h1>
        </div>
      </header>

      <section className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-[#e1e8f0] bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#142b4a] mb-6">Soumettre une préoccupation</h2>
          <p className="text-sm text-[#718198] mb-6">
            Votre préoccupation sera traitée de manière confidentielle. Vous recevrez une référence de suivi.
          </p>
          <form action={createConcernAction} className="space-y-4">
            <div>
              <Label htmlFor="titre">Titre</Label>
              <Input id="titre" name="titre" placeholder="Ex: Problème d'emploi du temps" required maxLength={200} />
            </div>
            <div>
              <Label htmlFor="description">Description détaillée</Label>
              <textarea
                id="description"
                name="description"
                rows={6}
                required
                maxLength={5000}
                className="mt-1.5 w-full rounded-lg border border-[#d7e1ed] bg-white px-3.5 py-2.5 text-sm text-[#142b4a] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              <p className="mt-1 text-xs text-[#718198]">
                Décrivez précisément votre demande. Cette préoccupation est privée par défaut.
              </p>
            </div>
            <div className="flex justify-end">
              <Button type="submit">Soumettre</Button>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}
