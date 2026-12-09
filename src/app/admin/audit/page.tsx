import Link from "next/link";
import { requireRole } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const user = await requireRole("ADMIN");

  const supabase = await createSupabaseServerClient();
  const { data: logs } = await supabase
    .from("audit_logs")
    .select("id,action,actor_id,created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/admin" />
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/admin" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour à l&apos;administration
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Journaux d&apos;audit</h1>
        </div>
      </header>

      <section className="mx-auto max-w-6xl">
        <div className="rounded-xl border border-[#e1e8f0] bg-white shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#e1e8f0] bg-[#f6f8fb]">
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Action</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Acteur</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e8f0]">
              {(logs ?? []).length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-sm text-[#718198]">
                    Aucun journal d&apos;audit disponible.
                  </td>
                </tr>
              ) : (
                (logs ?? []).map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 text-sm font-medium">{l.action}</td>
                    <td className="px-4 py-3 text-sm">{l.actor_id ? "Membre" : "Système"}</td>
                    <td className="px-4 py-3 text-sm text-[#718198]">
                      {new Date(l.created_at).toLocaleString("fr-FR")}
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
