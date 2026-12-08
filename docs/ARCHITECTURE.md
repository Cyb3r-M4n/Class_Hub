# Architecture technique

## Socle

Next.js App Router (Next 16), React, TypeScript strict, Tailwind CSS 4, Supabase Auth/Database/Storage, PostgreSQL et RLS. shadcn/ui est le système de composants prévu; les composants seront ajoutés à mesure que les écrans les requièrent. Zod valide les entrées serveur; Lucide fournit les icônes.

## Organisation cible

```text
src/app/                 routes, layouts et handlers minces
src/components/          éléments visuels partagés
src/features/<module>/   schémas, services et UI par domaine
src/lib/supabase/        clients navigateur/serveur
src/lib/auth/            session et identité vérifiées
src/lib/permissions/     autorisations métier
src/lib/security/        en-têtes et utilitaires de sécurité
src/types/               types générés/partagés
supabase/migrations/     schéma SQL et politiques versionnés
supabase/tests/          tests SQL/RLS
tests/                   tests applicatifs
```

## Flux d’accès aux données

Le navigateur ne détient que l’URL et la clé publishable Supabase. Les Server Components, Server Actions et Route Handlers utilisent un client serveur lié aux cookies selon `@supabase/ssr`; `src/proxy.ts` rafraîchit les sessions Next.js 16. Les pages vérifient les JWT avec `auth.getClaims()`, puis chargent le rôle depuis PostgreSQL. Les mutations vérifient schéma et permission. PostgreSQL RLS demeure la barrière de données. La clé service-role est réservée au script d’invitation administrateur, isolé de l’application web.

## Fichiers

Le navigateur envoie vers une zone de quarantaine privée avec taille plafonnée; un service de traitement contrôlé inspecte l’archive et marque le résultat. Seuls les fichiers validés sont référencés comme disponibles. Sur Vercel, ne pas supposer un disque durable, un délai long ou un traitement ZIP fiable dans la requête web. Si aucun worker adéquat n’est configuré, conserver l’objet inaccessible en quarantaine.

## Opérations

Vercel héberge l’application web; Supabase fournit Auth, PostgreSQL et Storage. Les migrations sont appliquées par environnement via un processus contrôlé, jamais par édition manuelle de production. Les sauvegardes et leur restauration sont documentées avant la mise en service.
