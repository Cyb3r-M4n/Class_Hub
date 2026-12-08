"use server";

import { createHash, randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { acceptInvitationSchema, buildInvitationUrl, createInvitationSchema } from "@/features/auth/invitations";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { getPublicSiteUrl, getSupabaseAdminConfigIssue } from "@/lib/supabase/env";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
function value(formData: FormData, name: string): string {
  const item = formData.get(name);
  return typeof item === "string" ? item : "";
}

async function validateAuthenticatedUser(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  let claims: Awaited<ReturnType<typeof supabase.auth.getClaims>>["data"];
  try {
    const result = await supabase.auth.getClaims();
    claims = result.error ? null : result.data;
  } catch {
    await supabase.auth.signOut({ scope: "local" });
    return false;
  }
  const userId = claims?.claims?.sub;
  if (typeof userId !== "string") {
    await supabase.auth.signOut({ scope: "local" });
    return false;
  }

  let profileResult;
  let roleResult;
  try {
    [profileResult, roleResult] = await Promise.all([
      supabase.from("profiles").select("status").eq("id", userId).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
    ]);
  } catch {
    await supabase.auth.signOut({ scope: "local" });
    return false;
  }
  if (profileResult.error || roleResult.error || !profileResult.data || profileResult.data.status !== "ACTIVE" || !roleResult.data) {
    await supabase.auth.signOut({ scope: "local" });
    return false;
  }
  return true;
}

export async function signInAction(_previousState: { error?: string } | null, formData: FormData) {
  const parsed = loginSchema.safeParse({ email: value(formData, "email"), password: value(formData, "password") });
  if (!parsed.success) return { error: "invalid-input" };

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return { error: "configuration" };
  }

  try {
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) return { error: error.code === "email_not_confirmed" ? "email-unverified" : "credentials" };
  } catch {
    return { error: "service" };
  }
  if (!(await validateAuthenticatedUser(supabase))) redirect("/connexion?error=unauthorized");
  redirect("/dashboard");
}

export async function acceptInvitationAction(_previousState: { error?: string; created?: boolean; email?: string } | null, formData: FormData) {
  const parsed = acceptInvitationSchema.safeParse({
    email: value(formData, "email"),
    displayName: value(formData, "display_name"),
    password: value(formData, "password"),
    token: value(formData, "invite_token"),
  });
  if (!parsed.success) return { error: "invalid-input" };

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    return { error: getSupabaseAdminConfigIssue() ?? "configuration" };
  }

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  try {
    const { error } = await admin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: {
        display_name: parsed.data.displayName,
        registration_token_hash: tokenHash,
      },
    });
    if (error) return { error: "invitation-invalid" };
  } catch {
    return { error: "service" };
  }
  return { created: true, email: parsed.data.email };
}

export async function createInvitationAdminAction(_previousState: { error?: string; link?: string; email?: string; expiresAt?: string } | null, formData: FormData) {
  const actor = await getCurrentClassHubUser();
  if (!actor || actor.role !== "ADMIN") return { error: "forbidden" };
  const parsed = createInvitationSchema.safeParse({ email: value(formData, "email") });
  if (!parsed.success) return { error: "invalid-input" };
  const siteUrl = getPublicSiteUrl();
  if (!siteUrl) return { error: "site-url" };

  let admin;
  try { admin = createSupabaseAdminClient(); } catch { return { error: getSupabaseAdminConfigIssue() ?? "configuration" }; }

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  try {
    const { error } = await admin.rpc("create_registration_invite", {
      p_email: parsed.data.email,
      p_token_hash: tokenHash,
      p_created_by: actor.id,
      p_expires_at: expiresAt.toISOString(),
    });
    if (error) return { error: error.message.includes("account already exists") ? "account-exists" : "invitation-create" };
  } catch {
    return { error: "service" };
  }
  try {
    return { link: buildInvitationUrl(siteUrl, token), email: parsed.data.email, expiresAt: expiresAt.toISOString() };
  } catch {
    return { error: "site-url" };
  }
}

export async function requestPasswordResetAction(formData: FormData): Promise<never> {
  const parsed = emailSchema.safeParse(value(formData, "email"));
  if (!parsed.success) redirect("/mot-de-passe-oublie?error=invalid-input");

  const siteUrl = getPublicSiteUrl();
  if (!siteUrl) redirect("/mot-de-passe-oublie?error=configuration");

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect("/mot-de-passe-oublie?error=configuration");
  }

  try {
    await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: new URL("/auth/callback?next=%2Fauth%2Freinitialiser-mot-de-passe", siteUrl).toString(),
    });
  } catch {
    // Keep the same response for network failures and unknown email addresses.
  }

  // Same response for known and unknown addresses prevents account enumeration.
  redirect("/mot-de-passe-oublie?sent=1");
}

export async function updatePasswordAction(formData: FormData): Promise<never> {
  const parsed = z.string().min(12).max(128).safeParse(value(formData, "password"));
  if (!parsed.success) redirect("/auth/reinitialiser-mot-de-passe?error=invalid-input");

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect("/auth/reinitialiser-mot-de-passe?error=configuration");
  }

  let claimsResult;
  try {
    claimsResult = await supabase.auth.getClaims();
  } catch {
    redirect("/connexion?error=unauthorized");
  }
  const { data: claims, error: claimsError } = claimsResult;
  if (claimsError || typeof claims?.claims?.sub !== "string") {
    redirect("/connexion?error=unauthorized");
  }

  let updateError: Error | null = null;
  try {
    ({ error: updateError } = await supabase.auth.updateUser({ password: parsed.data }));
  } catch {
    redirect("/auth/reinitialiser-mot-de-passe?error=update");
  }
  if (updateError) redirect("/auth/reinitialiser-mot-de-passe?error=update");
  redirect("/dashboard");
}

export async function signOutAction(): Promise<never> {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect("/connexion?error=configuration");
  }

  let signOutError: Error | null = null;
  try {
    ({ error: signOutError } = await supabase.auth.signOut({ scope: "local" }));
  } catch {
    redirect("/dashboard?error=signout");
  }
  if (signOutError) redirect("/dashboard?error=signout");
  redirect("/connexion?signed-out=1");
}
