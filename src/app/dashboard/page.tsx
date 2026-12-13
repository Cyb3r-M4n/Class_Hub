import Link from "next/link";
import { ArrowRight, Bell, BookOpen, CalendarDays, ClipboardList, FileText, MessageCircle, Pin, ShieldCheck, Users, FolderKanban, Megaphone, Sparkles } from "lucide-react";
import { AuthAlert } from "@/features/auth/auth-card";
import { authErrorMessage } from "@/features/auth/messages";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canAccessRole } from "@/lib/permissions";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

const roleLabels = {
  STUDENT: "Étudiant", DELEGATE: "Délégué", MODERATOR: "Modérateur",
  TEACHER: "Enseignant", ADMIN: "Administrateur",
} as const;

const spaces = [
  { label: "Bibliothèque", description: "Cours et documents de la promotion", href: "/courses", icon: BookOpen },
  { label: "Annonces", description: "Informations et communications", href: "/announcements", icon: Megaphone },
  { label: "Demandes", description: "Questions et préoccupations", href: "/concerns", icon: ClipboardList },
  { label: "Forum", description: "Échanger avec la communauté", href: "/forum", icon: MessageCircle },
  { label: "Événements", description: "Activités et rendez-vous", href: "/events", icon: CalendarDays },
  { label: "Projets", description: "Découvrir les projets étudiants", href: "/projects", icon: FolderKanban },
];

export default async function DashboardPage({ searchParams }: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const user = await requireClassHubUser();
  const params = await searchParams;
  const message = authErrorMessage(params.error);
  const supabase = await createSupabaseServerClient();

  const [annoncesResult, documentsResult] = await Promise.all([
    supabase.from("announcements").select("titre, categorie, created_at, est_epingle")
      .order("est_epingle", { ascending: false }).order("created_at", { ascending: false }).limit(4),
    supabase.from("documents").select("titre, type_document, created_at")
      .eq("statut_validation", "VALIDATED").order("created_at", { ascending: false }).limit(4),
  ]);
  const annonces = annoncesResult.data ?? [];
  const documents = documentsResult.data ?? [];
  const firstName = user.displayName.trim().split(/\s+/)[0] || "";

  const actions = [
    { label: "Consulter les ressources", href: "/courses", icon: BookOpen },
    { label: "Lire les annonces", href: "/announcements", icon: Bell },
    ...(canAccessRole(user.role, "TEACHER") ? [
      { label: "Publier une annonce", href: "/announcements/new", icon: Megaphone },
      { label: "Créer un événement", href: "/events/new", icon: CalendarDays },
    ] : []),
    ...(canAccessRole(user.role, "MODERATOR") ? [
      { label: "Ouvrir la modération", href: "/admin/moderation", icon: ShieldCheck },
      { label: "Valider les documents", href: "/admin/documents", icon: FileText },
    ] : []),
    ...(user.role === "ADMIN" ? [{ label: "Gérer la plateforme", href: "/admin", icon: Users }] : []),
  ];

  return (
    <>
      <WorkspaceHeader user={user} active="/dashboard" />
      <main className="workspace-page">
        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {message && <AuthAlert>{message}</AuthAlert>}
          {params.success && <AuthAlert success>{params.success === "uploaded" ? "Document envoyé pour validation." : params.success === "created" ? "Annonce créée." : params.success === "deleted" ? "Élément supprimé." : "Opération réussie."}</AuthAlert>}

          <header className="dashboard-hero">
            <div className="min-w-0">
              <p className="dashboard-eyebrow"><Sparkles size={14} aria-hidden="true" /> {roleLabels[user.role]} <span aria-hidden="true">·</span> Votre espace ClassHub</p>
              <h1>Bonjour {firstName}</h1>
              <p>Tout ce qui compte pour votre promotion, organisé au même endroit.</p>
            </div>
            <div className="dashboard-hero-actions">
              <Link href="/courses" className="dashboard-action-primary"><BookOpen size={17} /> Parcourir les ressources</Link>
              <Link href="/announcements" className="dashboard-action-secondary"><Bell size={17} /> Toutes les annonces</Link>
            </div>
          </header>

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-8">
              <section aria-labelledby="spaces-title">
                <div className="mb-4 flex items-end justify-between gap-4">
                  <div><p className="dashboard-section-kicker">Navigation rapide</p><h2 id="spaces-title" className="dashboard-section-title">Retrouvez vos espaces</h2></div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {spaces.map(({ label, description, href, icon: Icon }) => (
                    <Link key={href} href={href} className="dashboard-space-card group">
                      <span className="dashboard-space-icon"><Icon size={19} /></span>
                      <span className="min-w-0 flex-1"><strong>{label}</strong><small>{description}</small></span>
                      <ArrowRight className="dashboard-space-arrow" size={17} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </section>

              <div className="grid gap-5 xl:grid-cols-2">
                <section className="dashboard-panel" aria-labelledby="announcements-title">
                  <div className="dashboard-panel-heading"><span className="dashboard-panel-icon"><Bell size={17} /></span><div><p className="dashboard-section-kicker">À ne pas manquer</p><h2 id="announcements-title">Annonces récentes</h2></div><Link href="/announcements" className="dashboard-panel-more">Tout voir <ArrowRight size={14} /></Link></div>
                  {annonces.length === 0 ? <p className="dashboard-empty">Aucune annonce pour le moment.</p> : <ul className="dashboard-feed">{annonces.map((a) => <li key={a.titre + a.created_at}><Link href="/announcements" className="dashboard-feed-link">{a.est_epingle && <Pin size={13} className="shrink-0 text-[#a44431]" aria-label="Épinglée" />}<span className="truncate">{a.titre}</span></Link><span className={`dashboard-tag ${a.categorie === "URGENTE" ? "is-urgent" : ""}`}>{a.categorie}</span></li>)}</ul>}
                </section>

                <section className="dashboard-panel" aria-labelledby="documents-title">
                  <div className="dashboard-panel-heading"><span className="dashboard-panel-icon is-blue"><FileText size={17} /></span><div><p className="dashboard-section-kicker">Récemment partagés</p><h2 id="documents-title">Documents récents</h2></div><Link href="/courses" className="dashboard-panel-more">Bibliothèque <ArrowRight size={14} /></Link></div>
                  {documents.length === 0 ? <p className="dashboard-empty">Aucun document disponible pour le moment.</p> : <ul className="dashboard-feed">{documents.map((d) => <li key={d.titre + d.created_at}><span className="dashboard-feed-link"><FileText size={14} className="shrink-0 text-[#536175]" /><span className="truncate">{d.titre}</span></span><span className="dashboard-tag">{d.type_document}</span></li>)}</ul>}
                </section>
              </div>
            </div>

            <aside className="space-y-5">
              <section className="dashboard-panel" aria-labelledby="actions-title">
                <div className="mb-4"><p className="dashboard-section-kicker">Selon votre rôle</p><h2 id="actions-title" className="dashboard-aside-title">Actions rapides</h2></div>
                <ul className="dashboard-quick-actions">{actions.map(({ label, href, icon: Icon }) => <li key={href}><Link href={href}><Icon size={16} /><span>{label}</span><ArrowRight size={14} className="dashboard-quick-arrow" /></Link></li>)}</ul>
              </section>
              <section className="dashboard-help-card">
                <div className="dashboard-help-icon"><MessageCircle size={18} /></div>
                <p className="dashboard-section-kicker">Besoin d&apos;aide ?</p>
                <h2>Une question ou une idée ?</h2>
                <p>Utilisez le forum pour échanger avec les autres membres de votre promotion.</p>
                <Link href="/forum" className="dashboard-help-link">Accéder au forum <ArrowRight size={15} /></Link>
              </section>
            </aside>
          </div>
        </section>
      </main>
    </>
  );
}
