# État de l’implémentation

Dernière mise à jour : 14 décembre 2026.

## Parcours disponibles

- Authentification sur invitation privée, connexion email/mot de passe, réinitialisation et déconnexion.
- Annonces : publication selon le rôle, édition et suppression par l’auteur ou un administrateur.
- Préoccupations : soumission et liste limitée aux dossiers visibles selon les règles RLS.
- Projets : soumission, liste des projets approuvés ou propres, modération administrateur/modérateur.
- Événements : création par administrateur, enseignant ou délégué, liste des événements futurs.
- Forum : catégories initiales, recherche, sujets, réponses et signalements.
- Notifications : cloche et compteur de non-lus, centre qui masque les notifications lues, alertes push configurables pour annonces, réponses au forum et décisions de modération.
- Bibliothèque : matières, soumission de ZIP en attente, décision d’administration et téléchargement signé des documents validés.
- Emploi du temps : image unique hebdomadaire JPG/PNG en paysage, consultable et agrandissable par les utilisateurs connectés; publication réservée à l’admin, au délégué et aux modérateurs.
- Administration : profils/rôles/statuts, ressources, signalements, projets et journaux d’audit.

La migration `202611230003_access_and_moderation_fixes.sql` corrige les politiques concernées et doit être appliquée après les migrations 001 et 002 sur chaque projet Supabase.
La migration `202612130002_timetable.sql` crée la table de l’emploi du temps et son bucket privé; elle doit être appliquée avant d’utiliser `/timetable`.
La migration `202612140001_timetable_authenticated_image_read.sql` permet à la session authentifiée d’obtenir une URL signée pour l’image publiée.
Le contrôle de production du 14 décembre a trouvé `public.timetable` absente du cache de schéma Supabase; appliquer la migration de création dans le projet configuré sur Vercel avant d’utiliser la page.

Les notifications push nécessitent aussi `202612120001_notifications_and_push.sql`. Si cette migration a été appliquée avec les anciennes contraintes de clés, appliquer ensuite `202612130001_fix_push_subscription_key_constraints.sql`.

## Vérifications

- `npm test` : 10 fichiers de tests et 64 tests réussis.
- `npm run lint`, `npm run typecheck` et `npm run build` : réussis après l’ajout de l’emploi du temps.
- `npm run test:rls` : non exécuté jusqu’au bout; la base Supabase locale n’est pas démarrée sur `127.0.0.1:54322`. Les tests SQL doivent être relancés avec la pile locale disponible.
- L’utilisateur confirme que le site est déployé et que les notifications push sont activées en production. Cet état n’a pas été vérifié directement sur Vercel ou Supabase depuis cet environnement.

## Points de suivi

- Le ZIP passe directement du navigateur au bucket privé Supabase avec un jeton temporaire, ce qui évite la limite de payload des fonctions Vercel. La validation s’exécute ensuite dans une Server Action, avec limites de taille, nombre d’entrées, profondeur, CRC, chemin, méthodes de compression, ratio, chiffrement et extensions. Ce n’est pas un worker isolé et aucun antivirus n’est intégré; un administrateur doit encore approuver les soumissions.
- Les buckets privés `documents`, `quarantine` et `images` sont gérés séparément; le bucket privé `timetables` est créé par sa migration, avec une limite de 15 MiB.
- Le rate limiting distribué, les sauvegardes/restaurations et une CSP sans scripts inline restent à mettre en place avant l’ouverture publique.
- Les rappels d’événements et les mises à jour de préoccupations ne génèrent pas encore de notifications. Les alertes push nécessitent des clés VAPID et l’autorisation explicite de l’utilisateur.
