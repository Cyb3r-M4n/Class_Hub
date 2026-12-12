"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentClassHubUser } from "@/lib/auth/current-user";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { auditLog } from "@/lib/security/audit-log";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { createAdminUserSchema } from "@/features/auth/invitations";

export async function createAdminUserAction(
  _previousState: { error?: string; created?: boolean; email?: string; role?: string } | null,
  formData: FormData,
) {
  const actor = await getCurrentClassHubUser();
  if (!actor || actor.role !== "ADMIN") return { error: "forbidden" };

  const parsed = createAdminUserSchema.safeParse({
    email: formData.get("email"),
    displayName: formData.get("display_name"),
    password: formData.get("password"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: "invalid-input" };

  let admin;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    return { error: "configuration" };
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  let inviteError: { message: string } | null;
  try {
    ({ error: inviteError } = await admin.rpc("create_registration_invite", {
      p_email: parsed.data.email,
      p_token_hash: createHash("sha256").update(token).digest("hex"),
      p_created_by: actor.id,
      p_expires_at: expiresAt,
    }));
  } catch {
    return { error: "invite-create" };
  }
  if (inviteError) {
    return { error: inviteError.message.toLowerCase().includes("already exists") ? "account-exists" : "invite-create" };
  }

  let createdUser;
  try {
    const result = await admin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: { display_name: parsed.data.displayName, registration_token_hash: createHash("sha256").update(token).digest("hex") },
    });
    if (result.error || !result.data.user) {
      return { error: result.error?.code === "email_exists" ? "account-exists" : "account-create" };
    }
    createdUser = result.data.user;
  } catch {
    return { error: "service" };
  }

  let roleAssignmentFailed = false;
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("user_roles")
      .update({ role: parsed.data.role }).eq("user_id", createdUser.id);
    roleAssignmentFailed = Boolean(error);
  } catch {
    roleAssignmentFailed = true;
  }
  if (roleAssignmentFailed) {
    try {
      const { error } = await admin.auth.admin.deleteUser(createdUser.id);
      return { error: error ? "role-assignment-partial" : "role-assignment" };
    } catch {
      return { error: "role-assignment-partial" };
    }
  }

  await auditLog("ADMIN_USER_CREATED", { target_user_id: createdUser.id, role: parsed.data.role });
  revalidatePath("/admin/users");
  return { created: true, email: parsed.data.email, role: parsed.data.role };
}

const roles = ["ADMIN", "MODERATOR", "DELEGATE", "TEACHER", "STUDENT"] as const;
export async function updateUserAdminAction(userId: string, formData: FormData): Promise<never> {
  const actor = await getCurrentClassHubUser();
  if (!actor || actor.role !== "ADMIN") redirect("/dashboard?error=forbidden");
  if (!/^[0-9a-f-]{36}$/i.test(userId)) redirect("/admin/users?error=invalid-user");
  const roleResult = z.enum(roles).safeParse(formData.get("role"));
  const statusResult = z.enum(["ACTIVE", "SUSPENDED"]).safeParse(formData.get("status"));
  if (!roleResult.success || !statusResult.success) redirect(`/admin/users/${userId}?error=invalid-input`);
  if (userId === actor.id && (roleResult.data !== "ADMIN" || statusResult.data !== "ACTIVE")) redirect(`/admin/users/${userId}?error=self-lockout`);
  const supabase = await createSupabaseServerClient();
  const [{ data: target }, { data: currentRole }] = await Promise.all([
    supabase.from("profiles").select("id").eq("id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
  ]);
  if (!target || !currentRole) redirect("/admin/users?error=not-found");
  if (currentRole.role === "ADMIN" && (roleResult.data !== "ADMIN" || statusResult.data !== "ACTIVE")) {
    const { data: admins } = await supabase.from("user_roles").select("user_id").eq("role", "ADMIN");
    const adminIds = (admins ?? []).map((item) => item.user_id);
    const { data: activeProfiles } = adminIds.length
      ? await supabase.from("profiles").select("id").in("id", adminIds).eq("status", "ACTIVE")
      : { data: [] };
    if ((activeProfiles ?? []).length <= 1) redirect(`/admin/users/${userId}?error=last-admin`);
  }
  const { error: roleError } = await supabase.from("user_roles").update({ role: roleResult.data }).eq("user_id", userId);
  if (roleError) redirect(`/admin/users/${userId}?error=role-update-failed`);
  const { error: profileError } = await supabase.from("profiles").update({ status: statusResult.data }).eq("id", userId);
  if (profileError) redirect(`/admin/users/${userId}?error=status-update-failed`);
  await auditLog("USER_ACCESS_UPDATED", { target_user_id: userId, role: roleResult.data, status: statusResult.data });
  redirect(`/admin/users/${userId}?success=updated`);
}

const deletionKinds = [
  "user", "promotion", "subject", "document", "announcement", "concern", "project", "event",
  "forum-category", "forum-topic", "forum-reply", "report", "invite",
] as const;
type DeletionKind = (typeof deletionKinds)[number];
type DeletionClient = ReturnType<typeof createSupabaseAdminClient>;
type StoredDocument = {
  id: string;
  uploader_id: string;
  fichier_url: string;
  statut_validation: "PENDING" | "VALIDATED" | "REJECTED";
};

function isStorageNotFound(error: { message?: string; statusCode?: string | number }) {
  return String(error.statusCode ?? "") === "404" || /not found|does not exist/i.test(error.message ?? "");
}

async function removePathIfPresent(client: DeletionClient, bucket: string, path: string) {
  const normalized = path.replace(/^\/+|\/+$/g, "");
  const parts = normalized.split("/");
  const fileName = parts.pop();
  if (!fileName || parts.length < 1 || parts.includes("..") || normalized.includes("\\")) {
    throw new Error("invalid-storage-path");
  }
  const { data: files, error } = await client.storage.from(bucket).list(parts.join("/"), { limit: 1000, search: fileName });
  if (error) {
    if (isStorageNotFound(error)) return;
    throw error;
  }
  if (!files?.some((file) => file.name === fileName && file.id)) return;
  const { error: removeError } = await client.storage.from(bucket).remove([normalized]);
  if (removeError) throw removeError;
}

async function removeDocumentStorage(client: DeletionClient, document: StoredDocument) {
  if (document.statut_validation === "PENDING") {
    await removePathIfPresent(client, "quarantine", document.fichier_url);
  } else if (document.statut_validation === "VALIDATED") {
    await removePathIfPresent(client, "documents", document.fichier_url);
  } else {
    await removePathIfPresent(client, "quarantine", document.fichier_url);
    await removePathIfPresent(client, "documents", document.fichier_url);
  }
}

async function removeDocumentsForSubjects(client: DeletionClient, subjectIds: string[]) {
  if (!subjectIds.length) return;
  const { data, error } = await client.from("documents")
    .select("id,uploader_id,fichier_url,statut_validation").in("subject_id", subjectIds);
  if (error) throw error;
  for (const document of (data ?? []) as StoredDocument[]) await removeDocumentStorage(client, document);
}

async function listUserFiles(client: DeletionClient, bucket: string, folder: string): Promise<string[]> {
  const result: string[] = [];
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const { data, error } = await client.storage.from(bucket).list(folder, { limit, offset });
    if (error) {
      if (isStorageNotFound(error)) return result;
      throw error;
    }
    if (!data?.length) break;
    for (const item of data) {
      if (item.name === ".emptyFolderPlaceholder") continue;
      const path = `${folder}/${item.name}`;
      if (item.id) result.push(path);
      else result.push(...await listUserFiles(client, bucket, path));
    }
    if (data.length < limit) break;
  }
  return result;
}

async function removeUserFiles(client: DeletionClient, userId: string) {
  for (const bucket of ["documents", "quarantine", "images"]) {
    const files = await listUserFiles(client, bucket, userId);
    for (let offset = 0; offset < files.length; offset += 100) {
      const { error } = await client.storage.from(bucket).remove(files.slice(offset, offset + 100));
      if (error) throw error;
    }
  }
}

async function countActiveAdmins(client: DeletionClient) {
  const { data: roles, error: rolesError } = await client.from("user_roles").select("user_id").eq("role", "ADMIN");
  if (rolesError) throw rolesError;
  const ids = (roles ?? []).map((role) => role.user_id);
  if (!ids.length) return 0;
  const { data: profiles, error: profilesError } = await client.from("profiles").select("id").in("id", ids).eq("status", "ACTIVE");
  if (profilesError) throw profilesError;
  return profiles?.length ?? 0;
}

async function deleteAdminData(client: DeletionClient, kind: DeletionKind, id: string, actorId: string) {
  let label = id;

  switch (kind) {
    case "user": {
      if (id === actorId) throw new Error("self-delete");
      const [{ data: profile, error: profileError }, { data: role, error: roleError }] = await Promise.all([
        client.from("profiles").select("display_name").eq("id", id).maybeSingle(),
        client.from("user_roles").select("role").eq("user_id", id).maybeSingle(),
      ]);
      if (profileError) throw profileError;
      if (roleError) throw roleError;
      if (!profile || !role) throw new Error("not-found");
      label = profile.display_name;
      if (role.role === "ADMIN" && await countActiveAdmins(client) <= 1) throw new Error("last-admin");
      await removeUserFiles(client, id);
      const { error } = await client.auth.admin.deleteUser(id);
      if (error) throw error;
      break;
    }
    case "promotion": {
      const { data: row, error } = await client.from("promotions").select("nom").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.nom;
      const { data: subjects, error: subjectsError } = await client.from("subjects").select("id").eq("promotion_id", id);
      if (subjectsError) throw subjectsError;
      await removeDocumentsForSubjects(client, (subjects ?? []).map((subject) => subject.id));
      const { error: deleteError } = await client.from("promotions").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "subject": {
      const { data: row, error } = await client.from("subjects").select("nom").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.nom;
      await removeDocumentsForSubjects(client, [id]);
      const { error: deleteError } = await client.from("subjects").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "document": {
      const { data: row, error } = await client.from("documents")
        .select("id,uploader_id,fichier_url,statut_validation,titre").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.titre;
      await removeDocumentStorage(client, row as StoredDocument);
      const { error: deleteError } = await client.from("documents").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "announcement": {
      const { data: row, error } = await client.from("announcements").select("titre").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.titre;
      const { error: deleteError } = await client.from("announcements").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "concern": {
      const { data: row, error } = await client.from("concerns").select("titre").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.titre;
      const { error: deleteError } = await client.from("concerns").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "project": {
      const { data: row, error } = await client.from("projects").select("titre").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.titre;
      const { error: reportError } = await client.from("reports").delete().eq("contenu_type", "PROJECT").eq("contenu_id", id);
      if (reportError) throw reportError;
      const { error: deleteError } = await client.from("projects").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "event": {
      const { data: row, error } = await client.from("events").select("titre").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.titre;
      const { error: deleteError } = await client.from("events").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "forum-category": {
      const { data: row, error } = await client.from("forum_categories").select("nom").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.nom;
      const { data: topics, error: topicsError } = await client.from("forum_topics").select("id").eq("categorie_id", id);
      if (topicsError) throw topicsError;
      const topicIds = (topics ?? []).map((topic) => topic.id);
      if (topicIds.length) {
        const { data: replies, error: repliesError } = await client.from("forum_replies").select("id").in("topic_id", topicIds);
        if (repliesError) throw repliesError;
        const replyIds = (replies ?? []).map((reply) => reply.id);
        const { error: topicReportsError } = await client.from("reports").delete().eq("contenu_type", "FORUM_TOPIC").in("contenu_id", topicIds);
        if (topicReportsError) throw topicReportsError;
        if (replyIds.length) {
          const { error: replyReportsError } = await client.from("reports").delete().eq("contenu_type", "FORUM_REPLY").in("contenu_id", replyIds);
          if (replyReportsError) throw replyReportsError;
        }
      }
      const { error: deleteError } = await client.from("forum_categories").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "forum-topic": {
      const { data: row, error } = await client.from("forum_topics").select("titre").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.titre;
      const { data: replies, error: repliesError } = await client.from("forum_replies").select("id").eq("topic_id", id);
      if (repliesError) throw repliesError;
      const replyIds = (replies ?? []).map((reply) => reply.id);
      const { error: topicReportsError } = await client.from("reports").delete().eq("contenu_type", "FORUM_TOPIC").eq("contenu_id", id);
      if (topicReportsError) throw topicReportsError;
      if (replyIds.length) {
        const { error: replyReportsError } = await client.from("reports").delete().eq("contenu_type", "FORUM_REPLY").in("contenu_id", replyIds);
        if (replyReportsError) throw replyReportsError;
      }
      const { error: deleteError } = await client.from("forum_topics").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "forum-reply": {
      const { data: row, error } = await client.from("forum_replies").select("id").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      const { error: reportError } = await client.from("reports").delete().eq("contenu_type", "FORUM_REPLY").eq("contenu_id", id);
      if (reportError) throw reportError;
      const { error: deleteError } = await client.from("forum_replies").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "report": {
      const { data: row, error } = await client.from("reports").select("raison").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.raison;
      const { error: deleteError } = await client.from("reports").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
    case "invite": {
      const { data: row, error } = await client.from("registration_invites").select("email").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!row) throw new Error("not-found");
      label = row.email;
      const { error: deleteError } = await client.from("registration_invites").delete().eq("id", id);
      if (deleteError) throw deleteError;
      break;
    }
  }

  return label;
}

export async function deleteAdminRecordAction(kindInput: string, idInput: string): Promise<never> {
  const actor = await getCurrentClassHubUser();
  if (!actor) redirect("/connexion?error=unauthorized");
  if (actor.role !== "ADMIN") redirect("/dashboard?error=forbidden");

  const kind = z.enum(deletionKinds).safeParse(kindInput);
  const id = z.string().uuid().safeParse(idInput);
  if (!kind.success || !id.success) redirect("/admin?error=invalid-input");

  let client: DeletionClient;
  try {
    client = createSupabaseAdminClient();
  } catch {
    redirect("/admin?error=configuration");
  }

  let label: string;
  try {
    label = await deleteAdminData(client, kind.data, id.data, actor.id);
  } catch (error) {
    const code = error instanceof Error ? error.message : "delete-failed";
    if (["self-delete", "last-admin", "not-found"].includes(code)) {
      redirect(`/admin?error=${code}`);
    }
    redirect("/admin?error=delete-failed");
  }

  const { error: auditError } = await client.from("audit_logs").insert({
    actor_id: actor.id,
    action: "ADMIN_CONTENT_DELETED",
    details: { entity: kind.data, target_id: id.data, label },
  });
  if (auditError) redirect("/admin?error=audit-failed");
  redirect("/admin?success=deleted");
}
