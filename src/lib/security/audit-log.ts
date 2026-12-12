import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function auditLog(action: string, details: Record<string, unknown>) {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch (error) {
    console.error("[audit] Impossible de créer le client Supabase:", error);
    return false;
  }

  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const actorId = claims?.claims?.sub;
  if (claimsError || typeof actorId !== "string") {
    console.error("[audit] Identité acteur introuvable:", claimsError?.message);
    return false;
  }

  const { error } = await supabase.from("audit_logs").insert({
    actor_id: actorId,
    action,
    details,
  });
  if (error) {
    console.error("[audit] Échec de l’écriture du journal:", error.code, error.message);
    return false;
  }
  return true;
}