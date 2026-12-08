"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { auditLog } from "@/lib/security/audit-log";

const roles = ["STUDENT", "DELEGATE", "MODERATOR", "TEACHER", "ADMIN"] as const;
export async function updateUserAdminAction(userId: string, formData: FormData): Promise<never> {
  const actor = await getCurrentClassHubUser();
  if (!actor || actor.role !== "ADMIN") redirect("/dashboard?error=forbidden");
  if (!/^[0-9a-f-]{36}$/i.test(userId)) redirect("/admin/users?error=invalid-user");
  const roleResult = z.enum(roles).safeParse(formData.get("role"));
  const statusResult = z.enum(["ACTIVE", "SUSPENDED"]).safeParse(formData.get("status"));
  if (!roleResult.success || !statusResult.success) redirect(`/admin/users/${userId}?error=invalid-input`);
  if (userId === actor.id && (roleResult.data !== "ADMIN" || statusResult.data !== "ACTIVE")) redirect(`/admin/users/${userId}?error=self-lockout`);
  const supabase = await createSupabaseServerClient();
  const [{ data: target }, { data: currentRole }] = await Promise.all([
    supabase.from("profiles").select("id").eq("id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
  ]);
  if (!target || !currentRole) redirect("/admin/users?error=not-found");
  if (currentRole.role === "ADMIN" && (roleResult.data !== "ADMIN" || statusResult.data !== "ACTIVE")) {
    const { data: admins } = await supabase.from("user_roles").select("user_id").eq("role", "ADMIN");
    const adminIds = (admins ?? []).map((item) => item.user_id);
    const { data: activeProfiles } = adminIds.length
      ? await supabase.from("profiles").select("id").in("id", adminIds).eq("status", "ACTIVE")
      : { data: [] };
    if ((activeProfiles ?? []).length <= 1) redirect(`/admin/users/${userId}?error=last-admin`);
  }
  const { error: roleError } = await supabase.from("user_roles").update({ role: roleResult.data }).eq("user_id", userId);
  if (roleError) redirect(`/admin/users/${userId}?error=role-update-failed`);
  const { error: profileError } = await supabase.from("profiles").update({ status: statusResult.data }).eq("id", userId);
  if (profileError) redirect(`/admin/users/${userId}?error=status-update-failed`);
  await auditLog("USER_ACCESS_UPDATED", { target_user_id: userId, role: roleResult.data, status: statusResult.data });
  redirect(`/admin/users/${userId}?success=updated`);
}
