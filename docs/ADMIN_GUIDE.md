# Guide administrateur

Les comptes sont créés sur invitation. L’administrateur génère un lien aléatoire lié à une adresse email; le lien expire après sept jours et ne peut être utilisé qu’une fois. Le membre choisit ensuite son nom et son mot de passe. Le rôle étudiant est attribué automatiquement.

## Premier compte administrateur

1. Appliquer les migrations Auth/RLS, dont `202612080003_private_invite_registration.sql`.
2. L’administrateur ouvre `/admin`, saisit l’email de la personne et génère le lien privé. Il le transmet par un canal privé.
3. Le destinataire ouvre le lien, saisit la même adresse email, son nom et un mot de passe d’au moins 12 caractères. Il peut ensuite se connecter depuis `/connexion`.
4. Pour le premier administrateur, remplacer l’adresse prévue dans `supabase/bootstrap_admin.sql`, puis exécuter ce fichier dans SQL Editor. Cette procédure attribue ADMIN et journalise l’opération; elle ne doit être utilisée qu’au premier amorçage.

L’inscription publique est désactivée dans `supabase/config.toml`; `auth.admin.createUser` est appelé uniquement depuis une Server Action avec la clé service role. Le jeton est aléatoire, stocké haché, lié à l’email et consommé dans un trigger avant la création du profil. Configurer un SMTP personnalisé dans Supabase pour la récupération de mot de passe; la création sur invitation ne dépend pas d’un code OTP.

## Suppressions depuis l’administration

La page `/admin` permet de supprimer des comptes, promotions, matières, documents, annonces, préoccupations, projets, événements, catégories, discussions et réponses du forum, signalements et anciennes invitations. Chaque suppression demande confirmation; les opérations sont consignées dans `audit_logs`, qui n’est pas supprimable depuis l’interface.

Depuis **Administration → Utilisateurs**, un administrateur peut créer directement un compte en renseignant le nom, l’adresse e-mail, un mot de passe initial et le rôle. Le mot de passe doit contenir au moins 12 caractères. L’adresse doit être unique; le compte est actif et confirmé dès sa création. Transmettre le mot de passe au titulaire par un canal sûr.

Depuis **Administration → Matières**, un administrateur peut ajouter une promotion, puis les matières associées en renseignant leur nom et leur code. Les étudiants et les autres rôles ne disposent pas des droits d’écriture correspondants; ces règles sont aussi appliquées dans Supabase RLS.

Depuis **Emploi du temps**, l’administrateur, le délégué ou un modérateur peut publier l’image JPG/PNG de la semaine. Chaque publication remplace la précédente; les autres utilisateurs connectés peuvent la consulter et l’ouvrir pour zoomer. L’image doit être en paysage, proche du format A4, et ne pas dépasser 15 Mo.

La suppression d’un compte retire aussi ses données liées et ses fichiers Storage. L’administrateur connecté et le dernier administrateur actif sont protégés. La fonctionnalité requiert la clé serveur Supabase (`SUPABASE_SECRET_KEY`, ou l’ancienne `SUPABASE_SERVICE_ROLE_KEY`) dans l’environnement serveur local et dans Vercel; ne jamais exposer cette clé au client.

- Créer le premier administrateur via une procédure d’amorçage serveur documentée, non exposée dans l’inscription publique; retirer ensuite toute clé temporaire.
- Attribuer le minimum de rôles requis et consigner l’acteur, la cible, l’action et l’horodatage.
- Examiner les signalements et préoccupations seulement dans le périmètre autorisé; ne pas exporter de données privées sans nécessité.
- Pour retirer un document, révoquer d’abord son accès puis appliquer la politique de rétention et supprimer l’objet Storage de façon vérifiable.
- Surveiller les quotas Auth, base, Storage et fonctions; avertir le responsable avant d’approcher les limites.
- Avant toute migration ou suppression, vérifier l’environnement et disposer d’une sauvegarde restaurable.

Les procédures opérationnelles définitives seront complétées avec l’interface d’administration et le fournisseur retenu.
