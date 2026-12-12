"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupportedPushEndpoint } from "@/lib/notifications/push-endpoint";

const subscriptionSchema = z.object({
  endpoint: z.string().url().max(2048).refine(isSupportedPushEndpoint),
  keys: z.object({
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{16,256}$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{16,256}$/),
  }),
});

export async function savePushSubscriptionAction(value: unknown): Promise<{ error?: string }> {
  const user = await getCurrentClassHubUser();
  if (!user) return { error: "unauthorized" };

  const parsed = subscriptionSchema.safeParse(value);
  if (!parsed.success) return { error: "invalid-subscription" };

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch (error) {
    console.error("Could not configure push subscription storage.", error);
    return { error: "configuration" };
  }
  const { error } = await admin.from("push_subscriptions").upsert(
    {
      user_id: user.id,
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.keys.p256dh,
      auth: parsed.data.keys.auth,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "endpoint" }
  );
  if (error) {
    console.error("Could not save push subscription.", error);
    return { error: "save-failed" };
  }
  return {};
}

export async function removePushSubscriptionAction(endpoint: string): Promise<{ error?: string }> {
  const user = await getCurrentClassHubUser();
  if (!user) return { error: "unauthorized" };
  const parsedEndpoint = z.string().url().max(2048).refine(isSupportedPushEndpoint).safeParse(endpoint);
  if (!parsedEndpoint.success) return { error: "invalid-subscription" };

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch (error) {
    console.error("Could not configure push subscription storage.", error);
    return { error: "configuration" };
  }
  const { error } = await admin
    .from("push_subscriptions")
    .delete()
    .eq("user_id", user.id)
    .eq("endpoint", parsedEndpoint.data);
  if (error) {
    console.error("Could not remove push subscription.", error);
    return { error: "remove-failed" };
  }
  return {};
}

export async function openNotificationAction(notificationId: string): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");
  if (!z.string().uuid().safeParse(notificationId).success) redirect("/notifications?error=not-found");

  const supabase = await createSupabaseServerClient();
  const { data: notification, error: readError } = await supabase
    .from("notifications")
    .select("href, lu")
    .eq("id", notificationId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError) {
    console.error("Could not load notification.", readError);
    redirect("/notifications?error=not-found");
  }
  if (!notification) {
    redirect("/notifications?error=not-found");
  }

  if (!notification.lu) {
    const { error } = await supabase
      .from("notifications")
      .update({ lu: true })
      .eq("id", notificationId)
      .eq("user_id", user.id);
    if (error) {
      console.error("Could not mark notification as read.", error);
      redirect("/notifications?error=update-failed");
    }
  }

  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  redirect(notification.href.startsWith("/") && !notification.href.startsWith("//") ? notification.href : "/notifications");
}

export async function markAllNotificationsReadAction(): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("notifications")
    .update({ lu: true })
    .eq("user_id", user.id)
    .eq("lu", false);
  if (error) {
    console.error("Could not mark notifications as read.", error);
    redirect("/notifications?error=update-failed");
  }

  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  redirect("/notifications");
}
