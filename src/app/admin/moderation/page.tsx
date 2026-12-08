import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { moderateProjectAction } from "@/features/projects/actions";
import { canAccessRole } from "@/lib/permissions";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";

export default async function AdminModerationPage() {
  const user = await getCurrentClassHubUser();
  if (!user || !canAccessRole(user.role, "MODERATOR")) redirect("/dashboard?error=forbidden");

  const supabase = await createSupabaseServerClient();
  const { data: reports } = await supabase
    .from("reports")
    .select("*")
    .order("created_at", { ascending: false });

  const { data: pendingProjects } = await supabase
    .from("projects")
    .select("*")
    .eq("statut_moderation", "PENDING")
    .order("created_at", { ascending: false });

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={user} active="/admin/moderation" />
      <header className="mx-auto flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6 mb-8">
        <div>
          <Link href="/dashboard" className="text-sm text-[#718198] hover:text-blue-700">
            ← Retour au tableau de bord
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Modération</h1>
          <Link href="/admin/documents" className="mt-3 inline-block text-sm font-medium text-blue-700 hover:underline">Valider les documents →</Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#e1e8f0] bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-[#142b4a] mb-4">Signalements</h3>
            <div className="space-y-3">
              {(reports ?? []).length === 0 ? (
                <p className="text-sm text-[#718198]">Aucun signalement en attente.</p>
              ) : (
                (reports ?? []).map((r) => (
                  <div key={r.id} className="flex items-start gap-3 p-3 rounded bg-[#f6f8fb]">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs">
                      ?
                    </div>
                    <div>
                      <p className="text-sm font-medium">{r.raison}</p>
                      <p className="text-xs text-[#718198]">{r.statut}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#e1e8f0] bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-[#142b4a] mb-4">Projets en attente de modération</h3>
            <div className="space-y-3">
              {(pendingProjects ?? []).length === 0 ? (
                <p className="text-sm text-[#718198]">Aucun projet en attente.</p>
              ) : (
                (pendingProjects ?? []).map((p) => (
                  <div key={p.id} className="flex items-start gap-3 p-3 rounded bg-[#f6f8fb]">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs">
                      P
                    </div>
                    <div>
                      <p className="text-sm font-medium">{p.titre}</p>
                      <p className="text-xs text-[#718198]">{p.categorie}</p>
                    </div>
                    <div className="ml-auto flex gap-2">
                      <form action={moderateProjectAction.bind(null, p.id, "APPROVED")}><button className="text-xs font-medium text-emerald-700 hover:underline">Valider</button></form>
                      <form action={moderateProjectAction.bind(null, p.id, "REJECTED")}><button className="text-xs font-medium text-red-700 hover:underline">Rejeter</button></form>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
