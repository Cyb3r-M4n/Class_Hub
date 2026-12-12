"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { auditLog } from "@/lib/security/audit-log";
import { publishNotifications } from "@/lib/notifications/service";

const topicSchema = z.object({ titre: z.string().trim().min(4).max(200), categorieId: z.string().uuid() });
const replySchema = z.object({ contenu: z.string().trim().min(1).max(5000) });
const reportSchema = z.object({ raison: z.string().trim().min(4).max(500) });
const formText = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
};

export async function createForumTopicAction(formData: FormData): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");
  const parsed = topicSchema.safeParse({ titre: formText(formData, "titre"), categorieId: formText(formData, "categorie_id") });
  if (!parsed.success) redirect("/forum/nouveau?error=invalid-input");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("forum_topics").insert({ titre: parsed.data.titre, categorie_id: parsed.data.categorieId, auteur_id: user.id }).select("id").single();
  if (error || !data) redirect("/forum/nouveau?error=database-error");
  await auditLog("FORUM_TOPIC_CREATED", { topic_id: data.id });
  redirect(`/forum/${data.id}`);
}

export async function createForumReplyAction(topicId: string, formData: FormData): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");
  if (!/^[0-9a-f-]{36}$/i.test(topicId)) redirect("/forum?error=not-found");
  const parsed = replySchema.safeParse({ contenu: formText(formData, "contenu") });
  if (!parsed.success) redirect(`/forum/${topicId}?error=invalid-input`);
  const supabase = await createSupabaseServerClient();
  const { data: topic } = await supabase.from("forum_topics").select("est_verrouille, auteur_id, titre").eq("id", topicId).maybeSingle();
  if (!topic) redirect("/forum?error=not-found");
  if (topic.est_verrouille) redirect(`/forum/${topicId}?error=locked`);
  const { error } = await supabase.from("forum_replies").insert({ topic_id: topicId, auteur_id: user.id, contenu: parsed.data.contenu });
  if (error) redirect(`/forum/${topicId}?error=reply-failed`);
  if (topic.auteur_id !== user.id) {
    try {
      await publishNotifications([{
        userId: topic.auteur_id,
        type: "FORUM_REPLY",
        title: `Nouvelle réponse : ${topic.titre.slice(0, 165)}`,
        body: "Quelqu’un a répondu à votre discussion.",
        href: `/forum/${topicId}`,
      }]);
    } catch (notificationError) {
      console.error("Could not notify the topic author about a new reply.", notificationError);
    }
  }
  await auditLog("FORUM_REPLY_CREATED", { topic_id: topicId });
  redirect(`/forum/${topicId}#reponses`);
}

export async function reportForumTopicAction(topicId: string, formData: FormData): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");
  const parsed = reportSchema.safeParse({ raison: formText(formData, "raison") });
  if (!parsed.success || !/^[0-9a-f-]{36}$/i.test(topicId)) redirect(`/forum/${topicId}?error=invalid-report`);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("reports").insert({ signaleur_id: user.id, contenu_type: "FORUM_TOPIC", contenu_id: topicId, raison: parsed.data.raison });
  if (error) redirect(`/forum/${topicId}?error=report-failed`);
  redirect(`/forum/${topicId}?success=reported`);
}

export async function markForumReplyAsSolutionAction(topicId: string, replyId: string): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");
  if (!/^[0-9a-f-]{36}$/i.test(topicId) || !/^[0-9a-f-]{36}$/i.test(replyId)) {
    redirect("/forum?error=invalid-input");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("mark_forum_reply_solution", {
    p_topic_id: topicId,
    p_reply_id: replyId,
  });
  if (error) redirect(`/forum/${topicId}?error=solution-failed`);

  await auditLog("FORUM_SOLUTION_MARKED", { topic_id: topicId, reply_id: replyId });
  redirect(`/forum/${topicId}?success=solution-marked`);
}
