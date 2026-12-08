"use client";

import { useActionState, useEffect, useMemo, useSyncExternalStore } from "react";
import { signUpAction, verifySignUpOtpAction } from "@/features/auth/actions";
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

  if (state?.sent && state.email) {
    return (
      <>
        <AuthAlert success>Un code de vérification a été envoyé à {state.email}. Entrez-le ci-dessous pour activer votre compte.</AuthAlert>
        <form action={verifySignUpOtpAction}>
          <input type="hidden" name="email" value={state.email} />
          <label className={labelClass} htmlFor="token">Code reçu par email</label>
          <input className={fieldClass} id="token" name="token" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" minLength={6} maxLength={8} required />
          <button className={submitClass} type="submit">Vérifier et créer le compte</button>
        </form>
        <form className="mt-3" action={formAction}>
          <input type="hidden" name="invite_token" value={inviteToken} />
          <input type="hidden" name="display_name" value={state.displayName ?? ""} />
          <input type="hidden" name="email" value={state.email} />
          <button className="w-full py-2 text-sm font-medium text-blue-700 hover:underline" type="submit">Renvoyer un code</button>
        </form>
      </>
    );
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
        <p className="mt-4 text-xs text-[#718198]">Un code à usage unique sera envoyé à cette adresse. Votre rôle initial sera étudiant.</p>
        <button className={submitClass} type="submit" disabled={!inviteToken || pending}>
          {pending ? "Création du compte…" : "Créer mon compte"}
        </button>
      </form>
    </>
  );
}
