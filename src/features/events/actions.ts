"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { eventSchema } from "@/lib/validations";
import { auditLog } from "@/lib/security/audit-log";
import { canAccessRole } from "@/lib/permissions";

export async function createEventAction(formData: FormData): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");
  if (!canAccessRole(user.role, "TEACHER")) redirect("/events?error=forbidden");

  const rawStart = formData.get("date_debut");
  const rawEnd = formData.get("date_fin");
  const startDate = typeof rawStart === "string" ? new Date(rawStart) : new Date(Number.NaN);
  const endDate = typeof rawEnd === "string" && rawEnd ? new Date(rawEnd) : undefined;
  if (!Number.isFinite(startDate.getTime()) || (endDate && !Number.isFinite(endDate.getTime()))) redirect("/events/new?error=invalid-input");
  const dateDebutIso = startDate.toISOString();
  const dateFinIso = endDate?.toISOString();
  const parsed = eventSchema.safeParse({
    titre: formData.get("titre"),
    description: formData.get("description"),
    dateDebut: dateDebutIso,
    dateFin: dateFinIso,
    lieu: formData.get("lieu") || undefined,
    categorie: formData.get("categorie"),
    inscriptionRequise: formData.get("inscription_requise") === "on",
  });

  if (!parsed.success) {
    redirect("/events/new?error=invalid-input");
  }

  const { titre, description, dateDebut: parsedStart, dateFin: parsedEnd, lieu, categorie, inscriptionRequise } = parsed.data;
  if (parsedEnd && new Date(parsedEnd) <= new Date(parsedStart)) redirect("/events/new?error=invalid-dates");

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.from("events").insert({
    createur_id: user.id,
    titre,
    description,
    date_debut: parsedStart,
    date_fin: parsedEnd || null,
    lieu: lieu || null,
    categorie,
    inscription_requise: inscriptionRequise,
  });

  if (error) {
    redirect("/events/new?error=database-error");
  }

  await auditLog("EVENT_CREATED", { titre, categorie });

  redirect("/events?success=created");
}
