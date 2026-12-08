import Link from "next/link";
import { requireRole } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { moderateDocumentAction } from "@/features/courses/actions";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function AdminDocumentsPage() {
  const user = await requireRole("MODERATOR");

  const supabase = await createSupabaseServerClient();
  const { data: documents } = await supabase
    .from("documents")
    .select("*, subjects(nom)")
    .order("created_at", { ascending: false });

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/admin/moderation" />
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/admin/moderation" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour à la modération
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Documents</h1>
        </div>
      </header>

      <section className="mx-auto max-w-6xl">
        <div className="rounded-xl border border-[#e1e8f0] bg-white shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#e1e8f0] bg-[#f6f8fb]">
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Titre</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Type</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Statut</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Auteur</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Décision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e8f0]">
              {(documents ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#718198]">
                    Aucun document trouvé.
                  </td>
                </tr>
              ) : (
                (documents ?? []).map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 text-sm font-medium">{d.titre}</td>
                    <td className="px-4 py-3 text-sm">{d.type_document}</td>
                    <td className="px-4 py-3 text-sm">
                      <span
                        className={`px-2 py-0.5 rounded text-xs ${
                          d.statut_validation === "VALIDATED"
                            ? "bg-emerald-100 text-emerald-700"
                            : d.statut_validation === "PENDING"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {d.statut_validation}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">Membre</td>
                    <td className="px-4 py-3 text-sm">
                      {d.statut_validation === "PENDING" ? (
                        <div className="flex gap-2">
                          <form action={moderateDocumentAction.bind(null, d.id, "VALIDATED")}><button className="text-emerald-700 hover:underline">Valider</button></form>
                          <form action={moderateDocumentAction.bind(null, d.id, "REJECTED")}><button className="text-red-700 hover:underline">Rejeter</button></form>
                        </div>
                      ) : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
