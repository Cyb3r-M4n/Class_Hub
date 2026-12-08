# Guide administrateur

L’inscription est ouverte. Chaque membre crée son compte avec son nom, son email et un mot de passe, puis confirme son adresse avec le code reçu par email. Le rôle étudiant est attribué automatiquement.

## Premier compte administrateur

1. Appliquer les migrations Auth/RLS, y compris `202612080002_open_email_signup.sql`.
2. Créer un compte depuis `/inscription`, puis saisir le code envoyé à l’adresse email.
3. Remplacer l’adresse prévue dans `supabase/bootstrap_admin.sql`, puis exécuter ce fichier dans SQL Editor. Cette procédure attribue ADMIN et journalise l’opération; elle ne doit être utilisée qu’au premier amorçage.

Dans Supabase Auth, activer l’inscription email/password et la confirmation email, imposer une longueur minimale de 12 caractères et régler le modèle « Confirm signup » pour afficher le code (`{{ .Token }}`). La confirmation email est nécessaire pour que le code OTP soit envoyé et validé.

## Suppressions depuis l’administration

La page `/admin` permet de supprimer des comptes, promotions, matières, documents, annonces, préoccupations, projets, événements, catégories, discussions et réponses du forum, signalements et anciennes invitations. Chaque suppression demande confirmation; les opérations sont consignées dans `audit_logs`, qui n’est pas supprimable depuis l’interface.

La suppression d’un compte retire aussi ses données liées et ses fichiers Storage. L’administrateur connecté et le dernier administrateur actif sont protégés. La fonctionnalité requiert `SUPABASE_SERVICE_ROLE_KEY` dans l’environnement serveur local et dans Vercel; ne jamais exposer cette clé au client.

- Créer le premier administrateur via une procédure d’amorçage serveur documentée, non exposée dans l’inscription publique; retirer ensuite toute clé temporaire.
- Attribuer le minimum de rôles requis et consigner l’acteur, la cible, l’action et l’horodatage.
- Examiner les signalements et préoccupations seulement dans le périmètre autorisé; ne pas exporter de données privées sans nécessité.
- Pour retirer un document, révoquer d’abord son accès puis appliquer la politique de rétention et supprimer l’objet Storage de façon vérifiable.
- Surveiller les quotas Auth, base, Storage et fonctions; avertir le responsable avant d’approcher les limites.
- Avant toute migration ou suppression, vérifier l’environnement et disposer d’une sauvegarde restaurable.

Les procédures opérationnelles définitives seront complétées avec l’interface d’administration et le fournisseur retenu.
