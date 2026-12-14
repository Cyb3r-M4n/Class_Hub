"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { canAccessRole } from "@/lib/permissions";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { auditLog } from "@/lib/security/audit-log";
import { validateTimetableImage } from "@/features/timetable/image-validation";

const TIMETABLE_BUCKET = "timetables";
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const uploadMetadataSchema = z.object({
  type: z.enum(["image/jpeg", "image/png"]),
  size: z.number().int().positive().max(MAX_IMAGE_BYTES),
});

export async function prepareTimetableUploadAction(metadata: unknown): Promise<
  { error: "unauthorized" | "forbidden" | "invalid-image" | "upload-unavailable" } |
  { path: string; token: string }
> {
  const user = await getCurrentClassHubUser();
  if (!user) return { error: "unauthorized" };
  if (!canAccessRole(user.role, "DELEGATE")) return { error: "forbidden" };

  const parsed = uploadMetadataSchema.safeParse(metadata);
  if (!parsed.success) return { error: "invalid-image" };

  const extension = parsed.data.type === "image/png" ? "png" : "jpg";
  const path = `${user.id}/${randomUUID()}.${extension}`;
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.storage.from(TIMETABLE_BUCKET).createSignedUploadUrl(path, { upsert: false });
    if (error || !data?.token) {
      console.error("Could not create a signed timetable upload URL.", error);
      return { error: "upload-unavailable" };
    }
    return { path, token: data.token };
  } catch (error) {
    console.error("Could not prepare timetable image upload.", error);
    return { error: "upload-unavailable" };
  }
}

export async function cancelTimetableUploadAction(path: string): Promise<void> {
  const user = await getCurrentClassHubUser();
  if (!user || !path.startsWith(`${user.id}/`) || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png)$/i.test(path)) return;
  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin.storage.from(TIMETABLE_BUCKET).remove([path]);
    if (error) console.error("Could not remove the abandoned timetable upload.", error);
  } catch (error) {
    console.error("Could not clean up the abandoned timetable upload.", error);
  }
}

export async function finalizeTimetableUploadAction(path: string): Promise<
  { error: "unauthorized" | "forbidden" | "invalid-image" | "database-error" } |
  { success: true; cleanupWarning: boolean }
> {
  const user = await getCurrentClassHubUser();
  if (!user) return { error: "unauthorized" };
  if (!canAccessRole(user.role, "DELEGATE")) return { error: "forbidden" };
  if (!path.startsWith(`${user.id}/`) || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png)$/i.test(path)) {
    return { error: "invalid-image" };
  }

  const admin = createSupabaseAdminClient();
  const bucket = admin.storage.from(TIMETABLE_BUCKET);
  const { data: file, error: downloadError } = await bucket.download(path);
  if (downloadError || !file || file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    if (downloadError) console.error("Could not verify the uploaded timetable image.", downloadError);
    const { error: cleanupError } = await bucket.remove([path]);
    if (cleanupError) console.error("Could not remove the invalid timetable image.", cleanupError);
    return { error: "invalid-image" };
  }

  const image = validateTimetableImage(new Uint8Array(await file.arrayBuffer()));
  if (!image || !path.endsWith(`.${image.extension}`)) {
    const { error: cleanupError } = await bucket.remove([path]);
    if (cleanupError) console.error("Could not remove the invalid timetable image.", cleanupError);
    return { error: "invalid-image" };
  }

  const { data: previous, error: readError } = await admin
    .from("timetable")
    .select("image_path")
    .eq("id", 1)
    .maybeSingle();
  if (readError) {
    console.error("Could not read the previous timetable image.", readError);
    const { error: cleanupError } = await bucket.remove([path]);
    if (cleanupError) console.error("Could not remove the unsaved timetable image.", cleanupError);
    return { error: "database-error" };
  }

  const { error: saveError } = await admin.from("timetable").upsert({
    id: 1,
    image_path: path,
    updated_by: user.id,
  });
  if (saveError) {
    console.error("Could not save the new timetable image.", saveError);
    const { error: cleanupError } = await bucket.remove([path]);
    if (cleanupError) console.error("Could not remove the unsaved timetable image.", cleanupError);
    return { error: "database-error" };
  }

  const cleanupResult = previous?.image_path && previous.image_path !== path
    ? await bucket.remove([previous.image_path])
    : { error: null };
  const cleanupWarning = Boolean(cleanupResult.error);
  if (cleanupResult.error) console.error("Could not remove the replaced timetable image.", cleanupResult.error);

  await auditLog("TIMETABLE_UPDATED", { image_path: path });
  revalidatePath("/timetable");
  return { success: true, cleanupWarning };
}
