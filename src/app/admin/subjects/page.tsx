import Link from "next/link";
import { requireRole } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WorkspaceHeader } from "@/components/workspace-header";
import { CreateSubjectForm } from "@/features/courses/create-subject-form";
import { CreatePromotionForm } from "@/features/courses/create-promotion-form";

export const dynamic = "force-dynamic";

export default async function AdminSubjectsPage() {
  const user = await requireRole("ADMIN");

  const supabase = await createSupabaseServerClient();
  const [subjectsResult, promotionsResult] = await Promise.all([
    supabase.from("subjects").select("id,nom,code,promotion_id,promotions(nom)").order("nom").limit(500),
    supabase.from("promotions").select("id,nom").order("nom").limit(100),
  ]);
  const subjects = subjectsResult.data ?? [];
  const promotions = promotionsResult.data ?? [];

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/admin" />
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/admin" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour à l&apos;administration
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Matières</h1>
        </div>
      </header>

      <section className="mx-auto max-w-6xl">
        <CreatePromotionForm />
        <CreateSubjectForm promotions={promotions} />
        {subjectsResult.error || promotionsResult.error ? (
          <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Les matières ou promotions n’ont pas pu être chargées. Réessaie ou vérifie la connexion à Supabase.</p>
        ) : null}
        <div className="overflow-hidden rounded-2xl border border-[#e1e8f0] bg-white shadow-sm">
          <div className="border-b border-[#e1e8f0] px-5 py-4">
            <h2 className="font-semibold text-[#142b4a]">Matières configurées <span className="ml-1 text-xs font-normal text-[#718198]">{subjects.length}</span></h2>
          </div>
          <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-[#e1e8f0] bg-[#f6f8fb]">
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Nom</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Code</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Promotion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e8f0]">
              {subjects.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-sm text-[#718198]">
                    Aucune matière configurée.
                  </td>
                </tr>
              ) : (
                subjects.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 text-sm font-medium">{s.nom}</td>
                    <td className="px-4 py-3 text-sm">{s.code}</td>
                    <td className="px-4 py-3 text-sm">{s.promotions?.[0]?.nom || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      </section>
    </main>
  );
}
