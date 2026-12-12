import { Bell, CheckCheck } from "lucide-react";
import { WorkspaceHeader } from "@/components/workspace-header";
import { markAllNotificationsReadAction, openNotificationAction } from "@/features/notifications/actions";
import { PushNotificationSettings } from "@/features/notifications/push-settings";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { NotificationType } from "@/types/database";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

const notificationLabels = {
  ANNOUNCEMENT: "Annonce",
  DOCUMENT: "Document",
  CONCERN_UPDATE: "Demande",
  FORUM_REPLY: "Forum",
  PROJECT_APPROVED: "Projet",
  EVENT_REMINDER: "Événement",
} as const;

function getNotificationLabel(type: NotificationType) {
  return notificationLabels[type];
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; open?: string }>;
}) {
  const [user, params] = await Promise.all([requireClassHubUser(), searchParams]);
  const supabase = await createSupabaseServerClient();
  const openId = params.open;
  if (openId) {
    if (!/^[0-9a-f-]{36}$/i.test(openId)) redirect("/notifications?error=not-found");
    const { data: notification, error: notificationError } = await supabase
      .from("notifications")
      .select("href, lu")
      .eq("id", openId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (notificationError) {
      console.error("Could not load a push notification.", notificationError);
      redirect("/notifications?error=not-found");
    }
    if (!notification) redirect("/notifications?error=not-found");
    if (!notification.lu) {
      const { error } = await supabase
        .from("notifications")
        .update({ lu: true })
        .eq("id", openId)
        .eq("user_id", user.id);
      if (error) {
        console.error("Could not mark a push notification as read.", error);
        redirect("/notifications?error=update-failed");
      }
    }
    redirect(notification.href.startsWith("/") && !notification.href.startsWith("//") ? notification.href : "/notifications");
  }

  const [notificationsResult, unreadCountResult] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, type, titre, contenu, lu, href, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("lu", false),
  ]);
  if (notificationsResult.error) console.error("Could not load notifications.", notificationsResult.error);
  if (unreadCountResult.error) console.error("Could not load the unread notification count.", unreadCountResult.error);

  const unreadCount = unreadCountResult.error ? null : unreadCountResult.count ?? 0;
  const loadError = notificationsResult.error || unreadCountResult.error;
  const notifications = notificationsResult.data;

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/notifications" />
      <section className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="dashboard-section-kicker">Votre espace</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#102844]">Notifications</h1>
            <p className="mt-2 text-sm text-[#6b788a]">
              {unreadCount === null
                ? "Nombre de notifications indisponible."
                : unreadCount
                  ? `${unreadCount} notification${unreadCount > 1 ? "s" : ""} non lue${unreadCount > 1 ? "s" : ""}`
                  : "Vous êtes à jour."}
            </p>
          </div>
          {unreadCount !== null && unreadCount > 0 && (
            <form action={markAllNotificationsReadAction}>
              <button type="submit" className="inline-flex items-center gap-2 rounded-xl border border-[#d7e1ed] bg-white px-4 py-2.5 text-sm font-semibold text-[#314967] hover:bg-[#f5f6f4]">
                <CheckCheck size={16} aria-hidden="true" /> Tout marquer comme lu
              </button>
            </form>
          )}
        </header>

        <PushNotificationSettings />

        {params.error && (
          <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
            {params.error === "update-failed" ? "Impossible de mettre à jour le statut des notifications." : "Cette notification n’est plus disponible."}
          </p>
        )}

        {loadError ? (
          <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-6 text-sm leading-6 text-red-800">
            <p>Impossible de charger les notifications. Vérifiez la connexion Supabase et que la migration <code>202612120001_notifications_and_push.sql</code> est appliquée au projet de production.</p>
            <p className="mt-2">L’erreur détaillée est enregistrée dans les journaux serveur.</p>
          </div>
        ) : (notifications ?? []).length ? (
          <ul className="space-y-3">
            {notifications!.map((notification) => (
              <li key={notification.id}>
                <form action={openNotificationAction.bind(null, notification.id)}>
                  <button
                    type="submit"
                    className={`flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition hover:border-[#cbd7df] hover:shadow-sm ${notification.lu ? "border-[#e4e8ed] bg-white" : "border-[#d7e1ed] bg-[#f7fafc]"}`}
                  >
                    <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${notification.lu ? "bg-[#f0f3f5] text-[#6b788a]" : "bg-[#fff0eb] text-[#ad523c]"}`}>
                      <Bell size={18} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-bold text-[#17283f]">{notification.titre}</strong>
                        {!notification.lu && <span className="h-2 w-2 rounded-full bg-[#ef765d]" aria-label="Non lue" />}
                      </span>
                      <span className="mt-1 block text-sm leading-6 text-[#536175]">{notification.contenu}</span>
                      <span className="mt-2 block text-xs text-[#84909b]">
                        {getNotificationLabel(notification.type)} · {new Date(notification.created_at).toLocaleString("fr-FR")}
                      </span>
                    </span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#d7e1ed] bg-white p-10 text-center">
            <Bell className="mx-auto text-[#8b98a8]" size={28} aria-hidden="true" />
            <h2 className="mt-3 font-semibold text-[#314967]">Aucune notification pour le moment</h2>
            <p className="mt-1 text-sm text-[#6b788a]">Les annonces et les activités qui vous concernent apparaîtront ici.</p>
          </div>
        )}
      </section>
    </main>
  );
}
