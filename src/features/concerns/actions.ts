"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { concernSchema } from "@/lib/validations";
import { auditLog } from "@/lib/security/audit-log";

export async function createConcernAction(formData: FormData): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");

  const parsed = concernSchema.safeParse({
    titre: formData.get("titre"),
    description: formData.get("description"),
  });

  if (!parsed.success) {
    redirect("/concerns/new?error=invalid-input");
  }

  const { titre, description } = parsed.data;

  // Générer une référence de suivi unique (non séquentielle)
  const reference = `CH-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("concerns").insert({
    etudiant_id: user.id,
    titre,
    description,
    reference,
    statut: "NEW",
  });

  if (error) {
    redirect("/concerns/new?error=database-error");
  }

  await auditLog("CONCERN_CREATED", { reference, titre });

  redirect("/concerns?success=created");
}
