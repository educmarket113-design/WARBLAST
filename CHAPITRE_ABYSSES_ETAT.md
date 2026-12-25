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

## Mise à jour : cahier des charges complet (2026-12-06)
Le texte « Prompt de correction intégrale » donne la structure finale : 9 actes, 5 monstres ordinaires, aucun mini-boss, trident en 3 fragments, Roi des Abysses (5 capacités, pieuvre géante = invocation du Roi), premier combat à 90 % de dégâts en moins puis défaite scénarisée, forgeron du Royaume de Glace, combat final avec chute et récupération du trident.

Monstres et actes : 2 Serpent des Profondeurs (tête), 3 Dévoreur, 4 Crabe Colosse (partie centrale), 5 Raie Fantôme, 6 Crocodile des Fosses (partie inférieure), 7 Sanctuaire du Roi, 8 Forgeron, 9 Combat final. Les actes 3 à 9 sont listés, non jouables.
Aucune capacité des monstres ou du Roi n'existait dans le dépôt : toutes sont des NOUVELLES PROPOSITIONS, à valider.

## Monstre 1 : Serpent des Profondeurs (fait, Acte 2)
Références : deux images fournies (serpent rouge cuirassé à gueule ouverte, serpent bleu à crête et corps lové), fusionnées.
Sprites : img/serpent_sheet.png, 33 images de 240 px, générées par script (pas par l'éditeur SpriteForge). Repos 4, déplacement 6, apparition 4, coup de tête 3, trois capacités à 3 images, dégâts 1, coup puissant 1, mort 5.
Code : roadabyssserpent.js (IA, capacités, carte, mission, fragment). Patchs : roaddraw.js (`o.R`, `corpse`), roadfoe.js (durée du cadavre), roadui.js, road.js (carte de transition niveau 2 vers 3 corrigée sur `abysse`).

| Capacité (proposition) | Mécanique | Réglages provisoires |
|---|---|---|
| Coup de tête (normale) | Cône devant lui, armement 0,55 s | portée 200, dégâts x1, recharge 1,6 s |
| Morsure plongeante | Ligne signalée, fonce de 360 px, poison | armement 0,9 s, dégâts x1,7, poison 3 x 3 s, recharge 7 s |
| Étreinte des anneaux | Cercle signalé, attire puis serre : dégâts, étourdissement, ralentissement | rayon 250, serrage 150, dégâts x1,5, recharge 9 s |
| Surgissement des profondeurs | Plonge (intouchable), ombre qui suit, fige, jaillit en zone, reste vulnérable 1,4 s | rayon 170, dégâts x1,9, étourdissement 0,5 s, recharge 12 s |

Autres valeurs provisoires : 900 PV de base (x1,6 en solo = 1440), vitesse 150, seuil de phase 2 à 50 % (recharges x0,7, vitesse x1,15), 2 cœurs à la mort, 10 gardes sur l'île (4 guerriers, 2 lanceurs, 2 éclaireurs, 1 cuirassé, 1 chasseur).
Récompense : tête du trident, sauvegardée dans `roadSave().abyss.trident.head`.

Non testé : équilibre réel (coups pour tuer), coop, tactile, performance mobile, rejouer l'acte après victoire sur appareil réel, effet sonore dédié par capacité.

## Ordre libre des actes (précision du propriétaire, 2026-12-06)
Le joueur choisit librement quel monstre affronter en premier. Les actes 2 à 6 s'ouvrent tous dès que l'Acte 1 est terminé (`needs: ['a1']` dans roadabyss.js, lu par roadworld.js). L'Acte 7 exige les trois fragments : actes 2, 4 et 6 terminés. Les actes 3 et 5 (Dévoreur, Raie Fantôme) restent libres mais n'ouvrent pas le Roi ; à confirmer si leur victoire doit aussi être obligatoire avant l'Acte 7.

Confirmé par le propriétaire : les cinq monstres doivent tous être vaincus. L'Acte 7 exige donc les actes 2 à 6 (`needs` mis à jour). Au premier combat, le joueur n'a pas le trident assemblé : dégâts du joueur réduits de 90 %, défaite scénarisée, transport au Royaume de Glace (Acte 8, forgeron), puis combat final (Acte 9).

## Acte 3 : Dévoreur (monstre 2, sans fragment)
- Planche `img/devoreur_sheet.png` : 5 angles (face, trois quarts avant, profil, trois quarts arrière, dos) x 29 images de 192 px. Le profil gauche est le miroir du droit. Générée par script d'après l'image fournie.
- Taille : environ 190 px d'affichage (échelle 1.2), rayon de collision 58, PV 1300 (x1.6 en solo). Le Roi devra être plus grand. Il vole (`hover`) : ignore l'eau et le vide.
- Particules animées en continu, même à l'arrêt : lucioles orbitales (derrière et devant), halo, spores de la gueule. Elles changent pendant les capacités.
- Capacités (PROVISOIRES) : Rayon du Grand Œil (visée verrouillée puis balayage), Dévoration (aspiration, dégâts au centre, soin du monstre), Fission des yeux (3 yeux explosifs, 4 en phase 2, 6 maximum). Morsure en attaque normale. Phase 2 sous 50 % : recharges x0.75.
- Territoire `abysse_devoreur` (96x64) : 9 gardes sur îlots, puis grande place. Mission : tuer les gardes, tuer le Dévoreur (dernière étape, aucun fragment). Ses yeux disparaissent à sa mort.
- Test Playwright : 9 gardes, boss, 13 états observés, 3 yeux max simultanés, mort et fin de mission sans erreur console. Non testé : coop, tactile, équilibrage réel, performance mobile (planche 1920x2880).

## Acte 4 : Crabe Colosse (monstre 3, milieu du trident)
- Planche `img/crabe_sheet.png` : 5 angles x 28 images de 224 px (face d'après l'image de forme, dos avec crâne, flèches et abdomen d'après l'image de dos). Générée par script, affichée à l'échelle 1.45 (environ 300 px de large). Planche de 2240x3360, environ 30 Mo décodée : à surveiller sur mobile.
- PV 1700 (x1.6 en solo), vitesse 245 (rapide), rayon 68. Valeurs PROVISOIRES.
- Capacités (NOUVELLES PROPOSITIONS) : Charge des Tenailles (ligne verrouillée, ruée à 900 px/s, étourdi s'il percute un mur), Écrasement (saut vers la position verrouillée, onde de choc de 215 px), Cri du Crâne (il tourne le dos, le crâne s'allume, éventail de 9 flèches d'os, 13 en phase 2). Attaque normale : coup de pince avec élan.
- Territoire `abysse_crabe` : 9 gardes, puis cimetière d'épaves circulaire ouvert à l'ouest. Mission : gardes, Crabe, puis ramassage du milieu du trident (`abyss.trident.mid`).
- Test Playwright : tous les états joués (atk, c1, c2, c3), mort, fragment ramassé, sans erreur console. Bug trouvé et corrigé : route qui n'atteignait pas l'arène (arène murée par le BFS).
- Limites : vue de profil moins lisible (pinces vues de bout), équilibrage non mesuré, coop et tactile non testés.

## Acte 5 : Raie Fantôme (monstre 4, aucun fragment)
- Créature fusionnée sur demande de l'utilisateur : tête de baudroie noire au leurre cyan (image 2) sur le corps de bête cuirassée à quatre pattes avec deux faux dorsales (image 1). L'utilisateur a confirmé que c'est la Raie Fantôme. Attribuée d'abord à tort au Crocodile des Fosses, corrigé.
- Planche `img/raie_sheet.png` : 5 angles x 28 images de 224 px (environ 30 Mo décodée). Les planches du Dévoreur, du Crabe et de la Raie se chargent à la première apparition du monstre.
- PV 1900 (x1.6 en solo), vitesse 270, rayon 62. Valeurs PROVISOIRES.
- Capacités (NOUVELLES PROPOSITIONS) : Faux (balayage frontal), Bond vorace (saut sur la position verrouillée), Fouet de queue (tourbillon, 3 passages), Leurre aveuglant (onde de lumière avec ralentissement, bond immédiat ensuite). Le leurre brille en continu, même à l'arrêt.
- Territoire `abysse_raie` : 9 gardes, puis arène en anneau autour d'un gouffre central. Dernière étape : tuer la Raie (pas de fragment).
- Test Playwright : tous les états joués, mort, fin de mission, sans erreur console. Non testé : coop, tactile, équilibrage, performance mobile.
- Acte 6 (Crocodile des Fosses, bas du trident) : en attente de son image, non jouable.


## Mise à jour : capacités du Serpent des Profondeurs (2026-12-07)
Les trois capacités validées et implémentées dans roadabyssserpent.js remplacent les quatre anciennes propositions provisoires :
- Étreinte mortelle : queue ciblant la position verrouillée, avertissement au sol, surgissement, capture, compression/immobilisation, puis projection au sol avec dégâts d'impact.
- Les Crocs du Néant : quatre mâchoires matérialisées successivement, chacune avec marque d'avertissement, apparition et morsure. Les cibles alternent entre les joueurs vivants en coop quand plusieurs cibles sont disponibles.
- La Queue tombante : cible verrouillée et signalée, cinq frappes rapides (intervalle 0,135 s), puis sixième frappe plus puissante avec fort recul.
Les attaques ont des animations/effets dessinés, des télégraphes, des secousses, des dégâts distincts et des sons dédiés existants (charge, eau, fouet, claquement, impact lourd). Les recharges sont réduites en phase 2 selon le multiplicateur déjà prévu.
Valeurs initiales à équilibrer en jeu : Étreinte 1,9x à la capture + 3,1x à l'écrasement ; Crocs 4 morsures à 2,15x ; Queue 5 coups à 0,52x puis 1 coup à 2,8x. Les valeurs de dégâts sont multipliées par les règles de dégâts des boss du moteur.
Non vérifié ici : rendu réel sur téléphone, fluidité des sprites, équilibrage en partie et comportement réseau coop. La vérification statique et syntaxique sera faite après publication.

## Acte 6 : Crocodile des Fosses (monstre 5, bas du trident) : fait
- Planche `img/croco_sheet.png` : 5 angles x 28 images de 224 px, d'après l'image du reptile vert et orange (pointes dorsales, queue annelée relevée, griffes d'os), échelle d'affichage 1.5. PV 2100 (x1.6 en solo), rayon 74, vitesse 215. Valeurs PROVISOIRES.
- Capacités (NOUVELLES PROPOSITIONS) : Morsure (gueule ouverte puis claquement avec élan), Crachat d'acide (éventail de 5 jets, flaques de 3,2 s qui blessent), Éruption de pointes (3 anneaux qui jaillissent à intervalles, bandes de 70 px), Roulis mortel (ruée tournoyante, étourdi s'il percute un mur). Il pivote sur lui-même pendant le roulis (cycle des 5 angles).
- Territoire `abysse_croco` : 9 gardes, puis fosse aux six piliers, puis ramassage du bas du trident (`abyss.trident.low`).
- Test Playwright : tous les états joués, mort, fragment ramassé, sans erreur console. Non testé : coop, tactile, équilibrage, performance mobile.
- Les cinq monstres sont maintenant faits (Serpent, Dévoreur, Crabe, Raie, Crocodile). Reste : Roi des Abysses, pieuvre géante, Actes 7, 8, 9.

## Correctif Crocodile (demande utilisateur)
- Queue allongée (11 segments au lieu de 9, plus épaisse, relevée) : planche refaite en 256 px par image (2560x3840, environ 39 Mo décodée), échelle de jeu `scale: 4` comme les sbires, taille affichée réglable par `KS` dans `roadabysscroco.js` (3.4 actuellement), rayon de collision 125. Distances, anneaux, cônes et flaques ajustés à la taille.
- Pieuvre géante : le cahier des charges ne la décrit que par une phrase (« appartient exclusivement au système d'invocations du Roi des Abysses »). L'utilisateur indique qu'elle n'est PAS invoquée par le Roi : son rôle réel est à préciser avant tout code.

## Scénario du Royaume 3 : lot A (moteur d'histoire) — 2026-12-08
Fichier `roadabyssstory.js` (chargé après les cinq monstres). Valeurs et textes PROVISOIRES.
- Répartition des 3 fragments (tête, milieu, bas) tirée au hasard entre 3 des 5 monstres, une seule fois par sauvegarde (`abyss.story.map`), puis fixe. Les anciennes sauvegardes gardent leurs fragments déjà détenus. Remplace l'ancienne règle codée en dur (Serpent=tête, Crabe=milieu, Croco=bas).
- Un monstre sans fragment : l'étape « Affronte » est la dernière. Un monstre avec fragment : étape de ramassage ajoutée, dessin du fragment selon la pièce attribuée.
- Lecteur de scènes (bandes noires, sous-titres, caméra vers la tanière, « Passer », touche/clic pour avancer). Chaque scène n'est vue qu'une fois par sauvegarde (`abyss.story.seen`).
- Scènes écrites : arrivée (Roi des Abysses), 5 introductions de monstre, révélations après 1er/2e/3e fragment (frère Roi des Invocations ; pieuvre volée, non possédée, non invocable ; besoin d'un artisan-magicien), scène après le 5e monstre.
- Non fait : Actes 7, 8, 9 (Roi des Abysses 5 capacités, premier combat truqué, artisan-magicien, réparation du trident, vengeance, conclusion), habitants fuyards hors Acte 1. Il manque les apparences du Roi, de l'artisan et du Roi des Invocations.

## Actes 7, 8, 9 : Roi des Abysses, artisan-magicien, trident restauré — 2026-12-08 (valeurs PROVISOIRES)
Fichier `roadabyssroi.js`, planche `img/roi_abysses_sheet.png` (générateur `tools_king_gen.py`, aussi la planche `roi_invocations_sheet.png`, non utilisée en jeu : le Roi des Invocations n'apparaît pas dans le niveau 3).
- Roi des Abysses : 5200 PV, rayon 70, affiché plus grand que le Dévoreur. Exactement 5 capacités nouvelles : Coup de cimeterre, Rayon de l'orbe, Colonnes d'eau, Appel des spectres (invocation), Marée du Roi (aspiration puis onde). Phase 2 sous 50 % PV.
- Appel des spectres : au plus 2 à la fois, jamais deux fois la même classe, jamais la pieuvre. Comme les cinq monstres sont déjà tués pour entrer dans le Sanctuaire, ce sont des spectres à 12 % de PV. Les spectres meurent avec le Roi.
- Acte 7 : réduction de 90 % appliquée dans `G.damage` (calcul réel) seulement au Roi de cette confrontation (`road.dmgIn`). Défaite scénarisée déclenchée après 50 s (4 capacités vues), 80 s au plus, ou si le Roi passe sous 90 % PV.
- Acte 8 : artisan-magicien (dessiné par code, PROVISOIRE, aucune image fournie), scène d'explication, reconstitution animée (3 pièces en orbite, éclair, trident entier), `story.restored = true`, bannière.
- Acte 9 : scène de revanche, combat à dégâts normaux (réduction 0.1 si `restored` est faux), scène de conclusion (pieuvre et Roi des Invocations laissés ouverts), `story.won = true`.
- Cartes : les 3 actes réutilisent la fosse aux piliers (arène) sans gardes. Décor propre au Sanctuaire non fait.

## Habitants, décor du Sanctuaire et de la forge, équilibrage — 2026-12-09 (PROVISOIRE)
- Habitants (dans `roadabyssstory.js`, territoires a2 à a6) : 5 civils par territoire (3 fuient devant les joueurs, 2 se cachent puis fuient quand on s'approche à 200 px) et 2 habitants hostiles (guerrier, éclaireur). Un civil rattrapé et un hostile tué laissent chacun un cœur (un seul : on n'ajoute le nôtre que si la chaîne de la mission n'en a pas déjà laissé).
- Décor au sol (`roadabyssroi.js`) : cercles de runes et trône de corail au Sanctuaire (actes 7 et 9), braises, cercle de feu et enclume à la forge (acte 8). Tracé fin et translucide au-dessus du sol.
- Équilibrage Roi : dégâts de base 22 → 20. Mesure avec un joueur-robot à 300 PV qui tourne sans esquiver les télégraphes : mort en 32 s, 9 PV/s subis, Roi à 84 % PV (robot à 22 de dégâts par coup toutes les 0,5 s). Un joueur humain esquive les télégraphes ; à confirmer en jouant.

## Correctif : écran qui disparaît puis réapparaît — 2026-12-09
Cause probable (non reproduite en navigateur de bureau, aucune erreur de rendu sur 7 actes joués en temps réel) : mémoire. Les planches des monstres pèsent 22 à 39 Mo décodées chacune, étaient chargées à la demande mais jamais libérées, et le combat du Roi pouvait en charger 5 de plus. Sur téléphone le navigateur peut vider le canvas puis le redessiner.
- Les planches sont libérées à l'entrée de chaque acte (`WB.abyssFreeSheets`) et rechargées à la demande ; la planche d'un spectre mort est libérée 1,5 s après sa mort. Croco et Roi : cellules rognées (croco 39 → 27 Mo).
- `U.resize` ne réaffecte plus la taille du canvas si elle n'a pas changé (réaffecter vide le canvas).
- Non vérifié sur un vrai téléphone : à confirmer en jouant.

## Correctif : écran qui disparaît avec les attaques rapides — 2026-12-09
Non reproduit en navigateur de bureau : 21 capacités lancées en rafale (toutes les 60 ms) face au Roi, aucune erreur, images à environ 20 ms.
Cause probable : `shadowBlur`, très coûteux sur téléphone. Chaque projectile standard, chaque rayon, éclair et chaque tourbillon de flammes (104 formes floutées par image) en utilisait un.
- `game.js` : projectile, rayon, tourbillon et éclair dessinés avec un halo translucide au lieu de `shadowBlur`.
- `main.js` : sur écran tactile, `shadowBlur` est neutralisé partout (les autres glows disparaissent sur téléphone). Garder les glows : ajouter `?glow=1` à l'adresse.
- Mesure faite sur ordinateur seulement (rendu logiciel) : le gain réel sur téléphone n'est pas mesuré.

## Restructuration des scènes entre les actes (niveau 3) — 2026-12-09
Ordre des scènes, indépendant de l'ordre des combats :
1. Acte 1 : `arrivee` (portail, Roi des Abysses, problème, trident brisé).
2. Entrée du premier territoire de monstre : `a1_fin` (cité sauvée, 5 monstres, 3 morceaux, ordre libre, tuer les cinq pour ouvrir le Sanctuaire). Jouée une seule fois, quel que soit le monstre choisi en premier.
3. Chaque monstre : `m_aN` (introduction, près de la tanière), puis après sa mort une scène selon le NOMBRE de monstres déjà abattus : `ko1` (frère, Roi des Invocations), `ko2` (pieuvre volée, jamais possédée ni invocable), `ko3` (le frère lâche les bêtes), `ko4`, `k5` (cinq tombés, Sanctuaire ouvert). Avant, ces révélations dépendaient des fragments : un monstre sans fragment n'en déclenchait aucune.
4. Ramassage d'un fragment : `p1`, `p2` (courts), `p3` (trois pièces, besoin d'un artisan-magicien).
5. Actes 7 à 9 inchangés : `roi_intro`, `roi_defeat`, `artisan_meet`, `repair_a`, `repair_b`, `revanche`, `conclusion`.
- L'écran de choix des actes du niveau 3 affiche : monstres vaincus x/5, fragments x/3, trident brisé ou restauré.
- Testé (ordre a4, a2, a6, a3, a5) : scènes dans l'ordre ci-dessus, fragments sur 3 monstres différents, aucune erreur console. Non testé : coop, tactile.

## Carte du monde du Road Game (refonte)
- Nouvelle carte pixel art `img/worldmap.png` (640x360), générée par `tools/worldmap_gen.py` (Python/PIL, graine fixe). Glace au nord, Foudre à l'ouest, lac des Abysses au centre-sud, volcan/désert à l'est sous brouillard (terres inconnues).
- `roadworld.js` : l'image est affichée à l'échelle, le chemin et les jalons sont dessinés en code. Les tracés de chaque royaume sont dans `ANCH` (coordonnées de l'image) ; un niveau ajouté plus tard reçoit son tracé (ANCH[4] existe déjà, zone du Feu) et son nom dans `REG`. Flèche volante sur la première zone ouverte. Plus de défilement horizontal.
- Testé : rendu avec 4 états de progression, clic sur un jalon (ouvre bien l'écran du niveau). Non testé sur téléphone réel.

## Minicarte en jeu : code couleur
- hud.js (boucle de la minicarte) : bleu = joueur, rouge = adversaires, vert = alliés, jaune = mini-boss/gardiens (dont les 5 monstres des Abysses et le Commandant), violet = boss. Plus de limite de distance : toutes les positions sont visibles sur la carte, tous modes confondus.
- Les points d'objectif du Road Game passent en blanc pour ne pas se confondre avec le jaune. roadui.js : les carrés rouges de roadMini sont retirés (doublon).

## Chapitres du niveau 3 (affichage, ordre libre)
- Les actes a1..a9 gardent leurs ids (sauvegardes intactes) mais s'affichent en chapitres : 1 Cité engloutie, 2 les cinq territoires (ordre libre, groupés sous un seul titre), 3 Sanctuaire du Roi, 4 Forgeron, 5 Combat final. Bannières et listes mises à jour (roadabyss.js, roadui.js, roadabyssroi.js, fichiers des territoires).
- L'ancienne liste à une colonne dépassait de l'écran (9 lignes x 54 px) : les derniers actes n'étaient pas atteignables. Passée en deux colonnes.
- Relecture des textes de scènes : aucune formulation ne suppose un ordre (comptage par victoires). Niveau 3 marqué terminé après a9 (vérifié), niveau 4 reste verrouillé (non créé).

## Récompenses du niveau 3 et passe d'affichage
- Fin du chapitre 5 (a9 gagné) : débloque l'arène « Trône des Abysses » (décor du thème Abysses, géométrie du donjon, comme le Sanctuaire du Zéro). Elle apparaît dans le choix d'arène, dans Collection > Arènes, et sur l'écran de résultats (« Débloqué : Arène : Trône des Abysses »). Testé : déblocage, écran de résultats, match FFA lancé dans l'arène.
- PAS fait : personnages jouables du niveau 3 (décision demandée à l'utilisateur : Roi des Abysses en boss suprême jouable ? monstres en mini-boss ? capacités à définir).
- Affichage : helpers U.fit / U.wrap / U.para / U.tw dans ui.js ; les boutons réduisent leur libellé pour tenir ; catalogue Particuliers refait (3 colonnes, textes 11-15 px au lieu de 8, pagination) ; Collection paginée avec détails à la ligne ; bannières, barre de boss, objectif, résumé de niveau et ligne « Débloqué » ajustés. Détecteur automatique de débordement (hooks WB.dbg dans ui.js, inactifs hors test) : 0 débordement sur les 13 écrans à 860x540 et 1280x600.
- Décompte d'arènes déplacé (il était caché derrière les boutons de durée).

## Roi des Abysses jouable (boss suprême niveau 3)
- Nouveau `roadabyssking.js` : 5 capacités exclusives (Cimeterre du Roi, Rayon de l'orbe, Colonnes d'eau, Appel des spectres, Marée du Roi), planche jouable `img/roi_ab_sheet.png` (22 vignettes, vue de face, générée par `tools/king_play_sheet.py` depuis la planche du monstre), entrée `roi_abysses` dans special.js (élément eau, faiblesse foudre).
- Déblocage : fin du chapitre 5, puis achat dans Collection > Personnages (prix provisoire 1200 pièces, `WB.ROAD_PRICE.roi_abysses`). Le droit au boss gratuit n'est PAS étendu au Roi (il reste lié au Seigneur de la Foudre). Mention « Boss : Roi des Abysses (Collection) » sur l'écran de résultats.
- Valeurs (dégâts 16-60, recharges 3,2 à 16 s, PV de base 470) provisoires, non équilibrées par du jeu réel. Testé : lancement des 5 capacités dans l'arène des Abysses, rendu des effets, catalogue et Collection.
- Corrigé au passage : erreur de rendu (drawImage) dans les arènes Glaces/Abysses lancées en combat personnalisé (arbres/herbe absents du thème).
- Non fait : marche en 8 directions (walk8) du Roi (il utilise le cycle de marche de face), sons propres, test à plusieurs.

## Règle du boss gratuit (version définitive)

Un seul boss suprême gratuit pour toute la vie du compte, au choix du joueur parmi tous ceux qu'il a vaincus (Seigneur de la Foudre, Dieu du Zéro Éternel, Roi des Abysses). Tous les autres sont payants en Collection (prix : 800 / 1000 / 1200, les deux derniers provisoires). Aucune attribution automatique : l'écran `roadfree` liste les candidats, le joueur sélectionne puis confirme (définitif) ou choisit « Plus tard ». Possession : `freeBossChoice===id && freeUsed` ou `purchasedBosses[id]` (ou `zeroLegacy` pour les anciennes sauvegardes). Code : `WB.roadBossCands` (road.js), `specialOwned` (special.js), `sc.roadfree` et cartes Collection (roadui.js).

## Titres, cinématiques, musiques et carte (décembre 2026)

Titres validés par l'utilisateur : niveau 1 « La Zone Électrique », niveau 2 « La Corruption Glacée », niveau 3 « Les Terres des Abysses », niveau 4 « La Poursuite de Braise » (royaume du feu, pas encore jouable). Champ `realm` ajouté aux niveaux.

`roadcine.js` : cinématique avant (une fois, au premier lancement du premier acte) et après (une fois, à la fin du dernier acte, via `U.afterWin`) chaque niveau. Titre en graffiti (contour, dégradé, reflet, coulures, éclaboussures), décor animé et emblème par élément (foudre, flocon, trident, flamme), bandes de cinéma, récit tapé ligne par ligne, « Passer » ou toucher l'écran pour avancer. Fin du niveau 3 : scène de retour au royaume de la glace (peuple informé de la fin des attaques des abysses), puis annonce du vol du cœur doré au royaume du feu. Les textes de fin de niveau 4 et l'intro du niveau 4 sont écrits mais le niveau 4 n'existe pas encore. Drapeaux de vision dans `roadSave().cine`.

`audio.js` : 8 thèmes générés par WebAudio (amb_/act_ storm, ice, abyss, fire) avec pad et effets propres (pluie et tonnerre, cloches, sonar, tambours). Ambiance pendant le récit, action pendant le titre.

Carte : la mer des abysses est sous le royaume de glace et sur ses côtés est et sud ; la route du niveau 3 en fait le tour. Régénérer avec `python3 tools/worldmap_gen.py`.
Non testé : écoute réelle des musiques (seulement signal non nul, sans saturation), téléphone, rendu avec une vraie police Impact.

## Arènes premium (décembre 2026)

`premarena.js` : six arènes vastes (90 x 56) débloquées à la fin d'un niveau (deux par niveau). Niveau 1 : Archipel Orageux (îles flottantes, passerelles), Citadelle du Cœur électrique (`storm_hall`, forteresse à anneaux). Niveau 2 : Couronne de Givre (`frozen_sanctum`, île de glace en couronne), Labyrinthe des Reflets (`ice_maze`). Niveau 3 : Trône des Abysses (`abyss_throne`, temple englouti), Récif des Abysses (`abyss_reef`, coraux en serpentin).
Nouveau code de case 7 (vide) : bloque les pas, laisse passer les tirs (`MOVEBLOCK` dans world.js). Rendu : ciel animé ou eau profonde, falaises sous les îles (`S.cliff`, `S.rim`) dans game.js. Aperçu = vraie carte (`WB.premPreview`). Déblocage dans `roadSave` (1.a3, 2.z6, 3.a9) et message « Arène premium : … » sur l'écran de résultat. Liste des arènes : premium débloquées d'abord, verrouillées visibles avec leur condition.
Correctif : le commit 5a952bd avait supprimé par erreur les onglets Accompagnateurs, Arènes et Progression de la Collection ; restaurés.
Non fait : les cartes de territoire du niveau 3 (campagne) n'ont pas été refaites. Non testé : parties complètes dans chaque arène, téléphone, équilibrage des bots sur les grandes cartes.

## Territoires du niveau 3 refaits en fond d'océan (roadabyssgeo.js)
Les cinq cartes de monstres sont redéfinies dans roadabyssgeo.js (chargé après roadabyssroi.js) et ne se ressemblent plus. Les trois cartes des rois (sanctuaire, atelier, trône) gardent l'ancienne arène à piliers.
- Crocodile : chaîne d'îlots reliés par des sentiers sinueux, arène en anneau autour d'un puits avec ponts en croix.
- Crabe : récif percé de quatre grottes (couloirs de roche), arène de lit marin avec six trous.
- Raie : lagon en spirale autour d'un plateau central.
- Dévoreur : ruines à terrasses (dalles, colonnade, tours, bassins) et petits îlots de ruines.
- Serpent : grand sentier en S entre des pics de roche, arène ovale autour d'un lac en croissant.
Décor : sols plage, lit marin, prairie d'algues, grotte et ruines (coquillages, escargots, étoiles de mer, touffes d'algues, cristaux), éponges tubulaires, palourdes, forêts d'algues et flèches de cristal en grands décors, trous (cases de vide dans les îlots), petits poissons et bulles animés dans le vide marin.
Les acts ne lisent que W.pts.start, lair et guards : ils sont inchangés. Valeurs de géométrie provisoires, à ajuster après essai réel.

## Refonte visuelle des capacités (vfx.js)
Nouveau fichier vfx.js (chargé avant main.js), branché par quatre crochets dans game.js : WB.vfxFx (effets), WB.vfxProj (projectiles), WB.vfxHole (trou noir), WB.vfxOver (auras sur les combattants).
- Refaits en détail : boule de feu (traînée de flammes), rayon de feu, tourbillon de feu, onde de glace (pointes, flocons, hexagones), éclair (branches, impact, onde), télégraphe électrique, arcs de chaîne, trou noir (spirale, débris aspirés), aura de bouclier (dôme hexagonal), glace sur les cibles gelées.
- Effets génériques remplacés pour tout le jeu, en couleurs saturées et lumière additive : anneaux, éclats, explosions, vagues en cône, coups d'arc.
- Chaque capacité (19) a une animation d'activation propre (feu : flammes qui montent, glace : flocon, tp : vortex, dash : lignes de vitesse, faux : croissants, araignée : toile, clown : confettis, nécro : âmes, tourelle : engrenage et viseur, saut : chevrons, gloutonnerie : spirale, invocation : pentagramme, annulation : fissures, clone : double fantôme, mur : pointes, etc.).
Non refait : animations propres des évolutions de niveau 5 (evolve.js, volt.js, icefx.js, necro.js, clone.js, turret.js, invoc*.js) qui gardent leur dessin d'origine ; boutons de capacité du HUD. Palettes dans WB.VFX_PAL.
Ajouts vfx.js (lot 2) : aura d'évolution autour du lanceur (niv.3 anneaux, niv.4 colonnes de lumière, niv.5 runes tournantes et pilier d'étincelles, couleurs de la capacité), auras d'état (brûlure, silence, racines, invisibilité), lueur pulsante sur le bouton d'une capacité prête (hud.js, WB.vfxBtn). Les dessins internes des structures évoluées (tourelle, clones, squelettes, golems) ne sont pas modifiés.
Lot 3 (personnages particuliers) : les 30 capacités exclusives (foudre, glace, abysses) ont une palette vive (WB.EXCL[id].col mis à jour) et une animation de lancement propre à leur motif (griffes, cage, ruée, pilier, fouet, orbes, absorption, souffle, plaques, pointes, pluie, vortex, miroirs, lame, runes, rayon, colonnes, spectres, marée) via un crochet sur WB.exCast. Aura permanente selon l'élément du personnage (étincelles pour la foudre, givre et flocons pour la glace, bulles et ondes pour l'eau). Les dessins internes des projectiles et zones exclusives (excl.js, volt.js, colosse.js, souverain.js, gardiens.js) restent d'origine.
Lot 4 : couche d'énergie vivante (WB.vfxExclLayer) sur les zones et projectiles des capacités exclusives (G.exfx et G.vt), le dessin d'origine reste dessous. Correction d'un bug existant : WB.exH.lead manquait, ce qui faisait planter l'épée du Commandant (souverain.js) à chaque image dès qu'une cible existait.

## Déblocage automatique des arènes premium (12/12)
- Cause : seules Citadelle du Cœur électrique (fin acte 3 niveau 1) et Couronne de Givre (fin zone 6) étaient accordées par le code. Archipel Orageux, Labyrinthe des Reflets, Trône et Récif des Abysses ne l'étaient jamais.
- Correctif : `WB.premUnlocked` (premarena.js) débloque une arène dès que son niveau de la Route est terminé (champ `level` de chaque arène), puis l'enregistre dans la sauvegarde. Elles apparaissent alors dans le choix d'arène de tous les modes (solo, 2 équipes, 3 équipes, battle royal, duo).
- Réparation de sauvegarde : le Commandant (souverain) est considéré acquis dès que la zone 6 est terminée.
- Testé : 60 combinaisons mode x arène x personnage (avec et sans Commandant), 0 problème ; déblocage par niveau vérifié (vide, niv.1, niv.2, niv.3).

## Niveau 4 « La Poursuite de Braise » : introduction et musique (12/12)
- Demande réelle : introduire le niveau (titre, cinématique d'intro existante avec titre en graffiti) et sa musique, sans créer de scène nouvelle. Une scène animée complète (volcan, généraux dorés, cœur doré) avait été ajoutée par erreur (commit 17e8315) ; elle est retirée, `roadcine.js` revient à la version d'avant (scène `fire` d'origine). Pour la récupérer : `git show 17e8315:roadcine.js`.
- Musique conservée (`audio.js`) : `amb_fire` (ambiance), `act_fire` (action), `chase_fire` (poursuite, pas encore branchée). Tempos et volumes provisoires. Jouées et mesurées dans Chromium, pas écoutées.
- Le niveau 4 lui-même n'est pas construit. Décisions en attente : nombre de généraux dorés, poursuite continue ou par vagues.

## Niveau 4 : titre et carte ajoutés au Road Game (12/12)
- `roadabyss.js` : `WB.ROAD_LEVELS[3]` = « La Poursuite de Braise », Royaume du Feu, `ready: false`, sans actes. `roadworld.js` : libellé et région du niveau 4 sur la carte (le tracé du royaume du feu existait déjà).
- Sur la carte de la campagne : nœud verrouillé (cadenas) avec le titre en orange ; un appui affiche « Niveau 4 : pas encore disponible ». Aucun contenu jouable.
- Vérifié : carte affichée (capture), 4 niveaux listés, niveau 4 non ouvrable, 0 erreur JS. Non testé : appui sur le nœud à l'écran.

## Décision du 12/12 : la campagne passe de 20 à 11 niveaux
- Un niveau par capacité qui a besoin d'un boss : Glace, Feu, Eau, Vent, Électricité, Trou noir, Araignée, Nécromancien, Tourelle, Invocation, Clonage explosif. Les autres capacités n'ont pas de niveau.
- Déjà faits ou amorcés : Électricité (niveau 1, Royaume de la Foudre), Glace (niveau 2), Eau (niveau 3, Abysses), Feu (niveau 4, titre et carte seulement).
- À venir : Vent, Trou noir, Araignée, Nécromancien, Tourelle, Invocation, Clonage explosif. L'ordre définitif et l'histoire qui relie certains boss seront donnés par l'utilisateur ; rien n'est inventé avant.
- Le libellé « 20 niveaux » de la carte de la campagne n'est pas encore changé (en attente de son accord).

## Dialogues en bulles de BD dans le Road Game (12/12)
- Nouveau `roadbubble.js` (chargé après roadui.js) : `WB.roadSpeaker(G, nom)` retrouve l'entité qui parle (prisonnier, survivant, Gardien des Tempêtes, Seigneur de la Foudre, 3 gardiens de glace, Commandant, Dieu du Zéro, compagnons Guerrier/Sage/Princesse, ou par nom) ; `WB.roadSayBubble` dessine la bulle au-dessus de sa tête, pointe vers lui, nom en rouge, évite mini-carte et barre de boss.
- Narrateur : bandeau en bas à gauche, texte centré (évite bouton de bombe et joysticks).
- Un locuteur introuvable à l'écran (par ex. un personnage qui parle de loin) voit sa bulle ancrée sur le joueur plutôt que perdue ; sans joueur, retour au cadre du bas.
- Niveau 3 : garde sa propre bulle (`WB.roadBubble`, roadabyssact.js) pour ses scènes ; ses `say` passent par la nouvelle bulle.
- Testé : Commandant (niveau 2, zone 6), Prisonnier, Narrateur, nom inconnu : captures, 0 erreur. NON testé : les autres locuteurs en situation réelle (Murmure, Garde, Survivant, Gardien du savoir, Princesse), le niveau 1 en partie réelle, téléphone.
- NON fait : les scènes où les personnages se déplacent après chaque acte (mise en scène animée). Seul le format des dialogues a changé.

## Scènes animées dans le moteur : metteur en scène + première scène (12/12)
- `roadscene.js` : `WB.roadScene.run(G, R, id, build, dt)` joue une liste d'étapes : `cam` (cadrage d'un ou plusieurs personnages), `walk` (un personnage marche vraiment vers un point ou un autre personnage, avec animation de marche), `face`, `say` (bulle au-dessus de la tête, voir roadbubble.js), `wait`, `fn`. Bandes noires, bouton Passer (coin haut droit, ou Échap), toucher pour passer la réplique. Tout le monde reste immobile et invulnérable sauf les acteurs qui marchent.
- `game.js` : une seule ligne ajoutée dans la physique (`f.scnV` impose la vitesse d'un personnage pendant une scène).
- Première scène branchée : niveau 1, acte 2, fin d'escorte (« Écoute le prisonnier ») : la caméra cadre le joueur et le prisonnier, le prisonnier marche jusqu'au joueur, se tourne vers lui et dit ses 4 répliques (textes d'origine) dans des bulles.
- Testé : l'étape réelle jouée dans le jeu (prisonnier qui marche de 330 à 82 px, 4 bulles successives, fin de scène : caméra et contrôles rendus, acte conclu), 0 erreur JS. Non testé : appui sur Passer, téléphone, les autres scènes.
- Reste à faire : brancher le metteur en scène sur les autres fins d'acte des niveaux 1 à 3 (en attente de la validation du rendu par l'utilisateur) ; masquer les joysticks et le panneau d'objectif pendant les scènes (pas fait).

## Bouton Suivant (13/12/2026)
Écran de fin d'acte (victoire) du Road Game : bouton Suivant qui lance directement l'acte suivant du même niveau (si jouable et débloqué), même taille de groupe. Continuer et Rejouer passent en dessous. Pas de Suivant sur le dernier acte d'un niveau, ni quand le choix du boss gratuit est en attente.
Mise à jour : Suivant enchaîne aussi sur le premier acte du niveau suivant après le dernier acte (si ce niveau est jouable et ouvert). Si le choix du boss gratuit est en attente, il reste accessible par le bouton « Boss gratuit » sous Suivant. Après le niveau 3, pas de Suivant tant que le niveau 4 n'est pas jouable.

## Changer de compte (13/12/2026)
Réglages : ligne Compte (e-mail) + bouton « Changer de compte ». Il envoie la progression au compte en ligne, efface la copie locale (sinon elle écraserait le compte suivant), déconnecte et recharge sur l'écran de connexion. Si la sauvegarde en ligne échoue, rien n'est déconnecté. En mode hors ligne, le bouton devient « Se connecter ».

## Sbires = kills, matchmaking en ligne (13/12/2026)
- Un sbire tué compte 1 kill et 1 point de score (joueur ou bot), en plus de mk. Les boss valaient déjà 3.
- Bouton JOUER EN LIGNE (écran World Game) : online.js. Cherche un salon public (collection Firestore matchRooms) et le rejoint, sinon ouvre 3 salons et attend. Lancement 10 s après la première connexion ou quand 4 joueurs sont là. Tie-break : un hôte ne rejoint que des salons au code plus petit que le sien.
- Utilise la partie « entre amis » : joueurs seulement, sans sbires ni boss en ligne (non synchronisés). Mode Battle Royal remplacé par solo en ligne.
- Relais STUN Google ajouté. Pas de TURN : certains réseaux stricts ne pourront pas se connecter.
- À FAIRE PAR ALOU : publier firestore.rules dans la console Firebase (nouvelle collection matchRooms), sinon la recherche est refusée.
Mise à jour : sans joueur trouvé après 30 s, ou en cas d'erreur (réseau, Firestore refusé, hôte qui ne lance pas), JOUER EN LIGNE lance automatiquement une partie normale contre des bots.

## Animations en plusieurs temps (14/12/2026), cine.js
- Glace : au lancement, flocon de glace qui se forme sous le lanceur, lumières qui convergent, onde de choc givrée (cn_flake). Les pointes des niveaux 3, 4 et 5 sont maintenant des cristaux à facettes avec halo bleu (spike() dans evolve.js).
- Feu niveaux 1 et 2 : charge de la boule (braises aspirées), lancement en gerbe, à l'impact éclair + onde + pilier de flammes qui se tord, étincelles et fumée (cn_firecast, cn_firehit). La charge s'ajoute aussi aux niveaux 3 à 5.
- cine.js contient aussi cn_ice (couronne de cristaux qui jaillissent puis se brisent), cn_warn et cn_bolt (cercle runique, foudre dentelée, impact avec débris hexagonaux), prêts mais non branchés : Électricité (volt.js) a déjà son propre système en plusieurs temps (marteau, orbe) et la Glace a sa spécification officielle.
- Aucun changement de dégâts, de portée ni de délais.

## Eau, vent, trou noir, éclairs refaits (14 au 16/12/2026), cine.js / volt.js
- Eau (vagues) : mur d'eau à face dégradée du bleu profond à la crête claire, dessus translucide, filets d'eau qui coulent, crête d'écume avec lèvres qui s'enroulent, écume au pied, gouttes projetées, retombée en gerbe. Même timing et mêmes dégâts qu'avant. Les mains d'eau (niveaux 4 et 5) ne sont pas refaites.
- Vent : tornade en entonnoir avec bords qui ondulent, filets en hélice à vitesses différentes, feuilles et poussière entraînées, nuage de poussière au pied. Rafales (cône) : filets courbes avec petits tourbillons en tête. Souffle à 360° : arcs qui tournent en s'éloignant.
- Trou noir : ondulation à l'ouverture et à la fermeture, tentacules d'encre, bras de spirale à vitesses différentes, poussière aspirée, disque d'horizon pulsant. Les repères de niveau et la minuterie du niveau 5 sont conservés.
- Éclairs (volt.js) : tracé fractal (déplacement du point milieu), trait bleu fin avec coeur blanc, deux filaments fantômes qui tremblent, branches et sous-branches plus nombreuses, renouvellement 30 fois par seconde. Dégâts, portées et délais inchangés.
- Testé : planche de dessins (0 erreur), lancers réels dans le jeu eau 3, vent 1/3/4, trou noir 3, électricité 3 : 0 erreur JS, 57 à 62 images par seconde sur ordinateur (navigateur de test sans bridage). NON testé : téléphone, niveaux 1, 2 et 5 de chaque capacité, marteau et orbe d'électricité en jeu, coût avec beaucoup de joueurs en même temps.

## Lot 2 d'animations (16/12/2026) : Bouclier, Téléportation, Mur, Vitesse, fichier cine2.js
Visuel seulement, dégâts, portées, durées et cycles inchangés. cine2.js est chargé après evolve.js et cine.js et remplace WB.drawShields, WB.drawTp, WB.drawWallBlock, et complète WB.drawVit. evolve.js n'a reçu qu'une ligne (WB.SHV, lecture seule des données du bouclier).
- Bouclier : bande d'alvéoles hexagonales qui apparaissent du centre vers les bords à l'activation, onde au sol, pulsation d'énergie, reflet qui balaie. Les alvéoles disparaissent quand le bouclier s'abîme, flash blanc à l'impact. Niveau 4 à 5 : jauge dorée qui brille quand elle est pleine. Explosion : onde dorée, anneau intérieur, éclats hexagonaux.
- Téléportation : vortex en spirale au sol, colonne de lumière, étincelles aspirées au départ et projetées à l'arrivée. Fantômes, jauge et onde finale conservés.
- Mur : blocs de pierre irréguliers qui sortent du sol avec poussière, biseau clair et sombre, veines, fissures de plus en plus nombreuses quand la vie baisse, épines retravaillées.
- Vitesse : ruban effilé derrière l'élan, filets blancs, images rémanentes, arc de choc devant, onde et poussière au départ.
- Testé en jeu : bouclier 1, 2, 5, téléportation 1 et 3, mur 1, 3, 4, élan de vitesse (déclenché directement) : 0 erreur, 61 à 63 images par seconde sur ordinateur. NON testé : téléphone, bouclier 3 et 4, téléportation 2, 4 et 5, mur 2 et 5, la pluie de météorites du mur 4 (il faut un ennemi), les charges de Vitesse vers un ennemi, la fin du bouclier (pas de brisure dessinée).
- Capacités pas encore reprises : Fourche, Invisibilité, Araignée, Clown, Nécromancien, Tourelle, Rebond, Voleur, Invocation, Annulation, Clonage explosif, Saut.

## Vie des invocations (21/12/2026), summons.js
Voir SPECS_CAPACITES.md, section « Vie des invocations ». Petites araignées, dragons et requins (zones durables) ont maintenant des points de vie et peuvent être détruits par les adversaires avant d'agir. Cinq chemins de dégâts de game.js et evolve.js appellent `WB.sumHit`. Valeurs de vie provisoires.

## Araignée géante niveau 5 (21/12/2026)
Nouveau dessin original (cine2.js, `WB.drawMount`) : araignée de braise, corps noir en plaques, fissures orange qui pulsent, genoux incandescents, huit pattes à deux segments avec pas alternés, six yeux ambrés, crochets avec goutte de venin. Gameplay inchangé (PV 1,6x, 15 s, échelle 1,45, barre de vie et libellé identiques). Le dessin de référence fourni n'est pas reproduit. Testé : rendu isolé (repos, marche, flash de coup), lancer en jeu niveau 5, 0 erreur JS, 62 fps sur Chromium desktop. Non testé : téléphone réel.

## Lot 3 (21/12/2026) : effets Rebond, Annulation, Voleur, Nécromancien
Nouveau fichier cine3.js (fx `cn_quake`, `cn_void`, `cn_steal`, `cn_runes`), appelés depuis rebound.js (atterrissage), cancel.js (explosion des bombes de génération 0 et géante), thief.js (vol au niveau 3+ sur kill) et necro.js (lancement ordinaire). Visuels seulement, aucune règle modifiée. Testé : planche des quatre effets à quatre instants, lancer en jeu de Nécromancien 3 et Rebond 3 (effets créés, 0 erreur, 62 fps desktop). Non testé : explosion réelle d'une bombe d'Annulation (aucun effet capté dans le test, bombe pas encore explosée), vol du Voleur en jeu, téléphone réel. Restent à faire : Fourche, Invisibilité, Tourelle, Invocation (golem/dragon/requin), Saut, mains d'eau niveaux 4-5, fin du bouclier.

## Corrections du 21-22/12/2026
Invocation : dragon et requin sans PV (retirés de summons.js), golem qui reste près du propriétaire, rattrape, se place entre lui et l'ennemi, animation de formation. Losange de niveau à côté des barres de vie (game.js). Choix d'arène : le défilement revenait toujours à l'arène choisie, ce qui empêchait de voir les suivantes ; corrigé, ajout du glisser et de la molette. Niveaux de départ des particuliers (2 / 4 / 5) et évolution propre jusqu'à 10 (special.js, ui.js, hud.js). Non testé : gain d'expérience réel d'un particulier en fin de partie, récompenses du Road Game pour un particulier (elles utilisent encore le niveau du profil), appareil tactile réel pour le glisser.

## Scènes animées du niveau 1 (22/12/2026)
Sur demande du propriétaire (refaire dialogues et scénarisations comme indiqué : personnages qui se déplacent, bulle au-dessus de celui qui parle, narrateur en bas). Textes d'origine conservés, rien d'inventé. Passent par `roadscene.js` : `a1_gardien` (le Gardien se tourne vers le joueur et parle), `ret_N` (repli du Gardien : il parle puis disparaît dans l'éclair, au lieu d'une bulle accrochée au joueur), `a2_merci` (le prisonnier sort de la cellule, marche vers le joueur et le remercie), `a2_prisonnier` (déjà fait), `a3_gardien`, `a3_seigneur` (le Seigneur de la Foudre parle avant le combat, ennemis immobiles pendant la scène). Le metteur en scène vide maintenant la file de dialogues au début d'une scène, et accepte une liste `hold` d'ennemis à figer. Testé en jeu : a1_gardien, repli (ret_0), a3_seigneur (la scène se joue puis le combat démarre), 0 erreur JS. Non testé : a2_merci en jeu réel (escorte non rejouée), le bouton Passer, le téléphone. Reste à convertir : niveaux 2 et 3 (leurs répliques passent encore par `say`), à faire dans les mêmes termes.

## Scènes animées, niveau 2 (23/12)
- Nouveau : file de scènes `R.pendQ` (road.js) et `K.sayS(R, qui, texte, durée)` : une réplique ajoutée par `sayS` devient une scène (caméra sur le joueur et l'orateur, l'orateur se tourne, bulle au-dessus de sa tête, narrateur en bas). Textes existants uniquement.
- Converties : Gardien du Blizzard (intro et libération), Commandant des armées glacées (intro), Iskarya (Guerrier x4, Gardien du savoir x1).
- Testé en jeu (Playwright) : chaque scène se lance et se termine, 0 erreur. Non testé : téléphone, bouton Passer sur ces scènes, répliques de la Princesse et des survivants (laissées en l'état), roadzones/roadice.

## Scènes niveau 3 (23/12)
- roadabyssstory.js : les répliques du Roi des Abysses s'affichent en bulle de bande dessinée au-dessus d'une projection du Roi (corps `ab_roi`, lueur, flottement) ; le narrateur parle en bas (roadSayBubble). Voix et Artisan gardent l'ancien bandeau. Textes inchangés.
- Le Roi n'est pas une entité du monde dans ces scènes : c'est une projection dessinée à l'écran, il ne marche pas.
- Testé : scène d'arrivée (captures), 0 erreur. Non testé : autres scènes du niveau 3, téléphone.
- Le Roi entre par la droite et glisse vers le joueur (1,6 s, animation de marche) au début de chaque scène, puis flotte. Testé sur la scène d'arrivée (capture finale, 0 erreur) ; le mouvement en cours de route n'a pas été capturé.

## Scènes niveau 2, suite (24/12)
- Converties en scènes (sayS) : boss des zones 4/5 (ouverture et libération, roadzones.js), Survivant libéré (roadice.js), Princesse (roadiska.js).
- Testé : zone 4 (Gardien du Givre, scènes d'ouverture et de libération), 0 erreur. Non testé en jeu : Survivant libéré (étape sautée par mon test), Princesse, zone 5, téléphone.

## 25/12/2026 : Volcane (niveau 4, général fidèle) construit
- Fichiers : `roadfeu_lib.js` (outils de dessin feu : plaques de basalte arrondies, lave entre les plaques, tatouages animés, flammes), `roadfeu_volcane.js` (corps 3 vues, 3 capacités, télégraphes, barre de vie).
- Capacités : Veines du volcan, Poing du cratère, Avalanche de basalte. Valeurs PROVISOIRES (FP.volcane : PV 9500, dégâts 34, vitesse 150).
- Testé : Playwright, apparition sur la carte Iskarya, chaque capacité déclenchée de force, 0 erreur console. NON testé : mort, fps sur téléphone, collision de la charge contre les murs, blocs de l'avalanche posés sur des murs (nearFloor), sauvegarde.
- Pas encore branché au niveau 4 (aucune carte feu, aucun acte).
