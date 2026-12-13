"use client";

import { useActionState, useState } from "react";
import { createInvitationAdminAction } from "@/features/auth/actions";

export function AdminInviteForm() {
  const [state, formAction, pending] = useActionState(createInvitationAdminAction, null);
  const [copied, setCopied] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState("");

  async function copyLink() {
    if (!state?.link) return;
    try {
      if (!navigator.clipboard?.writeText) {
        setCopied(false);
        setCopyFeedback("La copie automatique n’est pas disponible. Sélectionne le lien pour le copier manuellement.");
        return;
      }
      await navigator.clipboard.writeText(state.link);
      setCopied(true);
      setCopyFeedback("");
    } catch {
      setCopied(false);
      setCopyFeedback("La copie automatique a échoué. Sélectionne le lien pour le copier manuellement.");
    }
  }

  return (
    <section className="mb-8 rounded-xl border border-[#e1e8f0] bg-white p-5 shadow-sm">
      <h2 className="text-xl font-bold text-[#142b4a]">Inviter un membre</h2>
      <p className="mt-1 text-sm text-[#536175]">Le lien est lié à cette adresse, utilisable une fois et expire après 7 jours. Envoie-le uniquement à la personne invitée.</p>
      {state?.error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{inviteError(state.error)}</p>}
      <form action={formAction} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 text-sm font-semibold text-[#314967]" htmlFor="invite-email">
          Adresse email de la personne
          <input className="mt-1.5 w-full rounded-xl border border-[#d7e1ed] bg-white px-3.5 py-3 text-sm font-normal text-[#142b4a] focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100" id="invite-email" name="email" type="email" autoComplete="email" required maxLength={254} />
        </label>
        <button className="rounded-xl bg-[#18385a] px-4 py-3 text-sm font-semibold text-white hover:bg-[#102844] disabled:opacity-60" type="submit" disabled={pending}>{pending ? "Génération…" : "Générer le lien"}</button>
      </form>
      {state?.link && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm font-semibold text-emerald-900">Lien créé pour {state.email}</p>
          <p className="mt-1 text-xs text-emerald-800">Expire le {new Date(state.expiresAt!).toLocaleString("fr-FR", { timeZone: "UTC" })} UTC · Le rôle étudiant sera attribué à la création.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input aria-label="Lien d’invitation privé" className="min-w-0 flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs text-[#142b4a]" readOnly value={state.link} onFocus={(event) => event.currentTarget.select()} />
            <button className="rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-100" type="button" onClick={copyLink}>{copied ? "Copié" : "Copier le lien"}</button>
          </div>
          {copyFeedback && <p className="mt-2 text-xs text-emerald-900" role="status">{copyFeedback}</p>}
          <p className="mt-2 text-xs text-emerald-800">Ce lien donne accès à la création du compte. Il n’est affiché qu’à cette étape; conserve-le dans un canal privé.</p>
        </div>
      )}
    </section>
  );
}

function inviteError(code: string) {
  switch (code) {
    case "forbidden": return "Seul un administrateur peut créer une invitation.";
    case "invalid-input": return "Saisis une adresse email valide.";
    case "supabase-url": return "La variable NEXT_PUBLIC_SUPABASE_URL manque ou n’est pas une URL Supabase valide. Vérifie les variables du déploiement puis redéploie l’application.";
    case "supabase-publishable-key": return "La variable NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY manque. Ajoute la clé publique Supabase aux variables du déploiement puis redéploie.";
    case "service-role-key": return "La clé serveur Supabase manque. Vérifie SUPABASE_SECRET_KEY (ou l’ancienne SUPABASE_SERVICE_ROLE_KEY) dans les variables Vercel, puis redéploie.";
    case "site-url": return "L’URL publique du site manque. Configure NEXT_PUBLIC_SITE_URL avec l’adresse HTTPS de production, puis redéploie.";
    case "configuration": return "La configuration du serveur Supabase est incomplète. Vérifie les variables du déploiement et redéploie l’application.";
    case "account-exists": return "Cette adresse possède déjà un compte ClassHub.";
    case "invitation-create": return "Le lien n’a pas pu être créé. Vérifie les migrations Supabase et réessaie.";
    default: return "Le service d’invitation est momentanément indisponible.";
  }
}
