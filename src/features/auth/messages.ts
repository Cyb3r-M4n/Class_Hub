export function authErrorMessage(code?: string): string | undefined {
  switch (code) {
    case "configuration":
      return "L’authentification n’est pas configurée. Contactez l’administration de ClassHub.";
    case "service":
      return "Le service d’authentification est temporairement indisponible. Réessayez plus tard.";
    case "invalid-input":
      return "Vérifiez les champs saisis et réessayez.";
    case "credentials":
      return "Email ou mot de passe incorrect.";
    case "email-unverified":
      return "Votre adresse email n’est pas encore vérifiée. Terminez la confirmation depuis le code reçu lors de l’inscription.";
    case "otp-request":
      return "Le code n’a pas pu être envoyé. Vérifiez l’adresse email et réessayez.";
    case "otp-invalid":
      return "Ce code est invalide ou expiré. Demandez un nouveau code et réessayez.";
    case "unauthorized":
      return "Votre session a expiré ou votre compte n’est pas actif. Connectez-vous à nouveau.";
    case "forbidden":
      return "Votre rôle ne vous autorise pas à consulter cette page.";
    case "signup":
      return "Création du compte impossible. Vérifiez vos informations ou essayez de vous connecter si vous avez déjà un compte.";
    case "callback":
      return "Le lien a expiré ou ne peut plus être utilisé. Recommencez la procédure.";
    case "update":
      return "Le mot de passe n’a pas pu être modifié. Demandez un nouveau lien de réinitialisation.";
    case "signout":
      return "La déconnexion n’a pas pu être terminée. Réessayez.";
    default:
      return undefined;
  }
}
