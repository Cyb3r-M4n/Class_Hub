"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { projectSchema } from "@/lib/validations";
import { auditLog } from "@/lib/security/audit-log";
import { canAccessRole } from "@/lib/permissions";
import { publishNotifications } from "@/lib/notifications/service";

export async function createProjectAction(formData: FormData): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");

  const parsed = projectSchema.safeParse({
    titre: formData.get("titre"),
    description: formData.get("description"),
    categorie: formData.get("categorie"),
    lienGithub: formData.get("lien_github") || undefined,
  });

  if (!parsed.success) {
    redirect("/projects/new?error=invalid-input");
  }

  const { titre, description, categorie, lienGithub } = parsed.data;

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("projects").insert({
    createur_id: user.id,
    titre,
    description,
    categorie,
    lien_github: lienGithub || null,
    statut_moderation: "PENDING",
  });

  if (error) {
    redirect("/projects/new?error=database-error");
  }

  await auditLog("PROJECT_CREATED", { titre, categorie });

  redirect("/projects?success=submitted");
}

export async function moderateProjectAction(projectId: string, decision: "APPROVED" | "REJECTED"): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user || !canAccessRole(user.role, "MODERATOR")) redirect("/dashboard?error=forbidden");
  const supabase = await createSupabaseServerClient();
  const { data: project, error: fetchError } = await supabase
    .from("projects")
    .select("createur_id, titre")
    .eq("id", projectId)
    .eq("statut_moderation", "PENDING")
    .maybeSingle();
  if (fetchError || !project) redirect("/admin/moderation?error=project-not-found");
  const { data: moderatedProject, error } = await supabase
    .from("projects")
    .update({ statut_moderation: decision })
    .eq("id", projectId)
    .eq("statut_moderation", "PENDING")
    .select("id")
    .maybeSingle();
  if (error) redirect("/admin/moderation?error=moderation-failed");
  if (!moderatedProject) redirect("/admin/moderation?error=project-not-found");
  if (decision === "APPROVED") {
    try {
      await publishNotifications([{
        userId: project.createur_id,
        type: "PROJECT_APPROVED",
        title: `Projet approuvé : ${project.titre.slice(0, 160)}`,
        body: "Votre projet est maintenant visible dans ClassHub.",
        href: "/projects",
      }]);
    } catch (notificationError) {
      console.error("Could not notify the project author about approval.", notificationError);
    }
  }
  await auditLog("PROJECT_MODERATED", { project_id: projectId, decision });
  redirect("/admin/moderation?success=project-reviewed");
}
