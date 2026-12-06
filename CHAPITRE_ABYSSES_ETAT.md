# Niveau 3 : Royaume des Abysses, état du chapitre

Date : 2026-12-06. Acte 1 « La Cité engloutie » jouable. Tout le reste est en attente.

## Source
Le cahier des charges reçu est tronqué à la partie VIII (point 24, « Carte centrale et cinq territoires »). Seul l'Acte 1 est spécifié. L'Acte 2 est un emplacement non jouable (`playable:false`).

## Règle de création
Les cinq monstres colossaux et le Roi des Abysses ne sont pas créés. Une image de référence par personnage est demandée à l'utilisateur, séparément. Les habitants ordinaires, bâtiments, décors et effets sont dessinés librement par code.

## Fichiers
- roadabyss.js : niveau, thème, tuile d'abysse mortelle, carte 176x112 (5 zones + salle scellée), toit des maisons, overlay.
- roadabyssfoe.js : 5 classes (guerrier, lanceur, éclaireur, cuirassé, chasseur), IA, projectiles, corps dessinés.
- roadabyssact.js : effectif de 70 hostiles (ids stables), chargement progressif, sauvegarde, civils, bulles, compteurs, cinématique.
- Patchs moteur : world.js et game.js (dimensions par monde, chute dans l'abysse), roadmap.js, hud.js (minimap), roadfoe.js (`oneHeart`, `walkLos`), roadui.js (`done['3.a1']`), roadworld.js (région 3).

## Valeurs PROVISOIRES (à valider)
PV, dégâts, vitesses, portées et cadences des 5 classes (voir FP dans roadabyssfoe.js). Répartition par zone 5/12/25/16/12 et par classe 25/14/12/9/10. Rayons de chargement 1500/2700 px, plafond 24 vivants. 35 civils.

## Tests réalisés (Playwright, 1000x560)
- 70 hostiles, répartition conforme ; 43 morts comptées une fois, 43 cœurs, sauvegardées ; double mort sans effet.
- Chute dans l'abysse : mort du joueur en moins de 1,5 s.
- Civil : fuite, abri, jamais sur l'abysse.
- Fin : cinématique jouée (Guerrier puis Commandant), drapeau sauvegardé, `done['3.a1']` posé via roadRewards.
- Coût de mise à jour mesuré : 0,23 ms par image avec 13 hostiles vivants (machine de test).

## Non testé
Équilibrage réel (coups pour tuer), mobile tactile, coop, relance après quitter/revenir en cours de partie, carte du monde (affichage du nœud niveau 3), reprise après défaite sur la cité, musique.
