"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getPublicSiteUrl } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
const otpRequestSchema = z.object({ email: emailSchema });
const signupSchema = z.object({
  email: emailSchema,
  displayName: z.string().trim().min(1).max(80),
  inviteToken: z.string().trim().toLowerCase().regex(/^[a-f0-9]{64}$/),
});
const otpVerifySchema = z.object({ email: emailSchema, token: z.string().trim().regex(/^\d{6,8}$/) });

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

export async function requestSignInOtpAction(_previousState: { error?: string; sent?: boolean; email?: string } | null, formData: FormData) {
  const parsed = otpRequestSchema.safeParse({ email: value(formData, "email") });
  if (!parsed.success) return { error: "invalid-input" };

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return { error: "configuration" };
  }

  try {
    const { error } = await supabase.auth.signInWithOtp({ email: parsed.data.email, options: { shouldCreateUser: false } });
    if (error) return { error: "otp-request" };
  } catch {
    return { error: "service" };
  }
  return { sent: true, email: parsed.data.email };
}

export async function verifySignInOtpAction(formData: FormData): Promise<never> {
  const parsed = otpVerifySchema.safeParse({ email: value(formData, "email"), token: value(formData, "token") });
  if (!parsed.success) redirect("/connexion?error=invalid-input");
  let supabase;
  try { supabase = await createSupabaseServerClient(); } catch { redirect("/connexion?error=configuration"); }
  try {
    const { error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.token, type: "email" });
    if (error) redirect("/connexion?error=otp-invalid");
  } catch {
    redirect("/connexion?error=otp-invalid");
  }
  if (!(await validateAuthenticatedUser(supabase))) redirect("/connexion?error=unauthorized");
  redirect("/dashboard");
}

export async function signUpAction(_previousState: { error?: string; sent?: boolean; email?: string; displayName?: string } | null, formData: FormData): Promise<{ error?: string; sent?: boolean; email?: string; displayName?: string }> {
  const parsed = signupSchema.safeParse({
    email: value(formData, "email"),
    displayName: value(formData, "display_name"),
    inviteToken: value(formData, "invite_token"),
  });
  if (!parsed.success) return { error: "invalid-input" };

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return { error: "configuration" };
  }

  try {
    const { error } = await supabase.auth.signInWithOtp({
      email: parsed.data.email,
      options: {
        shouldCreateUser: true,
        data: {
          display_name: parsed.data.displayName,
          registration_token: parsed.data.inviteToken,
        },
      },
    });
    if (error) return { error: "invite" };
  } catch {
    return { error: "service" };
  }
  return { sent: true, email: parsed.data.email, displayName: parsed.data.displayName };
}

export async function verifySignUpOtpAction(formData: FormData): Promise<never> {
  const parsed = otpVerifySchema.safeParse({ email: value(formData, "email"), token: value(formData, "token") });
  if (!parsed.success) redirect("/inscription?error=otp-invalid");
  let supabase;
  try { supabase = await createSupabaseServerClient(); } catch { redirect("/inscription?error=configuration"); }
  try {
    const { error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.token, type: "email" });
    if (error) redirect("/inscription?error=otp-invalid");
  } catch {
    redirect("/inscription?error=otp-invalid");
  }
  if (!(await validateAuthenticatedUser(supabase))) redirect("/connexion?error=unauthorized");
  redirect("/dashboard");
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
