# État de l’implémentation

Dernière mise à jour : 7 décembre 2026.

## Parcours disponibles

- Authentification sur invitation privée, connexion email/mot de passe, réinitialisation et déconnexion.
- Annonces : publication selon le rôle, édition et suppression par l’auteur ou un administrateur.
- Préoccupations : soumission et liste limitée aux dossiers visibles selon les règles RLS.
- Projets : soumission, liste des projets approuvés ou propres, modération administrateur/modérateur.
- Événements : création par administrateur, enseignant ou délégué, liste des événements futurs.
- Forum : catégories initiales, recherche, sujets, réponses et signalements.
- Notifications : cloche et compteur de non-lus, centre de notifications, alertes push configurables pour annonces, réponses au forum et décisions de modération.
- Bibliothèque : matières, soumission de ZIP en attente, décision d’administration et téléchargement signé des documents validés.
- Administration : profils/rôles/statuts, ressources, signalements, projets et journaux d’audit.

La migration `202611230003_access_and_moderation_fixes.sql` corrige les politiques concernées et doit être appliquée après les migrations 001 et 002 sur chaque projet Supabase.

## Vérifications

- `npm run build` : réussi dans l’environnement de développement.
- `npm run lint` : réussi après correction des erreurs de lint.
- `npm run typecheck` : la vérification du code applicatif passe; l’exécution locale complète reste bloquée par l’absence du paquet `vitest` dans `node_modules` (l’installation npm n’a pas abouti dans cet environnement).
- Aucun déploiement ni test sur un projet Supabase réel n’a été effectué.

## Limites avant une mise en production

- Le ZIP passe directement du navigateur au bucket privé Supabase avec un jeton temporaire, ce qui évite la limite de payload des fonctions Vercel. La validation s’exécute ensuite dans une Server Action, avec limites de taille, nombre d’entrées, profondeur, CRC, chemin, méthodes de compression, ratio, chiffrement et extensions. Ce n’est pas un worker isolé et aucun antivirus n’est intégré; un administrateur doit encore approuver les soumissions.
- Les buckets privés (`documents`, `quarantine`, `images`) doivent être créés dans Supabase. Les politiques Storage `documents` et `quarantine` sont installées par la migration 003; le bucket `images` n’est pas encore utilisé.
- Le rate limiting distribué, les sauvegardes/restaurations et une CSP sans scripts inline restent à mettre en place avant l’ouverture publique.
- Les rappels d’événements et les mises à jour de préoccupations ne génèrent pas encore de notifications. Les alertes push nécessitent la migration `202612120001_notifications_and_push.sql`, des clés VAPID et l’autorisation explicite de l’utilisateur.
