"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { announcementSchema } from "@/lib/validations";
import { auditLog } from "@/lib/security/audit-log";
import { canAccessRole } from "@/lib/permissions";
import { publishAnnouncementNotification } from "@/lib/notifications/service";

export async function createAnnouncementAction(formData: FormData): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");

  const parsed = announcementSchema.safeParse({
    titre: formData.get("titre"),
    contenu: formData.get("contenu"),
    categorie: formData.get("categorie"),
    promotionId: formData.get("promotion_id") || undefined,
  });

  if (!parsed.success) {
    redirect("/announcements?error=invalid-input");
  }

  const { titre, contenu, categorie, promotionId } = parsed.data;

  // Vérification des rôles autorisés
  if (!canAccessRole(user.role, "TEACHER")) {
    redirect("/announcements?error=forbidden");
  }

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("announcements").insert({
    auteur_id: user.id,
    titre,
    contenu,
    categorie,
    promotion_id: promotionId,
  });

  if (error) {
    redirect("/announcements?error=database-error");
  }

  try {
    await publishAnnouncementNotification(titre, user.id);
  } catch (notificationError) {
    console.error("Could not notify users about the new announcement.", notificationError);
  }

  await auditLog("ANNOUNCEMENT_CREATED", { titre, categorie });

  redirect("/announcements?success=created");
}

export async function updateAnnouncementAction(
  id: string,
  formData: FormData
): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");

  const supabase = await createSupabaseServerClient();

  const { data: announcement, error: fetchError } = await supabase
    .from("announcements")
    .select("auteur_id")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !announcement) {
    redirect("/announcements?error=not-found");
  }

  if (announcement.auteur_id !== user.id && !canAccessRole(user.role, "MODERATOR")) {
    redirect("/announcements?error=forbidden");
  }

  const parsed = announcementSchema.safeParse({
    titre: formData.get("titre"),
    contenu: formData.get("contenu"),
    categorie: formData.get("categorie"),
    promotionId: formData.get("promotion_id") || undefined,
  });

  if (!parsed.success) {
    redirect(`/announcements/${id}/edit?error=invalid-input`);
  }

  const { error } = await supabase
    .from("announcements")
    .update({
      titre: parsed.data.titre,
      contenu: parsed.data.contenu,
      categorie: parsed.data.categorie,
      promotion_id: parsed.data.promotionId ?? null,
    })
    .eq("id", id);

  if (error) {
    redirect(`/announcements/${id}/edit?error=update-failed`);
  }

  await auditLog("ANNOUNCEMENT_UPDATED", { announcement_id: id });

  redirect(`/announcements?success=updated`);
}

export async function deleteAnnouncementAction(id: string): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");

  const supabase = await createSupabaseServerClient();

  const { data: announcement, error: fetchError } = await supabase
    .from("announcements")
    .select("auteur_id")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !announcement) {
    redirect("/announcements?error=not-found");
  }

  if (announcement.auteur_id !== user.id && !canAccessRole(user.role, "MODERATOR")) {
    redirect("/announcements?error=forbidden");
  }

  const { error } = await supabase.from("announcements").delete().eq("id", id);

  if (error) {
    redirect("/announcements?error=delete-failed");
  }

  await auditLog("ANNOUNCEMENT_DELETED", { announcement_id: id });

  redirect("/announcements?success=deleted");
}
