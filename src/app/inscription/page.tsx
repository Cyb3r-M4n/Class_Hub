import Link from "next/link";
import { AuthCard } from "@/features/auth/auth-card";
import { InviteSignupForm } from "@/features/auth/invite-signup-form";

export const dynamic = "force-dynamic";

export default function SignUpPage() {
  return (
    <AuthCard title="Créer un compte" description="L’inscription est réservée aux membres disposant d’une invitation valide.">
      <InviteSignupForm />
      <p className="mt-5 text-sm text-[#5e7189]">Déjà inscrit ? <Link className="font-medium text-blue-700 hover:underline" href="/connexion">Connexion</Link></p>
    </AuthCard>
  );
}
