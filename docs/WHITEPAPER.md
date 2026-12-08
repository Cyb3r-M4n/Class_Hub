# Livre blanc — source et interprétation

## Documents de référence

- `ClassHub_Livre_Blanc_Roadmap_V1.md.docx`, version 1.1, novembre 2026.
- `livre_blanc.md`, extraction Markdown fournie dans le dépôt.

Les deux fichiers ont été consultés; le DOCX est lisible et son contenu correspond au Markdown. Ils restent les sources de cadrage. Ce document en résume les exigences pour les décisions d’implémentation.

## Vision

ClassHub centralise les ressources pédagogiques, les annonces, les préoccupations confidentielles, le forum, les projets et les événements d’une promotion. La première promotion vise au moins 80 étudiants; le modèle doit permettre d’ajouter des promotions.

## Principes de livraison

- Construire en phases et obtenir une validation entre elles.
- Les accès sont contrôlés côté serveur et par RLS.
- L’inscription est contrôlée; les rôles privilégiés ne sont jamais choisis par l’utilisateur.
- Documents pédagogiques en ZIP seulement, 10 485 760 octets maximum, inspectés avant publication.
- Stockage privé par défaut; les préoccupations sont confidentielles par défaut.
- Les limites de services gratuits doivent être suivies, sans promesse d’illimité.

## Priorité documentaire

La mission détaillée complète le livre blanc sur les pages publiques, la structure documentaire et les contrôles de sécurité. En cas d’écart, une décision sera inscrite dans `docs/` avant d’implémenter le comportement concerné.
