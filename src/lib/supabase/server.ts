import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabasePublicEnv, getSupabaseSecretKey } from "@/lib/supabase/env";

export async function createSupabaseServerClient() {
  const env = getSupabasePublicEnv();
  if (!env) throw new Error("Supabase environment is missing or invalid.");

  const cookieStore = await cookies();

  return createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot mutate cookies; src/proxy.ts refreshes them.
        }
      },
    },
  });
}

export function createSupabaseAdminClient() {
  const env = getSupabasePublicEnv();
  const secretKey = getSupabaseSecretKey();
  if (!env || !secretKey) throw new Error("Supabase admin configuration is missing.");

  return createClient(env.url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}
