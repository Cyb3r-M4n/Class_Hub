import Link from "next/link";
import { requireClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DocumentUploadForm } from "@/features/courses/document-upload-form";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function UploadPage() {
  const user = await requireClassHubUser();
  const supabase = await createSupabaseServerClient();
  const { data: subjects } = await supabase.from("subjects").select("id, nom, code").order("nom");

  return <main className="workspace-page"><WorkspaceHeader user={user} active="/courses" />
    <header className="mx-auto mb-8 flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6"><div><Link href="/courses" className="text-sm text-[#718198] hover:text-blue-700">← Retour à la bibliothèque</Link><h1 className="mt-2 text-3xl font-bold tracking-tight">Nouveau document</h1></div></header>
    <section className="mx-auto max-w-2xl"><DocumentUploadForm subjects={subjects ?? []}/>
      <div className="mt-8 rounded-xl border border-[#e1e8f0] bg-[#f6f8fb] p-6"><h2 className="mb-3 text-sm font-semibold text-[#142b4a]">Règles de nommage</h2><ul className="list-inside list-disc space-y-2 text-sm text-[#718198]"><li>Format : <code className="font-mono">TYPE_MATIERE_NIVEAU_CHAPITRE_DESCRIPTION.zip</code></li><li>Types : COURS, TD, TP, EXAMEN, CORRIGE, SUPPORT, PROJET, RAPPORT</li><li>Matière, niveau, chapitre et description : majuscules et chiffres uniquement</li><li>Taille maximale : 10 Mo</li><li>Les fichiers exécutables et scripts sont interdits.</li></ul></div>
    </section>
  </main>;
}
