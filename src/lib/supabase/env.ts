export interface SupabasePublicEnv {
  url: string;
  publishableKey: string;
}

export type SupabaseAdminConfigIssue = "supabase-url" | "supabase-publishable-key" | "service-role-key";

export function getSupabaseSecretKey(): string | null {
  return process.env.SUPABASE_SECRET_KEY?.trim()
    || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    || null;
}

export function getSupabaseAdminConfigIssue(): SupabaseAdminConfigIssue | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim();
  if (!url) return "supabase-url";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost") return "supabase-url";
  } catch {
    return "supabase-url";
  }
  if (!(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.SUPABASE_PUBLISHABLE_KEY?.trim())) return "supabase-publishable-key";
  if (!getSupabaseSecretKey()) return "service-role-key";
  return null;
}

export function getSupabasePublicEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost") {
      return null;
    }
  } catch {
    return null;
  }

  return { url, publishableKey };
}

export function getPublicSiteUrl(): string | null {
  // Vercel exposes the canonical production hostname at runtime. This fallback
  // keeps invitation links working when NEXT_PUBLIC_SITE_URL was not added.
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim()
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}` : "")
    || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL.trim()}` : "");
  if (!value) return null;

  try {
    const url = new URL(value);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}
