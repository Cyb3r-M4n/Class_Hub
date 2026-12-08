# Spécifications fonctionnelles

## Acteurs

Visiteur (contenu explicitement public), STUDENT, DELEGATE, MODERATOR, TEACHER et ADMIN. L’autorité vient des données serveur; aucune valeur de rôle client n’est fiable.

## Modules

- Site public : accueil, présentation, fonctionnalités, confidentialité, connexion et demande d’accès.
- Dashboard adapté au rôle : annonces, ressources récentes, événements, discussions et notifications autorisés.
- Bibliothèque : matière, niveau, semestre, chapitre, type, recherche, filtres et historique. Documents en ZIP conforme à `FILE_UPLOAD_POLICY.md`.
- Annonces : catégories, publication autorisée, épinglage et historique.
- Préoccupations : référence de suivi, états NEW, IN_PROGRESS, WAITING, RESOLVED, CLOSED; auteur et responsables assignés seulement.
- Projets : auteurs/membres, technologies, liens, images de présentation et modération préalable configurable.
- Événements : dates, modalité/lieu, catégorie et inscriptions facultatives.
- Forum : catégories initiales du livre blanc, sujets, réponses, recherche, pagination, signalements et solution acceptée.
- Notifications internes : événements utiles, sans polling fréquent ni Realtime global.
- Administration : utilisateurs, rôles, sujets, ressources, annonces, modération, événements, audit et stockage.

## Règles transversales

Pagination serveur pour les listes; validation Zod côté serveur; formulaires accessibles; états de chargement et erreurs explicites; confirmations pour suppression; collecte minimale de données. Aucun contenu privé n’est rendu public par défaut.

## Inscription et rôles

Inscription par lien privé généré par un administrateur, lié à l’email et utilisable une fois sous sept jours. L’utilisateur choisit son mot de passe après validation du lien; l’inscription publique est désactivée. Il commence étudiant et ne choisit pas de rôle. Les attributions privilégiées utilisent une procédure serveur restreinte et auditée. Les pouvoirs du délégué sur les préoccupations sont limités aux dossiers explicitement assignés ou relevant d’une portée autorisée.
