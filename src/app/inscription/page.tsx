import Link from "next/link";
import { AuthCard } from "@/features/auth/auth-card";
import { SignupForm } from "@/features/auth/signup-form";

export const dynamic = "force-dynamic";

export default function SignUpPage() {
  return (
    <AuthCard title="Créer un compte" description="Inscrivez-vous avec votre email et choisissez un mot de passe. Votre adresse sera vérifiée par un code envoyé par email.">
      <SignupForm />
      <p className="mt-5 text-sm text-[#5e7189]">Déjà inscrit ? <Link className="font-medium text-blue-700 hover:underline" href="/connexion">Connexion</Link></p>
    </AuthCard>
  );
}
