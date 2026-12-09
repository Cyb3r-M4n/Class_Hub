"use server";

import { revalidatePath } from "next/cache";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { auditLog } from "@/lib/security/audit-log";
import { createPromotionSchema, createSubjectSchema } from "@/features/courses/subject-admin";

export async function createPromotionAdminAction(
  _previousState: { error?: string; created?: boolean } | null,
  formData: FormData,
) {
  const actor = await getCurrentClassHubUser();
  if (!actor || actor.role !== "ADMIN") return { error: "forbidden" };

  const parsed = createPromotionSchema.safeParse({
    name: formData.get("name"),
    code: formData.get("code"),
    level: formData.get("level"),
  });
  if (!parsed.success) return { error: "invalid-input" };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("promotions").insert({
    nom: parsed.data.name,
    code: parsed.data.code,
    niveau: parsed.data.level,
  });
  if (error) return { error: error.code === "23505" ? "duplicate" : "save-failed" };

  await auditLog("PROMOTION_CREATED", { code: parsed.data.code, niveau: parsed.data.level });
  revalidatePath("/admin/subjects");
  revalidatePath("/courses");
  return { created: true };
}

export async function createSubjectAdminAction(
  _previousState: { error?: string; created?: boolean } | null,
  formData: FormData,
) {
  const actor = await getCurrentClassHubUser();
  if (!actor || actor.role !== "ADMIN") return { error: "forbidden" };

  const parsed = createSubjectSchema.safeParse({
    name: formData.get("name"),
    code: formData.get("code"),
    promotionId: formData.get("promotion_id"),
  });
  if (!parsed.success) return { error: "invalid-input" };

  const supabase = await createSupabaseServerClient();
  const [{ data: promotion, error: promotionError }, { data: existing, error: existingError }] = await Promise.all([
    supabase.from("promotions").select("id").eq("id", parsed.data.promotionId).maybeSingle(),
    supabase.from("subjects").select("id").eq("promotion_id", parsed.data.promotionId).eq("code", parsed.data.code).maybeSingle(),
  ]);
  if (promotionError || existingError) return { error: "service" };
  if (!promotion) return { error: "promotion-not-found" };
  if (existing) return { error: "duplicate" };

  const { error: insertError } = await supabase.from("subjects").insert({
    promotion_id: parsed.data.promotionId,
    nom: parsed.data.name,
    code: parsed.data.code,
  });
  if (insertError) return { error: insertError.code === "23505" ? "duplicate" : "save-failed" };

  await auditLog("SUBJECT_CREATED", { code: parsed.data.code, promotion_id: parsed.data.promotionId });
  revalidatePath("/admin/subjects");
  revalidatePath("/courses");
  revalidatePath("/courses/upload");
  return { created: true };
}
