# API et conventions serveur

## État

Aucune API métier n’est encore exposée. Les pages actuelles sont publiques et statiques. Les endpoints seront ajoutés au moment où leurs modules seront implémentés; cette documentation sera mise à jour avec chaque route.

## Contrat à appliquer

- Route Handlers sous `src/app/api/**/route.ts`, seulement lorsqu’une API HTTP est nécessaire; préférer Server Actions pour mutations internes de formulaire.
- Entrée validée avec schéma Zod côté serveur; session lue depuis les cookies et vérifiée côté serveur; permissions vérifiées avant accès à la ressource.
- Réponses d’erreur sans secrets ni détails internes; codes HTTP cohérents; pagination par curseur ou offset plafonné.
- Mutations sensibles journalisées; mutations de session protégées contre requêtes cross-origin selon le mécanisme Next.js et vérification explicite d’origine si nécessaire.
- Aucun endpoint ne retourne une URL de stockage permanente ni ne se fie au nom d’objet envoyé par le client.

## Convention d’erreur

Les APIs retourneront un objet stable `{ error: { code, message } }` pour les erreurs applicatives. Les détails d’exception sont conservés côté serveur dans des journaux expurgés.
