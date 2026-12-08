"use client";

import { useActionState } from "react";
import { resendSignUpOtpAction, signUpAction, verifySignUpOtpAction } from "@/features/auth/actions";
import { authErrorMessage } from "@/features/auth/messages";
import { AuthAlert, fieldClass, labelClass, submitClass } from "@/features/auth/auth-card";

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signUpAction, null);
  const [resendState, resendAction, resendPending] = useActionState(resendSignUpOtpAction, null);
  const errorMessage = authErrorMessage(state?.error);

  if (state?.sent && state.email) {
    return (
      <>
        <AuthAlert success>Un code de vérification a été envoyé à {state.email}. Entrez-le pour confirmer votre adresse et activer votre compte.</AuthAlert>
        <form action={verifySignUpOtpAction}>
          <input type="hidden" name="email" value={state.email} />
          <label className={labelClass} htmlFor="token">Code reçu par email</label>
          <input className={fieldClass} id="token" name="token" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" minLength={6} maxLength={8} required />
          <button className={submitClass} type="submit">Confirmer mon adresse</button>
        </form>
        {resendState?.sent && <p className="mt-3 text-sm text-emerald-700">Un nouveau code a été envoyé.</p>}
        {resendState?.error && <AuthAlert>{authErrorMessage(resendState.error)}</AuthAlert>}
        <form className="mt-3" action={resendAction}>
          <input type="hidden" name="email" value={state.email} />
          <button className="w-full py-2 text-sm font-medium text-blue-700 hover:underline" type="submit" disabled={resendPending}>{resendPending ? "Envoi…" : "Renvoyer un code"}</button>
        </form>
      </>
    );
  }

  return (
    <>
      {errorMessage && <AuthAlert>{errorMessage}</AuthAlert>}
      <form action={formAction}>
        <label className={labelClass} htmlFor="display_name">Nom affiché</label>
        <input className={fieldClass} id="display_name" name="display_name" autoComplete="name" required minLength={1} maxLength={80} />
        <label className={`${labelClass} mt-4`} htmlFor="email">Adresse email</label>
        <input className={fieldClass} id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <label className={`${labelClass} mt-4`} htmlFor="password">Mot de passe</label>
        <input className={fieldClass} id="password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
        <p className="mt-3 text-xs text-[#718198]">Un code à usage unique sera envoyé par email. Le compte commence avec le rôle étudiant.</p>
        <button className={`${submitClass} mt-5`} type="submit" disabled={pending}>{pending ? "Création du compte…" : "Créer mon compte"}</button>
      </form>
    </>
  );
}
