import Link from "next/link";
import { requireRole } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  const user = await requireRole("ADMIN");

  const supabase = await createSupabaseServerClient();
  const { data: announcements } = await supabase
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/admin" />
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/admin" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour à l&apos;administration
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Annonces</h1>
        </div>
      </header>

      <section className="mx-auto max-w-6xl">
        <div className="rounded-xl border border-[#e1e8f0] bg-white shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#e1e8f0] bg-[#f6f8fb]">
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Titre</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Catégorie</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Auteur</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e8f0]">
              {(announcements ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-[#718198]">
                    Aucune annonce trouvée.
                  </td>
                </tr>
              ) : (
                (announcements ?? []).map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 text-sm font-medium">{a.titre}</td>
                    <td className="px-4 py-3 text-sm">{a.categorie}</td>
                    <td className="px-4 py-3 text-sm">Membre</td>
                    <td className="px-4 py-3 text-sm text-[#718198]">
                      {new Date(a.created_at).toLocaleDateString("fr-FR")}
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
