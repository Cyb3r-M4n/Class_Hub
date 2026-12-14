# Déploiement et exploitation

## Cible

GitHub pour le code, Vercel pour Next.js, Supabase pour Auth/PostgreSQL/Storage. Les offres gratuites ont des quotas et politiques susceptibles d’évoluer; vérifier leurs limites avant chaque mise en service et surveiller stockage, bande passante, base et exécutions.

Le script `build` utilise le bundler Webpack pris en charge par Next.js. Dans l’environnement de développement actuel, le worker Turbopack ne peut pas ouvrir son port local requis. La vérification TypeScript est exécutée séparément avant le build. `useTypeScriptCli: false` contourne également la capture vide de la sortie du processus `tsc` enfant dans ce sandbox; réévaluer cette option dans la CI hébergée.

## Procédure cible

1. Séparer les projets/variables développement et production.
2. Configurer les secrets dans l’hébergeur, jamais dans Git.
3. Appliquer les migrations versionnées après sauvegarde et revue.
4. Créer les buckets privés `documents`, `quarantine` et `images` avant la migration 003; fixer la taille maximale des deux premiers à 10 MiB. La migration 003 installe leurs politiques d’objets. La migration `202612130002_timetable.sql` crée le bucket privé `timetables` (15 MiB maximum) automatiquement.
5. Configurer les URLs Auth, redirections et domaines; ajouter les variables Supabase dans les environnements Vercel Preview et Production.
   Les invitations privées et la page d’administration utilisent la clé serveur Supabase uniquement côté serveur. L’intégration Vercel actuelle la fournit sous `SUPABASE_SECRET_KEY`; le code accepte aussi `SUPABASE_SERVICE_ROLE_KEY` pour compatibilité avec les anciennes clés. Vérifier que les clés Supabase publiques et serveur pointent vers le même projet. Ne jamais exposer la clé serveur au navigateur. Après tout changement de variables sur Vercel, redéployer pour les appliquer aux fonctions serveur.
6. Pour activer les notifications push, générer des clés avec `npm.cmd exec -- web-push generate-vapid-keys` depuis PowerShell; configurer `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (serveur uniquement) et `VAPID_SUBJECT`, puis reconstruire l’application. Ne jamais exposer la clé privée.
7. Après `202612120001_notifications_and_push.sql`, appliquer aussi `202612130001_fix_push_subscription_key_constraints.sql` sur les bases ayant déjà reçu la première migration.
8. Pour afficher l’emploi du temps publié dans le bucket privé, appliquer aussi `202612140001_timetable_authenticated_image_read.sql`. Cette policy permet uniquement la lecture d’objets `timetables` aux utilisateurs connectés.
9. Les ZIP sont envoyés directement du navigateur à Supabase puis inspectés dans une Server Action et soumis à approbation manuelle. Avant une ouverture publique, déplacer l’inspection vers un worker isolé et intégrer un antivirus.
10. Exécuter tests et build sur le commit candidat.
11. Déployer un preview, vérifier les parcours et politiques, puis demander validation avant production.

## Sauvegarde et restauration

Définir fréquence/rétention compatibles avec l’offre utilisée. Documenter sauvegarde PostgreSQL, métadonnées et objets Storage; une sauvegarde de base seule ne restaure pas les fichiers. Répéter périodiquement une restauration isolée et enregistrer le résultat avant mise en service.

## Limites

Aucun fournisseur, projet cloud, domaine ou quota n’est configuré. Aucun déploiement n’a été fait. Vercel serverless ne doit pas être utilisé comme stockage durable ou worker d’archives longue durée.

Pour le développement local, `supabase/config.toml` désactive l’inscription publique. Appliquer les migrations versionnées, notamment `202612080003_private_invite_registration.sql`. En production, configurer les URLs d’authentification sur le domaine HTTPS exact; ne pas copier les URLs locales. Configurer `NEXT_PUBLIC_SITE_URL` comme URL HTTPS canonique; sur Vercel, le nom de domaine de production Vercel est utilisé en secours si cette variable est absente. La clé serveur Supabase doit être disponible uniquement côté serveur pour créer des invitations et des comptes.

La migration `202612120001_notifications_and_push.sql` crée les abonnements push et ajoute les liens internes aux notifications. Les notifications internes fonctionnent sans clés VAPID; les alertes push demandent un domaine HTTPS et un consentement distinct sur chaque appareil.

Avant l’ouverture, régler dans Supabase Auth la longueur minimale de mot de passe à 12 caractères et configurer un SMTP personnalisé pour une distribution fiable des codes et liens de récupération.
