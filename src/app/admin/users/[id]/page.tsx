import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateUserAdminAction } from "@/features/auth/admin-actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/label";
import { WorkspaceHeader } from "@/components/workspace-header";

export const dynamic = "force-dynamic";
export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("ADMIN");
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const [{ data: profile }, { data: role }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, status, created_at").eq("id", id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", id).maybeSingle(),
  ]);
  if (!profile || !role) notFound();
  return <main className="workspace-page"><WorkspaceHeader user={user} active="/admin" /><section className="mx-auto max-w-xl py-8"><Link href="/admin/users" className="text-sm text-blue-700">← Retour aux utilisateurs</Link><h1 className="my-5 text-3xl font-bold">Gérer {profile.display_name}</h1><p className="mb-6 text-sm text-[#718198]">Compte créé le {new Date(profile.created_at).toLocaleDateString("fr-FR")}</p><form action={updateUserAdminAction.bind(null, id)} className="space-y-5 rounded-xl border bg-white p-6"><div><Label htmlFor="role">Rôle</Label><select id="role" name="role" defaultValue={role.role} className="mt-1 w-full rounded-lg border p-3">{[["ADMIN","Administrateur"],["MODERATOR","Modérateur"],["DELEGATE","Délégué"],["TEACHER","Enseignant"],["STUDENT","Étudiant"]].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></div><div><Label htmlFor="status">Accès au compte</Label><select id="status" name="status" defaultValue={profile.status} className="mt-1 w-full rounded-lg border p-3"><option value="ACTIVE">Actif</option><option value="SUSPENDED">Suspendu</option></select></div><p className="text-sm text-[#718198]">Tu ne peux pas suspendre ton propre compte ni retirer ton rôle administrateur.</p><Button type="submit">Enregistrer</Button></form></section></main>;
}
