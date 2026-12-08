import { AuthAlert, AuthCard, fieldClass, labelClass, submitClass } from "@/features/auth/auth-card";
import { authErrorMessage } from "@/features/auth/messages";
import { updatePasswordAction } from "@/features/auth/actions";
import { requireClassHubUser } from "@/lib/auth/current-user";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({ searchParams }: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireClassHubUser();
  const params = await searchParams;
  const message = authErrorMessage(params.error);

  return (
    <AuthCard title="Choisir un nouveau mot de passe" description="Utilisez au moins 12 caractères. Le lien de récupération ne peut être utilisé qu’avec votre session vérifiée.">
      {message && <AuthAlert>{message}</AuthAlert>}
      <form action={updatePasswordAction}>
        <label className={labelClass} htmlFor="password">Nouveau mot de passe</label>
        <input className={fieldClass} id="password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
        <button className={submitClass} type="submit">Enregistrer le mot de passe</button>
      </form>
    </AuthCard>
  );
}
