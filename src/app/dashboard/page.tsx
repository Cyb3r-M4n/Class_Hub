import Link from "next/link";
import { Bell, FileText, Compass, Pin } from "lucide-react";
import { AuthAlert } from "@/features/auth/auth-card";
import { authErrorMessage } from "@/features/auth/messages";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canAccessRole } from "@/lib/permissions";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

const roleLabels = {
  STUDENT: "Étudiant",
  DELEGATE: "Délégué",
  MODERATOR: "Modérateur",
  TEACHER: "Enseignant",
  ADMIN: "Administrateur",
} as const;

export default async function DashboardPage({ searchParams }: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const user = await requireClassHubUser();
  const params = await searchParams;
  const message = authErrorMessage(params.error);

  const supabase = await createSupabaseServerClient();

  const [annoncesResult, documentsResult] = await Promise.all([
    supabase
      .from("announcements")
      .select("titre, categorie, created_at, est_epingle")
      .order("est_epingle", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("documents")
      .select("titre, type_document, statut_validation, created_at")
      .eq("statut_validation", "VALIDATED")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const annonces = annoncesResult.data ?? [];
  const documents = documentsResult.data ?? [];

  return (
    <>
      <WorkspaceHeader user={user} active="/dashboard" />
      <main className="workspace-page">
      <section className="mx-auto max-w-6xl py-10 sm:py-12">
        {message && <AuthAlert>{message}</AuthAlert>}
        {params.success && (
          <AuthAlert success>
            {params.success === "uploaded" ? "Document uploadé avec succès. En attente de validation." :
             params.success === "created" ? "Annonce créée." :
             params.success === "deleted" ? "Élément supprimé." : "Opération réussie."}
          </AuthAlert>
        )}

        <div className="dashboard-hero">
          <div><p className="dashboard-eyebrow">{roleLabels[user.role]} · Ton espace de travail</p><h1>Bonjour, {user.displayName.split(" ")[0]}.</h1><p>Retrouve rapidement les ressources, informations et échanges utiles à ta promotion.</p></div>
          <div className="dashboard-hero-actions"><Link href="/courses" className="dashboard-action-primary"><FileText size={16} /> Ouvrir la bibliothèque</Link><Link href="/announcements" className="dashboard-action-secondary"><Bell size={16} /> Voir les annonces</Link></div>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="dashboard-panel lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-blue-700" />
              <h3 className="font-semibold text-[#142b4a]">Annonces récentes</h3>
            </div>
            <ul className="space-y-3">
              {annonces.length === 0 ? (
                <li className="text-sm text-[#718198]">Aucune annonce pour le moment.</li>
              ) : (
                annonces.map((a) => (
                  <li key={a.titre + a.created_at} className="flex items-center justify-between gap-2 text-sm">
                    <Link href="/announcements" className="flex min-w-0 items-center gap-1.5 truncate font-medium">{a.est_epingle && <Pin size={13} className="shrink-0 text-[#c35d44]" aria-label="Épinglée" />}{a.titre}</Link>
                    <span className={`shrink-0 rounded px-2 py-0.5 text-xs ${a.categorie === "URGENTE" ? "bg-[#fff0eb] text-[#a44431]" : "bg-blue-100 text-blue-700"}`}>{a.categorie}</span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="dashboard-panel lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-blue-700" />
              <h3 className="font-semibold text-[#142b4a]">Documents récents</h3>
            </div>
            <ul className="space-y-3">
              {documents.length === 0 ? (
                <li className="text-sm text-[#718198]">Aucun document validé pour le moment.</li>
              ) : (
                documents.map((d) => (
                  <li key={d.titre + d.created_at} className="flex items-center justify-between text-sm">
                    <span className="font-medium truncate max-w-[200px]">{d.titre}</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-[#17365d]/10 text-[#17365d]">{d.type_document}</span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="dashboard-panel lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <Compass className="w-5 h-5 text-blue-700" />
              <h3 className="font-semibold text-[#142b4a]">Raccourcis</h3>
            </div>
            <ul className="space-y-3">
              <li><Link href="/courses" className="text-sm text-blue-700 hover:underline">Bibliothèque pédagogique</Link></li>
              <li><Link href="/announcements" className="text-sm text-blue-700 hover:underline">Annonces</Link></li>
              <li><Link href="/concerns" className="text-sm text-blue-700 hover:underline">Préoccupations</Link></li>
              <li><Link href="/events" className="text-sm text-blue-700 hover:underline">Événements</Link></li>
              <li><Link href="/projects" className="text-sm text-blue-700 hover:underline">Projets</Link></li>
              <li><Link href="/forum" className="text-sm text-blue-700 hover:underline">Forum</Link></li>
              {canAccessRole(user.role, "TEACHER") && (
                <>
                  <li><Link href="/events/new" className="text-sm text-blue-700 hover:underline">Créer un événement</Link></li>
                  <li><Link href="/announcements/new" className="text-sm text-blue-700 hover:underline">Publier une annonce</Link></li>
                </>
              )}
              {canAccessRole(user.role, "MODERATOR") && (
                <>
                  <li><Link href="/admin/moderation" className="text-sm text-blue-700 hover:underline">Modérer les contenus</Link></li>
                  <li><Link href="/admin/documents" className="text-sm text-blue-700 hover:underline">Valider les documents</Link></li>
                </>
              )}
              {user.role === "ADMIN" && (
                <>
                  <li><Link href="/admin" className="text-sm text-blue-700 hover:underline">Administration</Link></li>
                  <li><Link href="/courses" className="text-sm text-blue-700 hover:underline">Bibliothèque</Link></li>
                </>
              )}
            </ul>
          </div>
        </div>

        {user.role === "ADMIN" && (
          <div className="mt-8">
            <Link href="/admin" className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
              Ouvrir l&apos;espace administration
            </Link>
          </div>
        )}
      </section>
      </main>
    </>
  );
}
