"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { projectSchema } from "@/lib/validations";
import { auditLog } from "@/lib/security/audit-log";
import { canAccessRole } from "@/lib/permissions";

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
  const { error } = await supabase.from("projects").update({ statut_moderation: decision }).eq("id", projectId).eq("statut_moderation", "PENDING");
  if (error) redirect("/admin/moderation?error=moderation-failed");
  await auditLog("PROJECT_MODERATED", { project_id: projectId, decision });
  redirect("/admin/moderation?success=project-reviewed");
}
