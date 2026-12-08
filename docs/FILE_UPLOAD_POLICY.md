# Politique de téléversement

## Règle documentaire

Les documents pédagogiques et pièces jointes documentaires sont des ZIP, au maximum 10 485 760 octets. PDF ou autres fichiers transmis seuls sont refusés. Avatars et visuels de projet sont les seules exceptions : PNG, JPG/JPEG ou WEBP, avec validation d’image dédiée et limites distinctes à fixer avant leur implémentation.

Convention : `TYPE_MATIERE_NIVEAU_CHAPITRE_DESCRIPTION.zip`. Types autorisés : `COURS`, `TD`, `TP`, `EXAMEN`, `CORRIGE`, `SUPPORT`, `PROJET`, `RAPPORT`. Les autres champs sont des codes ASCII majuscules/chiffres séparés par `_`, sans espace, accent, point, barre oblique ni caractère spécial. L’UI pourra générer le nom à partir de champs normalisés; le serveur valide chaque champ et la cohérence métier.

## Limites initiales proposées

| Contrôle | Valeur initiale |
|---|---:|
| Archive reçue | 10 485 760 octets |
| Taille totale extraite | 104 857 600 octets (100 MiB) |
| Taille extraite d’une entrée | 26 214 400 octets (25 MiB) |
| Nombre maximal d’entrées | 500 |
| Profondeur maximale | 8 |
| ZIP imbriqué | Refusé |

Ces limites sont appliquées par l’inspection côté serveur. Les paramètres de bucket Supabase imposent un plafond additionnel quand disponible; ils ne remplacent pas la validation.

## Cycle de traitement obligatoire

1. Contrôle UI indicatif (format, nom et taille) pour aider l’utilisateur.
2. Vérification serveur de session, rôle, matière et quota avant upload.
3. Le serveur délivre un jeton temporaire lié à un chemin aléatoire; le navigateur envoie directement le ZIP vers le bucket privé de quarantaine Supabase, sans faire transiter les octets par une fonction Vercel.
4. Le serveur relit l’objet de quarantaine, inspecte sa signature, son intégrité CRC, le chiffrement, les chemins absolus/`..`, liens symboliques, extensions, taille extraite, ratio de compression, nombre et profondeur, sans exécuter le contenu.
5. Si l’inspection réussit, créer la ligne en attente d’approbation; sinon supprimer l’objet. Le bucket doit imposer sa limite de 10 MiB.
6. Refuser archives corrompues, chiffrées, imbriquées, fichiers exécutables/scripts non autorisés ou types non présents dans une liste blanche versionnée.
7. Si un scanner est configuré, scanner avant publication et enregistrer son résultat/version. Sans scanner, documenter explicitement l’analyse absente; ne pas déclarer le fichier sûr.
8. Après approbation, déplacer le fichier de la quarantaine vers le bucket documents; en cas de rejet, retirer le fichier et garder son statut de rejet.
9. Télécharger via une route serveur qui vérifie l’état validé et crée une URL signée courte.

La validation actuelle s’exécute de façon synchrone dans une Server Action Next.js. Elle limite les archives reçues à 10 MiB et le contenu décompressé à 100 MiB au total. Elle n’est pas isolée dans un worker et aucun antivirus n’est intégré. Elle ne garantit donc pas l’absence de malware. Avant une ouverture publique ou une hausse des limites, déplacer l’inspection dans un worker isolé et ajouter un scanner antivirus. Sans scanner, conserver l’approbation manuelle et ne pas déclarer un fichier sûr.
