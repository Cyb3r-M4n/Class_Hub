import Link from "next/link";
import { requireRole } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { WorkspaceHeader } from "@/components/workspace-header";
import { AdminCreateUserForm } from "@/features/auth/admin-create-user-form";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireRole("ADMIN");
  const params = await searchParams;
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 && parsedPage <= 100_000 ? parsedPage : 1;
  const pageSize = 50;
  const offset = (page - 1) * pageSize;

  const supabase = await createSupabaseServerClient();

  const profilesResult = await supabase.from("profiles")
    .select("id,display_name,status,created_at")
    .order("created_at", { ascending: false }).range(offset, offset + pageSize);
  const pageProfiles = (profilesResult.data ?? []).slice(0, pageSize);
  const rolesResult = pageProfiles.length
    ? await supabase.from("user_roles").select("user_id,role").in("user_id", pageProfiles.map((profile) => profile.id))
    : { data: [], error: null };

  const profiles = pageProfiles;
  const roles = new Map((rolesResult.data ?? []).map((role) => [role.user_id, role.role]));
  const hasNextPage = (profilesResult.data?.length ?? 0) > pageSize;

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
          {(profilesResult.error || rolesResult.error) && <p role="alert" className="border-b border-red-200 bg-red-50 p-4 text-sm text-red-800">La liste des utilisateurs n’a pas pu être chargée.</p>}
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
                  const role = roles.get(p.id);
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
        {(page > 1 || hasNextPage) && <nav aria-label="Pagination des utilisateurs" className="mt-4 flex items-center justify-between">
          {page > 1 ? <Link href={`/admin/users?page=${page - 1}`} className="rounded-lg border border-[#d7e1ed] bg-white px-4 py-2 text-sm font-medium text-[#314967] hover:bg-[#f6f8fb]">← Précédent</Link> : <span />}
          <span className="text-xs text-[#718198]">Page {page}</span>
          {hasNextPage ? <Link href={`/admin/users?page=${page + 1}`} className="rounded-lg border border-[#d7e1ed] bg-white px-4 py-2 text-sm font-medium text-[#314967] hover:bg-[#f6f8fb]">Suivant →</Link> : <span />}
        </nav>}
      </section>
    </main>
  );
}
