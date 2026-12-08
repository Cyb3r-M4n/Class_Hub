"use client";

import { useState, type FormEvent } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cancelDocumentUploadAction, finalizeDocumentUploadAction, prepareDocumentUploadAction } from "@/features/courses/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/label";

export function DocumentUploadForm({ subjects }: { subjects: { id: string; nom: string; code: string }[] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("fichier");
    if (!(file instanceof File) || !file.size) {
      setBusy(false);
      setError("Choisis une archive ZIP.");
      return;
    }

    const metadata = new FormData();
    metadata.set("subject_id", String(data.get("subject_id") ?? ""));
    metadata.set("titre", String(data.get("titre") ?? ""));
    metadata.set("type_document", String(data.get("type_document") ?? ""));
    metadata.set("fichier_nom", file.name);
    metadata.set("taille_octets", String(file.size));

    let uploadPath: string | undefined;
    let prepared: { path: string; token: string };
    try {
      const result = await prepareDocumentUploadAction(metadata);
      if ("error" in result) throw new Error(result.error);
      prepared = result;
      uploadPath = result.path;
      const supabase = createSupabaseBrowserClient();
      const { error: storageError } = await supabase.storage.from("quarantine").uploadToSignedUrl(
        result.path,
        result.token,
        file,
        { contentType: "application/zip", cacheControl: "3600" },
      );
      if (storageError) throw new Error("upload-failed");
    } catch (cause) {
      if (uploadPath) await cancelDocumentUploadAction(uploadPath);
      const message = cause instanceof Error ? cause.message : "upload-failed";
      setError(message === "invalid-name" ? "Le nom du fichier ne suit pas le format demandé." :
        message === "invalid-zip" ? "L’archive ZIP est invalide ou contient un fichier interdit." :
        message === "invalid-input" ? "Vérifie les champs et la limite de 10 Mo." :
        "Le téléversement n’a pas abouti. Réessaie dans un instant.");
      setBusy(false);
      return;
    }

    const finalData = new FormData();
    metadata.forEach((value, key) => finalData.append(key, value));
    finalData.set("quarantine_path", prepared.path);
    await finalizeDocumentUploadAction(finalData);
  }

  return <form onSubmit={submit} className="space-y-6">
    <div className="rounded-xl border border-[#e1e8f0] bg-white p-6 shadow-sm">
      <h2 className="mb-6 text-xl font-bold text-[#142b4a]">Informations du document</h2>
      <div className="space-y-4">
        <div><Label htmlFor="subject_id">Matière</Label><select id="subject_id" name="subject_id" required className="mt-1.5 w-full rounded-lg border border-[#d7e1ed] bg-white px-3.5 py-2.5 text-sm text-[#142b4a]"><option value="">Sélectionner une matière</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.nom} ({subject.code})</option>)}</select></div>
        <div><Label htmlFor="titre">Titre du document</Label><Input id="titre" name="titre" placeholder="Ex: Introduction aux algorithmes" required maxLength={200}/></div>
        <div><Label htmlFor="type_document">Type de document</Label><select id="type_document" name="type_document" required className="mt-1.5 w-full rounded-lg border border-[#d7e1ed] bg-white px-3.5 py-2.5 text-sm text-[#142b4a]"><option value="COURS">Cours</option><option value="TD">Travaux dirigés (TD)</option><option value="TP">Travaux pratiques (TP)</option><option value="EXAMEN">Examen</option><option value="CORRIGE">Corrigé</option><option value="SUPPORT">Support complémentaire</option><option value="PROJET">Projet</option><option value="RAPPORT">Rapport</option></select></div>
        <div className="rounded-lg border border-[#d7e1ed] p-4"><Label htmlFor="fichier">Fichier ZIP</Label><input id="fichier" name="fichier" type="file" accept=".zip,application/zip" required className="mt-1.5 block w-full text-sm text-[#142b4a] file:mr-4 file:rounded-lg file:border-0 file:bg-blue-700 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-blue-800"/><p className="mt-1 text-xs text-[#718198]">ZIP uniquement, 10 Mo maximum. Format : TYPE_MATIERE_NIVEAU_CHAPITRE_DESCRIPTION.zip</p></div>
      </div>
    </div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <div className="flex justify-end"><Button type="submit" disabled={busy}>{busy ? "Téléversement en cours…" : "Téléverser le document"}</Button></div>
  </form>;
}
