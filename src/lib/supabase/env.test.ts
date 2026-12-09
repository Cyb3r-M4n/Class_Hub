import { afterEach, describe, expect, it } from "vitest";
import { getPublicSiteUrl, getSupabaseAdminConfigIssue } from "@/lib/supabase/env";

const keys = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_SITE_URL", "VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_URL"] as const;
const original = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

function clearEnv() {
  for (const key of keys) delete process.env[key];
}

afterEach(() => {
  clearEnv();
  for (const key of keys) {
    const value = original[key];
    if (value !== undefined) process.env[key] = value;
  }
});

describe("Supabase server environment", () => {
  it("identifies which server setting is missing without exposing a secret", () => {
    clearEnv();
    expect(getSupabaseAdminConfigIssue()).toBe("supabase-url");
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    expect(getSupabaseAdminConfigIssue()).toBe("supabase-publishable-key");
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "public-test-key";
    expect(getSupabaseAdminConfigIssue()).toBe("service-role-key");
    process.env.SUPABASE_SECRET_KEY = "secret-test-key";
    expect(getSupabaseAdminConfigIssue()).toBeNull();
    delete process.env.SUPABASE_SECRET_KEY;
    process.env.SUPABASE_SERVICE_ROLE_KEY = "legacy-server-test-key";
    expect(getSupabaseAdminConfigIssue()).toBeNull();
  });

  it("accepts the variable names provided by the Supabase Vercel integration", () => {
    clearEnv();
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_PUBLISHABLE_KEY = "public-test-key";
    process.env.SUPABASE_SECRET_KEY = "secret-test-key";
    expect(getSupabaseAdminConfigIssue()).toBeNull();
  });

  it("prefers the canonical public URL and supports Vercel host fallbacks", () => {
    clearEnv();
    process.env.NEXT_PUBLIC_SITE_URL = "https://classhub.example/path";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "classhub.vercel.app";
    expect(getPublicSiteUrl()).toBe("https://classhub.example");
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(getPublicSiteUrl()).toBe("https://classhub.vercel.app");
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    process.env.VERCEL_URL = "classhub-preview.vercel.app";
    expect(getPublicSiteUrl()).toBe("https://classhub-preview.vercel.app");
    delete process.env.VERCEL_URL;
    expect(getPublicSiteUrl()).toBeNull();
  });
});
