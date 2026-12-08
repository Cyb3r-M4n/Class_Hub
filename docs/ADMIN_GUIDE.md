# Guide administrateur (préliminaire)

L’interface d’administration complète n’est pas encore implémentée. La gestion des invitations et l’amorçage du premier administrateur suivent les procédures ci-dessous.

## Premier compte administrateur

1. Appliquer la migration Auth/RLS.
2. Générer un jeton aléatoire : `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
3. Dans Supabase SQL Editor, créer une invitation pour l’adresse prévue en enregistrant seulement le SHA-256 du jeton :

   ```sql
   insert into public.registration_invites (email, token_hash, expires_at)
   values (
     lower('ADMIN_EMAIL'),
     encode(extensions.digest(convert_to('JETON_GENERE', 'UTF8'), 'sha256'), 'hex'),
     now() + interval '7 days'
   );
   ```

4. Envoyer `/inscription#token=JETON_GENERE` au futur administrateur par un canal privé. Le jeton reste dans le fragment navigateur et n’est pas envoyé dans la requête GET; le formulaire le transmet ensuite par POST. Il s’inscrit avec la même adresse email et confirme celle-ci.
5. Remplacer l’adresse factice dans `supabase/bootstrap_admin.sql`, puis exécuter ce fichier dans SQL Editor. Cette procédure attribue ADMIN et journalise l’opération; elle ne doit être utilisée qu’au premier amorçage.
6. Créer ensuite les invitations avec `npm run invite:create -- <admin-user-uuid> <email>` en exposant temporairement `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SITE_URL` et `SUPABASE_SERVICE_ROLE_KEY` dans l’environnement du terminal. Dans Bash, on peut charger les valeurs locales avec `set -a; source .env.local; set +a`. Transmettre l’URL imprimée par le script à son destinataire en privé.

Activer le fournisseur email/password et la confirmation email dans Supabase Auth, puis imposer une longueur minimale de mot de passe de 12 caractères dans ses paramètres. Le trigger de base rejette toute création de compte sans invitation valide, même si l’endpoint Auth est appelé directement.

## Suppressions depuis l’administration

La page `/admin` permet de supprimer des comptes, promotions, matières, documents, annonces, préoccupations, projets, événements, catégories, discussions et réponses du forum, signalements et invitations. Chaque suppression demande confirmation; les opérations sont consignées dans `audit_logs`, qui n’est pas supprimable depuis l’interface.

La suppression d’un compte retire aussi ses données liées et ses fichiers Storage. L’administrateur connecté et le dernier administrateur actif sont protégés. La fonctionnalité requiert `SUPABASE_SERVICE_ROLE_KEY` dans l’environnement serveur local et dans Vercel; ne jamais exposer cette clé au client.

- Créer le premier administrateur via une procédure d’amorçage serveur documentée, non exposée dans l’inscription publique; retirer ensuite toute clé temporaire.
- Attribuer le minimum de rôles requis et consigner l’acteur, la cible, l’action et l’horodatage.
- Examiner les signalements et préoccupations seulement dans le périmètre autorisé; ne pas exporter de données privées sans nécessité.
- Pour retirer un document, révoquer d’abord son accès puis appliquer la politique de rétention et supprimer l’objet Storage de façon vérifiable.
- Surveiller les quotas Auth, base, Storage et fonctions; avertir le responsable avant d’approcher les limites.
- Avant toute migration ou suppression, vérifier l’environnement et disposer d’une sauvegarde restaurable.

Les procédures opérationnelles définitives seront complétées avec l’interface d’administration et le fournisseur retenu.
