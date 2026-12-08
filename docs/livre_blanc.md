CLASSHUB

LIVRE BLANC

ET FEUILLE DE ROUTE

Plateforme numérique de gestion,

de communication et de collaboration académique

Centraliser. Communiquer. Collaborer. Progresser.

Version 1.1  |  Novembre 2026

Document de cadrage fonctionnel et technique

 

Fiche d'identité du projet

Élément	Description

Nom	ClassHub

Nature	Plateforme web académique et collaborative

Public cible	Étudiants, délégués, enseignants, modérateurs et administration

Population initiale	Au moins 80 étudiants, avec possibilité d'évolution

Périmètre initial	Une promotion, avec une architecture évolutive vers plusieurs promotions

Technologies principales	Next.js, TypeScript, Supabase, PostgreSQL, Tailwind CSS

Hébergement visé	Offres gratuites au démarrage, sous réserve de leurs conditions et quotas

Règle de téléversement	Archives ZIP de 10 Mo maximum pour les documents ; images autorisées séparément selon des règles dédiées

Version du document	1.1 — intégration de la politique de téléversement ZIP



Sommaire

•	1. Résumé exécutif et vision

•	2. Problématique et objectifs

•	3. Utilisateurs, rôles et permissions

•	4. Périmètre fonctionnel

•	5. Politique de téléversement et nommage

•	6. Architecture technique

•	7. Modèle de données

•	8. Sécurité et protection des données

•	9. Expérience utilisateur et identité visuelle

•	10. Hébergement, coûts et limites

•	11. Roadmap de réalisation

•	12. Tests et critères d'acceptation

•	13. Gouvernance et exploitation

•	14. Évolutions futures

•	15. Livrables et indicateurs de réussite

•	16. Directives de développement pour Codex

1\. Résumé exécutif et vision

ClassHub est une plateforme numérique destinée à centraliser les ressources pédagogiques, organiser la communication et faciliter la collaboration au sein d'une promotion informatique. Elle met à disposition un espace commun aux étudiants et aux responsables de la promotion, avec des fonctionnalités adaptées à leurs rôles.

Le projet vise une première mise en service pour une communauté d'au moins 80 étudiants. L'architecture devra toutefois permettre d'accueillir ultérieurement plusieurs classes ou promotions sans devoir reconstruire entièrement l'application.

Vision

Faire de ClassHub le point central de la vie académique et collaborative de la promotion : un endroit fiable où retrouver les informations, partager des ressources, demander de l'aide et valoriser les réalisations.



2\. Problématique et objectifs

2.1 Problématique

Les informations d'une promotion sont souvent dispersées entre messageries, groupes de discussion, documents partagés individuellement et communications orales. Cette dispersion rend difficile la recherche des anciens cours, le suivi des annonces et la conservation de l'historique.

2.2 Objectifs généraux

•	Centraliser les cours, exercices, travaux pratiques et autres documents.

•	Améliorer la communication entre étudiants, délégués, enseignants et administration.

•	Permettre le dépôt et le suivi structuré des préoccupations.

•	Valoriser les projets et compétences des étudiants.

•	Organiser les événements, échéances et activités de la promotion.

•	Encourager l'entraide à travers un forum.

•	Fournir des outils d'administration et de modération adaptés.

•	Maintenir une plateforme simple, responsive, sécurisée et raisonnable en coûts.

3\. Utilisateurs, rôles et permissions

Rôle	Responsabilités principales

Visiteur	Consulter uniquement les pages et contenus explicitement publics.

Étudiant	Consulter les ressources, participer au forum, publier selon les règles et suivre ses demandes.

Délégué	Publier des annonces autorisées et suivre les préoccupations qui lui sont attribuées.

Modérateur	Examiner les signalements et modérer les discussions.

Enseignant	Publier ou gérer les ressources pédagogiques dans son périmètre.

Administrateur	Gérer les utilisateurs, rôles, contenus, paramètres et opérations administratives.



Les permissions doivent être appliquées côté serveur et dans PostgreSQL avec Row Level Security (RLS). Un utilisateur ne doit jamais pouvoir s'attribuer lui-même un rôle privilégié. Les rôles sensibles sont attribués par une procédure administrative contrôlée.

4\. Périmètre fonctionnel

4.1 Tableau de bord

•	Afficher les annonces récentes, cours récemment ajoutés, prochains événements, discussions récentes et notifications.

•	Adapter les raccourcis et informations selon le rôle de l'utilisateur.

4.2 Bibliothèque pédagogique

•	Classer les documents par matière, niveau, semestre, chapitre et type.

•	Rechercher, consulter et télécharger les ressources autorisées.

•	Afficher le nom du fichier, sa catégorie, son auteur et sa date de publication.

•	Appliquer la politique ZIP obligatoire aux documents pédagogiques.

4.3 Annonces et communication

•	Publier des annonces catégorisées, datées et éventuellement prioritaires.

•	Conserver un historique consultable.

•	Notifier les utilisateurs concernés sans multiplier les notifications inutiles.

4.4 Gestion des préoccupations

•	Permettre à un étudiant de soumettre une préoccupation avec une référence de suivi.

•	Gérer les statuts : nouvelle, en cours, en attente, résolue et clôturée.

•	Conserver les mises à jour et réponses.

•	Limiter l'accès à l'étudiant concerné et aux responsables autorisés ; confidentialité par défaut.

4.5 Projets étudiants

•	Présenter le titre, la description, les auteurs, les technologies et la date de publication.

•	Permettre l'ajout de liens vers des dépôts GitHub.

•	Prévoir une modération avant toute publication publique.

4.6 Événements et calendrier

•	Répertorier examens, devoirs, présentations, réunions, conférences et ateliers.

•	Afficher les dates, descriptions, lieux ou modalités lorsqu'ils sont connus.

4.7 Forum d'entraide

•	Créer des discussions et réponses classées par catégories.

•	Permettre la recherche, le signalement et la modération.

•	Permettre de marquer une réponse comme solution lorsque cela est pertinent.

4.8 Notifications

•	Notifier les annonces, réponses, mises à jour de préoccupations et événements importants.

•	Privilégier les notifications internes au lancement.

4.9 Administration

•	Gérer les utilisateurs, rôles, matières, contenus et signalements.

•	Consulter des statistiques simples et les journaux d'actions sensibles.

•	Surveiller l'utilisation du stockage et les quotas du service.

5\. Politique de téléversement et nommage

Règle de base

Les documents pédagogiques et les pièces jointes documentaires doivent être transmis sous forme d'archives ZIP. La taille maximale de chaque archive est de 10 Mo (10 485 760 octets). Les images de profil et images de présentation peuvent conserver leurs formats image usuels, avec une limite et une validation spécifiques.



5.1 Formats et périmètre

Catégorie	Règle

Cours, TD, TP, examens, corrigés, supports, rapports	Archive ZIP obligatoire, 10 Mo maximum.

Projets étudiants et pièces jointes documentaires	ZIP obligatoire lorsque des fichiers sont joints.

Avatar et image de profil	PNG, JPG ou WEBP autorisés ; validation et limite dédiées.

Images de présentation d'un projet	PNG, JPG ou WEBP autorisés ; validation et limite dédiée.



5.2 Convention officielle de nommage

TYPE\_MATIERE\_NIVEAU\_CHAPITRE\_DESCRIPTION.zip

Exemple : COURS\_ALGO\_L1\_CH01\_INTRO.zip

Champ	Signification	Exemple

TYPE	Nature de la ressource	COURS

MATIERE	Code court de la matière	ALGO

NIVEAU	Niveau ou année	L1

CHAPITRE	Chapitre ou unité	CH01

DESCRIPTION	Précision courte	INTRO



5.3 Codes de types recommandés

Code	Signification

COURS	Cours

TD	Travaux dirigés

TP	Travaux pratiques

EXAMEN	Sujet d'examen

CORRIGE	Corrigé

SUPPORT	Support complémentaire

PROJET	Projet étudiant ou collectif

RAPPORT	Rapport



5.4 Exemples de noms conformes

•	COURS\_ALGO\_L1\_CH01\_INTRO.zip

•	COURS\_RESEAUX\_L1\_CH02\_TCP\_IP.zip

•	TD\_MATHS\_L1\_CH03\_MATRICES.zip

•	TP\_PYTHON\_L1\_CH01\_VARIABLES.zip

•	EXAMEN\_BDD\_L1\_SESSION1.zip

•	PROJET\_WEB\_L1\_CLASSHUB.zip

•	SUPPORT\_CYBER\_L1\_CH02\_CRYPTOGRAPHIE.zip

5.5 Contrôles de sécurité des archives

•	Vérifier l'extension, la taille réelle du fichier et la cohérence du type de contenu.

•	Refuser les archives ZIP invalides, corrompues ou protégées par mot de passe.

•	Inspecter les noms et chemins internes afin de bloquer les traversées de répertoires.

•	Définir une taille totale maximale après décompression, un nombre maximal d'entrées et une profondeur d'imbrication limitée.

•	Refuser les formats et contenus non autorisés, notamment les exécutables et scripts non nécessaires.

•	Ne jamais exécuter automatiquement les fichiers contenus dans une archive.

•	Analyser les archives dans un environnement serveur contrôlé ; utiliser un antivirus ou un scanner adapté si disponible.

•	Ne rendre le document disponible qu'après validation complète des contrôles.

•	Conserver les archives dans des espaces Supabase Storage privés lorsque leur accès n'est pas public.

•	Vérifier les autorisations avant chaque téléchargement et utiliser des URL signées à durée limitée pour les ressources privées.

Précision de sécurité

Le ZIP n'est pas une protection antivirus. Une archive peut contenir un fichier malveillant ou une archive démesurée après extraction. La validation du contenu, les limites de décompression et les contrôles d'accès restent obligatoires.



6\. Architecture technique

Technologie	Rôle

Next.js (App Router)	Application web, pages et opérations serveur.

TypeScript	Typage et réduction des erreurs.

Tailwind CSS	Système de styles responsive.

shadcn/ui	Composants d'interface réutilisables.

Supabase Auth	Authentification et gestion des sessions.

PostgreSQL / Supabase	Base de données relationnelle.

Supabase Storage	Stockage des archives et images.

Supabase Realtime	Actualisations ciblées lorsque nécessaires.

GitHub	Versionnement, revue et historique du code.

Vercel	Hébergement de l'application Next.js.



6.1 Architecture logique

Le navigateur utilise l'application Next.js. Les opérations sensibles sont réalisées côté serveur après vérification de la session et des permissions. Supabase fournit l'authentification, PostgreSQL et le stockage. Les politiques RLS appliquent une seconde couche de contrôle au niveau des données.

6.2 Structure indicative du dépôt

classhub/

├── docs/

│   ├── WHITEPAPER.md

│   ├── ROADMAP.md

│   ├── SPECIFICATIONS.md

│   ├── ARCHITECTURE.md

│   ├── DATABASE.md

│   ├── SECURITY.md

│   ├── FILE\_UPLOAD\_POLICY.md

│   └── TESTING.md

├── public/

├── src/

│   ├── app/

│   ├── components/

│   ├── features/

│   ├── lib/

│   │   ├── supabase/

│   │   ├── auth/

│   │   ├── permissions/

│   │   └── validations/

│   ├── hooks/

│   ├── types/

│   └── utils/

├── supabase/

│   ├── migrations/

│   ├── seed.sql

│   └── tests/

├── tests/

├── .env.example

└── README.md

7\. Modèle de données

Table	Description

profiles	Profils utilisateurs liés aux comptes d'authentification.

roles	Rôles et responsabilités.

subjects	Matières et unités pédagogiques.

documents	Métadonnées des ressources et références de stockage.

announcements	Annonces et communications.

concerns	Préoccupations soumises par les étudiants.

concern\_updates	Historique et réponses aux préoccupations.

projects	Projets présentés par les étudiants.

project\_members	Relations entre projets et membres.

events	Événements et échéances.

event\_registrations	Inscriptions ou participations.

forum\_categories	Catégories du forum.

forum\_topics	Discussions.

forum\_replies	Réponses aux discussions.

notifications	Notifications internes.

reports	Signalements de contenus.

audit\_logs	Journal des opérations sensibles.



Le schéma définitif devra inclure des clés primaires, clés étrangères, contraintes, index, règles de suppression et politiques RLS. Les fichiers seront référencés par leur chemin de stockage et leurs métadonnées ; le contenu binaire ne sera pas stocké directement dans les tables métier.

8\. Sécurité et protection des données

8.1 Authentification et sessions

•	Prévoir inscription contrôlée, connexion, déconnexion et réinitialisation du mot de passe.

•	Vérifier les sessions côté serveur pour les pages et opérations privées.

•	Ne pas faire confiance aux rôles fournis par le navigateur.

8.2 Autorisations et RLS

•	Activer RLS sur toutes les tables exposées à l'application.

•	Écrire des politiques minimales par rôle et par opération.

•	Tester explicitement les accès autorisés et refusés avec plusieurs profils.

•	Empêcher les étudiants de lire les préoccupations privées d'autres étudiants.

8.3 Secrets et configuration

•	Ne jamais exposer la clé Supabase service\_role dans le navigateur.

•	Ne pas committer les fichiers .env contenant des secrets.

•	Utiliser des variables d'environnement distinctes pour développement et production.

•	Documenter les secrets requis dans un fichier .env.example sans valeur réelle.

8.4 Protection applicative

•	Valider toutes les entrées côté serveur.

•	Limiter les tentatives sensibles et prévenir les abus.

•	Utiliser des messages d'erreur qui ne divulguent pas d'informations internes.

•	Mettre à jour les dépendances et examiner les alertes de sécurité.

8.5 Journalisation et sauvegardes

•	Journaliser les changements de rôles et les opérations administratives sensibles.

•	Prévoir une procédure de sauvegarde et de restauration.

•	Limiter les données personnelles collectées à ce qui est nécessaire.

•	Définir une durée de conservation et une procédure de suppression des données.

9\. Expérience utilisateur et identité visuelle

L'interface doit être moderne, claire, cohérente et utilisable sur smartphone, tablette et ordinateur. Le responsive design doit être pris en compte dès la conception.

Élément	Orientation proposée

Identité	ClassHub — Centraliser. Communiquer. Collaborer. Progresser.

Couleur principale	Bleu foncé pour la confiance et la lisibilité.

Couleur secondaire	Bleu pour les actions et éléments interactifs.

Surfaces	Blanc et gris clair pour structurer les contenus.

États	Couleurs distinctes et accessibles pour succès, avertissement et erreur.

Navigation	Menu simple, cohérent et adapté aux petits écrans.



Les formulaires doivent expliquer les champs attendus, afficher les erreurs clairement et donner un retour sur le téléversement : taille, format, nommage et résultat des contrôles.

10\. Hébergement, coûts et limites

L'objectif est de commencer avec des offres gratuites, notamment GitHub, Vercel et Supabase, sous réserve de leurs conditions d'utilisation, quotas et éventuelles restrictions. Aucune offre gratuite ne doit être considérée comme illimitée ou garantie à long terme.

•	Utiliser le sous-domaine gratuit fourni par l'hébergeur au lancement.

•	Surveiller les quotas de base de données, stockage, bande passante et fonctions.

•	Limiter les fichiers documentaires à 10 Mo par archive.

•	Compresser les images et éviter les doublons.

•	Paginer les listes et charger les données à la demande.

•	Limiter les mises à jour temps réel aux écrans qui en ont réellement besoin.

•	Prévoir un plan de migration ou d'optimisation si les quotas gratuits sont atteints.

11\. Roadmap de réalisation

La durée globale est estimée à environ 5 à 7 semaines selon la disponibilité, la complexité réelle et les corrections nécessaires. Une phase n'est considérée comme terminée qu'après vérification de ses critères.

Phase	Durée indicative	Travaux et livrable

0 — Préparation	2 à 3 jours	Valider les exigences, rôles, périmètre, dépôt GitHub et environnement. Livrable : cadrage validé.

1 — Fondations	3 à 4 jours	Initialiser Next.js, TypeScript, UI, Supabase, variables et migrations. Livrable : application initiale.

2 — Authentification et sécurité	4 à 5 jours	Comptes, profils, rôles, protections de routes, RLS et tests. Livrable : accès contrôlés.

3 — Espace pédagogique	5 à 7 jours	Tableau de bord, matières, bibliothèque ZIP, annonces et recherche. Livrable : espace pédagogique.

4 — Collaboration	5 à 7 jours	Préoccupations, forum, signalements et notifications. Livrable : espace collaboratif.

5 — Projets et événements	4 à 5 jours	Projets étudiants, membres, calendrier et événements. Livrable : espace de valorisation.

6 — Administration	4 à 5 jours	Utilisateurs, rôles, modération, statistiques, journalisation et stockage. Livrable : panneau admin.

7 — Tests et déploiement	5 à 7 jours	Tests fonctionnels, sécurité, responsive, corrections et mise en ligne. Livrable : première version.



12\. Tests et critères d'acceptation

Domaine	Critère d'acceptation

Authentification	Connexion, déconnexion et récupération de compte fonctionnelles.

Rôles	Chaque profil ne peut effectuer que les actions autorisées.

RLS	Les données privées ne sont pas accessibles à un autre utilisateur non autorisé.

Téléversement	Un ZIP conforme de moins de 10 Mo peut être soumis.

Limite	Toute archive supérieure à 10 Mo est refusée côté interface et côté serveur.

Nommage	Les noms ne respectant pas la convention sont refusés ou corrigés avant soumission.

Archive	Archives invalides, chiffrées, dangereuses ou dépassant les limites d'extraction refusées.

Images	Seuls les formats image autorisés sont acceptés dans les champs dédiés.

Forum	Création, réponse, recherche et modération testées.

Préoccupations	Confidentialité et cycle de traitement vérifiés.

Responsive	Les parcours essentiels fonctionnent sur smartphone et ordinateur.

Administration	Actions sensibles protégées et journalisées.



Les tests de sécurité doivent inclure des essais avec plusieurs comptes et rôles, des tentatives d'accès direct à des ressources privées, des fichiers mal nommés, des archives invalides et des archives dont la taille décompressée dépasse les limites.

13\. Gouvernance et exploitation

•	Le délégué assure la communication et le suivi des demandes relevant de son mandat.

•	Les modérateurs examinent les signalements et appliquent les règles de publication.

•	Les enseignants gèrent les ressources pédagogiques de leur périmètre.

•	L'administrateur gère les comptes, les rôles et les paramètres techniques.

•	Les étudiants utilisent la plateforme conformément à une charte d'utilisation.

•	Les données sensibles et préoccupations ne sont pas publiées par défaut.

•	Une procédure doit exister pour corriger une erreur, retirer un contenu et restaurer une sauvegarde.

14\. Évolutions futures

•	Prise en charge de plusieurs promotions et filières.

•	Quiz et exercices pédagogiques.

•	Suivi des devoirs et échéances.

•	Application web progressive (PWA).

•	Notifications par courrier électronique.

•	Statistiques avancées et tableaux de bord par promotion.

•	Intégrations avec des outils pédagogiques externes.

Ces évolutions ne doivent pas retarder la livraison d'une première version stable et utile.

15\. Livrables et indicateurs de réussite

15.1 Livrables

•	Code source complet et dépôt GitHub documenté.

•	Application déployée et configuration des environnements.

•	Schéma de base de données et migrations SQL.

•	Politiques RLS et tests associés.

•	Documentation technique et guide utilisateur.

•	Guide administrateur et règles de gouvernance.

•	Politique de téléversement et convention de nommage.

•	Rapport de tests fonctionnels et de sécurité.

•	Procédure de sauvegarde et de restauration.

15.2 Indicateurs initiaux

•	Au moins 80 étudiants peuvent accéder à la plateforme.

•	Les ressources pédagogiques sont centralisées et recherchables.

•	Les annonces officielles disposent d'un espace dédié.

•	Les préoccupations peuvent être suivies de manière confidentielle.

•	Les projets et événements sont consultables.

•	Aucun téléversement documentaire supérieur à 10 Mo n'est accepté.

•	Les tests d'accès ne révèlent pas de lecture non autorisée des données privées.

•	Les parcours essentiels sont utilisables sur smartphone.

16\. Directives de développement pour Codex

Codex doit être utilisé comme assistant de développement, avec une validation humaine à chaque étape. Il ne doit pas générer l'application entière en une seule opération.

1\.	Lire les documents de référence avant toute modification importante.

2\.	Respecter le périmètre, l'architecture et les conventions définis.

3\.	Travailler par petites tâches cohérentes et proposer un résumé des changements.

4\.	Créer ou mettre à jour les tests pour chaque fonctionnalité critique.

5\.	Ne jamais désactiver RLS pour contourner une erreur.

6\.	Ne jamais exposer la clé service\_role ou d'autres secrets.

7\.	Respecter la limite ZIP de 10 Mo et les contrôles de décompression.

8\.	Ne jamais exécuter le contenu d'une archive téléversée.

9\.	Ne jamais supprimer ou réinitialiser des données de production sans autorisation explicite.

10\.	Signaler les hypothèses, risques, dépendances et limites rencontrés.

11\.	Faire valider chaque phase avant de commencer la suivante.

Conclusion

ClassHub doit devenir un outil fiable au service de la communauté académique. Sa réussite dépendra de la qualité de l'expérience utilisateur, de la sécurité des données, de la simplicité de gestion et de son adoption par les membres de la promotion. Le projet sera construit progressivement : poser des fondations solides, sécuriser les accès, livrer les modules essentiels, tester puis améliorer.

ClassHub

Un espace commun pour apprendre, partager et construire ensemble.





