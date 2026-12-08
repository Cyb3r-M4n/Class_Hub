import { createSupabaseServerClient } from "@/lib/supabase/server";

const BUCKET_DOCUMENTS = "documents";
const BUCKET_QUARANTINE = "quarantine";
const BUCKET_IMAGES = "images";

export interface StorageFile {
  id: string;
  name: string;
  path: string;
  bucket: string;
  size: number;
  created_at: string;
}

export async function getDocumentBucket() {
  const supabase = await createSupabaseServerClient();
  return supabase.storage.from(BUCKET_DOCUMENTS);
}

export async function getQuarantineBucket() {
  const supabase = await createSupabaseServerClient();
  return supabase.storage.from(BUCKET_QUARANTINE);
}

export async function getImageBucket() {
  const supabase = await createSupabaseServerClient();
  return supabase.storage.from(BUCKET_IMAGES);
}

export async function generateSignedUrl(bucket: string, path: string, expiresIn: number = 3600) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  if (error) throw error;
  return data.signedUrl;
}

export async function uploadToQuarantine(file: File, path: string) {
  const bucket = await getQuarantineBucket();
  const { data, error } = await bucket.upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  return data;
}

export async function removeFromQuarantine(path: string) {
  const bucket = await getQuarantineBucket();
  const { error } = await bucket.remove([path]);
  if (error) throw error;
}

export async function removeFromDocuments(path: string) {
  const bucket = await getDocumentBucket();
  const { error } = await bucket.remove([path]);
  if (error) throw error;
}

export async function moveToDocuments(sourcePath: string, destinationPath: string) {
  const quarantine = await getQuarantineBucket();
  const documents = await getDocumentBucket();

  // Télécharger depuis quarantine
  const { data: fileData, error: downloadError } = await quarantine.download(sourcePath);
  if (downloadError) throw downloadError;

  // Uploader vers documents
  const { data: uploadData, error: uploadError } = await documents.upload(destinationPath, fileData as Blob, {
    cacheControl: "3600",
    upsert: false,
  });
  if (uploadError) throw uploadError;

  // Supprimer de quarantine
  await quarantine.remove([sourcePath]);

  return uploadData;
}

export const STORAGE_BUCKETS = {
  DOCUMENTS: BUCKET_DOCUMENTS,
  QUARANTINE: BUCKET_QUARANTINE,
  IMAGES: BUCKET_IMAGES,
} as const;
