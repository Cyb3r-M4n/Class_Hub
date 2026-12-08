import Link from "next/link";
import { AuthAlert, AuthCard } from "@/features/auth/auth-card";
import { authErrorMessage } from "@/features/auth/messages";
import { SignInForm } from "@/features/auth/sign-in-form";

export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: {
  searchParams: Promise<{ error?: string; "signed-out"?: string }>;
}) {
  const params = await searchParams;
  const message = authErrorMessage(params.error);

  return (
    <AuthCard title="Connexion" description="Connectez-vous avec votre adresse email et votre mot de passe.">
      {message && <AuthAlert>{message}</AuthAlert>}
      {params["signed-out"] && <AuthAlert success>Vous êtes déconnecté.</AuthAlert>}
      <SignInForm />
      <div className="mt-5 flex flex-col gap-2 text-sm">
        <p className="text-[#5e7189]">Nouveau sur ClassHub ? <Link className="font-medium text-blue-700 hover:underline" href="/inscription">Créer un compte</Link></p>
        <p><Link className="font-medium text-blue-700 hover:underline" href="/mot-de-passe-oublie">Mot de passe oublié ?</Link></p>
      </div>
    </AuthCard>
  );
}
