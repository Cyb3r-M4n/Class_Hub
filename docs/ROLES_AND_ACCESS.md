# Rôles et droits d’accès

ClassHub utilise cinq rôles hiérarchisés. Un rôle supérieur hérite des accès fonctionnels des rôles inférieurs, sauf lorsqu’une action est réservée explicitement à l’administrateur.

| Rang | Rôle | Accès principaux |
|---:|---|---|
| 5 | **Administrateur** | Tous les espaces; gestion des utilisateurs, rôles et comptes; invitations privées; matières; suppression des contenus; journaux d’audit; modération et validation des documents. |
| 4 | **Modérateur** | Tous les espaces; création d’annonces et d’événements; dépôt de documents; modération du forum et des annonces; examen, validation ou rejet des documents en attente. Pas d’accès à la gestion des comptes, des rôles ni aux outils réservés à l’administration. |
| 3 | **Délégué** | Accès de base, plus les capacités de publication des rôles inférieurs, dont les annonces et événements. Peut déposer des documents et suivre les préoccupations de la promotion. La modération et la gestion administrative restent interdites. |
| 2 | **Enseignant** | Accès de base, publication d’annonces et création d’événements; dépôt de documents pédagogiques. Les documents soumis attendent une validation par un modérateur ou un administrateur. |
| 1 | **Étudiant** | Consultation des ressources validées, annonces, événements et projets; participation au forum; création et suivi de ses préoccupations; dépôt et suppression de ses propres documents. Ne peut ni publier des annonces, ni créer des événements, ni modérer. |

## Espaces disponibles pour les membres actifs

- **Bibliothèque** : consulter les documents validés; déposer un document dans la zone de contrôle. Un document déposé n’est visible dans la bibliothèque qu’après validation.
- **Annonces** : lire les communications. Les rôles Enseignant, Délégué, Modérateur et Administrateur peuvent en publier; un auteur peut modifier ou supprimer ses propres annonces. Modérateur et Administrateur peuvent intervenir sur celles des autres.
- **Demandes / préoccupations** : créer et consulter ses demandes de suivi.
- **Forum** : publier des sujets et réponses, et signaler un sujet. La modération est réservée au Modérateur et à l’Administrateur.
- **Événements** : consulter les événements; les rôles Enseignant et supérieurs peuvent en créer.
- **Projets** : consulter les projets. Leur création et gestion sont réservées au Modérateur et à l’Administrateur.

## Règles d’administration

- Seul l’Administrateur peut générer un lien d’inscription privé. Le compte créé avec ce lien reçoit le rôle **Étudiant** par défaut.
- Seul l’Administrateur peut changer les rôles, suspendre un compte, supprimer les données de la plateforme, gérer les matières ou consulter les journaux d’audit.
- Un administrateur ne peut pas se suspendre lui-même ou retirer son propre rôle; le dernier administrateur actif ne peut pas être supprimé ou rétrogradé.
- Les accès sont contrôlés côté serveur et par les politiques de sécurité Supabase (RLS). Masquer un bouton dans l’interface ne constitue pas le contrôle d’accès.

La hiérarchie est définie dans [`src/lib/permissions/index.ts`](../src/lib/permissions/index.ts); les pages et actions serveur ajoutent les restrictions propres à chaque opération.
