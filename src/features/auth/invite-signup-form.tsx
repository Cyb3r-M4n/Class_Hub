"use client";

import { useActionState, useEffect, useMemo, useSyncExternalStore } from "react";
import { signUpAction } from "@/features/auth/actions";
import { authErrorMessage } from "@/features/auth/messages";
import { AuthAlert, fieldClass, labelClass, submitClass } from "@/features/auth/auth-card";

function subscribeToHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function readHash() {
  return window.location.hash;
}

function readServerHash() {
  return "";
}

export function InviteSignupForm() {
  const [state, formAction, pending] = useActionState(signUpAction, null);
  const hash = useSyncExternalStore(subscribeToHash, readHash, readServerHash);
  const inviteToken = useMemo(() => {
    const token = new URLSearchParams(hash.slice(1)).get("token") ?? "";
    return /^[a-f0-9]{64}$/i.test(token) ? token.toLowerCase() : "";
  }, [hash]);
  const errorMessage = authErrorMessage(state?.error);

  useEffect(() => {
    if (inviteToken) window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }, [inviteToken]);

  if (state?.sent) {
    return <AuthAlert success>Compte créé. Consultez votre boîte email pour confirmer l’adresse avant de vous connecter.</AuthAlert>;
  }

  return (
    <>
      {errorMessage && <AuthAlert>{errorMessage}</AuthAlert>}
      {!inviteToken && <AuthAlert>Ouvrez le lien d’invitation complet pour créer votre compte.</AuthAlert>}
      <form action={formAction}>
        <input type="hidden" name="invite_token" value={inviteToken} />
        <label className={labelClass} htmlFor="display_name">Nom affiché</label>
        <input className={fieldClass} id="display_name" name="display_name" autoComplete="name" required minLength={1} maxLength={80} />
        <label className={`${labelClass} mt-4`} htmlFor="email">Adresse email invitée</label>
        <input className={fieldClass} id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <label className={`${labelClass} mt-4`} htmlFor="password">Mot de passe</label>
        <input className={fieldClass} id="password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} aria-describedby="password-hint" />
        <p className="mt-1.5 text-xs text-[#718198]" id="password-hint">12 caractères minimum. Votre rôle initial sera étudiant.</p>
        <button className={submitClass} type="submit" disabled={!inviteToken || pending}>
          {pending ? "Création du compte…" : "Créer mon compte"}
        </button>
      </form>
    </>
  );
}
