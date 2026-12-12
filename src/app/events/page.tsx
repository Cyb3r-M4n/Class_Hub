import Link from "next/link";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canAccessRole } from "@/lib/permissions";
import { WorkspaceHeader } from "@/components/workspace-header";
import { registerForEventAction, cancelEventRegistrationAction } from "@/features/events/actions";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const user = await requireClassHubUser();
  const supabase = await createSupabaseServerClient();
  const { data: events } = await supabase.from("events").select("id, titre, description, date_debut, date_fin, lieu, categorie, inscription_requise").gte("date_debut", new Date().toISOString()).order("date_debut", { ascending: true }).limit(50);
  const eventIds = (events ?? []).map((event) => event.id);
  const { data: registrations } = eventIds.length
    ? await supabase.from("event_registrations").select("event_id").eq("user_id", user.id).in("event_id", eventIds)
    : { data: [] };
  const registeredEventIds = new Set((registrations ?? []).map((registration) => registration.event_id));
  const canCreate = canAccessRole(user.role, "TEACHER");
  return <main className="workspace-page"><WorkspaceHeader user={user} active="/events" /><header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8"><div><Link href="/dashboard" className="text-sm text-[#718198] hover:text-blue-700">← Retour au tableau de bord</Link><h1 className="mt-2 text-3xl font-bold tracking-tight">Événements</h1></div>{canCreate && <Link href="/events/new" className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white">Créer un événement</Link>}</header>
    <section className="mx-auto max-w-4xl"><div className="space-y-4">{(events ?? []).length ? events!.map((event) => <article key={event.id} className="rounded-xl border border-[#e1e8f0] bg-white p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><span className="text-xs font-semibold uppercase tracking-wide text-blue-700">{event.categorie}</span><h2 className="mt-1 text-lg font-bold">{event.titre}</h2></div><time className="rounded-lg bg-[#f6f8fb] px-3 py-2 text-sm font-medium">{new Date(event.date_debut).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}</time></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#5e7189]">{event.description}</p><p className="mt-3 text-sm text-[#718198]">{event.lieu || "Lieu à préciser"}{event.inscription_requise ? " · Inscription requise" : ""}</p>{event.inscription_requise && (registeredEventIds.has(event.id) ? <form action={cancelEventRegistrationAction.bind(null, event.id)} className="mt-4"><button type="submit" className="rounded-lg border border-[#d7e1ed] px-3 py-2 text-sm font-semibold text-[#5e7189]">Annuler mon inscription</button></form> : <form action={registerForEventAction.bind(null, event.id)} className="mt-4"><button type="submit" className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">S&apos;inscrire</button></form>)}</article>) : <p className="rounded-xl border border-[#e1e8f0] bg-white p-8 text-center text-sm text-[#718198]">Aucun événement à venir.</p>}</div></section></main>;
}
