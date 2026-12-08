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
      return "Ton compte n’est pas encore activé. Ouvre le lien d’invitation reçu ou demande-en un nouveau à l’administration.";
    case "unauthorized":
      return "Votre session a expiré ou votre compte n’est pas actif. Connectez-vous à nouveau.";
    case "forbidden":
      return "Votre rôle ne vous autorise pas à consulter cette page.";
    case "invitation-invalid":
      return "Ce lien est invalide, expiré ou déjà utilisé. Demande une nouvelle invitation à l’administration.";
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
