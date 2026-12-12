import "server-only";

import { randomUUID } from "node:crypto";
import * as webPush from "web-push";
import { WebPushError } from "web-push";
import type { NotificationType } from "@/types/database";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface NotificationDraft {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string;
}

interface PushPayload {
  title: string;
  body: string;
  href: string;
}

let missingVapidConfigurationReported = false;

async function deliverPushNotifications(notifications: PushPayload[], userIds: string[]) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim();
  if (!publicKey || !privateKey || !subject) {
    if (!missingVapidConfigurationReported) {
      console.warn("Web Push is disabled: VAPID keys and subject are not configured.");
      missingVapidConfigurationReported = true;
    }
    return;
  }

  webPush.setVapidDetails(subject, publicKey, privateKey);

  const admin = createSupabaseAdminClient();
  const { data: subscriptions, error } = await admin
    .from("push_subscriptions")
    .select("user_id, endpoint, p256dh, auth")
    .in("user_id", userIds);
  if (error) throw new Error(`Could not load push subscriptions: ${error.message}`);

  const payloadByUser = new Map<string, PushPayload>();
  notifications.forEach((notification, index) => {
    payloadByUser.set(userIds[index], notification);
  });

  const results = await Promise.allSettled(
    (subscriptions ?? []).map(async (subscription) => {
      const payload = payloadByUser.get(subscription.user_id);
      if (!payload) return;

      try {
        await webPush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          JSON.stringify(payload),
          { TTL: 60 * 60 }
        );
      } catch (error) {
        if (error instanceof WebPushError && (error.statusCode === 404 || error.statusCode === 410)) {
          const { error: deleteError } = await admin
            .from("push_subscriptions")
            .delete()
            .eq("endpoint", subscription.endpoint);
          if (deleteError) throw new Error(`Could not remove expired push subscription: ${deleteError.message}`);
          return;
        }
        throw error;
      }
    })
  );

  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Push notification delivery failed.", result.reason);
    }
  }
}

export async function publishNotifications(notifications: NotificationDraft[]) {
  const uniqueNotifications = notifications.filter(
    (notification, index, all) =>
      all.findIndex((candidate) => candidate.userId === notification.userId) === index
  );
  if (!uniqueNotifications.length) return;

  const admin = createSupabaseAdminClient();
  const rows = uniqueNotifications.map((notification) => ({
      id: randomUUID(),
      user_id: notification.userId,
      type: notification.type,
      titre: notification.title,
      contenu: notification.body,
      href: notification.href,
    }));
  const { error } = await admin.from("notifications").insert(rows);
  if (error) throw new Error(`Could not create in-app notifications: ${error.message}`);

  await deliverPushNotifications(
    rows.map(({ id, titre, contenu }) => ({
      title: titre,
      body: contenu,
      href: `/notifications?open=${id}`,
    })),
    rows.map(({ user_id }) => user_id)
  );
}

export async function publishAnnouncementNotification(title: string, authorId: string) {
  const admin = createSupabaseAdminClient();
  const { data: profiles, error } = await admin
    .from("profiles")
    .select("id")
    .eq("status", "ACTIVE")
    .neq("id", authorId);
  if (error) throw new Error(`Could not find active announcement recipients: ${error.message}`);

  await publishNotifications(
    (profiles ?? []).map(({ id }) => ({
      userId: id,
      type: "ANNOUNCEMENT",
      title: `Nouvelle annonce : ${title.slice(0, 170)}`,
      body: "Une nouvelle annonce est disponible dans ClassHub.",
      href: "/announcements",
    }))
  );
}
