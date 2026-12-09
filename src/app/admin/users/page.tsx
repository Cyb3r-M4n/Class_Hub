import Link from "next/link";
import { requireRole } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WorkspaceHeader } from "@/components/workspace-header";
import { AdminCreateUserForm } from "@/features/auth/admin-create-user-form";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const user = await requireRole("ADMIN");

  const supabase = await createSupabaseServerClient();

  const [profilesResult, rolesResult] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    supabase.from("user_roles").select("*").order("role"),
  ]);

  const profiles = profilesResult.data ?? [];
  const roles = rolesResult.data ?? [];

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/admin" />
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/admin" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour à l&apos;administration
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Utilisateurs</h1>
        </div>
      </header>

      <section className="mx-auto max-w-6xl">
        <AdminCreateUserForm />
      </section>

      <section className="mx-auto max-w-6xl">
        <div className="rounded-xl border border-[#e1e8f0] bg-white shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#e1e8f0] bg-[#f6f8fb]">
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Nom</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Rôle</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Statut</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Créé le</th>
                <th className="px-4 py-3 text-sm font-semibold text-[#718198]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e8f0]">
              {profiles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#718198]">
                    Aucun utilisateur trouvé.
                  </td>
                </tr>
              ) : (
                profiles.map((p) => {
                  const role = roles.find((r) => r.user_id === p.id);
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3 text-sm font-medium">{p.display_name}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs">
                          {role?.role || "STUDENT"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`px-2 py-0.5 rounded text-xs ${
                            p.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-[#718198]">
                        {new Date(p.created_at).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <Link
                          href={`/admin/users/${p.id}`}
                          className="text-blue-700 hover:underline text-sm font-medium"
                        >
                          Gérer
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
