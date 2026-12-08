# Sécurité

## Modèle de menace initial

Menaces prioritaires : IDOR et fuite de préoccupations, élévation de rôle, accès Storage direct, session mal vérifiée, XSS/spam, upload ZIP hostile, secrets exposés, abus de endpoints et erreurs de configuration.

## Contrôles

- Session Supabase en cookies SSR; Proxy Next.js 16 rafraîchit les jetons. Les pages utilisent `auth.getClaims()` pour vérifier la signature, jamais `getSession()` comme preuve d’identité.
- Vérifier la permission pour chaque mutation et téléchargement; RLS sur toutes les tables exposées.
- Rôle conservé côté base, modifiable seulement par procédure admin; audit des changements.
- Inscription contrôlée par jeton aléatoire de 256 bits dans le fragment URL, stocké haché SHA-256, lié à une adresse email et consommé atomiquement par trigger. Le formulaire retire le fragment de l’historique navigateur après lecture; le rôle d’inscription est fixé en base à `STUDENT`.
- Politique de mot de passe côté application : 12 à 128 caractères; aligner le minimum dans les paramètres Auth Supabase, car l’API Auth peut être appelée sans passer par les formulaires.
- Zod côté serveur, requêtes Supabase paramétrées, limites de taille/champs et pagination.
- Buckets privés, chemins de stockage aléatoires, URL signée courte après contrôle d’accès.
- En-têtes HTTP configurés dans `next.config.ts`; CSP initiale à valider sur les parcours réels avant déploiement.
- Rate limiting distribué à ajouter avant ouverture publique aux endpoints d’authentification, d’écriture et de signalement; le stockage en mémoire d’une fonction serverless ne constitue pas un limiteur partagé.
- Journaux expurgés de secrets et contenus privés non nécessaires.

## Secrets

`.env.example` ne contient que des exemples. Les clés publishable peuvent être publiques avec RLS correcte. La clé `service_role` est serveur uniquement, idéalement absente tant qu’aucun workflow motivé ne l’exige; rotation en cas d’exposition.

## Limites résiduelles

La validation ZIP actuelle s’exécute dans la requête serveur et ne garantit pas l’absence de malware; aucun antivirus n’est intégré. La CSP autorise encore les scripts et styles inline nécessaires à l’application. Scanner antivirus, worker isolé, rate limiting distribué, sauvegarde et restauration doivent être configurés avant production. Les opérations d’administration nécessitent la clé `service_role`, uniquement côté serveur; elle n’est jamais utilisée par le navigateur. Voir `FILE_UPLOAD_POLICY.md` et `IMPLEMENTATION_STATUS.md`.
