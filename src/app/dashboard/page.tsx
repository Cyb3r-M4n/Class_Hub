import Link from "next/link";
import { Bell, FileText, Compass } from "lucide-react";
import { AuthAlert } from "@/features/auth/auth-card";
import { signOutAction } from "@/features/auth/actions";
import { authErrorMessage } from "@/features/auth/messages";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
      .select("titre, categorie, created_at")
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
    <main className="min-h-screen px-5 py-6 sm:px-8 lg:px-12">
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-5">
        <Link className="flex items-center gap-3 font-bold tracking-tight" href="/">
          <span className="grid size-10 place-items-center rounded-xl bg-[#17365d] text-sm text-white">CH</span>
          <span className="text-xl">ClassHub</span>
        </Link>
        <form action={signOutAction}>
          <button className="rounded-lg border border-[#d7e1ed] bg-white px-4 py-2.5 text-sm font-semibold hover:border-blue-400" type="submit">
            Se déconnecter
          </button>
        </form>
      </header>

      <section className="mx-auto max-w-6xl py-12">
        {message && <AuthAlert>{message}</AuthAlert>}
        {params.success && (
          <AuthAlert success>
            {params.success === "uploaded" ? "Document uploadé avec succès. En attente de validation." :
             params.success === "created" ? "Annonce créée." :
             params.success === "deleted" ? "Élément supprimé." : "Opération réussie."}
          </AuthAlert>
        )}

        <div className="flex items-center gap-4 mb-8">
          <p className="text-sm font-semibold text-blue-700">{roleLabels[user.role]}</p>
          <h1 className="mt-0 text-3xl font-bold tracking-tight">Bonjour, {user.displayName}</h1>
        </div>

        <p className="mt-3 max-w-2xl leading-7 text-[#5e7189]">
          Votre session est vérifiée côté serveur. Voici un aperçu de votre espace ClassHub.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-[#e1e8f0] bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-blue-700" />
              <h3 className="font-semibold text-[#142b4a]">Annonces récentes</h3>
            </div>
            <ul className="space-y-3">
              {annonces.length === 0 ? (
                <li className="text-sm text-[#718198]">Aucune annonce pour le moment.</li>
              ) : (
                annonces.map((a) => (
                  <li key={a.titre + a.created_at} className="flex items-center justify-between text-sm">
                    <span className="font-medium">{a.titre}</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">{a.categorie}</span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="rounded-xl border border-[#e1e8f0] bg-white p-6 shadow-sm">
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

          <div className="rounded-xl border border-[#e1e8f0] bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Compass className="w-5 h-5 text-blue-700" />
              <h3 className="font-semibold text-[#142b4a]">Raccourcis</h3>
            </div>
            <ul className="space-y-3">
              {user.role === "STUDENT" && (
                <>
                  <li><Link href="/courses" className="text-sm text-blue-700 hover:underline">Bibliothèque pédagogique</Link></li>
                  <li><Link href="/announcements" className="text-sm text-blue-700 hover:underline">Annonces</Link></li>
                  <li><Link href="/concerns" className="text-sm text-blue-700 hover:underline">Préoccupations</Link></li>
                </>
              )}
              {user.role === "TEACHER" && (
                <>
                  <li><Link href="/courses" className="text-sm text-blue-700 hover:underline">Gérer mes documents</Link></li>
                  <li><Link href="/announcements" className="text-sm text-blue-700 hover:underline">Publier une annonce</Link></li>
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
  );
}
