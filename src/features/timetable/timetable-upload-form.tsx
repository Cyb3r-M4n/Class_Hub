"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  cancelTimetableUploadAction,
  finalizeTimetableUploadAction,
  prepareTimetableUploadAction,
} from "@/features/timetable/actions";

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

const errorMessages: Record<string, string> = {
  unauthorized: "Reconnecte-toi puis réessaie.",
  forbidden: "Seuls l’admin, le délégué et les modérateurs peuvent modifier l’emploi du temps.",
  "invalid-image": "Choisis une image JPG ou PNG en A4 paysage de moins de 15 Mo.",
  "upload-unavailable": "Le téléversement est temporairement indisponible. Réessaie plus tard.",
  "database-error": "L’image n’a pas pu être publiée. Réessaie ou contacte l’administrateur.",
};

export function TimetableUploadForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setStatus("");

    const form = event.currentTarget;
    const file = new FormData(form).get("image");
    if (!(file instanceof File) || !file.size) {
      setError("Choisis une image de l’emploi du temps.");
      setBusy(false);
      return;
    }
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > MAX_IMAGE_BYTES) {
      setError(errorMessages["invalid-image"]);
      setBusy(false);
      return;
    }

    let upload: { path: string; token: string } | undefined;
    try {
      const prepared = await prepareTimetableUploadAction({ type: file.type, size: file.size });
      if ("error" in prepared) throw new Error(prepared.error);
      upload = prepared;

      const supabase = createSupabaseBrowserClient();
      const { error: uploadError } = await supabase.storage
        .from("timetables")
        .uploadToSignedUrl(prepared.path, prepared.token, file, {
          contentType: file.type,
          cacheControl: "3600",
        });
      if (uploadError) throw new Error("upload-unavailable");
    } catch (cause) {
      if (upload) await cancelTimetableUploadAction(upload.path);
      const code = cause instanceof Error ? cause.message : "upload-unavailable";
      setError(errorMessages[code] ?? errorMessages["upload-unavailable"]);
      setBusy(false);
      return;
    }

    if (!upload) {
      setError(errorMessages["upload-unavailable"]);
      setBusy(false);
      return;
    }

    let result: Awaited<ReturnType<typeof finalizeTimetableUploadAction>>;
    try {
      result = await finalizeTimetableUploadAction(upload.path);
    } catch {
      setError("Une erreur est survenue pendant la publication. Actualise la page avant de réessayer.");
      setBusy(false);
      return;
    }
    if ("error" in result) {
      await cancelTimetableUploadAction(upload.path);
      setError(errorMessages[result.error]);
      setBusy(false);
      return;
    }

    setStatus(result.cleanupWarning
      ? "L’emploi du temps a été mis à jour. Le nettoyage de l’ancienne image reste à terminer."
      : "L’emploi du temps a été mis à jour.");
    form.reset();
    router.refresh();
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-[#e4e6dc] bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-[#153d2e]">Mettre à jour l’emploi du temps</h2>
        <p className="mt-1 text-sm leading-6 text-[#536175]">
          Remplace l’image affichée pour tout le monde. Choisis une photo JPG ou PNG au format A4 paysage, jusqu’à 15 Mo.
        </p>
      </div>
      <label htmlFor="timetable-image" className="block text-sm font-semibold text-[#334359]">Photo de l’emploi du temps</label>
      <input
        id="timetable-image"
        name="image"
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        required
        disabled={busy}
        className="block w-full rounded-xl border border-[#dce2e6] bg-white px-3 py-3 text-sm text-[#334359] file:mr-4 file:rounded-lg file:border-0 file:bg-[#20543f] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
      />
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {status && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{status}</p>}
      <Button type="submit" disabled={busy}>
        {busy ? "Mise à jour en cours…" : "Publier cette semaine"}
      </Button>
    </form>
  );
}
