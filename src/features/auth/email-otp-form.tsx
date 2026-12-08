"use client";

import { useActionState } from "react";
import { requestSignInOtpAction, verifySignInOtpAction } from "@/features/auth/actions";
import { authErrorMessage } from "@/features/auth/messages";
import { AuthAlert, fieldClass, labelClass, submitClass } from "@/features/auth/auth-card";

export function EmailOtpForm() {
  const [state, formAction, pending] = useActionState(requestSignInOtpAction, null);
  const errorMessage = authErrorMessage(state?.error);

  if (state?.sent && state.email) {
    return (
      <>
        <AuthAlert success>Un code de connexion a été envoyé à {state.email}.</AuthAlert>
        <form action={verifySignInOtpAction}>
          <input type="hidden" name="email" value={state.email} />
          <label className={labelClass} htmlFor="token">Code reçu par email</label>
          <input className={fieldClass} id="token" name="token" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" minLength={6} maxLength={8} required />
          <button className={submitClass} type="submit">Vérifier le code</button>
        </form>
        <form className="mt-3" action={formAction}>
          <input type="hidden" name="email" value={state.email} />
          <button className="w-full py-2 text-sm font-medium text-blue-700 hover:underline" type="submit">Renvoyer un code</button>
        </form>
      </>
    );
  }

  return (
    <>
      {errorMessage && <AuthAlert>{errorMessage}</AuthAlert>}
      <form action={formAction}>
        <label className={labelClass} htmlFor="email">Adresse email</label>
        <input className={fieldClass} id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <p className="mt-2 text-xs text-[#718198]">Nous vous enverrons un code à usage unique par email.</p>
        <button className={submitClass} type="submit" disabled={pending}>{pending ? "Envoi du code…" : "Recevoir un code"}</button>
      </form>
    </>
  );
}
