"use client";

import { useActionState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { acceptInvitationAction } from "@/features/auth/actions";
import { getInvitationToken } from "@/features/auth/invitations";
import { AuthAlert, fieldClass, labelClass, submitClass } from "@/features/auth/auth-card";

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function readInvitationToken() {
  return getInvitationToken(window.location.hash);
}

function readServerToken() {
  return null;
}

export function InviteSignupForm() {
  const token = useSyncExternalStore(subscribe, readInvitationToken, readServerToken);
  const [state, formAction, pending] = useActionState(acceptInvitationAction, null);

  useEffect(() => {
    if (token) window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }, [token]);

  if (state?.created) {
    return (
      <AuthAlert success>
        Ton compte est créé pour {state.email}. Tu peux maintenant <Link className="font-semibold underline" href="/connexion">te connecter avec ton email et ton mot de passe</Link>.
      </AuthAlert>
    );
  }

  if (!token) {
    return <AuthAlert>Cette page nécessite un lien d’invitation valide. Demande un lien à un administrateur ClassHub.</AuthAlert>;
  }

  return (
    <>
      {state?.error && <AuthAlert>{inviteError(state.error)}</AuthAlert>}
      <form action={formAction}>
        <input type="hidden" name="invite_token" value={token} />
        <label className={labelClass} htmlFor="display_name">Nom affiché</label>
        <input className={fieldClass} id="display_name" name="display_name" autoComplete="name" required minLength={1} maxLength={80} />
        <label className={`${labelClass} mt-4`} htmlFor="email">Adresse email invitée</label>
        <input className={fieldClass} id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <label className={`${labelClass} mt-4`} htmlFor="password">Choisir un mot de passe</label>
        <input className={fieldClass} id="password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
        <p className="mt-3 text-xs text-[#718198]">Utilise l’adresse à laquelle le lien a été destiné. Le lien ne fonctionne qu’une fois et expire après 7 jours.</p>
        <button className={submitClass} type="submit" disabled={pending}>{pending ? "Création du compte…" : "Créer mon compte"}</button>
      </form>
    </>
  );
}

function inviteError(code: string) {
  switch (code) {
    case "invalid-input": return "Vérifie le nom, l’adresse email et le mot de passe (12 caractères minimum).";
    case "configuration": return "L’authentification n’est pas configurée. Contacte l’administration.";
    case "invitation-invalid": return "Ce lien est invalide, expiré ou déjà utilisé. Demande une nouvelle invitation à l’administration.";
    default: return "La création du compte a échoué. Réessaie ou demande une nouvelle invitation.";
  }
}
