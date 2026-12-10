import Link from "next/link";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DeleteAnnouncementButton } from "@/features/announcements/delete-announcement-button";
import { canAccessRole } from "@/lib/permissions";
import { WorkspaceHeader } from "@/components/workspace-header";
import { AlertTriangle, BookOpen, ClipboardList, Megaphone, Pin } from "lucide-react";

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
  const priority: Record<string, number> = { URGENTE: 0, ADMINISTRATIVE: 1, PEDAGOGIQUE: 2, GENERALE: 3 };
  const orderedAnnouncements = [...annonces].sort((a, b) =>
    (priority[a.categorie] ?? 4) - (priority[b.categorie] ?? 4)
    || Number(b.est_epingle) - Number(a.est_epingle)
    || new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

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
            {orderedAnnouncements.map((a) => {
              const level = announcementLevels[a.categorie as keyof typeof announcementLevels] ?? announcementLevels.GENERALE;
              const LevelIcon = level.icon;
              return <article key={a.id} className={`announcement-card ${level.card}${a.est_epingle ? " is-pinned" : ""}`}>
                <span className={`announcement-level-icon ${level.iconStyle}`} aria-hidden="true"><LevelIcon size={19} /></span>
                <div className="min-w-0 flex-1">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className={`announcement-level-badge ${level.badgeStyle}`}><LevelIcon size={12} aria-hidden="true" />{level.label}</span>
                    {a.est_epingle && <span className="announcement-pinned-badge"><Pin size={11} aria-hidden="true" /> À la une</span>}
                    <time className="ml-auto text-xs text-[#7d8998]" dateTime={a.created_at}>{new Date(a.created_at).toLocaleDateString("fr-FR", { dateStyle: "medium" })}</time>
                  </div>
                  <h2 className="text-lg font-bold leading-snug text-[#142b4a]">{a.titre}</h2>
                  {a.categorie === "URGENTE" && <p className="mt-1 text-xs font-semibold text-rose-700">Information prioritaire</p>}
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#53647a]">{a.contenu}</p>
                </div>
                {a.auteur_id === user.id || canAccessRole(user.role, "MODERATOR") ? (
                  <div className="flex shrink-0 gap-3">
                    <Link href={`/announcements/${a.id}/edit`} className="text-xs font-semibold text-blue-700 hover:underline">Modifier</Link>
                    <DeleteAnnouncementButton id={a.id} />
                  </div>
                ) : null}
              </article>;
            })}
          </div>
        )}
      </section>
    </main>
  );
}

const announcementLevels = {
  URGENTE: { label: "Urgente", icon: AlertTriangle, card: "announcement-card-urgent", iconStyle: "level-icon-urgent", badgeStyle: "level-badge-urgent" },
  ADMINISTRATIVE: { label: "Administrative", icon: ClipboardList, card: "announcement-card-admin", iconStyle: "level-icon-admin", badgeStyle: "level-badge-admin" },
  PEDAGOGIQUE: { label: "Pédagogique", icon: BookOpen, card: "announcement-card-course", iconStyle: "level-icon-course", badgeStyle: "level-badge-course" },
  GENERALE: { label: "Générale", icon: Megaphone, card: "announcement-card-general", iconStyle: "level-icon-general", badgeStyle: "level-badge-general" },
} as const;
