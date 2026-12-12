"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { documentTypeSchema } from "@/lib/validations";
import { validateZipFileName, ZIP_LIMITS } from "@/lib/security/zip-validation";
import { removeFromQuarantine, removeFromDocuments, moveToDocuments } from "@/lib/storage";
import { auditLog } from "@/lib/security/audit-log";
import { inspectZipArchive } from "@/lib/security/zip-inspection";
import { z } from "zod";
import { canAccessRole } from "@/lib/permissions";
import { publishNotifications } from "@/lib/notifications/service";

const uploadMetadataSchema = z.object({
  subjectId: z.string().uuid(),
  titre: z.string().trim().min(1).max(200),
  typeDocument: documentTypeSchema,
  fichierNom: z.string().min(1).max(255),
  tailleOctets: z.coerce.number().int().positive().max(ZIP_LIMITS.MAX_ARCHIVE_SIZE),
});

function uploadMetadata(formData: FormData) {
  return uploadMetadataSchema.safeParse({
    subjectId: formData.get("subject_id"),
    titre: formData.get("titre"),
    typeDocument: formData.get("type_document"),
    fichierNom: formData.get("fichier_nom"),
    tailleOctets: formData.get("taille_octets"),
  });
}

export async function prepareDocumentUploadAction(formData: FormData): Promise<{ error: string } | { path: string; token: string }> {
  const user = await getCurrentClassHubUser();
  if (!user) return { error: "unauthorized" };
  const parsed = uploadMetadata(formData);
  if (!parsed.success) return { error: "invalid-input" };
  const { subjectId, fichierNom } = parsed.data;
  const nameCheck = validateZipFileName(fichierNom);
  if (!nameCheck.valid) return { error: "invalid-name" };

  const supabase = await createSupabaseServerClient();
  const { data: subject } = await supabase.from("subjects").select("id").eq("id", subjectId).maybeSingle();
  if (!subject) return { error: "invalid-subject" };

  const path = `${user.id}/${crypto.randomUUID()}/${fichierNom}`;
  try {
    const { data, error } = await supabase.storage.from("quarantine").createSignedUploadUrl(path, { upsert: false });
    if (error || !data?.token) return { error: "upload-unavailable" };
    return { path, token: data.token };
  } catch {
    return { error: "upload-unavailable" };
  }
}

export async function cancelDocumentUploadAction(path: string): Promise<void> {
  const user = await getCurrentClassHubUser();
  if (!user || !path.startsWith(`${user.id}/`) || path.includes("..")) return;
  try { await removeFromQuarantine(path); } catch { /* An abandoned upload can be cleaned up later. */ }
}

export async function finalizeDocumentUploadAction(formData: FormData): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");
  const parsed = uploadMetadata(formData);
  if (!parsed.success) redirect("/courses?error=invalid-input");
  const { subjectId, titre, typeDocument, fichierNom } = parsed.data;
  const path = formData.get("quarantine_path");
  if (typeof path !== "string" || path.includes("..")) redirect("/courses?error=invalid-upload");
  const [ownerId, uploadId, storedName, ...extra] = path.split("/");
  if (ownerId !== user.id || !/^[0-9a-f-]{36}$/i.test(uploadId ?? "") || storedName !== fichierNom || extra.length) redirect("/courses?error=invalid-upload");
  const nameCheck = validateZipFileName(fichierNom);
  if (!nameCheck.valid) redirect("/courses?error=invalid-name");
  const supabase = await createSupabaseServerClient();
  const { data: subject } = await supabase.from("subjects").select("id").eq("id", subjectId).maybeSingle();
  if (!subject) redirect("/courses?error=invalid-subject");
  let fileSize: number;
  try {
    const { data: file, error: downloadError } = await supabase.storage.from("quarantine").download(path);
    if (downloadError || !file || file.size <= 0 || file.size > ZIP_LIMITS.MAX_ARCHIVE_SIZE) throw new Error("Invalid upload size");
    inspectZipArchive(new Uint8Array(await file.arrayBuffer()));
    fileSize = file.size;
  } catch {
    try { await removeFromQuarantine(path); } catch { /* Keep rejected data inaccessible if cleanup fails. */ }
    redirect("/courses?error=invalid-zip");
  }
  const { error: dbError } = await supabase.from("documents").insert({
    subject_id: subjectId,
    uploader_id: user.id,
    titre,
    type_document: typeDocument,
    fichier_nom: fichierNom,
    fichier_url: path,
    taille_octets: fileSize,
    statut_validation: "PENDING",
  });
  if (dbError) {
    try { await removeFromQuarantine(path); } catch { /* Keep rejected data inaccessible if cleanup fails. */ }
    redirect("/courses?error=database-error");
  }
  await auditLog("DOCUMENT_UPLOADED", { document_titre: titre, type: typeDocument, taille: fileSize });
  redirect("/courses?success=uploaded");
}

export async function moderateDocumentAction(documentId: string, decision: "VALIDATED" | "REJECTED"): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");
  if (!canAccessRole(user.role, "MODERATOR")) redirect("/dashboard?error=forbidden");

  const supabase = await createSupabaseServerClient();
  const { data: document, error } = await supabase
    .from("documents").select("fichier_url, statut_validation, fichier_nom, uploader_id, titre").eq("id", documentId).maybeSingle();
  if (error || !document) redirect("/admin/documents?error=not-found");
  if (document.statut_validation !== "PENDING") redirect("/admin/documents?error=already-reviewed");

  if (decision === "VALIDATED") {
    const destination = `${document.uploader_id}/${crypto.randomUUID()}/${document.fichier_nom}`;
    try {
      await moveToDocuments(document.fichier_url, destination);
    } catch {
      redirect("/admin/documents?error=storage-failed");
    }
    const { error: updateError } = await supabase.from("documents").update({
      fichier_url: destination,
      statut_validation: "VALIDATED",
    }).eq("id", documentId);
    if (updateError) redirect("/admin/documents?error=database-error");
  } else {
    try { await removeFromQuarantine(document.fichier_url); } catch { /* La ligne est quand même marquée rejetée. */ }
    const { error: updateError } = await supabase.from("documents").update({ statut_validation: "REJECTED" }).eq("id", documentId);
    if (updateError) redirect("/admin/documents?error=database-error");
  }

  try {
    await publishNotifications([{
      userId: document.uploader_id,
      type: "DOCUMENT",
      title: decision === "VALIDATED"
        ? `Document validé : ${document.titre.slice(0, 165)}`
        : `Document refusé : ${document.titre.slice(0, 165)}`,
      body: decision === "VALIDATED"
        ? "Votre document est maintenant disponible dans la bibliothèque."
        : "Votre document n’a pas été accepté. Consultez les consignes puis réessayez.",
      href: "/courses",
    }]);
  } catch (notificationError) {
    console.error("Could not notify the document uploader about moderation.", notificationError);
  }

  await auditLog("DOCUMENT_MODERATED", { document_id: documentId, decision });
  redirect("/admin/documents?success=reviewed");
}

export async function deleteDocumentAction(documentId: string): Promise<never> {
  const user = await getCurrentClassHubUser();
  if (!user) redirect("/connexion?error=unauthorized");

  const supabase = await createSupabaseServerClient();

  const { data: document, error: fetchError } = await supabase
    .from("documents")
    .select("uploader_id, fichier_url, statut_validation")
    .eq("id", documentId)
    .maybeSingle();

  if (fetchError || !document) {
    redirect("/courses?error=not-found");
  }

  if (document.uploader_id !== user.id && user.role !== "ADMIN") {
    redirect("/courses?error=forbidden");
  }

  try {
    if (document.statut_validation === "PENDING") await removeFromQuarantine(document.fichier_url);
    else if (document.statut_validation === "VALIDATED") await removeFromDocuments(document.fichier_url);
  } catch {
    redirect("/courses?error=storage-delete-failed");
  }

  const { error: deleteError } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId);

  if (deleteError) {
    redirect("/courses?error=delete-failed");
  }

  await auditLog("DOCUMENT_DELETED", { document_id: documentId });

  redirect("/courses?success=deleted");
}
