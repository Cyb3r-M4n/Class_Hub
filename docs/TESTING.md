# Stratégie de tests

## Couches

- Tests unitaires des validations, permissions et règles de nommage.
- Tests d’intégration avec Supabase local ou projet dédié non-production : plusieurs utilisateurs/rôles, policies SELECT/INSERT/UPDATE/DELETE.
- Tests Vitest `src/features/auth/invitations.test.ts` pour les données d’invitation et le stockage du jeton dans le fragment URL. Test SQL pgTAP `supabase/tests/auth_roles_rls.test.sql` pour l’invitation email liée, l’usage unique, le rôle étudiant forcé, l’isolement des profils et le refus d’attribution de rôle.
- Tests de parcours navigateur pour connexion, bibliothèque, préoccupations, forum, projets et administration à mesure de leur livraison.
- Tests d’upload sur archives valides, trop volumineuses, mal nommées, corrompues, chiffrées, traversées, imbriquées et dépassements de décompression.
- Tester les images d’emploi du temps : JPG/PNG A4 paysage acceptées, image usurpée ou portrait refusée, et remplacement hebdomadaire visible pour les utilisateurs connectés; seuls Admin, Délégué et Modérateur peuvent publier.
- Tester les notifications : l’ouverture d’une notification la marque comme lue et la retire du centre; « Tout marquer comme lu » retire toutes les notifications affichées et remet le compteur à zéro.

## Vérification multi-navigateurs

Avant une mise en production, effectuer les parcours essentiels dans les deux dernières versions de Chrome (ordinateur et Android), Edge, Firefox, Safari et Safari sur iOS : connexion, tableau de bord, navigation, formulaires et cloche de notifications. Vérifier l’absence d’erreurs dans la console et le chargement à 320, 390, 768 px et sur ordinateur. Sur mobile, vérifier que la navigation fixe ne masque pas le contenu, que « Plus » ouvre un menu visible au-dessus de la barre, que ses liens sont activables au toucher et au clavier, et que les cartes de la bibliothèque exposent le titre, le type, la matière, la date et le téléchargement. Vérifier que les flocons et lumières ne masquent aucune commande et que leurs animations sont arrêtées avec `prefers-reduced-motion`. Les badges d’icône, le presse-papiers et les notifications push doivent aussi être vérifiés avec leurs solutions de repli; les notifications push sur iPhone/iPad demandent iOS 16.4 ou plus récent et l’installation à l’écran d’accueil.

## Barrières minimales avant production

`npm run lint`, `npm run typecheck`, tests unitaires/intégration et `npm run build`. Tester les refus d’accès en base, pas seulement l’absence de bouton. Vérifier mobile, clavier, labels, focus, contrastes et erreurs de formulaire.

## Environnement

Ne jamais exécuter les tests destructifs contre une base de production. Utiliser des identifiants fictifs, isoler les buckets de test, nettoyer les données de test sans toucher à la production. Les résultats doivent être consignés avec commande, résultat et limites.

Les tests pgTAP doivent être exécutés avec `supabase start`, puis `supabase test db` sur l’instance locale configurée par `supabase/config.toml`. Ils ne sont pas validés tant que ces commandes n’ont pas été exécutées; Supabase CLI et un moteur Docker compatible sont nécessaires.
