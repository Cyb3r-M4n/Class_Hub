import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function auditLog(action: string, details: Record<string, unknown>) {
  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  const actorId = claims?.claims?.sub;

  await supabase.from("audit_logs").insert({
    actor_id: actorId,
    action,
    details,
  });
}