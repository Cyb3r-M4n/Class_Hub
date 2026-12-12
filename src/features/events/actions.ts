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

export async function registerForEventAction(eventId: string): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) redirect("/events?error=invalid-input");

  const supabase = await createSupabaseServerClient();
  const { data: event } = await supabase
    .from("events")
    .select("id, inscription_requise, date_debut")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) redirect("/events?error=not-found");
  if (!event.inscription_requise) redirect("/events?error=registration-not-required");
  if (new Date(event.date_debut).getTime() <= Date.now()) redirect("/events?error=event-passed");

  const { error } = await supabase.from("event_registrations").insert({
    event_id: eventId,
    user_id: user.id,
  });
  if (error) redirect("/events?error=registration-failed");

  await auditLog("EVENT_REGISTERED", { event_id: eventId });
  redirect("/events?success=registered");
}

export async function cancelEventRegistrationAction(eventId: string): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) redirect("/events?error=invalid-input");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("event_registrations")
    .delete()
    .eq("event_id", eventId)
    .eq("user_id", user.id);
  if (error) redirect("/events?error=cancellation-failed");

  await auditLog("EVENT_REGISTRATION_CANCELLED", { event_id: eventId });
  redirect("/events?success=registration-cancelled");
}
