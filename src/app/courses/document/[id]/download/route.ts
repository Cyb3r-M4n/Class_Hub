import { NextResponse } from "next/server";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { generateSignedUrl } from "@/lib/storage";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentClassHubUser();
  if (!user) return NextResponse.redirect(new URL("/connexion?error=unauthorized", request.url));

  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Document introuvable." }, { status: 404 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: document } = await supabase.from("documents")
    .select("fichier_url, statut_validation").eq("id", id).maybeSingle();
  if (!document || document.statut_validation !== "VALIDATED") {
    return NextResponse.json({ error: "Document introuvable." }, { status: 404 });
  }

  try {
    const url = await generateSignedUrl("documents", document.fichier_url, 60);
    return NextResponse.redirect(url);
  } catch {
    return NextResponse.json({ error: "Téléchargement temporairement indisponible." }, { status: 503 });
  }
}
