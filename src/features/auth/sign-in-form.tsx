"use client";

import { useActionState } from "react";
import { signInAction } from "@/features/auth/actions";
import { authErrorMessage } from "@/features/auth/messages";
import { AuthAlert, fieldClass, labelClass, submitClass } from "@/features/auth/auth-card";

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signInAction, null);
  const message = authErrorMessage(state?.error);
  return (
    <>
      {message && <AuthAlert>{message}</AuthAlert>}
      <form action={formAction}>
        <label className={labelClass} htmlFor="email">Adresse email</label>
        <input className={fieldClass} id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <label className={`${labelClass} mt-4`} htmlFor="password">Mot de passe</label>
        <input className={fieldClass} id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} />
        <button className={`${submitClass} mt-5`} type="submit" disabled={pending}>{pending ? "Connexion…" : "Se connecter"}</button>
      </form>
    </>
  );
}
