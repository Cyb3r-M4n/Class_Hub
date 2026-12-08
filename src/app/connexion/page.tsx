import Link from "next/link";
import { AuthAlert, AuthCard, fieldClass, labelClass, submitClass } from "@/features/auth/auth-card";
import { authErrorMessage } from "@/features/auth/messages";
import { signInAction } from "@/features/auth/actions";

export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: {
  searchParams: Promise<{ error?: string; "signed-out"?: string }>;
}) {
  const params = await searchParams;
  const message = authErrorMessage(params.error);

  return (
    <AuthCard title="Connexion" description="Connectez-vous avec le compte ClassHub qui vous a été attribué.">
      {message && <AuthAlert>{message}</AuthAlert>}
      {params["signed-out"] && <AuthAlert success>Vous êtes déconnecté.</AuthAlert>}
      <form action={signInAction}>
        <label className={labelClass} htmlFor="email">Adresse email</label>
        <input className={fieldClass} id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
        <label className={`${labelClass} mt-4`} htmlFor="password">Mot de passe</label>
        <input className={fieldClass} id="password" name="password" type="password" autoComplete="current-password" required maxLength={128} />
        <button className={submitClass} type="submit">Se connecter</button>
      </form>
      <div className="mt-5 flex flex-col gap-2 text-sm">
        <Link className="font-medium text-blue-700 hover:underline" href="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
        <p className="text-[#5e7189]">Vous avez reçu une invitation ? <Link className="font-medium text-blue-700 hover:underline" href="/inscription">Créer votre compte</Link></p>
      </div>
    </AuthCard>
  );
}
