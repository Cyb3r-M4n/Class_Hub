# Base de données

## Conventions

PostgreSQL, UUID comme clés primaires, `created_at`/`updated_at` en UTC, clés étrangères explicites, contraintes CHECK/UNIQUE et index ciblés. Les identités Auth résident dans `auth.users`; `profiles.id` référence cette identité. Les fichiers binaires restent dans Storage.

## Modèle cible

`profiles`, `user_roles` (enum `app_role`), `registration_invites`, `audit_logs`, puis `promotions`, `subjects`, `documents`, `announcements`, `concerns`, `concern_updates`, `projects`, `project_members`, `events`, `event_registrations`, `forum_categories`, `forum_topics`, `forum_replies`, `notifications` et `reports` dans les phases métier.

La migration `202611230003_access_and_moderation_fixes.sql` durcit les règles de confidentialité et de modération, amorce les catégories du forum et ajoute les politiques Storage pour les buckets `documents` et `quarantine`.

Les tables métier portent une portée de promotion si nécessaire. Les références de préoccupations sont non séquentielles et ne confèrent jamais une autorisation. Les mises à jour de préoccupation gardent l’auteur, l’horodatage et l’historique de statut. Les journaux n’enregistrent pas de secrets ni le texte sensible complet.

## RLS et migrations

La migration `202611230001_auth_profiles_roles.sql` crée les profils, rôles, invitations et journaux. RLS est activé sur ces tables. Le profil et le rôle sont lisibles par leur propriétaire; l’administrateur actif peut les consulter. Les rôles ne sont pas modifiables via les droits `authenticated`. Les invitations ne sont exposées qu’au service role via la fonction transactionnelle `create_registration_invite`; la création d’un compte consomme une invitation dans un trigger et affecte toujours `STUDENT`. Le trigger retire le jeton brut des métadonnées Auth. Une invitation doit correspondre à l’adresse email, être non consommée et ne pas avoir expiré.

Les policies métier devront être minimales par opération; l’accès aux préoccupations sera limité à l’étudiant et aux responsables autorisés/assignés. Les fonctions `SECURITY DEFINER` ont un `search_path` fixé et des droits d’exécution restreints. Toute évolution SQL est une migration versionnée avec tests RLS associés. Aucune migration destructive ni reset de production sans accord explicite.

## Rétention

Définir avant mise en production les durées de conservation des comptes supprimés, préoccupations, pièces en quarantaine et journaux d’audit, puis documenter les procédures d’effacement et de sauvegarde/restauration. Les règles légales et institutionnelles locales restent à confirmer par le responsable du projet.
