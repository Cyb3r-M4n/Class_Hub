import Link from "next/link";
import { AuthAlert, AuthCard, fieldClass, labelClass, submitClass } from "@/features/auth/auth-card";
import { authErrorMessage } from "@/features/auth/messages";
import { requestPasswordResetAction } from "@/features/auth/actions";

export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage({ searchParams }: {
  searchParams: Promise<{ error?: string; sent?: string }>;
}) {
  const params = await searchParams;
  const message = authErrorMessage(params.error);

  return (
    <AuthCard title="Réinitialiser le mot de passe" description="Saisissez l’adresse email de votre compte. Si elle est enregistrée, un lien de réinitialisation sera envoyé.">
      {message && <AuthAlert>{message}</AuthAlert>}
      {params.sent && <AuthAlert success>Si un compte existe pour cette adresse, un email de réinitialisation vient d’être envoyé.</AuthAlert>}
      <form action={requestPasswordResetAction}>
        <label className={labelClass} htmlFor="email">Adresse email</label>
        <input className={fieldClass} id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <button className={submitClass} type="submit">Envoyer le lien</button>
      </form>
      <Link className="mt-5 inline-block text-sm font-medium text-blue-700 hover:underline" href="/connexion">Retour à la connexion</Link>
    </AuthCard>
  );
}
