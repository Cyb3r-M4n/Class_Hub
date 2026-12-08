"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getPublicSiteUrl } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
const signupSchema = z.object({
  email: emailSchema,
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(1).max(80),
  inviteToken: z.string().trim().toLowerCase().regex(/^[a-f0-9]{64}$/),
});

function value(formData: FormData, name: string): string {
  const item = formData.get(name);
  return typeof item === "string" ? item : "";
}

export async function signInAction(formData: FormData): Promise<never> {
  const parsed = loginSchema.safeParse({
    email: value(formData, "email"),
    password: value(formData, "password"),
  });
  if (!parsed.success) redirect("/connexion?error=invalid-input");

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect("/connexion?error=configuration");
  }

  let signInError: Error | null = null;
  try {
    ({ error: signInError } = await supabase.auth.signInWithPassword(parsed.data));
  } catch {
    redirect("/connexion?error=service");
  }
  if (signInError) redirect("/connexion?error=credentials");

  let claims: Awaited<ReturnType<typeof supabase.auth.getClaims>>["data"];
  try {
    const result = await supabase.auth.getClaims();
    claims = result.error ? null : result.data;
  } catch {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/connexion?error=service");
  }
  const userId = claims?.claims?.sub;
  if (typeof userId !== "string") {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/connexion?error=unauthorized");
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
    redirect("/connexion?error=service");
  }
  const { data: profile, error: profileError } = profileResult;
  const { data: role, error: roleError } = roleResult;
  if (profileError || roleError) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/connexion?error=configuration");
  }
  if (!profile || profile.status !== "ACTIVE" || !role) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/connexion?error=unauthorized");
  }

  redirect("/dashboard");
}

export async function signUpAction(_previousState: { error?: string; sent?: boolean } | null, formData: FormData) {
  const parsed = signupSchema.safeParse({
    email: value(formData, "email"),
    password: value(formData, "password"),
    displayName: value(formData, "display_name"),
    inviteToken: value(formData, "invite_token"),
  });
  if (!parsed.success) return { error: "invalid-input" };

  const siteUrl = getPublicSiteUrl();
  if (!siteUrl) return { error: "configuration" };

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return { error: "configuration" };
  }

  let signupResult;
  try {
    signupResult = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          display_name: parsed.data.displayName,
          registration_token: parsed.data.inviteToken,
        },
        emailRedirectTo: new URL("/auth/callback?next=%2Fdashboard", siteUrl).toString(),
      },
    });
  } catch {
    return { error: "service" };
  }

  // Do not reveal whether an email exists or whether an invite token matched.
  if (signupResult.error) return { error: "invite" };
  if (signupResult.data.session) redirect("/dashboard");
  return { sent: true };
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
