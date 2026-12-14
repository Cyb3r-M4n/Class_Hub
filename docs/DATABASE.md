# Base de données

## Conventions

PostgreSQL, UUID comme clés primaires, `created_at`/`updated_at` en UTC, clés étrangères explicites, contraintes CHECK/UNIQUE et index ciblés. Les identités Auth résident dans `auth.users`; `profiles.id` référence cette identité. Les fichiers binaires restent dans Storage.

## Modèle cible

`profiles`, `user_roles` (enum `app_role`), `registration_invites`, `audit_logs`, puis `promotions`, `subjects`, `documents`, `announcements`, `concerns`, `concern_updates`, `projects`, `project_members`, `events`, `event_registrations`, `forum_categories`, `forum_topics`, `forum_replies`, `notifications`, `reports` et `timetable`. La migration `202612090001_admin_subject_creation.sql` autorise uniquement les administrateurs à créer des promotions et matières via RLS. La migration `202612090002_service_role_table_privileges.sql` accorde les privilèges SQL nécessaires au client serveur d’administration; RLS demeure activée et le rôle serveur la contourne uniquement côté serveur.

La migration `202611230003_access_and_moderation_fixes.sql` durcit les règles de confidentialité et de modération, amorce les catégories du forum et ajoute les politiques Storage pour les buckets `documents` et `quarantine`.

La migration `202612130002_timetable.sql` crée l’emplacement unique de l’emploi du temps et son bucket Storage privé. La lecture de la ligne est limitée aux utilisateurs authentifiés; l’application contrôle les rôles autorisés à remplacer l’image côté serveur.

La migration `202612140001_timetable_authenticated_image_read.sql` autorise les utilisateurs connectés à demander une URL signée pour cette image dans le bucket privé; elle ne donne aucun droit d’écriture Storage.

Les tables métier portent une portée de promotion si nécessaire. Les références de préoccupations sont non séquentielles et ne confèrent jamais une autorisation. Les mises à jour de préoccupation gardent l’auteur, l’horodatage et l’historique de statut. Les journaux n’enregistrent pas de secrets ni le texte sensible complet.

## RLS et migrations

La migration `202611230001_auth_profiles_roles.sql` crée les profils, rôles, invitations et journaux. `202612080002_open_email_signup.sql` avait retiré l’obligation d’invitation; `202612080003_private_invite_registration.sql` la rétablit avec un jeton haché, lié à l’adresse email, limité à sept jours et consommé transactionnellement dans un trigger Auth. L’inscription publique est désactivée dans la configuration Supabase. Les comptes créés reçoivent toujours le rôle `STUDENT`. RLS est activé; les rôles ne sont pas modifiables par `authenticated`.

Les policies métier devront être minimales par opération; l’accès aux préoccupations sera limité à l’étudiant et aux responsables autorisés/assignés. Les fonctions `SECURITY DEFINER` ont un `search_path` fixé et des droits d’exécution restreints. Toute évolution SQL est une migration versionnée avec tests RLS associés. Aucune migration destructive ni reset de production sans accord explicite.

## Rétention

Définir avant mise en production les durées de conservation des comptes supprimés, préoccupations, pièces en quarantaine et journaux d’audit, puis documenter les procédures d’effacement et de sauvegarde/restauration. Les règles légales et institutionnelles locales restent à confirmer par le responsable du projet.
