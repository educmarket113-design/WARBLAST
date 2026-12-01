# Chapitre « Les Terres du Zéro Éternel » : état d'avancement (niveau 2, Royaume des Glaces)

Source : plan fourni le 30/11 (docx). Règle de suivi : seul ce qui a été joué en test est marqué « fait ».
Le Royaume du Feu (deux chapitres plus tard) n'est pas développé. La zone 7 reste verrouillée.

## Fait (testé en jeu headless, 01/12)
- Chapitre déclaré dans le niveau 2 du Road Game (`roadice.js`) : six zones listées, seule la zone 1 est jouable, les autres affichent « Bientôt ».
- Thème de glace : sol, falaises, cristaux, arbres morts, ruines, crevasses, neige et rafales, couleurs des ennemis passées au bleu acier, givre sur les corps, musique `frost`.
- Zone 1 « Les Marches du Givre » : carte, 6 étapes (ligne de défense, brèche, fort, 3 survivants à libérer dans des cages de glace, cristal de corruption, porte du Givre), embuscade, élite, caisses, caches, pisteurs de blizzard déclenchés à la 2e libération.
- Deux nouveaux ennemis : lancier de givre et pisteur de blizzard.
- Test : mission terminée en 772 images (win = true), 3 survivants, 1 cristal détruit, 0 erreur de page ; tous les points de la carte sont atteignables depuis le départ.

## En cours
- Boss de Glace (Dieu du Zéro Éternel) : apparence dessinée d'après l'image de référence dans `roadboss.js` (couronne de cristaux, lance de cristal du Zéro, flocons). Visage sauvage (paupières obliques, regard qui brille, gueule à crocs, cicatrice) aussi sur le Gardien des Tempêtes et le Seigneur de la Foudre. Seule l'apparence existe : pas de capacités, pas de combat, pas encore placé dans une zone.
- Animation des piques de glace : image clé ouverte dans SpriteForge pour retouche, pas encore intégrée au jeu.

## Non commencé
- Zones 2 à 6 (Forêt des Murmures, Iskarya, Lac des Mille Reflets, Jardins de Cristal, Citadelle du Roi Dévoré).
- Trois gardiens élémentaires (Blizzard, Givre, Froid absolu) et leurs clés.
- Trois dirigeants de la résistance, compagnon unique avec réanimation en 2 s.
- Mini-boss Commandant des armées glacées (trois formes).
- Boss suprême Dieu du Zéro Éternel (cinq capacités révélées progressivement, arène à phases).
- Scène de trahison et perte d'un niveau de personnage, libération partielle, portail.
- Règles de déblocage des personnages (mini-boss, gardiens, choix gratuit permanent du boss).
- Zone 7 (verrouillée).

## Limites connues de la zone 1
- Le test déplace le joueur : le parcours à pied n'a pas été joué à la main.
- Performance mobile non mesurée sur cette carte.
- Textes narratifs courts, à valider.
