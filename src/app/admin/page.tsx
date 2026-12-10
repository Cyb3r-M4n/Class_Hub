import Link from "next/link";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { requireRole } from "@/lib/auth/current-user";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { WorkspaceHeader } from "@/components/workspace-header";
import { AdminInviteForm } from "@/features/auth/admin-invite-form";

export const dynamic = "force-dynamic";

type DeleteItem = {
  kind: string;
  id: string;
  title: string;
  detail: string;
  confirmation: string;
  disabled?: boolean;
};

type DeleteSection = { title: string; items: DeleteItem[] };

export default async function AdminPage({
  searchParams,
}: {
  searchParams?: Promise<{ success?: string; error?: string }>;
}) {
  const actor = await requireRole("ADMIN");
  const params = await searchParams;

  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    adminClient = null;
  }

  let sections: DeleteSection[] = [];
  let dataLoadFailed = false;
  let failedTables: string[] = [];
  let adminDataIssue: "privileges" | "api-key" | "schema" | "unknown" = "unknown";
  if (adminClient) {
    const [usersResult, rolesResult, promotionsResult, subjectsResult, documentsResult, announcementsResult,
      concernsResult, projectsResult, eventsResult, categoriesResult, topicsResult, repliesResult, reportsResult, invitesResult] = await Promise.all([
      adminClient.from("profiles").select("id,display_name,status,created_at").order("created_at", { ascending: false }),
      adminClient.from("user_roles").select("user_id,role"),
      adminClient.from("promotions").select("id,nom,code,niveau").order("nom"),
      adminClient.from("subjects").select("id,nom,code").order("nom"),
      adminClient.from("documents").select("id,titre,type_document,statut_validation").order("created_at", { ascending: false }),
      adminClient.from("announcements").select("id,titre,categorie").order("created_at", { ascending: false }),
      adminClient.from("concerns").select("id,titre,reference,statut").order("created_at", { ascending: false }),
      adminClient.from("projects").select("id,titre,categorie,statut_moderation").order("created_at", { ascending: false }),
      adminClient.from("events").select("id,titre,categorie,date_debut").order("created_at", { ascending: false }),
      adminClient.from("forum_categories").select("id,nom").order("nom"),
      adminClient.from("forum_topics").select("id,titre,est_verrouille").order("created_at", { ascending: false }),
      adminClient.from("forum_replies").select("id,contenu").order("created_at", { ascending: false }),
      adminClient.from("reports").select("id,raison,contenu_type,statut").order("created_at", { ascending: false }),
      adminClient.from("registration_invites").select("id,email,expires_at,consumed_at").order("created_at", { ascending: false }),
    ]);

    const queryResults = [
      ["profiles", usersResult], ["user_roles", rolesResult], ["promotions", promotionsResult],
      ["subjects", subjectsResult], ["documents", documentsResult], ["announcements", announcementsResult],
      ["concerns", concernsResult], ["projects", projectsResult], ["events", eventsResult],
      ["forum_categories", categoriesResult], ["forum_topics", topicsResult], ["forum_replies", repliesResult],
      ["reports", reportsResult], ["registration_invites", invitesResult],
    ] as const;
    failedTables = queryResults.filter(([, result]) => result.error !== null).map(([table, result]) => {
      console.error(`[admin] Chargement impossible pour ${table}:`, result.error?.code, result.error?.message);
      return table;
    });
    dataLoadFailed = failedTables.length > 0;
    if (dataLoadFailed) {
      const errors = queryResults.flatMap(([, result]) => result.error ? [result.error] : []);
      const messages = errors.map((error) => `${error.code} ${error.message}`.toLowerCase());
      adminDataIssue = messages.some((message) => message.includes("42501") || message.includes("permission denied") || message.includes("insufficient privilege"))
        ? "privileges"
        : messages.some((message) => message.includes("invalid api key") || message.includes("jwt"))
          ? "api-key"
          : messages.some((message) => message.includes("42p01") || message.includes("pgrst205") || message.includes("relation") && message.includes("does not exist"))
            ? "schema"
            : "unknown";
    }

    const users = usersResult.data ?? [];
    const roles = new Map((rolesResult.data ?? []).map((item) => [item.user_id, item.role]));
    const activeAdmins = users.filter((user) => user.status === "ACTIVE" && roles.get(user.id) === "ADMIN").length;
    sections = [
      { title: "Utilisateurs", items: users.map((user) => {
        const role = roles.get(user.id) ?? "STUDENT";
        const protectedUser = user.id === actor.id || (role === "ADMIN" && user.status === "ACTIVE" && activeAdmins <= 1);
        return {
          kind: "user", id: user.id, title: user.display_name, detail: `${role} · ${user.status}`,
          confirmation: `Supprimer le compte ${user.display_name} ? Ses documents, annonces, projets, événements, messages et autres données liées seront aussi supprimés. Cette action est définitive.`,
          disabled: protectedUser,
        };
      }) },
      { title: "Promotions", items: (promotionsResult.data ?? []).map((item) => ({
        kind: "promotion", id: item.id, title: item.nom, detail: `${item.code} · ${item.niveau}`,
        confirmation: `Supprimer la promotion ${item.nom} ? Ses matières et les documents associés seront aussi supprimés.`,
      })) },
      { title: "Matières", items: (subjectsResult.data ?? []).map((item) => ({
        kind: "subject", id: item.id, title: item.nom, detail: item.code,
        confirmation: `Supprimer la matière ${item.nom} et ses documents associés ?`,
      })) },
      { title: "Documents", items: (documentsResult.data ?? []).map((item) => ({
        kind: "document", id: item.id, title: item.titre, detail: `${item.type_document} · ${item.statut_validation}`,
        confirmation: `Supprimer le document ${item.titre} et son fichier stocké ?`,
      })) },
      { title: "Annonces", items: (announcementsResult.data ?? []).map((item) => ({
        kind: "announcement", id: item.id, title: item.titre, detail: item.categorie,
        confirmation: `Supprimer l’annonce ${item.titre} ?`,
      })) },
      { title: "Préoccupations", items: (concernsResult.data ?? []).map((item) => ({
        kind: "concern", id: item.id, title: item.titre, detail: `${item.reference} · ${item.statut}`,
        confirmation: `Supprimer la préoccupation ${item.titre} et son historique de suivi ?`,
      })) },
      { title: "Projets", items: (projectsResult.data ?? []).map((item) => ({
        kind: "project", id: item.id, title: item.titre, detail: `${item.categorie} · ${item.statut_moderation}`,
        confirmation: `Supprimer le projet ${item.titre}, ses membres et ses signalements ?`,
      })) },
      { title: "Événements", items: (eventsResult.data ?? []).map((item) => ({
        kind: "event", id: item.id, title: item.titre,
        detail: `${item.categorie} · ${new Date(item.date_debut).toLocaleDateString("fr-FR")}`,
        confirmation: `Supprimer l’événement ${item.titre} et les inscriptions associées ?`,
      })) },
      { title: "Catégories du forum", items: (categoriesResult.data ?? []).map((item) => ({
        kind: "forum-category", id: item.id, title: item.nom, detail: "Supprime les discussions et réponses liées.",
        confirmation: `Supprimer la catégorie ${item.nom}, ses discussions, réponses et signalements ?`,
      })) },
      { title: "Discussions", items: (topicsResult.data ?? []).map((item) => ({
        kind: "forum-topic", id: item.id, title: item.titre, detail: item.est_verrouille ? "Verrouillée" : "Ouverte",
        confirmation: `Supprimer la discussion ${item.titre}, ses réponses et signalements ?`,
      })) },
      { title: "Réponses", items: (repliesResult.data ?? []).map((item) => ({
        kind: "forum-reply", id: item.id, title: item.contenu.slice(0, 90) || "Réponse sans texte",
        detail: item.contenu.length > 90 ? "…" : "",
        confirmation: "Supprimer cette réponse et ses signalements ?",
      })) },
      { title: "Signalements", items: (reportsResult.data ?? []).map((item) => ({
        kind: "report", id: item.id, title: item.raison, detail: `${item.contenu_type} · ${item.statut}`,
        confirmation: "Supprimer ce signalement ?",
      })) },
      { title: "Invitations", items: (invitesResult.data ?? []).map((item) => ({
        kind: "invite", id: item.id, title: item.email,
        detail: item.consumed_at ? "Déjà utilisée" : `Expire le ${new Date(item.expires_at).toLocaleDateString("fr-FR")}`,
        confirmation: `Révoquer l’invitation de ${item.email} ?`,
      })) },
    ];
  }

  const messages: Record<string, string> = {
    deleted: "Suppression effectuée.",
    configuration: "La clé serveur Supabase manque dans l’environnement.",
    "self-delete": "Tu ne peux pas supprimer le compte avec lequel tu es connecté.",
    "last-admin": "Le dernier administrateur actif ne peut pas être supprimé.",
    "not-found": "Cet élément n’existe plus.",
    "invalid-input": "La demande de suppression est invalide.",
    "delete-failed": "La suppression a échoué. Vérifie la clé serveur et le stockage.",
    "audit-failed": "La suppression a réussi, mais son journal d’audit n’a pas pu être enregistré.",
  };

  return (
    <main className="workspace-page">
      <WorkspaceHeader user={actor} active="/admin" />
      <header className="mx-auto mb-8 flex max-w-6xl items-center justify-between border-b border-[#e1e8f0] pb-6">
        <div>
          <Link href="/dashboard" className="text-sm text-[#718198] hover:text-blue-700">← Retour au tableau de bord</Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Administration</h1>
        </div>
      </header>

      {adminClient && <div className="mx-auto max-w-6xl"><AdminInviteForm /></div>}

      <section className="mx-auto mb-8 max-w-6xl">
        <h2 className="mb-4 text-xl font-bold text-[#142b4a]">Gestion rapide</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["/admin/users", "Utilisateurs et rôles"], ["/admin/subjects", "Matières"],
            ["/admin/documents", "Documents"], ["/admin/announcements", "Annonces"],
            ["/admin/moderation", "Modération"], ["/admin/audit", "Journaux d’audit"],
          ].map(([href, label]) => <Link key={href} href={href} className="rounded-xl border border-[#e1e8f0] bg-white p-4 text-sm font-medium hover:bg-[#f6f8fb]">{label}</Link>)}
        </div>
      </section>

      <section className="mx-auto max-w-6xl">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#142b4a]">Suppression des données</h2>
          <p className="mt-1 text-sm text-[#718198]">Chaque suppression demande confirmation. Les journaux d’audit sont conservés.</p>
        </div>

        {params?.success && messages[params.success] && <p role="status" className="mb-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{messages[params.success]}</p>}
        {params?.error && messages[params.error] && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">{messages[params.error]}</p>}

        {!adminClient ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Les suppressions nécessitent la clé serveur Supabase dans l’environnement. L’intégration Vercel actuelle utilise <code>SUPABASE_SECRET_KEY</code>; les projets avec les anciennes clés peuvent utiliser <code>SUPABASE_SERVICE_ROLE_KEY</code>. Garde cette clé côté serveur et redéploie après modification.
          </p>
        ) : dataLoadFailed ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Impossible de charger toutes les données à supprimer.
            {failedTables.length > 0 && <span className="mt-2 block">Tables en erreur : <code>{failedTables.join(", ")}</code>.</span>}
            {adminDataIssue === "privileges" ? <span className="mt-2 block">La clé serveur est reconnue, mais il lui manque des privilèges SQL sur les tables de ClassHub. Vérifie que la migration <code>202612090002_service_role_table_privileges.sql</code> est appliquée.</span> :
             adminDataIssue === "api-key" ? <span className="mt-2 block">La clé serveur est refusée. Vérifie que <code>SUPABASE_SECRET_KEY</code> (ou <code>SUPABASE_SERVICE_ROLE_KEY</code>) et l’URL publique pointent vers le même projet Supabase, puis redéploie.</span> :
             adminDataIssue === "schema" ? <span className="mt-2 block">Des tables attendues sont absentes. Vérifie que toutes les migrations Supabase du dépôt sont appliquées.</span> :
             <span className="mt-2 block">Vérifie les journaux serveur du déploiement pour le code Supabase exact, puis confirme les privilèges SQL et les migrations.</span>}
          </p>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {sections.map((group) => (
              <section key={group.title} className="overflow-hidden rounded-xl border border-[#e1e8f0] bg-white shadow-sm">
                <h3 className="border-b border-[#e1e8f0] bg-[#f6f8fb] px-4 py-3 font-semibold text-[#142b4a]">{group.title} <span className="text-sm font-normal text-[#718198]">({group.items.length})</span></h3>
                {group.items.length === 0 ? <p className="px-4 py-5 text-sm text-[#718198]">Aucun élément.</p> : (
                  <ul className="divide-y divide-[#e1e8f0]">
                    {group.items.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#142b4a]">{item.title}</p>
                          <p className="truncate text-xs text-[#718198]">{item.detail}</p>
                          {item.disabled && <p className="text-xs text-amber-700">Compte actuel ou dernier administrateur actif : suppression bloquée.</p>}
                        </div>
                        <AdminDeleteButton kind={item.kind} id={item.id} confirmation={item.confirmation} disabled={item.disabled} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
