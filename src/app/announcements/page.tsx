import Link from "next/link";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DeleteAnnouncementButton } from "@/features/announcements/delete-announcement-button";
import { canAccessRole } from "@/lib/permissions";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const user = await requireClassHubUser();

  const supabase = await createSupabaseServerClient();

  const [annoncesResult] = await Promise.all([
    supabase
      .from("announcements")
      .select("*")
      .order("est_epingle", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  const annonces = annoncesResult.data ?? [];

  const peutPublier = canAccessRole(user.role, "TEACHER");

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/announcements" />
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour à l&apos;accueil
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Annonces</h1>
        </div>
        {peutPublier && (
          <Link href="/announcements/new" className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">Nouvelle annonce</Link>
        )}
      </header>

      <section className="mx-auto max-w-6xl">
        {annonces.length === 0 ? (
          <div className="rounded-xl border border-[#e1e8f0] bg-white p-8 text-center">
            <p className="text-sm text-[#718198]">Aucune annonce pour le moment.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {annonces.map((a) => (
              <div
                key={a.id}
                className={`rounded-xl border border-[#e1e8f0] bg-white p-6 shadow-sm ${a.est_epingle ? "ring-2 ring-blue-700" : ""}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      {a.est_epingle && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs font-medium">
                          Épinglé
                        </span>
                      )}
                      <span className="text-xs px-2 py-0.5 rounded bg-[#17365d]/10 text-[#17365d]">
                        {a.categorie}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#142b4a]">{a.titre}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#5e7189]">{a.contenu}</p>
                    <p className="mt-3 text-xs text-[#718198]">
                      Par un membre •{" "}
                      {new Date(a.created_at).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                  {a.auteur_id === user.id || canAccessRole(user.role, "MODERATOR") ? (
                    <div className="flex gap-2">
                      <Link
                        href={`/announcements/${a.id}/edit`}
                        className="text-sm text-blue-700 hover:underline"
                      >
                        Modifier
                      </Link>
                      <DeleteAnnouncementButton id={a.id} />
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
