import Link from "next/link";
import { AuthAlert, AuthCard } from "@/features/auth/auth-card";
import { authErrorMessage } from "@/features/auth/messages";
import { EmailOtpForm } from "@/features/auth/email-otp-form";

export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: {
  searchParams: Promise<{ error?: string; "signed-out"?: string }>;
}) {
  const params = await searchParams;
  const message = authErrorMessage(params.error);

  return (
    <AuthCard title="Connexion" description="Connectez-vous avec le compte ClassHub qui vous a été attribué, grâce à un code envoyé par email.">
      {message && !["otp-invalid", "otp-request"].includes(params.error ?? "") && <AuthAlert>{message}</AuthAlert>}
      {params["signed-out"] && <AuthAlert success>Vous êtes déconnecté.</AuthAlert>}
      {params.error && ["otp-invalid", "otp-request"].includes(params.error) && <AuthAlert>{message}</AuthAlert>}
      <EmailOtpForm />
      <div className="mt-5 flex flex-col gap-2 text-sm">
        <p className="text-[#5e7189]">Vous avez reçu une invitation ? <Link className="font-medium text-blue-700 hover:underline" href="/inscription">Créer votre compte</Link></p>
      </div>
    </AuthCard>
  );
}
