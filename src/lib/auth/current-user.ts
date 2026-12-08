import "server-only";

import { redirect } from "next/navigation";
import type { AppRole, ClassHubUser } from "@/types/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canAccessRole } from "@/lib/permissions";

export async function getCurrentClassHubUser(): Promise<ClassHubUser | null> {
  const supabase = await createSupabaseServerClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== "string") return null;

  const [{ data: profile, error: profileError }, { data: role, error: roleError }] = await Promise.all([
    supabase.from("profiles").select("display_name,status").eq("id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
  ]);

  if (profileError || roleError || !profile || profile.status !== "ACTIVE" || !role) return null;

  return {
    id: userId,
    displayName: profile.display_name,
    role: role.role as AppRole,
  };
}

export async function requireClassHubUser(): Promise<ClassHubUser> {
  try {
    const user = await getCurrentClassHubUser();
    if (user) return user;
  } catch {
    redirect("/connexion?error=configuration");
  }
  redirect("/connexion?error=unauthorized");
}

export async function requireRole(requiredRole: AppRole): Promise<ClassHubUser> {
  const user = await requireClassHubUser();
  if (!canAccessRole(user.role, requiredRole)) redirect("/dashboard?error=forbidden");
  return user;
}
