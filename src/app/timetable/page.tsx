import Image from "next/image";
import { CalendarDays, ExternalLink } from "lucide-react";
import { WorkspaceHeader } from "@/components/workspace-header";
import { TimetableUploadForm } from "@/features/timetable/timetable-upload-form";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { canAccessRole } from "@/lib/permissions";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function TimetablePage() {
  const user = await requireClassHubUser();
  const supabase = await createSupabaseServerClient();
  const { data: timetable, error } = await supabase
    .from("timetable")
    .select("image_path, updated_at")
    .eq("id", 1)
    .maybeSingle();

  if (error) throw new Error(`Impossible de charger l’emploi du temps : ${error.message}`);

  let imageUrl: string | null = null;
  if (timetable) {
    const admin = createSupabaseAdminClient();
    const { data, error: signedUrlError } = await admin.storage
      .from("timetables")
      .createSignedUrl(timetable.image_path, 60 * 60 * 24);
    if (signedUrlError) throw new Error(`Impossible de préparer l’image de l’emploi du temps : ${signedUrlError.message}`);
    imageUrl = data.signedUrl;
  }

  const currentTimetable = timetable && imageUrl ? { ...timetable, imageUrl } : null;
  const canManage = canAccessRole(user.role, "DELEGATE");

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/timetable" />
      <section className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <header className="rounded-2xl border border-[#e4e6dc] bg-white/90 p-5 shadow-sm sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#edf4e9] text-[#20543f]">
              <CalendarDays size={23} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold uppercase tracking-[.12em] text-[#98742f]">Organisation de la semaine</p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#153d2e] sm:text-3xl">Emploi du temps</h1>
              <p className="mt-2 text-sm leading-6 text-[#536175]">
                Consulte la dernière version publiée. L’image est présentée en paysage et peut être agrandie pour lire les détails.
              </p>
            </div>
          </div>
        </header>

        {currentTimetable ? (
          <section aria-label="Emploi du temps actuel" className="overflow-hidden rounded-2xl border border-[#e4e6dc] bg-white p-3 shadow-sm sm:p-5">
            <div className="relative w-full overflow-hidden rounded-xl bg-[#f3f4f1]" style={{ aspectRatio: "297 / 210" }}>
              <Image
                src={currentTimetable.imageUrl}
                alt="Emploi du temps de la promotion, format A4 paysage"
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 1024px"
                className="object-contain"
                priority
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
              <p className="text-xs text-[#536175]">
                Mis à jour le {new Date(currentTimetable.updated_at).toLocaleDateString("fr-FR", { dateStyle: "long" })}
              </p>
              <a
                href={currentTimetable.imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#20543f] hover:bg-[#edf4e9]"
              >
                <ExternalLink size={16} aria-hidden="true" />
                Ouvrir pour zoomer
              </a>
            </div>
          </section>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#cbd5ca] bg-white/80 px-5 py-12 text-center">
            <CalendarDays size={28} className="mx-auto text-[#98742f]" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-[#153d2e]">Aucun emploi du temps publié</h2>
            <p className="mt-1 text-sm text-[#536175]">La nouvelle version apparaîtra ici dès qu’elle sera ajoutée.</p>
          </div>
        )}

        {canManage && <TimetableUploadForm />}
      </section>
    </main>
  );
}
