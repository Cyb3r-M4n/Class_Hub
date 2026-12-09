"use client";

import { useActionState } from "react";
import { createAdminUserAction } from "@/features/auth/admin-actions";

const roles = [
  ["ADMIN", "Administrateur"],
  ["MODERATOR", "Modérateur"],
  ["DELEGATE", "Délégué"],
  ["TEACHER", "Enseignant"],
  ["STUDENT", "Étudiant"],
] as const;

export function AdminCreateUserForm() {
  const [state, formAction, pending] = useActionState(createAdminUserAction, null);

  return (
    <section className="mb-8 rounded-xl border border-[#e1e8f0] bg-white p-5 shadow-sm">
      <h2 className="text-xl font-bold text-[#142b4a]">Créer un compte</h2>
      <p className="mt-1 text-sm text-[#718198]">Crée un compte actif avec un mot de passe et le rôle choisi. Le mot de passe doit comporter au moins 12 caractères.</p>
      {state?.error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{createUserError(state.error)}</p>}
      {state?.created && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Le compte {state.email} a été créé avec le rôle {roleLabel(state.role)}.</p>}
      <form action={formAction} className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-[#314967]" htmlFor="new-user-name">
          Nom complet
          <input id="new-user-name" name="display_name" type="text" autoComplete="name" required minLength={1} maxLength={80} className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] bg-white px-3.5 py-3 text-sm font-normal text-[#142b4a]" />
        </label>
        <label className="text-sm font-semibold text-[#314967]" htmlFor="new-user-email">
          Adresse e-mail
          <input id="new-user-email" name="email" type="email" autoComplete="email" required maxLength={254} className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] bg-white px-3.5 py-3 text-sm font-normal text-[#142b4a]" />
        </label>
        <label className="text-sm font-semibold text-[#314967]" htmlFor="new-user-password">
          Mot de passe initial
          <input id="new-user-password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] bg-white px-3.5 py-3 text-sm font-normal text-[#142b4a]" />
        </label>
        <label className="text-sm font-semibold text-[#314967]" htmlFor="new-user-role">
          Rôle
          <select id="new-user-role" name="role" defaultValue="STUDENT" className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] bg-white px-3.5 py-3 text-sm font-normal text-[#142b4a]">
            {roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <div className="sm:col-span-2">
          <button type="submit" disabled={pending} className="rounded-xl bg-[#18385a] px-4 py-3 text-sm font-semibold text-white hover:bg-[#102844] disabled:opacity-60">
            {pending ? "Création…" : "Créer le compte"}
          </button>
        </div>
      </form>
    </section>
  );
}

function roleLabel(role?: string) {
  return roles.find(([value]) => value === role)?.[1] ?? "sélectionné";
}

function createUserError(code: string) {
  switch (code) {
    case "forbidden": return "Seul un administrateur peut créer un compte.";
    case "invalid-input": return "Vérifie le nom, l’adresse e-mail, le mot de passe (12 caractères minimum) et le rôle.";
    case "configuration": return "Les clés Supabase serveur sont absentes. Configure SUPABASE_SECRET_KEY (ou SUPABASE_SERVICE_ROLE_KEY) puis redéploie.";
    case "account-exists": return "Un compte existe déjà avec cette adresse e-mail.";
    case "invite-create": return "L’inscription privée n’a pas pu être préparée. Vérifie que les migrations Supabase sont appliquées.";
    case "account-create": return "Le compte n’a pas pu être créé. Vérifie l’adresse e-mail et réessaie.";
    case "role-assignment": return "Le rôle n’a pas pu être attribué. Le compte a été supprimé; tu peux réessayer.";
    case "role-assignment-partial": return "Le rôle n’a pas pu être attribué et le compte n’a pas pu être supprimé automatiquement. Vérifie la liste des utilisateurs avant de réessayer.";
    default: return "Le service de création de compte est momentanément indisponible.";
  }
}
