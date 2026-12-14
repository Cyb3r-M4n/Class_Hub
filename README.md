# ClassHub

Plateforme académique et collaborative pour centraliser les ressources, les annonces, l'entraide et la vie de promotion.

> **Statut :** Parcours principaux implémentés : authentification, bibliothèque, annonces, préoccupations, projets, événements, forum, emploi du temps, notifications et administration. Une configuration Supabase et l’application des migrations restent nécessaires avant utilisation; voir les limites de sécurité et les étapes de déploiement.

## Slogan

Centraliser. Communiquer. Collaborer. Progresser.

## Prérequis

- Node.js 20 ou plus récent
- npm
- Un projet Supabase (offre gratuite suffisante pour démarrer)
- Compte GitHub et Vercel (pour le déploiement)

## Installation locale

```sh
# Cloner le dépôt
git clone <votre-depot>
cd Classe_Hub

# Installer les dépendances
npm ci

# Configurer les variables d'environnement
cp .env.example .env.local
# Éditer .env.local avec vos clés Supabase

# Créer les buckets privés suivants dans Supabase avant d'appliquer les migrations :
# - documents (privé, taille maximale 10 MiB)
# - quarantine (privé, taille maximale 10 MiB)
# - images (privé)
# Le bucket timetables (privé, 15 MiB maximum) est créé par sa migration.

# Appliquer les migrations dans l'ordre (via Supabase CLI ou SQL Editor) :
# 1. supabase/migrations/202611230001_auth_profiles_roles.sql
# 2. supabase/migrations/202611230002_business_tables.sql
# 3. supabase/migrations/202611230003_access_and_moderation_fixes.sql
# 4. supabase/migrations/202612080001_role_hierarchy.sql
# 5. supabase/migrations/202612080002_open_email_signup.sql
# 6. supabase/migrations/202612080003_private_invite_registration.sql
# 7. supabase/migrations/202612090001_admin_subject_creation.sql
# 8. supabase/migrations/202612090002_service_role_table_privileges.sql
# 9. supabase/migrations/202612110001_audit_log_insert_policy.sql
# 10. supabase/migrations/202612110002_forum_solution_transaction.sql
# 11. supabase/migrations/202612120001_notifications_and_push.sql
# 12. supabase/migrations/202612130001_fix_push_subscription_key_constraints.sql
# 13. supabase/migrations/202612130002_timetable.sql
# 14. supabase/migrations/202612140001_timetable_authenticated_image_read.sql

# Amorcer le premier administrateur
# (voir docs/ADMIN_GUIDE.md)

# Lancer l'application
npm run dev
```

L'application est disponible sur `http://localhost:3000`.

## Vérifications de qualité

```sh
npm run lint      # Linter ESLint
npm run typecheck # Vérification TypeScript
npm run test      # Tests unitaires (vitest)
npm run build     # Build de production
```

## Accès mobile (PWA)

ClassHub peut être installé depuis un navigateur mobile après déploiement sur un domaine HTTPS :

- **iPhone/iPad :** ouvrir ClassHub dans Safari, toucher **Partager**, puis **Sur l’écran d’accueil**.
- **Android :** ouvrir ClassHub dans Chrome, puis choisir **Installer l’application** ou **Ajouter à l’écran d’accueil**.

La PWA ouvre le site en plein écran, mais nécessite une connexion Internet : les pages et données privées ne sont pas mises en cache hors ligne. Une PWA n’est pas un APK Android et ne constitue pas une application publiée sur l’App Store.

## Compatibilité des navigateurs

La compilation cible les deux versions les plus récentes de Chrome (ordinateur et Android), Edge, Firefox, Safari et Safari sur iOS. Les API optionnelles sont utilisées avec détection ou message de repli; les fonctions principales restent utilisables si un navigateur ne propose pas les badges d’icône, le presse-papiers ou les notifications push.

## Notifications

La cloche du menu affiche le nombre de notifications non lues. Le centre de notifications ne garde visibles que les notifications non lues : ouvrir une notification la marque comme lue et la retire de la liste. « Tout marquer comme lu » les retire également toutes. Les notifications push sont fermées lorsqu’on les ouvre.

Pour activer les alertes push, appliquez aussi la migration `supabase/migrations/202612120001_notifications_and_push.sql`, installez les variables VAPID dans l’environnement de déploiement, puis reconstruisez l’application :

```sh
npm.cmd exec -- web-push generate-vapid-keys
```

Copiez la clé publique dans `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, la clé privée dans `VAPID_PRIVATE_KEY` (serveur uniquement) et définissez `VAPID_SUBJECT` avec une adresse de contact valide. Les notifications push sont envoyées pour les annonces, les réponses au forum, les décisions sur les documents et l’approbation des projets. L’utilisateur doit donner son accord sur chaque appareil ; sur iPhone/iPad, ClassHub doit être ajouté à l’écran d’accueil (iOS 16.4 ou plus récent).

## Emploi du temps

La rubrique **Emploi du temps** affiche l’image hebdomadaire publiée. Tous les utilisateurs connectés peuvent la consulter et l’ouvrir pour zoomer; seuls les administrateurs, délégués et modérateurs peuvent publier ou remplacer l’image. L’import accepte les images JPG ou PNG en paysage proche du format A4, jusqu’à 15 MiB.

Appliquez les migrations `202612130002_timetable.sql` et `202612140001_timetable_authenticated_image_read.sql` dans le projet Supabase utilisé par le déploiement. La première crée la table et le bucket privé; la seconde autorise les utilisateurs connectés à obtenir l’URL signée de consultation, sans droit d’écriture.

## Structure du projet

```
src/
├── app/                 # Routes Next.js App Router
│   ├── (public)/        # Pages publiques (accueil, connexion, inscription...)
│   ├── dashboard/       # Tableau de bord authentifié
│   ├── courses/         # Bibliothèque pédagogique
│   ├── announcements/   # Annonces
│   ├── concerns/        # Préoccupations
│   ├── projects/        # Projets étudiants
│   ├── events/          # Événements
│   ├── forum/           # Forum d'entraide
│   ├── notifications/   # Centre des notifications
│   ├── timetable/       # Emploi du temps
│   ├── admin/           # Panneau d'administration
│   └── layout.tsx       # Layout racine
├── components/          # Composants UI (shadcn/ui)
├── features/            # Logique métier par module
│   ├── auth/            # Authentification
│   ├── courses/         # Actions documents
│   ├── announcements/   # Actions annonces
│   ├── notifications/   # Push et actions de lecture
│   └── timetable/       # Validation et publication d'images
├── lib/
│   ├── supabase/        # Clients Supabase (serveur)
│   ├── auth/            # Session et identité
│   ├── permissions/     # Contrôles d'accès par rôle
│   ├── security/        # Validation ZIP, audit log
│   ├── validations/     # Schémas Zod
│   └── storage/         # Opérations Supabase Storage
├── types/               # Types TypeScript
└── hooks/               # Hooks React

supabase/
├── migrations/          # Migrations SQL versionnées
├── bootstrap_admin.sql  # Amorçage premier admin
├── tests/               # Tests SQL/RLS (pgTAP)
└── config.toml          # Configuration Supabase local

tests/
├── auth/                # Tests d'authentification
├── roles/               # Tests de permissions
├── files/               # Tests de sécurité fichiers
└── functional/          # Tests fonctionnels

docs/                    # Documentation technique complète
```

## Stack technique

- **Frontend :** Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, shadcn/ui, Lucide Icons
- **Backend :** Next.js Server Components, Server Actions, Route Handlers
- **Base de données :** PostgreSQL via Supabase, Row Level Security (RLS)
- **Authentification :** Supabase Auth (inscription contrôlée par invitation)
- **Stockage :** Supabase Storage (buckets privés, URLs signées)
- **Déploiement :** GitHub, Vercel, Supabase

## Sécurité

- RLS activé sur toutes les tables exposées
- Rôles forcés côté base de données (jamais choisis par le client)
- Inscription sur invitation uniquement (jeton SHA-256, consommé atomiquement)
- Clé `service_role` jamais exposée au navigateur
- Headers HTTP de sécurité (CSP, X-Frame-Options, etc.)
- Validation Zod côté serveur pour toutes les entrées
- Documents pédagogiques en ZIP uniquement (10 Mo max, inspectés avant publication)
- Stockage privé avec URLs signées à durée limitée
- Journaux d'audit pour les opérations sensibles

## Politique de téléversement (ZIP)

Les documents pédagogiques doivent être soumis sous forme d'archives ZIP conformes à la convention `TYPE_MATIERE_NIVEAU_CHAPITRE_DESCRIPTION.zip`, avec une limite de 10 Mo. Consultez `docs/FILE_UPLOAD_POLICY.md` pour les détails.

## Documentation

Toute la documentation se trouve dans le dossier `docs/` :

- `WHITEPAPER.md` — Livre blanc et cadrage
- `ROADMAP.md` — Feuille de route par phase
- `SPECIFICATIONS.md` — Spécifications fonctionnelles
- `ARCHITECTURE.md` — Architecture technique
- `DATABASE.md` — Schéma de base de données
- `ROLES_AND_ACCESS.md` — Rôles et autorisations
- `SECURITY.md` — Modèle de menace et contrôles
- `FILE_UPLOAD_POLICY.md` — Politique de téléversement ZIP
- `IMPLEMENTATION_STATUS.md` — État actuel, vérifications et limites résiduelles
- `API_DOCUMENTATION.md` — Conventions API
- `TESTING.md` — Stratégie de tests
- `DEPLOYMENT.md` — Déploiement et exploitation
- `ADMIN_GUIDE.md` — Guide administrateur
- `USER_GUIDE.md` — Guide utilisateur

## Limites des offres gratuites

Le projet démarre avec les offres gratuites de GitHub, Vercel et Supabase. Ces offres ont des quotas qui doivent être surveillés (stockage, bande passante, exécutions serverless, base de données). Aucun déploiement en production ne doit être effectué sans validation explicite.

## Licence

Usage académique interne.
