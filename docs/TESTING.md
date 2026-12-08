# Stratégie de tests

## Couches

- Tests unitaires des validations, permissions et règles de nommage.
- Tests d’intégration avec Supabase local ou projet dédié non-production : plusieurs utilisateurs/rôles, policies SELECT/INSERT/UPDATE/DELETE.
- Test SQL pgTAP `supabase/tests/auth_roles_rls.test.sql` pour inscription ouverte, rôle étudiant forcé, nettoyage des métadonnées de rôle, isolement des profils et refus d’attribution de rôle.
- Tests de parcours navigateur pour connexion, bibliothèque, préoccupations, forum, projets et administration à mesure de leur livraison.
- Tests d’upload sur archives valides, trop volumineuses, mal nommées, corrompues, chiffrées, traversées, imbriquées et dépassements de décompression.

## Barrières minimales avant production

`npm run lint`, `npm run typecheck`, tests unitaires/intégration et `npm run build`. Tester les refus d’accès en base, pas seulement l’absence de bouton. Vérifier mobile, clavier, labels, focus, contrastes et erreurs de formulaire.

## Environnement

Ne jamais exécuter les tests destructifs contre une base de production. Utiliser des identifiants fictifs, isoler les buckets de test, nettoyer les données de test sans toucher à la production. Les résultats doivent être consignés avec commande, résultat et limites.

Les tests pgTAP doivent être exécutés avec `supabase start`, puis `supabase test db` sur l’instance locale configurée par `supabase/config.toml`. Ils ne sont pas validés tant que ces commandes n’ont pas été exécutées; Supabase CLI et un moteur Docker compatible sont nécessaires.
