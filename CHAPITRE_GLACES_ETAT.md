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

## Phase 2 (01/12) : Zone 2 La Forêt des Murmures et Gardien du Blizzard
Fait : carte `foret` (6 clairières reliées par des chemins, bosquet caché avec cache, porte de barrière fermée avant l'arène), nouveaux ennemis loup / chasseur / esprit, trois pierres des murmures veillées par des gardes qui apparaissent à l'approche, mission en 6 étapes, Gardien du Blizzard (boss du Vent d'après l'image de référence, bâton-cyclone), clé du Blizzard enregistrée dans la sauvegarde (`keys.blizzard`, `guardians.blizzard = 'freed'`). Zone 2 jouable après la victoire en zone 1.
Gardien du Blizzard, 4 attaques annoncées une par une : ruée de vent (couloir vert visible 0,85 s), tornades (2, puis 3 sous 50 % de vie, 3 actives au maximum), tempête de neige (zone annoncée 1,1 s puis 4,6 s de dégâts), onde de pression (anneau d'avertissement, saut possible). Sous 50 % de vie : cadences plus courtes, deuxième tempête, deuxième onde.
Testé : mission complète en simulation (win=true, 6 étapes, clé obtenue), combat du boss sur 60 s sans esquive (toutes les attaques se déclenchent, aucun doublon de dégâts visible), accessibilité de tous les points de la carte, régression niveau 1 (a1, a3) et zone 1 : victoires, aucune erreur de page.
Limites : décor de la forêt = tuiles de glace avec arbres morts (pas de décor de forêt dédié) ; équilibrage du boss non joué à la main ni sur mobile ; le Gardien libéré n'est pas encore un personnage jouable (déblocage prévu dans la phase des personnages) ; aucune animation SpriteForge intégrée.

## Phase 3 (01/12 soir) : Zone 3 Iskarya, compagnons, carte
Fait : carte Iskarya (portes, salle de commandement, quartiers, archives avec passage secret, atelier, entraînement, infirmerie), mission en 11 étapes (assaut, trois dirigeants, épreuve du Commandant en 3 parties, archives, Représentante, choix du compagnon), compagnons Commandant masqué / Gardien du savoir / Représentante avec IA, K.-O. et réanimation de 2 s. Testé : mission complète win=true. Réanimation mesurée : 1,9 s reste K.-O., 2,1 s relevé, relâcher remet à zéro (Commandant et Gardien du savoir ; la Représentante non confirmée dans le test).
Limites : le Gardien du savoir exige 7 archives et seules 3 existent (zone 3), il reste donc non recruté ; la Représentante exige 3 survivants sauvés en zone 1 ; compagnons non joués à la main ; une anomalie vue en test (un loup semble retrouver sa vie) reste à expliquer ; compagnon choisi non sélectionnable hors zone 3 ; zones 4 à 6 non jouables.
