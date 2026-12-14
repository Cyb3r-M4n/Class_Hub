import Link from "next/link";
import { BookOpen, CalendarDays, ClipboardList, FileText, LayoutDashboard, LogOut, Megaphone, MessageCircle, MoreHorizontal, ShieldCheck, Users } from "lucide-react";
import { signOutAction } from "@/features/auth/actions";
import { ROLE_LABELS } from "@/lib/permissions";
import type { AppRole, ClassHubUser } from "@/types/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NotificationBell } from "@/components/notification-bell";

const links: { label: string; href: string; icon: typeof LayoutDashboard; roles?: AppRole[] }[] = [
  { label: "Aperçu", href: "/dashboard", icon: LayoutDashboard },
  { label: "Ressources", href: "/courses", icon: BookOpen },
  { label: "Annonces", href: "/announcements", icon: Megaphone },
  { label: "Demandes", href: "/concerns", icon: ClipboardList },
  { label: "Forum", href: "/forum", icon: MessageCircle },
  { label: "Événements", href: "/events", icon: CalendarDays },
  { label: "Emploi du temps", href: "/timetable", icon: CalendarDays },
  { label: "Projets", href: "/projects", icon: FileText },
  { label: "Modération", href: "/admin/moderation", roles: ["MODERATOR", "ADMIN"], icon: ShieldCheck },
  { label: "Administration", href: "/admin", roles: ["ADMIN"], icon: Users },
];

const mobilePrimaryHrefs = ["/dashboard", "/courses", "/announcements", "/forum"];
const mobilePrimaryLabels: Record<string, string> = {
  "/dashboard": "Accueil",
  "/courses": "Cours",
  "/announcements": "Annonces",
  "/forum": "Forum",
};

export async function WorkspaceHeader({ user, active }: { user: Pick<ClassHubUser, "id" | "displayName" | "role">; active?: string }) {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("lu", false);
  if (error) console.error("Could not load the unread notification count.", error);

  const initials = user.displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const visibleLinks = links.filter((item) => !item.roles || item.roles.includes(user.role));
  const mobilePrimaryLinks = visibleLinks.filter((item) => mobilePrimaryHrefs.includes(item.href));
  const mobileMoreLinks = visibleLinks.filter((item) => !mobilePrimaryHrefs.includes(item.href));
  const isSelected = (href: string) => active === href || (href !== "/dashboard" && active?.startsWith(`${href}/`));
  const mobileMoreIsSelected = mobileMoreLinks.some(({ href }) => isSelected(href));

  return (
    <>
      <header className="workspace-header">
        <div className="workspace-header-top">
          <Link href="/dashboard" className="workspace-brand" aria-label="ClassHub, tableau de bord">
            <span className="workspace-brand-mark">C<span>H</span></span>
            <span>classhub<span className="workspace-brand-period">.</span></span>
          </Link>
          <NotificationBell unreadCount={error ? null : count ?? 0} />
          <div className="workspace-account">
            <span className="workspace-avatar" aria-hidden="true">{initials || "C"}</span>
            <span className="workspace-account-copy"><strong>{user.displayName}</strong><small>{ROLE_LABELS[user.role]}</small></span>
            <form action={signOutAction}>
              <button className="workspace-signout" type="submit" aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={17} /><span>Quitter</span></button>
            </form>
          </div>
        </div>
        <nav className="workspace-nav" aria-label="Navigation principale">
          {visibleLinks.map(({ href, icon: Icon, label }) => {
            const selected = isSelected(href);
            return <Link key={href} href={href} aria-current={selected ? "page" : undefined} className={`workspace-nav-link${selected ? " is-active" : ""}`}><Icon size={16} aria-hidden="true" /><span>{label}</span></Link>;
          })}
        </nav>
      </header>
      <nav className="mobile-workspace-nav" aria-label="Navigation mobile">
        {mobilePrimaryLinks.map(({ href, icon: Icon }) => {
          const selected = isSelected(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={selected ? "page" : undefined}
              className="mobile-workspace-link"
            >
              <Icon size={18} aria-hidden="true" />
              <span>{mobilePrimaryLabels[href]}</span>
            </Link>
          );
        })}
        {mobileMoreLinks.length > 0 && (
          <details className={`mobile-nav-more${mobileMoreIsSelected ? " is-active" : ""}`}>
            <summary aria-label="Plus de sections">
              <MoreHorizontal size={18} aria-hidden="true" />
              <span>Plus</span>
            </summary>
            <div className="mobile-nav-more-menu">
              {mobileMoreLinks.map(({ href, icon: Icon, label }) => {
                const selected = isSelected(href);
                return (
                  <Link key={href} href={href} aria-current={selected ? "page" : undefined}>
                    <Icon size={17} aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>
          </details>
        )}
      </nav>
    </>
  );
}
