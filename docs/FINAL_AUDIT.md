# Rapport d'audit final — ClassHub

> Rapport initial du 23/11/2026, conservé comme historique. Les corrections déjà apportées et les limites résiduelles sont résumées dans [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

**Date de l'audit :** 23/11/2026  
**Auditeur :** Ingénieur logiciel senior, architecte Full Stack, cybersécurité applicative  
**Statut :** PHASE 0 — Audit initial (aucune modification de code durant cette phase)

---

## 1. État général du projet

Le dépôt contient une base de code Next.js 16 (App Router) avec TypeScript strict, Tailwind CSS 4, Supabase (Auth, PostgreSQL, Storage), Zod et des composants shadcn/ui partiellement installés.

**Ce qui existe réellement :**
- Authentification complète (connexion, inscription sur invitation, mot de passe oublié, réinitialisation, déconnexion) avec Server Actions.
- Migrations SQL versionnées (2 fichiers) couvrant auth, profils, rôles, invitations, audit_logs et toutes les tables métier.
- Politiques RLS sur toutes les tables exposées.
- Pages publiques : accueil, connexion, inscription, mot de passe oublié, réinitialisation, confidentialité.
- Pages authentifiées : dashboard, cours/bibliothèque, annonces, préoccupations, projets, événements, forum, administration.
- Panneau d'administration avec 6 sous-pages (utilisateurs, matières, documents, annonces, modération, audit).
- Composants UI de base (button, input, card, label).
- Utilitaires : validation ZIP, permissions, stockage, audit log, validations Zod.
- Tests unitaires (vitest) et tests SQL pgTAP.

**Ce qui manque ou est incomplet :**
- Dépendances npm déclarées mais non installées (pas de node_modules).
- Pas de fichier `components.json` (shadcn/ui non configuré).
- Pas de fichier `vitest.config.ts`.
- Plusieurs pages sont des stubs sans action réelle.
- Pas d'inspection réelle du contenu ZIP (TODO dans le code).
- Plusieurs routes cibles n'existent pas (téléchargement, édition, gestion utilisateur).

---

## 2. Fonctionnalités réellement opérationnelles

| Fonctionnalité | Statut | Preuve |
|----------------|--------|--------|
| Connexion | Opérationnelle | `src/features/auth/actions.ts` `signInAction`, page `/connexion` |
| Inscription sur invitation | Opérationnelle | `signUpAction`, trigger DB `enforce_registration_invite`, page `/inscription` |
| Déconnexion | Opérationnelle | `signOutAction` |
| Mot de passe oublié | Opérationnelle | `requestPasswordResetAction` |
| Réinitialisation mot de passe | Opérationnelle | `updatePasswordAction` |
| Vérification session + rôle côté serveur | Opérationnelle | `getCurrentClassHubUser`, `requireClassHubUser`, `requireRole` |
| RLS sur toutes les tables | Déclaré en SQL | Migration `202611230002_business_tables.sql` |
| Rôles forcés STUDENT à l'inscription | Opérationnel | Trigger `create_profile_for_auth_user` |
| Dashboard avec données réelles | Opérationnel | Requêtes Supabase sur annonces et documents |
| Bibliothèque (liste matières + documents) | Opérationnel | Page `/courses` |
| Upload document (quarantine + DB PENDING) | Partiel | `uploadDocumentAction` upload en quarantaine mais sans inspection réelle |
| Création d'annonce | Opérationnel | `createAnnouncementAction`, page `/announcements/new` |
| Liste des annonces | Opérationnel | Page `/announcements` |
| Rôle-based access control (RBAC) | Déclaré | `src/lib/permissions/index.ts` + politiques RLS |

---

## 3. Fonctionnalités incomplètes

| Fonctionnalité | Problème | Gravité |
|----------------|----------|---------|
| Téléchargement de document | Lien `/courses/document/${id}/download` pointe vers une route inexistante | CRITIQUE |
| Suppression d'annonce | Bouton avec `// TODO: Appeler l'action de suppression` | CRITIQUE |
| Édition d'annonce | Lien `/announcements/${id}/edit` pointe vers une route inexistante | CRITIQUE |
| Gestion utilisateur admin | Lien `/admin/users/${id}` pointe vers une route inexistante | CRITIQUE |
| Soumission préoccupation | Formulaire sans `action=` sur `<form>` | CRITIQUE |
| Soumission projet | Formulaire sans `action=` sur `<form>` | CRITIQUE |
| Création événement | Formulaire sans `action=` sur `<form>` | CRITIQUE |
| Inspection ZIP réelle | `// TODO: Inspection ZIP côté serveur` dans `uploadDocumentAction` | CRITIQUE |
| Forum | Page stub sans sujet, réponse, signalement | ÉLEVÉE |
| Événements (liste) | Page stub sans données réelles | ÉLEVÉE |
| Projets (liste) | Page stub sans données réelles | ÉLEVÉE |
| Préoccupations (liste) | Page stub sans données réelles | ÉLEVÉE |
| Types TypeScript DB | `database.ts` ne définit que 5 tables sur 16 | ÉLEVÉE |
| Pagination | Seulement `.limit()`, pas de curseur | MOYENNE |
| Rate limiting | Absent (documenté comme à ajouter) | ÉLEVÉE |

---

## 4. Problèmes techniques

### 4.1 Boutons sans action (CRITIQUE)

**`src/app/announcements/page.tsx` (lignes 85-98) :**
Le bouton "Supprimer" affiche une confirmation `window.confirm()` mais n'appelle aucune fonction de suppression (`// TODO: Appeler l'action de suppression`).

**`src/app/concerns/new/page.tsx` :** Le formulaire n'a pas d'attribut `action` sur `<form>`. Le bouton "Soumettre" ne déclenche aucune Server Action.

**`src/app/projects/new/page.tsx` :** Même problème, aucun `action` sur le formulaire.

**`src/app/events/new/page.tsx` :** Même problème, aucun `action` sur le formulaire.

### 4.2 Routes manquantes (CRITIQUE)

Les liens suivants pointent vers des routes qui n'existent pas :
- `/courses/document/${id}/download` (téléchargement de document)
- `/announcements/${id}/edit` (édition d'annonce)
- `/admin/users/${id}` (gestion d'un utilisateur spécifique)

### 4.3 Inspection ZIP absente (CRITIQUE)

Dans `src/features/courses/actions.ts` (ligne 66-67) :
```
// TODO: Inspection ZIP côté serveur (à implémenter avec un worker adapté)
// Pour l'instant, le fichier reste en quarantaine en attendant inspection
```
Aucune vérification réelle n'est effectuée sur :
- La signature ZIP (magic number `PK\x03\x04`)
- L'intégrité CRC des entrées
- Les traversées de chemin (`..`, chemins absolus)
- Les ZIP bombs (ratio de compression, taille décompressée)
- Les archives imbriquées
- Les fichiers exécutables à l'intérieur de l'archive
- La correspondance extension/contenu réel

### 4.4 Types de base de données incomplets (ÉLEVÉE)

`src/types/database.ts` ne définit que `profiles`, `user_roles`, `promotions`, `subjects`, `documents`. Les tables `announcements`, `concerns`, `concern_updates`, `projects`, `project_members`, `events`, `event_registrations`, `forum_categories`, `forum_topics`, `forum_replies`, `notifications`, `reports`, `audit_logs` sont absentes de l'interface TypeScript `Database`.

### 4.5 RLS : admin ne voit pas les documents en attente (ÉLEVÉE)

La politique `documents_select_authenticated` filtre sur `statut_validation = 'VALIDATED'`. Un administrateur qui consulte `/admin/documents` ne verra pas les documents en statut `PENDING` ou `REJECTED`, alors qu'il devrait pouvoir les modérer.

### 4.6 Dépendances non installées (ÉLEVÉE)

`package.json` déclare `@radix-ui/*`, `clsx`, `tailwind-merge`, `class-variance-authority`, `sonner`, `react-hook-form`, `@hookform/resolvers`, `vitest`, mais aucun `node_modules` n'est présent. Le projet ne peut pas être construit ni testé sans `npm install`.

### 4.7 Pas de fichier de configuration vitest (MOYENNE)

Le script `npm run test` exécute `vitest run` mais il n'existe pas de `vitest.config.ts`.

### 4.8 CSP trop permissive (MOYENNE)

`next.config.ts` autorise `script-src 'self' 'unsafe-inline'` et `style-src 'self' 'unsafe-inline'`. Pour une application académique sensible, une CSP plus stricte (nonce ou hash) serait préférable.

### 4.9 Pas de rate limiting (ÉLEVÉe)

Aucun mécanisme de limitation de requêtes sur les endpoints d'authentification, d'upload ou de formulaire. Documenté comme manquant dans `docs/SECURITY.md` mais toujours absent.

### 4.10 Pas de middleware de protection centralisé (MOYENNE)

Chaque page protège individuellement avec `requireClassHubUser()` ou `requireRole()`. Un oubli sur une nouvelle page créerait une faille d'accès. Un middleware Next.js centralisé serait plus robuste.

---

## 5. Vulnérabilités potentielles

| # | Vulnérabilité | Gravité | Emplacement |
|---|--------------|---------|-------------|
| 1 | Bouton suppression sans action (faux sentiment de sécurité) | CRITIQUE | `src/app/announcements/page.tsx` |
| 2 | Formulaires sans action (données saisies perdues) | CRITIQUE | `concerns/new`, `projects/new`, `events/new` |
| 3 | Pas d'inspection réelle du contenu ZIP | CRITIQUE | `src/features/courses/actions.ts` |
| 4 | Routes cibles inexistantes (liens brisés) | CRITIQUE | Plusieurs pages |
| 5 | RLS documents empêche l'admin de voir PENDING/REJECTED | ÉLEVÉE | Migration SQL `documents_select_authenticated` |
| 6 | Type MIME falsifiable côté client pour l'upload ZIP | ÉLEVÉE | `zipFileSchema` vérifie `file.type === "application/zip"` |
| 7 | Pas de rate limiting (brute force, spam) | ÉLEVÉE | Aucune implémentation |
| 8 | CSP `unsafe-inline` sur scripts et styles | MOYENNE | `next.config.ts` |
| 9 | Pas de protection CSRF explicite sur Server Actions | MOYENNE | Dépend de Next.js par défaut |
| 10 | `generateSignedUrl` prend le bucket en paramètre (risque de confusion) | FAIBLE | `src/lib/storage/index.ts` |

---

## 6. Risques liés à Supabase

| Risque | Détail | Gravité |
|--------|--------|---------|
| Bucket `quarantine` accessible | Si les politiques de bucket Storage ne sont pas configurées correctement, les fichiers en quarantaine pourraient être listés ou téléchargés | CRITIQUE |
| Bucket `documents` public par erreur | Un bucket mal configuré rendrait les documents pédagogiques accessibles sans authentification | CRITIQUE |
| Clé `service_role` exposée | Si un développeur ajoute `NEXT_PUBLIC_` devant la clé service_role, elle serait dans le bundle client | CRITIQUE |
| Pas de sauvegarde configurée | Aucune procédure de sauvegarde/restauration n'est implémentée dans le code | ÉLEVÉE |
| RLS mal testé | Les politiques RLS existent mais n'ont pas été testées avec plusieurs comptes réels | ÉLEVÉE |
| Trigger `enforce_registration_invite` | Dépend de `raw_user_meta_data` qui peut être manipulé si l'appel vient directement de l'API Auth sans passer par le formulaire | MOYENNE (atténué par le trigger DB) |

---

## 7. Risques liés aux fichiers

| Risque | Détail | Gravité |
|--------|--------|---------|
| ZIP bomb | Aucune vérification de ratio de compression ou taille décompressée | CRITIQUE |
| Traversée de chemin | Aucun contrôle des noms internes d'entrées ZIP | CRITIQUE |
| Archive chiffrée | Aucun rejet des archives protégées par mot de passe | CRITIQUE |
| Archive imbriquée | Aucun rejet des ZIP contenant d'autres ZIP | CRITIQUE |
| Exécutable dans ZIP | Aucun scan du contenu des archives | CRITIQUE |
| Fichier renommé .zip | Le type MIME peut être falsifié ; un PDF renommé .zip passerait la validation Zod | ÉLEVÉE |
| Taille décompressée excessive | Aucune limite sur la taille totale après extraction | ÉLEVÉE |
| Nombre excessif d'entrées | Aucune limitation du nombre de fichiers dans l'archive | MOYENNE |
| Profondeur excessive | Aucune limitation de l'imbrication de dossiers | MOYENNE |

---

## 8. Plan de correction priorisé

### Phase 1 — Corrections CRITIQUES (bloquantes pour la mise en production)

1. **Implémenter l'action de suppression d'annonce** : Brancher `deleteAnnouncementAction` (déjà existante dans `src/features/announcements/actions.ts`) sur le bouton "Supprimer".
2. **Brancher les formulaires concerns, projets, événements** : Ajouter `action={...}` sur les `<form>` avec les Server Actions correspondantes (à créer).
3. **Créer la route de téléchargement de document** : Route Handler `/api/documents/[id]/download` qui vérifie les permissions et génère une URL signée.
4. **Créer la route d'édition d'annonce** : Page `/announcements/[id]/edit` avec formulaire pré-rempli.
5. **Créer la route de gestion utilisateur admin** : Page `/admin/users/[id]` pour modifier rôle et statut.
6. **Implémenter l'inspection ZIP réelle** : Vérification de signature ZIP, intégrité CRC, détection traversées, rejet archives chiffrées/imbriquées, détection exécutables, limitation taille décompressée.

### Phase 2 — Corrections ÉLEVÉES

7. **Corriger RLS documents** : Ajouter une politique permettant à l'ADMIN de voir tous les documents quel que soit leur statut.
8. **Implémenter le rate limiting** : Sur les endpoints d'authentification, upload et formulaires.
9. **Compléter les types TypeScript DB** : Ajouter toutes les tables manquantes à `src/types/database.ts`.
10. **Créer `vitest.config.ts`** : Configuration pour exécuter les tests.
11. **Installer les dépendances** : `npm install` et vérifier `package-lock.json`.

### Phase 3 — Corrections MOYENNES

12. **Durcir la CSP** : Remplacer `unsafe-inline` par nonce ou hash.
13. **Ajouter un middleware centralisé** : Protection de route au niveau Next.js middleware.
14. **Implémenter la pagination curseur** : Sur les listes de documents, annonces, forum.
15. **Compléter les pages stub** : Forum, événements, préoccupations, projets avec données réelles.

### Phase 4 — Documentation et tests

16. **Écrire `TEST_REPORT.md`** : Résultats des tests exécutés.
17. **Mettre à jour `SECURITY.md`** : Documenter les contrôles réellement implémentés.
18. **Mettre à jour `FILE_UPLOAD_POLICY.md`** : Préciser les limites d'inspection ZIP réelles.
19. **Tester RLS avec plusieurs comptes** : Vérifier l'isolation des données.
20. **Tester l'upload ZIP** : Archives valides, >10 Mo, corrompues, protégées, traversées, imbriquées.

---

## 9. Risques restants après corrections

- Aucun scanner antivirus n'est intégré dans l'environnement gratuit. Les fichiers ZIP doivent rester en quarantaine jusqu'à ce qu'un worker d'inspection soit disponible.
- Les offres gratuites (GitHub, Vercel, Supabase) ont des quotas limités. Une surveillance active est nécessaire.
- La clé `service_role` est nécessaire pour le script d'invitation mais ne doit jamais être dans le frontend.
- Les politiques de bucket Supabase Storage doivent être configurées manuellement dans l'interface Supabase (elles ne sont pas dans le code).

---

## 10. Conclusion

Le projet ClassHub dispose de fondations solides (authentification, RLS, structure modulaire, migrations SQL) mais présente des **problèmes critiques** qui empêchent une mise en production : boutons sans action, formulaires non fonctionnels, routes manquantes, et surtout l'absence d'inspection réelle du contenu ZIP.

**Recommandation :** Ne pas déployer en production avant la résolution des problèmes CRITIQUES identifiés ci-dessus.

**Prochaine étape :** Autorisation pour commencer la Phase 1 (Authentification et Autorisations) puis les corrections critiques.
