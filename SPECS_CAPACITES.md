# WARBLAST — Spécifications officielles des capacités

Statut : une capacité est « validée » seulement après confirmation d'Alou. Ne pas la modifier sans son accord.

## EAU (fruit bleu) — spécification officielle
Famille : contrôle / repoussement. Commune aux 5 niveaux : 5 utilisations, recharge indépendante, direction donnée par le stick d'attaque, déclenchement automatique au relâchement, vrais dégâts, vraie poussée, collisions avec les murs.

| Niv. | Apparence | Animation | Comportement | Effets |
|---|---|---|---|---|
| 1 | Une vague d'eau bleue à crête blanche | Elle avance en s'élargissant puis s'estompe | Une vague dans la direction visée | Dégâts 17, poussée modérée, touche chaque ennemi une fois |
| 2 | Deux vagues | La deuxième part dès que la première est finie, sans nouvelle action | Deux vagues successives, la 2e plus longue et plus large | Dégâts 2 x 20, la 2e pousse plus loin |
| 3 | Trois vagues | Enchaînement automatique des 3 vagues | Trois vagues successives, la 3e la plus puissante | Dégâts 3 x 23, la 3e pousse le plus fort (x1,25) |
| 4 | Une main d'eau géante sort du sol sous UN seul adversaire ciblé (le plus proche dans la direction visée, portée 340 px) | Montée, fermeture des doigts, soulèvement (58 px), lancer, puis la main s'enfonce et disparaît | Attrape exactement un ennemi, l'étourdit, le projette loin (poussée 2600) | Dégâts 80, étourdissement ~1 s |
| 5 | Rayon d'action visible autour du joueur (260 px) et plusieurs mains d'eau | Toutes les mains sortent en même temps, attrapent, soulèvent, lancent, s'estompent | Chaque ennemi dans le rayon (10 max) est attrapé par sa propre main | Dégâts 55 par ennemi, étourdissement, projection |

Notes techniques : code dans `evolve.js` (bloc EAU), fx `tide`, liste `G.hands`, `WB.updateHands`, `WB.drawHands`. Le silence de l'ancienne version a été retiré (hors spécification). Aucune couche réseau n'existe dans le jeu : la synchronisation multijoueur n'a pas pu être testée.

## FEU (fruit piment) — spécification officielle
Commune : 5 utilisations, brûlure avec fumée noire et dégâts continus jusqu'à l'extinction, appui direct = ciblage automatique de l'adversaire le plus proche.

| Niv. | Apparence | Comportement | Effets |
|---|---|---|---|
| 1 | Une boule de feu (flammes jaunes, orange, rouges) | Une boule vers la cible | Dégâts 13 + brûlure |
| 2 | Deux boules de feu | Lancées ensemble, légèrement écartées | 2 x 16 + brûlure |
| 3 | Rayon de feu continu | 1,1 s, trajectoire fixée au tir, portée 340 px | 5 par impulsion (0,1 s) + brûlure |
| 4 | Deux rayons de feu | 1,3 s, deux trajectoires voisines | 5 par impulsion et par rayon + brûlure |
| 5 | Lance-flammes : masse de flammes en continu | 2,4 s, portée 390 px, cône large, suit doucement l'ennemi le plus proche, touche plusieurs cibles | 6 par impulsion (0,12 s) + brûlure ; laisse des flammes au sol (3,6 s) qui infligent 2 + petite brûlure toutes les 0,3 s |

Un seul jet de feu à la fois par lanceur (pas de charge perdue pendant un jet).

## APPUI DIRECT
Un appui sur une capacité de l'analogue (ou sur l'analogue) la déclenche aussitôt sur l'adversaire le plus proche, sans bouger l'analogue. Sans adversaire à portée : rien n'est consommé (sauf bouclier et invisibilité, utilisables sans cible). Pousser l'analogue reste possible pour viser à la main.

## FUSION (niveau 7 et plus)
- Bouton FUSIONNER (au-dessus de l'analogue) si au moins 2 capacités y sont placées ; DÉFUSIONNER pour les séparer. Capacités non modifiables pendant la fusion.
- Un seul disque de fusion : niveau commun = moyenne des niveaux arrondie au supérieur (max 5), plus de niveaux indépendants.
- Un tir fusionné consomme 1 charge par capacité, les enchaîne toutes les 0,6 s sur les adversaires les plus proches (un différent à chaque fois si possible), puis une attaque combinée finale (zone 120 + 12 x n px, dégâts 14 + 9 x n, poussée).
- Recharge de fusion : 7 s + 2,5 s par capacité (12 s pour 2), bien supérieure aux recharges normales ; le disque affiche le compte à rebours.
- Les capacités reviennent individuelles à la défusion, avec leurs charges propres.

## VENT (fruit poire) — spécification officielle
Dégâts (14 + 4 x niveau) et étourdissement (1 + 0,15 x niveau) d'origine conservés. Portée niv.1 = 270 px.

| Niv. | Comportement | Portée |
|---|---|---|
| 1 | Un souffle vers l'ennemi le plus proche (ou celui dans la direction visée) ; un seul ennemi est repoussé | 270 |
| 2 | Onde à 360° simultanée, tous les ennemis du rayon sont repoussés | 540 (exactement 2 x niv.1) |
| 3 | Un tourbillon visible : tourne autour du joueur en s'éloignant en spirale (3,6 s). Capture 2 personnages au maximum | 340 |
| 4 | Deux tourbillons qui tournent autour du joueur et l'accompagnent 6 s. Chacun capture 2 personnages au plus ; en capturant, il quitte le joueur et emporte sa prise | 260 |
| 5 | Onde 360° immédiate, puis (0,35 s après) 4 tourbillons : 2 défensifs (orbite, 8 s, partent avec leur prise) et 2 offensifs (7 s, poursuivent les adversaires sur la carte) | 540 |

Capture : le personnage est étourdi (aucune action), soulevé et entraîné 0,9 s, puis lancé violemment à l'opposé du lanceur avec les dégâts du vent. Une cible relâchée est immunisée 1,4 s contre une nouvelle capture. Les tourbillons disparaissent si leur propriétaire meurt.

## RAYON D'ACTION (toutes capacités)
Un cercle à la portée de chaque capacité prête placée dans l'analogue est dessiné autour du joueur ; il s'intensifie quand un ennemi y entre. Il est dessiné uniquement pour le joueur local, jamais pour les autres.

## FOURCHE (ancienne « Faux », fruit ananas) — spécification officielle
Nom affiché : Fourche (identifiant interne `scythe` inchangé). Arme : longue fourche du diable noire à lueur violette, trois dents, anneaux violets, particules violettes ; toujours dessinée pendant l'attaque. Dégâts directs 24 + 5 x niveau (valeurs d'origine). 5 utilisations puis recharge. Une seule attaque de fourche à la fois (pas de charge perdue).

| Niv. | Arme | Mouvement | Effets |
|---|---|---|---|
| 1 | Une fourche | S'allonge brusquement et balaie 120° devant, puis revient | Portée 200 px (110 avant) |
| 2 | Deux fourches | Partent de deux côtés opposés et se croisent devant en 0,2 s, frappent simultanément | Portée 200, 2 coups par ennemi |
| 3 | Une grande fourche (x1,55) | Même balayage 120°, portée 200 | Poison dégressif (60 sur 5 s, fort au début) ; dégâts reçus divisés par 2 tant que le niveau 3 est équipé |
| 4 | Deux grandes fourches | Se croisent comme au niveau 2 | Poison dégressif plus fort (100 sur 5,5 s), 2 coups par ennemi |
| 5 | Très grande fourche avec petite tête de mort | Balayage de 180° devant puis 180° derrière (une seule activation) | Portée 180 px ; poison constant de 4 PV/s par petits paliers, jusqu'à la mort ou un soin (tout gain de PV l'arrête) ; recharge 9 s (5 s aux niveaux 1 à 4) |

Notes : le poison utilise le système de dégâts sur la durée existant (dégressif pour N3-N4, constant pour N5). Correction de bug au passage : les dégâts sur la durée (brûlure, poison) ne s'appliquaient pas aux personnages qui n'avaient jamais eu de bouclier (condition `st.shield <= 0` fausse quand la valeur n'existe pas) ; corrigé dans game.js.

## GLACE (fruit myrtille givrée) — spécification officielle
Dégâts et gel ajustés pour l'équilibrage. Recharge après 5 utilisations : 7 s (niv.1 à 3), 8 s (niv.4), 10 s (niv.5).

| Niv. | Comportement | Portée | Effets |
|---|---|---|---|
| 1 | Zone autour du joueur pendant 3,2 s ; l'ennemi le plus proche qui y entre est gelé. Un seul gelé à la fois (le suivant peut l'être après la fin du gel) | 170 | 20 dégâts, gel 1,4 s |
| 2 | Même zone : tous les ennemis qui y entrent sont gelés ensemble | 190 | 24 dégâts, gel 1,7 s |
| 3 | Zone ; quand un ennemi y entre, une trajectoire de piques surgit du sol depuis le joueur et poursuit la cible jusqu'à l'impact (une cible par lancer) | 210 | 34 dégâts + gel 1,7 s à l'impact |
| 4 | 4 cercles de piques (rayons 70, 130, 190, 250) sortent l'un après l'autre à 360°, s'enfoncent puis laissent place au suivant ; aucune poursuite | 260 | 14 dégâts par cercle touché (jusqu'à 4 fois), ralentissement 55 % pendant 2,2 s, jamais de gel |
| 5 | Piège posé à l'endroit visé (ou devant le joueur, même sans ennemi) : grande sphère transparente à flocons, rayon 120 px, armée 10 s. L'ennemi qui y entre est ralenti progressivement (jusqu'à 95 %) puis gelé après 1,6 s de présence ; gel de 1,8 s ; juste avant la fin du gel, piques sur toute la surface | 300 (distance de pose) | 60 dégâts aux ennemis gelés, ils sont libérés, la zone disparaît ; un ennemi qui sort à temps n'est pas gelé |

Choix d'équilibrage : un seul gel par ennemi et par zone, pas de gel pendant le niveau 4, explosion du niveau 5 limitée à 60 dégâts (moins du quart des PV d'un joueur de niveau 1), gel limité à 1,8 s, ennemis libres de sortir pendant les 1,6 s de ralentissement.

## TROU NOIR (niveaux 1 à 5) — en attente de validation

- Charges : 2 seulement pour le trou noir (les autres capacités gardent 5). Recharge à 0 charge : 18 s (niv. 1-4), 26 s (niv. 5).
- Niv. 1 : portée 280, aspire en 8 s max, absorbe 1 ennemi (le boss perd 35 % de sa vie au lieu d'être tué).
- Niv. 2 : absorbe 2 ennemis, durée max 20 s. Niv. 3 : 3 ennemis. Niv. 4 : 4 ennemis.
- Niv. 1-4 : le trou reste en place, attire les ennemis (420 px/s, boss 160), absorbe ceux qui touchent le cœur, se ferme (0,35 s) quand la capacité est atteinte ou le temps écoulé. Les points affichent la capacité restante.
- Niv. 5 : trou de rayon 150 qui suit le lanceur pendant 4 s, absorbe instantanément tout ennemi dans le rayon, anneau de temps visible. Un seul trou niv. 5 à la fois.
- L'absorption ignore bouclier et invulnérabilité de capacité.
- Tests : t83 (19/19), régressions t60 40/40, t72 15/15, t70/t74/t79/t81 sans erreur JS. Non testé : téléphone réel, multijoueur.

## MUR (TERRE), niveaux 1 à 5 — en attente de validation

Niveaux 1 à 3 : le mur est formé de blocs de terre (le moteur gère les murs comme des rectangles) qui partagent une même résistance. Le mur n'apparaît jamais au hasard : il est placé selon la direction de l'ennemi le plus proche, ou de la visée s'il n'y en a aucun.
- Niv. 1 : une ligne droite de 8 blocs perpendiculaire à la direction de l'ennemi, posée entre le joueur et lui (72 px devant le joueur). Résistance 90, durée 14 s. L'ennemi qui fonce dessus subit 16 dégâts de collision (recommence après 0,9 s). Un ennemi qui pousse contre le mur l'use (8 pv/s).
- Niv. 2 : vrai demi-cercle (9 blocs de 44 px, rayon 115, ±90° côté ennemi). Résistance 280, durée 16 s. Collision : 20 dégâts + étourdissement 0,9 s. Plusieurs ennemis bloqués en même temps.
- Niv. 3 : demi-cercle de 11 blocs de 48 px, rayon 135, avec épines. Deux résistances distinctes : chaque épine a 50 pv, le mur 420 pv. Tant qu'il reste une épine, le mur ne perd rien ; une fois toutes les épines détruites, le mur encaisse. Contact avec une épine : +24 dégâts, ou 14 sans collision frontale.
- Niv. 4 : plus de mur. 1 grosse météorite (rayon 105, 75 dégâts, projection, étourdissement 0,9 s) et 4 petites (rayon 62, 28 dégâts) sur l'ennemi le plus proche (position anticipée de 0,35 s). Avertissement au sol, cratères. Sans ennemi à portée, la capacité ne se lance pas. Portée 340.
- Niv. 5 : se déclenche seule quand un ennemi entre à moins de 190 px (une charge consommée). Des blocs de terre sortent du sol et se referment en 0,7 s sur le personnage (protégé et immobile), puis à 1,15 s 26 épines partent dans toutes les directions : 95 dégâts, projection forte et étourdissement 0,6 s à tous les ennemis dans 235 px. La boule disparaît à 1,9 s. Pas de redéclenchement automatique pendant 6 s ensuite. Recharge 16 s après 5 utilisations.
- Recharges : niv. 1-3 : 8 s, niv. 4 : 10 s.
- Tests : t85 (20 vérifications, 3 passages à 20/20, les autres passages perdent 1 à 2 vérifications à cause du joueur qui dérive dans le test) ; régressions t60, t72, t83, t70, t74, t79, t81 sans régression. Non testé : téléphone réel, multijoueur, murs contre un terrain accidenté.

## BOUCLIER, niveaux 1 à 5 — en attente de validation

Le bouclier n'est plus une invulnérabilité : il a sa propre résistance, intercepte les attaques selon leur direction et ne protège que dans les cas prévus.
- Tous niveaux : actif 10 s au maximum, puis disparition. La recharge de 5 s commence dès qu'il disparaît (fin du temps, détruit, ou énergie libérée). Pas de réactivation pendant l'activation ni pendant la recharge. Une seule utilisation avant recharge. Le temps restant s'affiche sous le personnage, et le compteur de la capacité indique le temps avant réutilisation (10 s restantes + 5 s).
- Niv. 1 : arc frontal (±75°), 130 pv. Bloque ce qui vient de face ; dos et côtés non protégés. Seul le lanceur est protégé, même en équipe.
- Niv. 2 : 4 panneaux qui tournent autour du personnage (60 pv). Chaque panneau bloque un impact puis disparaît. Entre deux panneaux, une attaque peut passer. Quand les 4 sont détruits, le bouclier disparaît. Seul le lanceur est protégé.
- Niv. 3 : arc frontal miroir, 180 pv. Renvoie vers leur lanceur les projectiles renvoyables : boules de feu, tirs de tourelle, pierres de golem, toiles d'araignée. Les attaques au corps-à-corps sont bloquées sans être renvoyées. Parade synchronisée : un projectile renvoyé dans les 0,4 premières secondes fait deux fois plus de dégâts. Les lances et les attaques spéciales ne sont pas renvoyées. Le renvoi coûte 22 pv au bouclier.
- Niv. 4 : arc frontal, 220 pv. Les dégâts absorbés remplissent une jauge limitée à 100. Le joueur libère l'explosion avec le bouton LIBÉRER ou en touchant à nouveau la capacité : 25 + 0,9 × jauge dégâts, rayon 150, repousse. Le bouclier disparaît ensuite et la recharge de 5 s commence. Bots : explosion automatique quand la jauge dépasse 60 % et qu'un ennemi est proche.
- Niv. 5 : 6 panneaux de 90 pv qui recouvrent tout le cercle (blocage de toutes les directions), renvoi, absorption (jauge maximale 180) et explosion géante : 40 + jauge dégâts, rayon 240, forte repousse, étourdissement 0,6 s. En équipe seulement : zone de 150 px, les coéquipiers dedans sont couverts par les panneaux, et l'énergie absorbée va à la réserve du lanceur. En solo, aucun allié.
- Effets des attaques sur le bouclier : le feu continu et le poison déjà posés (dégâts dans le temps) passent, les attaques de zone sans source et les dégâts environnementaux aussi. Le trou noir n'est pas bloqué.
- Annulation (capacité Annulation) : retire le bouclier.
- Tests : t89 (31 vérifications, 31/31 trois fois) pour les cinq niveaux en solo et en équipe ; régressions t60 40/40, t72 15/15, t83 19/19, t70/t74/t79/t81 sans erreur JS ; t85 a une vérification instable connue.
- Non testé : téléphone réel, multijoueur réseau, combat prolongé contre les bots avec bouclier.

## TÉLÉPORTATION, niveaux 1 à 5 — en attente de validation

Cette spécification remplace l'ancienne téléportation (balise + ennemi téléporté). La capacité ne déplace plus jamais un autre personnage.
- Tous niveaux : fenêtre d'activation de 10 s, puis recharge de 5 s dès la fin de la capacité (fin normale, toutes les téléportations utilisées, ou onde lancée). Une seule utilisation avant recharge ; pas de réactivation pendant la fenêtre ni la recharge. Les déplacements déjà faits sont conservés à l'expiration. Temps restant et nombre de téléportations restantes affichés sous le personnage.
- Téléportation instantanée (pas de déplacement entre départ et arrivée), avec colonne de lumière violette et anneaux au départ et à l'arrivée.
- Vérification de chaque destination : dans la carte, ni mur ni eau, pas sur un autre personnage, et aucun mur ni obstacle (y compris les murs de capacités) sur le trajet. La téléportation directionnelle retient le point valide le plus éloigné, sinon elle échoue. Une téléportation impossible ne déplace rien, ne consomme aucun déplacement et ne déclenche pas la recharge.
- Niv. 1 : une téléportation de 240 px maximum dans la direction choisie (stick, ou direction du regard avec un simple appui). Une seule par activation, puis recharge de 5 s.
- Niv. 2 : derrière l'adversaire visé (le plus proche, à moins de 380 px). Position calculée à l'opposé de l'approche, avec essais de côtés si elle est occupée ; le personnage se retrouve orienté vers l'adversaire. Sans adversaire ou sans position valide, rien ne se passe. Une seule par activation.
- Niv. 3 : trois téléportations par activation, chacune sur une nouvelle commande (une par poussée du stick, 0,3 s minimum entre deux). Direction libre à chaque fois ; avec un adversaire visé, arrivée derrière lui. La fenêtre se ferme après la 3e.
- Niv. 4 : comme le niveau 3 (trois téléportations) et chaque téléportation réussie laisse une image fantôme à l'ancien emplacement exact, visible 4,5 s puis qui s'estompe. Le fantôme est purement visuel : hors de la liste des combattants, sans collision, ni contrôle, ni attaque, ni dégâts, et les adversaires ne peuvent pas le viser avec leurs capacités. Les bots le prennent parfois pour cible.
- Niv. 5 : cinq téléportations avec une image fantôme à chaque fois. Après au moins une téléportation, le bouton ONDE FINALE (ou un appui quand les cinq sont utilisées) déclenche une onde au point d'arrivée : 70 dégâts, repousse et étourdissement 0,4 s dans 210 px, adversaires seulement, une seule fois, puis la capacité se termine. Jamais déclenchée automatiquement, même si le temps expire.
- Équipe : mêmes règles. Les fantômes et l'onde ne concernent que les adversaires, jamais les alliés.
- Choix à valider : le niveau 4 garde 3 téléportations (la spécification ne le précise pas) ; aux niveaux 3 à 5 un appui simple avec un adversaire à portée te place derrière lui.
- Tests : t91 (32 vérifications, dont 60 téléportations sur le terrain réel de l'arène sans aucune destination invalide ni mur traversé), régressions t60 40/40, t72 15/15, t83 19/19, t85 20/20, t89 31/31, t70/t74/t79/t81 sans erreur JS. Non testé : téléphone réel, multijoueur réseau, combat prolongé contre des bots qui visent les fantômes.

## VITESSE, niveaux 1 à 5 — en attente de validation

Capacité offensive : elle blesse dès le niveau 1. Elle réutilise la charge et les traînées de vitesse déjà présentes dans le jeu (la charge passe par le mouvement de ruée existant à 1700 px/s), avec en plus des lignes de vitesse, des étoiles d'impact et des ondes. Chaque niveau a 5 charges ; une activation consomme une charge, quel que soit le nombre de frappes. Pas de seconde activation pendant la séquence ; la séquence s'interrompt si le lanceur est étourdi, gelé ou meurt.
- Ciblage automatique dans toutes les directions autour du lanceur, rayon 290 (niveaux 1 à 3) et 330 (niveaux 4 et 5). Sans adversaire à portée, rien ne part et aucune charge n'est consommée. Les alliés ne sont jamais ciblés.
- Niv. 1 : charge sur le plus proche, un seul adversaire, 24 dégâts, léger recul.
- Niv. 2 : charge renforcée, 42 dégâts, recul fort (environ 2 fois celui du niveau 1).
- Niv. 3 : 40 dégâts plus une onde de choc au point d'impact (rayon 135, 20 dégâts supplémentaires à tous les adversaires proches, y compris la cible, et repousse), avec une propagation visible.
- Niv. 4 : 5 frappes de 50 dégâts en une seule activation. Chaque frappe vise de préférence un adversaire différent du précédent, en répartissant les frappes ; si un seul est à portée, les frappes se concentrent sur lui. Recul léger (110) pour que les cibles restent à portée. Une cible morte en route est remplacée. 5 échecs de charge (obstacle) au maximum, puis la séquence se termine : pas de boucle infinie.
- Niv. 5 : charge, 60 dégâts à l'impact, puis rafale de poings pendant 2,0 s (7 poings visibles, un coup de 11 toutes les 0,07 s, environ 300 dégâts par adversaire en tout). L'adversaire est étourdi pendant toute la rafale puis libéré. Ensuite le lanceur fonce sur un deuxième adversaire différent et refait la même rafale ; les deux séquences ne se chevauchent jamais. Sans deuxième adversaire, la séquence se termine normalement.
- Total par activation : niveau 4 : 250 ; niveau 5 : environ 740 sur deux adversaires.
- Tests : t93 (17 vérifications, 17/17 quatre fois) ; régressions t60 40/40, t83 19/19, t85 20/20, t89 31/31, t91 32/32, t70/t74/t81 sans erreur JS ; t72 (fusion) a des vérifications instables liées au hasard des bots, 15/15 trois fois sur quatre. Test avec bots libres pendant 12 s sans erreur JS. Non testé : téléphone réel, multijoueur réseau.

## INVISIBILITÉ, niveaux 1 à 5, et bombes normales — en attente de validation

Bombes normales (modification générale) : chaque combattant démarre avec 10 bombes au lieu de 5. Elles ne se régénèrent jamais, y compris avec la capacité Annulation (sa régénération des bombes a été retirée pour respecter la règle). La barre du HUD affiche 10 icônes.
Bombes spéciales de l'Invisibilité : système séparé, illimité, qui ne touche jamais au stock de bombes normales (vérifié à chaque niveau : le compteur reste à 10).
Cette spécification remplace l'ancienne Invisibilité (invisibilité longue, silence, esquive, nova). Charges : 2 utilisations puis 9 s de recharge aux niveaux 1 à 4 ; niveau 5 : fenêtre de 10 s puis 3 s de recharge.
- Niv. 1 Frappe invisible : cible = l'adversaire visé, sinon le plus proche à moins de 420 px (rien ne part et aucune charge n'est consommée sans cible). Le personnage disparaît 0,6 s, se téléporte derrière lui (position vérifiée : ni mur, ni eau, ni personnage), dépose une bombe qui reste attachée et le suit. Elle explose une seule fois : soit quand le porteur utilise une capacité (60 dégâts au porteur seul), soit quand un autre adversaire l'attaque (60 au porteur, 24 à l'attaquant). Un poseur ou son équipe qui attaque le porteur ne déclenche rien, les dégâts sur la durée non plus. La bombe est retirée si le porteur meurt, et se désamorce seule au bout de 25 s.
- Niv. 2 Attaque furtive multiple : tous les adversaires à moins de 520 px. Séquence automatique du plus proche au suivant le plus proche : téléportation derrière chacun toutes les 0,32 s, une bombe sur chacun, aucune explosion pendant la pose, personnage invisible, invulnérable et sans autre action. Quand la dernière est posée, il redevient visible et toutes explosent au même instant. Direct 55 par porteur ; indirect 20 par explosion voisine (rayon 150) vers les porteurs proches, un seul appel de dégâts par victime, indirect cumulé plafonné à 80 % du direct. Une cible éliminée en cours de route est sautée ; si le lanceur meurt, les bombes posées explosent.
- Niv. 3 Bombe géante : rayon de recherche 700 px. Le système choisit le point qui regroupe le plus d'adversaires (rayon de 180 px) et vise le centre du groupe, jamais un endroit vide s'il y a des adversaires. La bombe grossit au-dessus du lanceur (0,45 s, il est invisible), puis voyage (au moins 0,7 s) avant d'exploser. Rayon 200, dégâts de 100 au centre à 30 au bord, recul décroissant. Taille visuelle environ 3 fois celle d'une bombe normale, cercle d'impact affiché, onde de choc et secousse d'écran.
- Niv. 4 : bombe géante identique, plus la double vie. Une copie (capital de vie égal aux PV du joueur au lancement) absorbe tous les dégâts à la place du vrai personnage, avec sa propre barre et un halo cyan. Quand elle est détruite, le vrai personnage est intact, avec 0,5 s de protection, et l'excédent de dégâts n'est pas reporté. Une seule copie à la fois, pas de renouvellement tant qu'elle existe, et elle disparaît d'elle-même après 12 s.
- Niv. 5 Domaine des ténèbres : bulle noire de rayon 250 px autour du joueur, qui le suit, 10 s exactement puis 3 s de recharge. Les adversaires dans la bulle ne peuvent plus le verrouiller (ciblage automatique et bots) et leurs attaques passent à côté : dégâts d'attaque, projectiles et zones d'attaque lancés depuis l'intérieur. Les attaques lancées depuis l'extérieur de la bulle avec une portée suffisante touchent normalement. Le joueur et les adversaires restent visibles. Pendant la bulle, le bouton de bombe lance une bombe spéciale illimitée (rayon 95, 58 dégâts contre rayon 74 et 32 pour une bombe normale) et affiche x∞.
- Équipe : les alliés ne sont jamais ciblés ni touchés par les bombes ni par la double vie.
- Limites connues : à l'intérieur de la bulle, seuls les dégâts, projectiles et zones d'attaque sont ratés ; un effet sans source (ralentissement, recul) appliqué isolément par un ennemi intérieur peut encore passer. La téléportation du niveau 2 n'exige pas de chemin libre entre deux cibles (seule la destination est vérifiée). La copie du niveau 4 est une couche de vie (le joueur continue de contrôler le personnage visible).
- Tests : t95 (60 vérifications couvrant les bombes, chaque niveau séparément, solo et équipe, cible éliminée en cours de séquence, bots niveaux 1 à 5) ; quelques vérifications échouent au hasard dans une exécution complète à cause des bots du test, chacune repasse isolément ; régressions t60, t72, t83, t85, t89, t93 repassent.

## ARAIGNÉE, niveaux 1 à 5 — en attente de validation

Cette spécification remplace l'ancienne Araignée (simple toile qui immobilise). Aux niveaux 1 à 4, chaque activation lance l'attaque du personnage et fait apparaître exactement 3 petites araignées rouges. Sans adversaire à portée (380 px) rien ne part, aucune araignée n'apparaît et la charge n'est pas consommée.
Les petites araignées sont de vraies entités avec leur propre IA : elles se placent autour du lanceur, cherchent l'adversaire le plus proche (420 px), s'en approchent et lancent leurs propres toiles avec une animation de pattes (course) et un gonflement à chaque lancer. Elles durent 9 s et leurs dégâts sont 60 % de ceux du personnage. Les dégâts sont crédités au personnage (éliminations comprises). Plafond de 6 petites araignées vivantes par joueur : une activation de trop retire les plus anciennes, pas de doublon. Elles disparaissent si leur maître meurt.
- Niv. 1 Toile empoisonnée : toile qui s'accroche (4 dégâts à l'impact), poison progressif de 40 sur 4 s et ralentissement de 30 %. Une seule toile empoisonnée par araignée et par cible, la toile ne se cumule pas sur elle-même. Les araignées font de même (1,6 s entre deux toiles).
- Niv. 2 Capture arachnéenne : grosse toile qui enveloppe un adversaire, l'immobilise 3 s, se resserre (dessin) et inflige 70 dégâts continus, de plus en plus forts. Un adversaire déjà enveloppé n'est pas ré-enveloppé. Les araignées cherchent de préférence des cibles encore libres.
- Niv. 3 Multiplication des toiles : 3 à 4 toiles successives (0,18 s d'écart) sur des adversaires différents (la même cible n'est reprise que s'il n'y en a pas assez), chacune avec 10 dégâts, 26 de poison sur 3 s et 45 % de ralentissement. Chaque araignée tire jusqu'à 3 toiles successives sur des cibles différentes.
- Niv. 4 Prison arachnéenne : immense toile de rayon 150 posée sous l'adversaire visé, qui emprisonne tous les adversaires dedans pendant 4 s. Elle se resserre, inflige 90 dégâts continus croissants, puis se déchire : dernière vague de 50 dégâts avec recul. Chaque petite araignée pose jusqu'à 2 zones de rayon 85 (durée 3,2 s) quand elle est assez près de ses cibles, avec la même déchirure finale.
- Niv. 5 Roi des araignées : plus de petites araignées. Une araignée géante (dessinée, avec pattes animées, taille 1,45 fois celle du personnage) apparaît sous lui et il monte dessus pendant 15 s, puis 5 s de recharge. Elle suit les déplacements du joueur. Pendant la montée, chaque appui sur la capacité déclenche l'attaque suivante, avec 1 s entre deux attaques, dans l'ordre : toiles multiples (jusqu'à 5 adversaires enveloppés 2,5 s, 45 dégâts continus), morsures (jusqu'à 3 adversaires, de préférence emprisonnés, l'araignée se précipite derrière chacun : 85 dégâts, 25 % de plus sur un emprisonné), toile géante (rayon 240, 3,5 s, 90 dégâts continus, ralentissement, déchirure finale de 40). Si la prochaine attaque est impossible faute de cible utile, on passe à la suivante. Le nom de l'attaque s'affiche au-dessus de l'araignée.
- Protection du niveau 5 : tant que l'araignée vit, tous les dégâts qui visent le personnage (coups, projectiles, zones, dégâts sur la durée) vont à l'araignée, qui a sa barre de vie (1,6 fois les PV du personnage). Le personnage ne perd rien. Quand elle tombe à 0 il descend, avec toute sa santé (aucun dégât en trop n'est reporté), et redevient vulnérable. Elle disparaît aussi à la fin des 15 s ou si le personnage meurt. Pas de seconde araignée en réactivant : la capacité déclenche les attaques.
- Équipe : alliés jamais touchés, enveloppés ni ciblés.
- Choix à valider : durées, dégâts, plafond de 6 araignées et 60 % de puissance pour les petites araignées sont mes valeurs ; l'araignée géante n'a pas de commande de direction propre (elle est le personnage agrandi, la hitbox grandit avec elle) ; l'ordre des 3 attaques de la monture est automatique (pas de choix de l'attaque).
- Limites : pas de test sur téléphone ni en multijoueur réseau.
- Tests : t97 (41 vérifications, chaque niveau séparément, dégâts réels des araignées vérifiés, protection, équipe, bots niveaux 1 à 5 sur 40 s) ; régressions t60 40/40, t72 15/15, t83 19/19, t89 31/31, t91 32/32, t93 17/17, t95 60/60, t85 19 ou 20 sur 20 (vérification d'épines aléatoire).

## MISE À JOUR : MODE ENTRE AMIS, HERBES, MAISONS, RECHARGE INDIVIDUELLE, CLONAGE EXPLOSIF — en attente de validation

Mode entre amis : aucun sbire, aucun boss, aucune IA qui les remplace (vérifié : 10 combattants, 0 sbire, 0 boss). Pièges, araignées du décor, coffres, objets, créatures et clones invoqués par les capacités restent. Le Wild Game est inchangé (22 combattants dont 10 sbires et 2 boss en ville).

Herbes : zones d'herbes dans les trois arènes (couleurs adaptées : vert clair à fleurs en nature, vert franc en ville, vert-bleu lumineux au donjon). Un combattant dont le corps touche l'herbe est caché des adversaires situés à plus de 110 px (camouflage, pas invisibilité : il voit les autres et bouge normalement, il redevient visible dès qu'il est entièrement sorti). Le ciblage automatique des capacités peut toujours le viser. Les bots et les clones ne le prennent pas pour cible de loin.

Maisons : 10 en ville, 4 en nature, aucune au donjon. 6 x 5 cases, murs pleins, une porte en bas, une cloison avec passage, plancher en bois. Toit qui s'efface quand on entre. À l'intérieur, tout l'extérieur devient noir et seul l'intérieur est visible. Dedans et dehors ne se voient pas et ne se ciblent pas (ciblage automatique compris, dans les deux sens, ainsi que pour les bots et les clones). Chaque maison contient 3 coffres de types différents : soin (vert, rend 60 % des PV), fruits (jaune, 2 fruits dont un mystère), recharge (bleu, restaure toutes les charges, remet les bombes à 10, soigne 25 %). Les coffres reviennent 45 s après ouverture. Les clones ne les ouvrent pas.

Recharge : 5 charges par capacité pour tous les personnages (trou noir 2, bouclier et téléportation 1, invisibilité 2 puis 1 au niveau 5). Chaque charge utilisée lance tout de suite son propre compte à rebours, en parallèle, sans attendre que toutes soient dépensées. Les capacités à fenêtre (téléportation, bouclier, invisibilité 5, araignée 5) gardent leur fonctionnement.

Clonage explosif (nouvelle capacité, fruit : deux pêches jumelles, recharge 10 s x 0,65) :
- Niv. 1 : clone poursuiveur (275 px/s, 70 PV, explose au contact d'un ennemi visible, rayon 110, 60 dégâts, se recible tout seul, disparaît sans exploser au bout de 40 s) et clone caché de secours (invisible et intouchable, placé de préférence dans une maison ou l'herbe loin des ennemis, sinon loin). Seconde chance une fois par activation : si le personnage est tué, l'ennemi marque le kill, le personnage réapparaît chez le clone caché avec 60 % des PV, toutes les charges restaurées et 1,6 s d'invulnérabilité, le clone disparaît.
- Niv. 2 : gros clone absorbeur qui avale le personnage (taille x1,6). Il encaisse tous les dégâts et effets dans une jauge (150), explose à 100 % (rayon 235, 90 dégâts, étourdissement) sans blesser le joueur, qui réapparaît. Si la jauge n'est pas pleine après 12 s, il se dissout (explosion réduite si la jauge dépasse 35 %). Clone de secours caché en plus.
- Niv. 3 : absorbeur (jauge 170) et 5 petits clones autonomes (45 PV). Ils se placent autour du lanceur puis attendent immobiles. Quand un ennemi entre dans leur zone de détection (340 px) ils le poursuivent et explosent au contact (rayon 92, 50 dégâts). Jamais d'explosion dans le vide. Pas de clone caché : à la mort, le personnage renaît sur le petit clone le plus proche encore vivant (une fois), sinon mort normale.
- Niv. 4 : absorbeur (jauge 190) et parasites : un par ennemi qui entre dans la zone de détection (330 px), 4 au maximum. Créature verte très rapide, s'accroche à l'ennemi, n'explose que si cet hôte touche un autre ennemi : l'hôte et l'autre sont blessés (65), les ennemis à proximité aussi.
- Niv. 5 : protecteur qui suit derrière (jauge 280). Quand le personnage est attaqué, il l'avale 1,3 s, prend les coups, le recrache, puis recommence après 1 s. À 100 % : énorme explosion (rayon 340, 150 dégâts). Plus 2 clones parfaits (même apparence, mêmes capacités avec leurs propres charges, hors Clonage, 70 % des PV du lanceur, IA autonome, 60 s) : ils ne ramassent ni coffres, ni vies, ni fruits, ni objets de soin, n'ont pas de réapparition.
- Règles communes : les clones sont des cibles ordinaires pour les ennemis (sauf le clone caché), collisionnent avec le terrain, voient les maisons et les herbes comme les combattants, disparaissent après explosion ou élimination, et tous leurs kills sont crédités au lanceur. Ils ne comptent pas comme des joueurs dans le classement. Une nouvelle activation remplace l'ensemble précédent (pas d'empilement). Un drapeau par clone empêche les doubles explosions. Si le lanceur meurt vraiment, tous ses clones disparaissent.
- Choix à valider : toutes les valeurs ci-dessus sont les miennes ; tant qu'il est avalé le joueur peut bouger et lancer ses capacités ; un seul clone poursuiveur au niveau 1 (le texte disait « un clone poursuiveur » ).
- Limites : pas de test sur téléphone ni en multijoueur réseau. Les attaques qui frappent au travers d'un mur (zones) ne vérifient pas encore la séparation des pièces, seul le ciblage la respecte.
- Tests : t100 (modes, maisons, herbes, coffres), t101 (26 vérifications du Clonage), t102 (70 s de bots lançant la capacité en boucle sur les 3 arènes, aucune erreur), t104 (clones et maisons/herbes). Régressions t60, t83, t85, t89, t91, t93, t97, t72 (certaines attentes adaptées au nouveau modèle de recharge).

Précision du 26/11 : le Clonage explosif remplace le Clown. Le Clown n'est plus proposé (fruits, coffres, bots, guide) ; la liste reste à 20 capacités.

## NÉCROMANCIE, niveaux 1 à 5 — en attente de validation

Remplace l'ancienne Nécromancie (lance qui rend esclave). Chaque niveau garde les mécaniques des précédents : tous les niveaux 1 à 4 invoquent les 5 squelettes, à partir du niveau 2 le chevalier est invoqué aussi, à partir du niveau 3 une flèche de capture part en plus. 5 utilisations, recharge individuelle de chaque charge (10 s, 14 s, 12 s, 14 s, 18 s fois 0,65). La capacité se lance sans cible.
- Squelettes : vrais squelettes dessinés (crâne avec orbites vertes, mâchoire, côtes, colonne, bassin, bras et jambes en os, épée, petit bouclier). Combattants autonomes de type invocation (40 + 8 par niveau PV, 10 + 2 par niveau de dégâts au corps à corps toutes les 0,7 s, 18 s de vie), 15 au maximum par nécromancien (les plus anciens disparaissent).
- Niv. 2 Roi des morts : chevalier géant en armure sombre à cornes, grand bouclier au crâne, très longue épée, cheval spectral avec côtes apparentes et crinière verte. 660 PV, 38 dégâts de zone toutes les 0,9 s sur tous les ennemis proches, 16 s de vie. Reste dans sa zone de protection (340 px autour du maître, laisse de 190 px au repos), ne poursuit jamais au-delà. Se téléporte d'un ennemi à l'autre toutes les 3,2 s et revient toujours près du maître.
- Niv. 3 Vol des âmes : flèche magique à tête chercheuse qui capture un adversaire joueur ou bot (jusqu'à 5 en même temps). Capturé : jamais tué, PV x1,5 et dégâts x1,6, change de camp, défend le nécromancien tout seul. Le nécromancien absorbe 2,5 % de sa vie par demi-seconde (trait vert visible). Après 8 s : libéré, vie normale mais non restaurée (jamais plus que sa vie d'avant moins ce qui a été absorbé), marque de propriété (crâne vert au-dessus de sa tête) pendant 20 s : s'il est éliminé pendant ce temps, le kill revient au nécromancien. Mort pendant la capture : mort normale, pas de squelette.
- Niv. 4 Résurrection macabre : capture de 16 s, marque définitive (kill au nécromancien quel que soit le moment). Mort pendant la capture : le joueur meurt réellement et un guerrier squelette apparaît à l'endroit exact avec les pouvoirs du joueur (copies avec leurs propres charges), 60 % de sa vie normale, 22 s, il se bat sur toute la carte, les ennemis peuvent le tuer, ses kills vont au nécromancien.
- Niv. 5 Temple maudit et roi de la mort : temple noir de style pagode (trois toits relevés, lanternes vertes, porte rouge, fumée noire et énergie violette) posé au-dessus du nécromancien avec une zone circulaire de 340 px, 12 s. Il libère 5 squelettes par seconde (plafond 36 vivants, 10 s de vie, partent attaquer sur toute la carte) et invoque le chevalier juste avant de disparaître (le chevalier reste 16 s). Dans la zone : régénération de 5 % de la vie par seconde et une résurrection à 60 % de vie par temple. Hors zone rien de cela. Transformation du nécromancien pendant 15 s : taille x1,7, masque de mort, cape déchirée qui flotte, faux noire et rouge à tête de mort (propre au roi, différente de la Fourche). Attaques automatiques : coup de faux en zone (170 px, 40 dégâts, recul) toutes les 1,1 s et vague d'énergie sombre à distance (28 dégâts, traverse) toutes les 2,2 s. Un appui sur la capacité pendant la transformation déclenche une attaque tout de suite sans consommer de charge. Un ennemi touché par la faux est possédé 7 s (4 possédés au maximum) : il garde son apparence avec un cercle violet, combat pour le nécromancien sur toute la carte, puis est libéré. Les kills des possédés vont au nécromancien.
- Règles communes : tout se nettoie à la mort réelle du nécromancien (squelettes, temple, transformation). Les squelettes et le chevalier respectent maisons, herbes, équipes. Une nouvelle activation remplace le chevalier précédent.
- Choix à valider : toutes les valeurs chiffrées, la durée du temple (12 s) et de la transformation (15 s), le fait que la faux possède aussi avec chaque coup, la possibilité de recapturer un possédé libéré tant que la transformation dure.
- Limites : pas de test sur téléphone ni en multijoueur réseau ; le test de 70 s avec les bots sur 3 arènes monte à environ 150 invocations simultanées au maximum (plafonnées), sans erreur.
- Tests : t110 (36 vérifications, chaque niveau), t113 (bots niveaux 1 à 5, 3 arènes, 70 s), régressions t60, t72, t83, t89, t91, t93, t97, t100, t101, t104.

## Tourelle évolutive (refonte visuelle + missile niveau 5)

Fichier : `turret.js` (nouveau). Les anciennes tourelles du dragon et de l'invocation restent gérées par `game.js`.

### Niveaux (mécaniques conservées, rien de supprimé)
| Niv | PV | Durée | Portée | Canons | Particularité |
|---|---|---|---|---|---|
| 1 | 120 | 18 s | 300 | 1 | ciblage auto, suivi, précision qui monte avec le temps de verrouillage |
| 2 | 170 | 20 s | 330 | 2 | deux cibles différentes, ou focus (si la plus proche est sous 40 % de PV) |
| 3 | 240 | 22 s | 350 | 2 | projectiles énergétiques, ralentissement 45 % pendant 2 s |
| 4 | 320 | 24 s | 380 | 3 rotatifs | rafales de 6, pause 1,2 s, surchauffe (8 par tir, blocage 3 s à 100) |
| 5 | 560 | 26 s | 420 | 4 | 4 cibles, rafales quadruples, surcharge, confinement 150 px, explosion finale |

Maximum 2 tourelles par joueur (1 au niveau 5).

### Apparences
N1 petite tourelle ronde à un canon. N2 plus grande, deux nacelles. N3 anneaux de distorsion, noyau et bobines. N4 trois canons rotatifs, jauge de chaleur, vapeur. N5 base massive, quatre bras articulés, noyau central, anneau de confinement, lance-missile qui se soulève, jauge de surcharge.

### Missile à tête chercheuse (niveau 5)
- Rayon de détection 640 (canons : 420), avec ligne de vue.
- Cible = adversaire avec le plus de PV actuels. Égalité : premier dans l'ordre de la liste des combattants. Un seul verrou par missile, jamais de changement.
- Projectile réel : départ 190, accélération 330/s jusqu'à 540, virage 3,4 rad/s, durée de poursuite 5 s, explosion à l'impact, au bout des 5 s, sur un mur ou si la cible meurt.
- Dégâts 75 (rayon 95, décroissants), explose aussi sur les tourelles ennemies.
- Recharge propre de 3 s, maximum 3 missiles en vol, les canons ne s'arrêtent jamais.
- Maison : cible entièrement dans une pièce différente de celle du missile = verrou perdu, le missile vole vers le dernier point connu, n'entre pas, et son explosion ne touche pas les cibles de l'autre pièce.
- Herbe : un adversaire caché par les règles de camouflage (hors des 110 px) n'est ni verrouillé ni suivi. Invisibilité, fantôme et saut : même effet.
- Explosion finale de la tourelle N5 (rayon 210, 110 dégâts) à la fin de sa durée ou à sa destruction.
- Animation : le lanceur se lève 0,45 s avant le tir, le missile sort du lanceur, fumée, flamme, anneau rouge d'alerte sur le joueur visé. Son `missile` au lancement.

### Tests réellement passés (Chromium headless, jeu réel)
Structure et fonctions des 5 niveaux, cibles multiples, rafales, surchauffe, surcharge, confinement, explosion finale ; missile : cible au maximum de PV, départage stable, poursuite réelle, impact, fin à 5 s sans dégât, intervalle de 3 s, canons actifs pendant les poursuites ; maison (cible déjà dedans, cible qui y entre pendant la poursuite) ; herbe (cible cachée, cible qui s'y cache en cours de vol) ; mur ; durée de 60 s avec 14 tourelles actives sur les 3 arènes, aucune erreur, 0,3 à 2 ms par mise à jour ; régressions des tests précédents.

### Limites
Pas de test multijoueur réel ni sur téléphone possibles dans cet environnement. Valeurs d'équilibrage à valider en jeu.

## Annulation (aura automatique + bombes évolutives)

Fichiers : `cancel.js` (nouveau), `game.js` (2 lignes : ralentissement et recharge des ennemis dans l'aura), `index.html` (chargement du script). Aucun deuxième analog. Les anciens effets d'Annulation (silence ciblé) sont remplacés.

### Aura (automatique, sans bouton)
Active tant que la capacité est équipée et le porteur vivant. Cercle violet visible par tous, qui suit le porteur. Jamais sur le porteur ni ses coéquipiers. Un ennemi enfermé dans une maison n'est pas touché.
| Niv | Rayon | Dégâts adverses | Capacités adverses | Ralentissement |
|---|---|---|---|---|
| 1 | 135 | /2 | dégâts -50 % en plus, recharge à 50 % | 10 % |
| 2 | 155 | /3 | -70 %, recharge à 65 % | 20 % |
| 3 | 175 | /4 | -85 %, recharge à 80 % | 30 % |
| 4 | 195 | /4 (attaques normales) | annulées | 40 % |
| 5 | 245 | /4 (attaques normales) | annulées | 50 % |
Entrée : effet complet en 0,25 s. Sortie : retour progressif en environ 1,4 s. Pulsation toutes les 1,2 s : 2 à 4 dégâts.

### Bombes (bouton de capacité)
Munitions illimitées (le stock reste 5/5), cadence : 0,9 s, 1,1 s, 1,3 s, 1,5 s, 2,2 s selon le niveau. L'aura reste active. Dégâts : principale / secondaire / finale (rayon).
- N1 bombe simple : 30 (72), explose au sol ou au contact d'un adversaire.
- N2 : 16 (62), 3 secondaires à 14 (56).
- N3 : 14 (60), 4 secondaires à 11 (52), 8 finales à 9 (46). Total 13 explosions.
- N4 : 14 (60), 5 secondaires à 11 (52), 15 finales à 9 (44). Total 21 explosions.
- N5 giga bombe : 3 rebonds puis explosion 42 (125), 5 secondaires qui rebondissent 3 fois, 22 (82), 10 finales qui rebondissent 3 fois, 16 (66). Total 16 explosions, rien après.
Une chaîne ne blesse pas deux fois la même cible dans le même instant (0,12 s). Pas de dégâts au porteur ni aux alliés. Murs et maisons arrêtent ou font rebondir les bombes, une explosion ne traverse pas les murs d'une maison.

### Tests réellement passés (Chromium headless, jeu réel)
Aura sans appui sur le bouton aux 5 niveaux ; porteur et allié jamais affectés ; hors zone aucun effet ; ralentissement mesuré 0,9 / 0,8 / 0,7 / 0,6 / 0,5 ; dégâts /2 /3 /4 /4 /4 mesurés ; capacités annulées seulement aux niveaux 4 et 5 ; retour progressif à la sortie ; bouton = bombe, pas de double lancement immédiat, aura intacte ; 20 lancements sans baisse de stock ; fragmentation exacte aux 5 niveaux (1 / 1+3 / 1+4+8 / 1+5+15 / 1+5+10) avec plus aucune bombe ensuite ; niveau 5 : les 16 bombes ont rebondi exactement 3 fois avant d'exploser ; dégâts sur adversaire dans l'aura, aucun sur porteur ni allié ; pas de double coup ; maison (tirs à travers le mur) ; 70 s avec bots Annulation niveaux 1 à 5 sur les 3 arènes, 0 erreur, moyenne 0,2 à 0,4 ms par mise à jour ; régressions précédentes.

### Limites
Pas de test multijoueur réel ni sur téléphone. Les bombes et l'aura sont calculées par le même moteur pour tous, mais la synchronisation réseau n'a pas pu être vérifiée. Un "rebond" = 3 rebonds au sol puis explosion au 4e contact. Les invocations déjà posées par un ennemi (golem, tourelles) ne sont pas annulées, seules ses capacités le sont. Valeurs d'équilibrage à valider.

## Rebond : atterrissages multiples, cratères et éclats de terre (27/11)

Fichiers : `rebound.js` (nouveau), `game.js` (1 ligne : l'atterrissage passe par `WB.rebLand`), `index.html`. Les niveaux 1 et 2 sont inchangés.

| Niv | Atterrissages | Cratères par atterrissage | Rebond + étourdissement de l'adversaire |
|---|---|---|---|
| 1-2 | 1 (comme avant) | aucun | non (étourdissement long habituel) |
| 3 | 2 | 1 cercle (0,6 du rayon d'impact) | non, étourdissement habituel |
| 4 | 3 | 2 cercles (0,4 et 0,8, le grand encercle le petit) | oui, étourdi 0,5 s à chaque impact |
| 5 | 3 | 3 cercles (0,3 / 0,6 / 0,9) | oui, 0,5 s, puis météore final qui enflamme |

- Dégâts : chaque atterrissage supplémentaire inflige 25 % de plus que le précédent. Atterrissage = 55 % des dégâts de base du niveau (pour compenser le nombre d'atterrissages), le deuxième onde et le météore se produisent au dernier atterrissage.
- Cratères : anneaux sombres visibles 4 s au sol. De la terre jaillit de chaque anneau (de 38 à 128 morceaux par utilisation selon le niveau), les anneaux se déclenchent du plus proche au plus éloigné. Un morceau de terre blesse l'adversaire qui se trouve sur le cratère : 6 / 7 / 8 dégâts, un seul coup par cratère et par adversaire.
- Rebond adverse (niveau 4+) : l'adversaire touché est soulevé visuellement (34 px) pendant 0,42 s, il reste ciblable et vulnérable, étourdi 0,5 s.
- Les rebonds enchaînés du joueur : 0,4 s chacun, 120 px, orientés vers l'adversaire le plus proche à moins de 300 px, sinon dans la direction du premier bond ; le joueur reste intouchable en l'air comme avant.
- Maisons : ondes, éclats et météore ne blessent pas un ennemi dans une autre pièce ; les éclats ne naissent pas au-delà d'un mur.

### Tests réellement passés
Niveaux 1-2 un seul atterrissage sans cratère ; niveaux 3, 4, 5 : 2, 3, 3 atterrissages avec 1, 2, 3 cratères chacun ; éclats plus nombreux avec le niveau (38, 78, 128) ; dégâts croissants à chaque atterrissage (par exemple niveau 4 : 31,9 / 39,9 / 47,8) ; éclats qui blessent l'adversaire placé sur le cratère, un coup max par cratère, jamais l'allié ; pas de rebond adverse au niveau 3, rebond et étourdissement de 0,5 s aux niveaux 4 et 5 ; maison ; 70 s avec bots Rebond sur les 3 arènes (0,2 à 0,45 ms moyens, aucun éclat ni cratère qui reste, aucun bond bloqué, aucune erreur) ; anciens tests de régression.

### Limites
Pas de test multijoueur ni sur téléphone. Interprétation à valider : « à chaque atterrissage » = plusieurs atterrissages à enchaîner à partir du niveau 3 (2, 3, 3). Si tu veux un seul atterrissage, il suffit de changer un nombre. Les ondes du niveau 1 et 2 gardent le comportement d'avant (elles passent encore à travers les murs de maison, comme avant).

## Invocation : requin, golem, dragon, niveaux 1 à 5 (27/11), en attente de validation

Trois variantes indépendantes, choisies avec le sélecteur de forme existant ; la variante reste fixe pendant la progression. Fichiers : `invoc_art.js` (dessins), `invoc.js` (socle, golems, bras, colosse, titan), `invoc_shark.js`, `invoc_dragon.js`. Un coup par cible et par animation (clé de dédoublonnage par entité). Les attaques respectent les murs de maison.

REQUIN (nage sous terre dans une flaque magique, ne marche jamais, invocation instantanée)
- N1 : petite flaque, mord le plus proche, 30 dégâts + ralentissement 30 % pendant 2,5 s.
- N2 : flaque R120, aileron qui poursuit, morsure 36 + projection + immobilisation 0,5 s.
- N3 : trois flaques, trois requins qui jaillissent à la suite (morsure 28, charge 24, tournoiement 22 qui repousse).
- N4 : immense flaque R190, tourbillon qui attire ~2,4 s, mâchoire qui se ferme : 90 près du centre, 35 ailleurs.
- N5 : R270. La chasse (3,2 s, aileron), la rupture (5 mâchoires simultanées, 42), le grand engloutissement (balayage circulaire + vague, 80, stun 0,8 s).

GOLEM (pierre, PV propres, définitivement détruit à 0 PV, pas de réapparition)
- N1 : trois petits golems (90 PV), coups avec onde de choc.
- N2 : golem protecteur (320 PV), s'interpose devant les projectiles visant le joueur, alterne défense et attaque.
- N3 : deux bras de pierre, structures à 150 PV. Bras 1 : frappe + onde. Bras 2 : surgit sous un ennemi, l'attrape et le lance.
- N4 : colosse (620 PV), marteau de pierre (48), effondrement sous 30 % de PV ou à la mort : 9 rochers (34 chacun).
- N5 : titan (1000 PV), cycle : piliers dévastateurs, écrasement tectonique (fissures + piliers), prison du titan (8 murs à 110 PV qui se referment, 60).

DRAGON (tête seule sortant du sol, durée limitée, replongée progressive, sans PV)
- Couleurs : N1 marron, N2 jaune doré, N3 rouge, N4 blanc, N5 noir, taille croissante. Durées : 9 / 10 / 11 / 12 / 16 s.
- N1 griffes, N2 rangée de crocs avec projection, N3 queue fantôme + morsure simultanée, N4 cage de côtes puis mâchoire (80), N5 les mille griffes, mâchoire abyssale, rugissement de l'extinction, flammes noires (taches au sol 6 s qui s'estompent, 9 dégâts toutes les 0,5 s, ne gênent pas l'invocateur).

TROU NOIR : recharge de chaque charge passée à 5 s dans `evolve.js` (`H.cd`), source unique du compteur, du bouton et de l'IA. Valeurs d'origine réelles : 18 s (niveaux 1 à 4) et 26 s (niveau 5), pas 10 s.

Valeurs (PV, dégâts, durées, seuil 30 % du colosse) : interprétations à valider.

## Voleur (capacité « glut »), refonte des golems, sessions d'invocation (28/11), en attente de validation

VOLEUR (`thief.js`, remplace l'ancien « avale et recrache »), passif, sans bouton
- N1 : portée 340 px, une dague toutes les 0,15 s sur une seule cible. Dégâts croissants par dague qui touche la même cible (3,4 + 1,3 par dague déjà reçue, plafonné à 9 dagues, soit 15 dégâts). La série retombe si la cible n'est plus touchée pendant 2 s. Une dague bloquée par un mur ne blesse pas et ne fait pas monter le compteur.
- N2 : toutes les cibles de la zone reçoivent leurs dagues, compteurs indépendants. Cadence globale ralentie de 18 % par cible en plus, plafonnée à 4 cibles (une dague toutes les 0,23 s au pire). Toucher ou cliquer un ennemi le verrouille (cadence initiale retrouvée, les autres sont libérés) ; recliquer le déverrouille. Jauge de tourbillon (+6 % par impact réel). À 100 % : téléportation au contact de la cible, étourdissement (2,6 s réduit par la résistance de la cible, qui dépend de son niveau et de ses PV max), tourbillon de 3,2 s avec deux dagues, coups toutes les 0,2 s. Le tourbillon va toujours jusqu'au bout, même si la cible s'échappe ou meurt.
- N3 : à une élimination, vole la capacité principale (la plus haute) de l'éliminé, une seule.
- N4 : cible unique automatique (la plus proche, enchaîne), vole toutes les capacités à leur niveau d'origine et récupère la totalité des PV de l'éliminé en soin.
- N5 : le joueur choisit dans un panneau la capacité à voler (12 s, premier choix par défaut), utilisable au niveau 5 quel que soit le niveau du voleur. Les bots prennent la meilleure.
- Les capacités volées s'ajoutent (5 au maximum, la plus ancienne est remplacée au-delà) et fonctionnent avec le vrai comportement de la capacité d'origine. Elles sont perdues à la mort, comme toutes les capacités du jeu.

GOLEMS : nouvelle construction visuelle (`invoc_art.js`) : tête, épaules, torse, deux bras séparés du corps avec coude et poignet, mains à doigts, bassin, deux jambes avec genoux et pieds distincts. Échelles réduites (0,7 / 1,1 / 1,5 / 2,0 au lieu de 0,85 / 1,55 / 2,1 / 2,9). PV, dégâts et comportements inchangés.

SESSIONS D'INVOCATION (`WB.SES` dans `invoc.js`) : chaque élément porte propriétaire, capacité d'origine, numéro de session, état et durée. Dragon : chaque activation ajoute un dragon sans retirer les autres, 5 au maximum par joueur ; à la 6e activation les 5 anciens (de ce joueur seulement) rentrent sous terre, puis le nouveau apparaît. Chaque dragon garde sa durée. Requin (instantané), tourelle (plafond propre) et les autres capacités ne sont pas touchés.

## Électricité (Maître de la foudre), volt.js

Identifiant interne `bolt` (fruit Carambole étoilée). Paramètres dans `WB.VP`. Cible : ennemi vivant le plus proche dans le rayon de détection, jamais un allié ni un mort, pas de lancer sans cible pour les attaques. Chaque coup ne touche qu'une fois par cible et par phase.

- N1 Fouet électrique : arcs bleu/blanc entrelacés qui s'enroulent autour de la cible, dégâts, paralysie courte et ralentissement, puis désintégration.
- N2 Téléportation de foudre : sans visée, trajectoire visible, explosion à l'arrivée (46 + 8 par niveau sur la cible, 22 + 4 par niveau aux ennemis à 125 px), protection de 0,32 s.
- N3 Orbe magnétique : sphère à distance latérale (54 px), détection 520, absorption 175. Absorbe projectiles, bombes, missiles, dagues, feu et énergie ennemis ; jamais ceux du propriétaire ni des alliés. Golems et tourelles ennemis sont attirés et drainés (5 % des PV max toutes les 0,25 s) et convertis en charge. Jauge visible, signal à 100 %, plafond 150. Explosion manuelle (bouton ORBE/EXPLOSION ou touche E) : 30 + 0,8 × énergie dans 280 px, la jauge est remise à zéro, l'orbe se dissipe, recharge 8 s.
- N4 Marteau de Thor : cible requise dans 380 px, rayon d'impact 190 (contre 5 de base 12). Quatre phases : préparation, charge, impact avec fissures, foudres du ciel synchronisées. Sol 44 puis ciel 42, un coup chacun par ennemi. Recharge 9 s.
- N5 : même marteau amélioré (rayon 250, sol 58, ciel 52, 8 éclairs, recharge 11 s) et empreinte magnétique : sceau runique autonome, 10 s, attire (120 px/s) et ralentit les ennemis dans 200 px, 9 dégâts toutes les 0,4 s, 3 empreintes maximum par propriétaire, impulsion finale sans dégâts. Le marteau revient dans la main.
- Interactions : l'orbe absorbe les décharges du marteau et de l'empreinte du propriétaire une seule fois, avec de petites valeurs, sans boucle ni double comptage.
- Interprétations à valider : à N4 et N5 l'orbe est un compagnon automatique (le bouton lance le marteau) ; plafond d'énergie 150 ; le sceau N5 est posé à 34 px devant le personnage.

Tests : t301 (29 vérifications mécaniques, 3 passes sur 4 à 29/29, l'échec restant venant de la géométrie aléatoire des bots), t302 (rodage de 45 s sur 3 arènes avec bots en Électricité, aucune erreur, pire image d'update 13 à 22 ms), captures t300. Non testés : téléphone réel, multijoueur, temps de dessin.

## Mode Battle Royal (battle.js)

Choix Solo ou Duo dans le menu (carte « Battle Royal »). Arène tirée au sort, 4 minutes, sans sbires ni boss. Paramètres dans `WB.BP`.

- Règle : le dernier combattant (solo) ou le dernier duo présent gagne, même sans élimination. À la fin des 4 minutes, les survivants sont classés par PV restants.
- Effondrement : 6 étapes. Avertissement (bande rouge pointillée sur le terrain, compteur, minicarte) 10 s avant la chute, puis le sol disparaît pendant 12 s depuis les bords vers une zone finale de 700 x 520 px placée au hasard. Premier avertissement à 20 s, ensuite toutes les 33 s.
- Hors zone : perte de 5 % des PV max par seconde, +2 % par étape (ignore le bouclier). Les objets au sol dans le vide sont supprimés.
- Solo : mort définitive, rang affiché (« Tu termines 7e sur 10 »), pas de retour.
- Duo : le mort laisse une âme pendant 22 s. Son coéquipier la ramasse en la touchant, puis doit la porter 6 s : l'ami revient à 50 % de PV avec ses capacités. Âme non ramassée à temps : le mort est éliminé, le coéquipier continue seul. Coéquipier tué avant l'arrivée ou pendant le portage : fin pour le duo. Flèche vers l'âme et compteurs à l'écran. Les bots vont chercher l'âme de leur coéquipier.
- Rang : une unité (joueur ou duo) éliminée reçoit le nombre d'unités encore en vie. Bouton « Voir le résultat » pour un joueur éliminé dont le duo continue (rang calculé à ce moment selon les PV).
- Interprétations à valider : tous les chiffres ci-dessus, résurrection illimitée tant que l'équipe vit, effondrement en rectangle qui se resserre, dégâts hors zone plutôt que chute immédiate.

Tests : t400 (16 vérifications : modes, zone, dégâts hors zone, rangs, victoire, fin du temps, âme, résurrection, âme expirée, coéquipier tué, porteur tué), t406 (6 parties complètes bots contre bots, solo et duo, sans erreur, pire image 5 à 15 ms), captures du menu, de l'avertissement et du vide. Correction annexe : world.js ne plante plus quand une arène Nature n'a pas de point de départ strict (environ 1 % des cartes).

---

# Road Game : campagne scénarisée (niveau 1 jouable)

Spécification reçue le 29/11 (partie 13, exigences techniques, coupée dans le fichier). Fichiers : `roadmap.js` (cartes), `roadfoe.js` (ennemis, IA, attaques), `roaddraw.js` (dessin, ambiance), `road.js` (sagas, missions, réanimation), `roadui.js` (HUD, écrans, récompenses).

## Architecture des sagas
- Campagne principale (20 niveaux, seul le niveau 1 est jouable), Sept Péchés, Roi Singe, 12 Zodiaques (13e dieu payant prévu), sagas à venir : enregistrées dans `WB.SAGAS`. Les quatre dernières affichent leur condition d'accès et « Bientôt ».
- Sauvegarde du compte : `save.road = { done, unlocked, arenas, best, freeUsed, pending }`.
- Un seul boss suprême gratuit à vie (`freeUsed`) : choix « Le garder » ou « Plus tard » (`pending`). Ensuite les autres boss sont payants (800 pièces pour le Seigneur de la Foudre).
- Le mini-boss se débloque en le tuant (jamais en boutique). Les personnages spéciaux n'ont pas encore de moteur jouable : seul le déblocage est enregistré.

## Niveau 1 : Le Royaume de la Foudre
- Acte 1 « Le village disparu » : explorer, patrouilles, fragment 1 (maison en ruines), fragment 2 (tour gardée par des archers, pont au-dessus du gouffre), fragment 3 (3 vagues), assemblage de la clé, Gardien des Tempêtes (recule à 35 % de PV), entrée de la prison. Trois coffres secrets dans les maisons.
- Acte 2 « Le prisonnier aux secrets » : gardes du hall, 3 générateurs (ennemis destructibles), mécanisme qui ouvre la grande barrière, libération du prisonnier, escorte jusqu'à la zone sûre (3 embuscades dont le Gardien rang 2), révélation du cœur électrique. Échec si le prisonnier tombe.
- Acte 3 « Le cœur électrique » : défenses extérieures, 3 générateurs, 3 vagues, 3 consoles qui coupent les 3 barrières, Gardien rang 3 (à tuer : débloque le personnage), puis fondu vers la salle du cœur.
- Salle du boss (arène circulaire, 8 piliers, cœur électrique au centre, symboles au sol, énergie dans les murs) : Seigneur de la Foudre, barre de vie à 3 paliers, entrée avec éclair, cinématique de défaite (le cœur perd son énergie, l'orage tombe). Victoire : arène « salle du cœur » débloquée, boss gratuit proposé.

## Ennemis (vraies entités, touchées par toutes les capacités)
| Ennemi | Anticipation | Attaque | Particularité |
|---|---|---|---|
| Soldat électrique | bras levé, arcs | décharges courtes rapides | rapide |
| Archer de foudre | arc chargé, ligne de visée | projectile électrique à traînée | garde ses distances |
| Brute du tonnerre | poings levés, cercle jaune | coup au sol, onde de choc | lent, lourd |
| Mage des tempêtes | noyau qui grossit | zones électriques annoncées par un cercle pointillé | |
| Gardien blindé | | coup frontal | bouclier : réduit de moitié les coups de face, renvoie une décharge, réduit de 30 % les dégâts des sbires proches |
| Gardien des Tempêtes (mini-boss) | s'abaisse, veines d'armure qui brillent, cône rouge de direction | Charge électrique : direction figée 0,3 s avant la ruée, traînée, explosion à l'impact, étourdi après | rang 1, 2, 3 : plus gros, plus de PV, charge plus rapide (seule la Charge est définie, les rangs ne changent que les valeurs) |

## Seigneur de la Foudre : exactement 5 attaques
1. Éclair perforant : visée en pointillé puis rouge (verrouillée), rayon rapide.
2. Pluie de foudre : cercles d'avertissement au sol, impacts successifs.
3. Chaînes électriques : chaînes ondulantes, paralysie brève.
4. Explosion de tonnerre : marteau levé, cercle de zone, onde circulaire, fissures, léger tremblement.
5. Jugement céleste : longue préparation, ciel assombri, éclairs convergents, zone rouge nette, éclair géant (esquivable).
Déplacement spécial : éclair-téléportation. Phases de comportement à 66 % et 33 % de PV (cadence plus rapide). Valeurs dans `WB.FOE.seigneur`.

## Coop (jusqu'à 4)
- Coop locale uniquement : le joueur plus jusqu'à 3 alliés IA. Pas de réseau.
- Un allié à terre est relevé en restant à moins de 90 px pendant 2,6 s (retour à 50 % de PV). Les alliés IA vont relever un tombé quand aucun ennemi n'est proche et suivent le joueur.
- PV des ennemis x(1 + 0,55 par joueur en plus). Les missions restent faisables en solo. Défaite si tout le groupe est à terre.

## Récompenses
- XP de compte Road Game : 3 par ennemi, 8 par générateur, 12 par secret, 25 par recul de mini-boss, 60 par mini-boss tué, 250 pour le boss, 6 par étape, 60 pour une mission réussie (40 % en cas d'échec). Nettement supérieure aux autres modes.
- Pièces : ramassées plus 40 en cas de victoire.

## Limites connues
- Pas de réseau : la coop est locale avec IA.
- Personnages spéciaux (Gardien, Seigneur) non jouables : pas de spécification de capacités.
- Partie 13 du cahier des charges coupée.
- Pas de test sur téléphone réel.


---

## Journal de décisions et audit technique (29/11/2026)

Statuts utilisés : CONFIRMÉ, À VALIDER, CONTRAINTE TECHNIQUE À VÉRIFIER (cahier des charges Road Game v1.0).

### Audit technique (lot 1, fait et testé)
- PlatformAdapter : `WB.sdk` (sdk.js) isole tous les appels Playgama Bridge. Sans SDK le jeu tourne en mode développement, sans aucune simulation (`WB.sdk.mode()` renvoie « dev (SDK absent, aucune simulation) »). Ajout : démarrage en muet si `platform.isAudioEnabled === false`.
- Sauvegarde : version 3 (`v`, horodatage `ts`), migration des anciennes versions, choix de la plus récente entre locale et cloud, copie de secours `wb_save_v1_bak` (dernier état valide) utilisée si la principale est illisible, écriture immédiate à la fermeture ou au changement d'onglet (`WB.sdk.flush`). Statut lisible dans `WB.sdk.saveStatus` (neuve, locale, cloud, secours).
- Pause : le jeu se met en pause quand l'onglet est caché ou que la fenêtre perd le focus ; le contexte audio est suspendu onglet caché et repris au retour.
- Audio : volumes musique et effets séparés déjà présents ; pas de voix dans le jeu, donc pas de volume voix. Ambiances par royaume : absentes (musique unique menu/combat).
- Tests réels : migration v1 vers v3, écriture + copie de secours, corruption de la principale (secours utilisé), tout corrompu (partie neuve sans plantage), blur en partie (pause), régression coop/réanimation/défaite/escorte (r8).

### Vérification de la documentation Playgama (lot 2, sources lues le 29/11/2026)
- Bridge SDK : modules documentés `platform`, `storage`, `payments`, `leaderboards`, `multiplayer` (bêta), `advertisement`, `player` (wiki.playgama.com/playgama/bridge-sdk/api). Hors plateforme prise en charge, y compris en local, Bridge utilise une plateforme factice qui renvoie des valeurs sûres (getting-started).
- Achats intégrés en argent réel : disponibles sur Playgama.com depuis le SDK v1.21 (blog Playgama). Test à faire avec `payments.isSupported` ; `getPurchases()` à chaque lancement ; achats consommables à consommer. Noms exacts des méthodes d'achat et conditions (commission, pays, âge) NON lus : CONTRAINTE TECHNIQUE À VÉRIFIER avant toute boutique réelle.
- Sauvegarde cloud : fonctionne sur Playgama.com sans configuration supplémentaire ; détails techniques non lus. La doc recommande une lecture groupée au démarrage et une écriture groupée seulement aux progressions importantes (le jeu écrit déjà après 300 ms de calme, à comparer).
- Multijoueur : module bêta annoncé (salons temps réel, code ou lien d'invitation, match rapide, messages). Méthodes, limites et disponibilité par compte NON lues : à vérifier avant toute promesse.
- Exigences de publication : numérotées (techniques 1.x, publicité et paiement 2.x, expérience 3.x, contenu 4.x) ; valeurs détaillées (taille, index.html, son, sauvegarde) non lues dans cette session.
- Rappel : `isExternalLinksAllowed`, `isAuthorizationSupported`, `leaderboards.type` conditionnent l'affichage de liens, connexion et classements ; le jeu n'en affiche aucun pour l'instant.

### Décisions ouvertes du cahier (section 23) : en attente du créateur
Battle Royale (valeurs actuelles = choix provisoires de Claude), fournisseur réseau multijoueur, catalogue et prix de la boutique, niveau max du compte et courbes XP, articulation sagas / 20 niveaux, narration, direction artistique.


---

## Refonte majeure du Road Game, lot A (30/11/2026)

Cahier de mission « Refonte majeure du Road Game, de la difficulté, des boss et de la direction artistique ». Images de référence reçues : les 20 concepts de boss suprêmes (silhouettes rondes) et une référence de mini-boss blindé. Niveau 1 = Électricité : le Seigneur de la Foudre s'inspire du concept Électricité, le Gardien des Tempêtes de la référence de mini-boss. Les 19 autres concepts sont gardés pour les boss suprêmes des niveaux suivants. Rien n'est copié : designs originaux, seuls les principes sont repris (corps rond, mains et pieds rattachés, accessoires qui complètent la silhouette).

### Système de résistance des boss (`roadres.js`, branché dans `G.damage`, `G.status`, `G.knock` et le trou noir)
- Dégâts reçus : mini-boss 7 % (plage demandée 5 à 10 %), boss suprême 2 % (plage 1 à 3 %), plafonnés par coup (18 % et 6 % des PV max) : aucune élimination instantanée.
- Contrôles (étourdissement, gel, immobilisation) : durée divisée par deux puis plafonnée (0,7 s mini-boss, 0,35 s boss), suivie d'une fenêtre d'immunité (2,4 s et 4 s) : aucun contrôle perpétuel. Les effets écrits directement dans `f.st` sont aussi nettoyés chaque image.
- Ralentissements plafonnés (30 % et 15 %, 1,4 s et 1 s), projections réduites (x0,25 et x0,1, vitesse plafonnée).
- Trou noir : il attire réellement, le boss est absorbé visuellement (rotation, rétrécissement), subit des dégâts minimes, résiste progressivement à la gravité, est expulsé après 3 s (mini-boss) ou 2,4 s (boss) et reprend le combat ; immunité à la gravité ensuite (3,5 s et 4,5 s).
- Les PV des boss sont exprimés après résistance : Gardien 260, Seigneur 280. Mesures faites : un joueur immobile au niveau 3 de Feu et d'Eau retire environ 14 % des PV du Seigneur en 13 s ; le Gardien tombe en 17 s avec les PV de 170 (portés ensuite à 260). Valeurs à ajuster après tes essais.

### Difficulté
- Sbires : PV +30 à 40 %, dégâts +30 à 40 %, vitesse +10 %, cadences plus rapides. Corps à corps (soldats, brutes) : encerclement, ils se répartissent autour de la cible.
- Bug trouvé et corrigé : un soldat ne pouvait pas frapper un joueur immobile au contact (portée d'engagement plus courte que le contact des corps).
- Gardien : vitesse 118 à 178, charge plus rapide (0,9 s), enchaînement de deux coups, approche en arc.
- Seigneur : vitesse 124 à 172, il tourne autour du joueur, rythme d'attaques plus court (0,6 à 1,2 s), dégâts +25 % environ, annonces plus courtes mais lisibles, transition de phase animée (rugissement, onde, 1,7 s protégé) à 66 % et 33 %.
- Niveaux du compte : seuils d'éliminations 100, 200, 200, 300, 300, 400, 450, 600, 1000 (total 3550) remplacés par 250, 450, 650, 900, 1200, 1550, 1950, 2450, 3100 (total 12 550). Barre de progression (éliminations faites et nécessaires, niveau, prochain objectif) sur les écrans de résultats.

### Direction artistique
- Seigneur de la Foudre et Gardien des Tempêtes redessinés en anatomie ronde : corps rond, mains rondes et pieds ronds rattachés au corps, armes et couronne en accessoires, réactions aux coups (yeux plissés, recul), étourdissement (étoiles), charge en boule, animation de phase.

### Reste à faire après le lot A
Voir le lot B ci-dessous.

---

## Refonte majeure du Road Game, lot B (30/11/2026)

### B1 : arènes du niveau 1 plus riches (`roadmap.js`, `roadevt.js`, `roadfoe.js`)
- Village : ruelle nord qui relie deux couloirs (chemin alternatif), deux caches secrètes (nord et sud). Prison : cellule secrète. Palais : chambre secrète.
- Barricades destructibles (classe `crate`, 70 PV) : elles bloquent vraiment le passage, le tir automatique les ignore, elles donnent des pièces et parfois un cœur. 7 au village, 2 à la prison, 2 au palais.
- Embuscades déclenchées une seule fois (bannière EMBUSCADE), vagues d'élites (PV x1,9, dégâts x1,3, anneau doré) au village et au palais.
- Pylônes électriques : cycle de 4,6 s (calme, avertissement clignotant, décharge), 9 dégâts et ralentissement, uniquement pendant la décharge et seulement pour le groupe.
- Non fait : la salle du hall du niveau 1 n'a pas d'événements supplémentaires.

### B2 : sbires en anatomie ronde (`roaddraw.js`)
- Soldat, archer, brute, mage et garde redessinés : corps rond, mains rondes et pieds ronds rattachés, visage lisible. Plus de bâton ni de rectangles articulés (le mage tient un orbe, l'archer tire la corde avec une main).
- Animations conservées et reliées à la logique : marche (pieds alternés, rebond), préparation (écrasement du corps, main levée, arc tendu, orbe qui grossit), frappe, bouclier du garde qui flashe. Les hitbox ne changent pas.

### B3 : musique de boss (`audio.js`, `road.js`)
- Trois thèmes synthétisés : `mini` (tendu, 150 bpm), `boss` (lourd, 160 bpm, mode mineur), `boss2` (frénétique, 176 bpm, déclenché aux phases 2 et 3). Retour au thème de combat à la mort du boss.
- Vérifié : la séquence de thèmes change bien (battle, boss, boss2, battle, mini) sans erreur. Non vérifié à l'oreille : le rendu sonore n'a pas pu être écouté ici.

### Tests du lot B
Captures des 5 sbires (repos, marche, préparation, frappe), attaques r4/r4b/r4c, performance, actes 1 à 3 en solo (victoire), coop, réanimation, défaite, régressions anciennes : tous passés. Limites : pas de test sur vrai téléphone, pas de multijoueur réel, 19 boss suprêmes restants non construits, niveau 2 en attente de ta validation.

### Durcissement général (30/11/2026, demande du créateur : « tout doit être difficile »)
- Boss : PV Gardien 260 → 520, Seigneur 280 → 520. Dégâts des capacités reçus : mini-boss 7 % → 4,5 %, boss 2 % → 1,4 % (plafond par coup 14 % et 4,5 %). Contrôles plafonnés à 0,45 s et 0,2 s, immunité 3 s et 5 s, projections ×0,12 et ×0,05, ralentissements 18 % et 8 %.
- Vagues : chaque groupe d'ennemis ordinaires arrive en double (hors générateurs, prisonnier, barricades, boss). Sbires : PV ×1,6.
- Mesure : un joueur de 300 PV qui lance ses capacités sans esquiver meurt en 14 s contre le Seigneur après lui avoir retiré environ 5 % de sa vie, et en 12 s contre le Gardien (14 %). Combat de boss estimé à plusieurs minutes pour un joueur qui esquive. Valeurs réglables dans `roadres.js` et `roadfoe.js`.

---

## Durcissement et correction de l'écran de fin (30/11/2026, après le lot B)

- Bug corrigé : sur l'écran de fin du Road Game, une erreur de code (variable `ctx` utilisée comme fonction, introduite avec la barre de progression au lot A) coupait l'affichage avant les boutons : l'écran de statistiques restait bloqué. Les boutons Continuer, Rejouer, Réessayer et Retour s'affichent et répondent au clic (testé en victoire et en défaite). L'écran de fin des autres modes a été vérifié aussi.
- Vie affichée des boss : Gardien 4000 et Seigneur 6000 (un personnage de niveau 10 a 570 PV, soit environ 7 et 10 fois plus).
- Résistance : dégâts des capacités à 5 % (mini-boss) et 4,5 % (boss) avec plafond par coup à 2 % et 1,2 % de la barre ; étourdissements, ralentissements et projections encore réduits.
- Sbires : PV +70 % (soldat 150, archer 110, brute 580, mage 190, garde 680), dégâts +15 %. Vagues : soldats, archers et mages x3, brutes et gardes x2.
- Mesure (joueur invincible qui enchaîne feu, eau, glace et foudre au niveau 5 sans pause) : en 90 s, le Gardien perd 30 % de sa barre et le Seigneur 15 %, soit 5 minutes et 10 minutes de combat au mieux. Un joueur réel sera plus lent.

### Correction du trou noir contre les boss (30/11/2026)
- Défaut trouvé : le trou noir évolué (`evolve.js`) n'utilisait pas le mécanisme de résistance. Chaque absorption infligeait le plafond de dégâts d'un coup (1,2 % de la barre du Seigneur), et le niveau 5 pouvait même éliminer le boss en quelques images.
- Maintenant les boss et mini-boss sont attirés et absorbés visuellement, subissent des dégâts minimes, puis résistent et ressortent (le trou noir reste ouvert pendant ce temps). Les ennemis ordinaires sont toujours absorbés et éliminés.
- Vérification de toutes les capacités (niveaux 1, 3 et 5, lancers répétés pendant 8 s, joueur invincible, Seigneur et Gardien) : aucune ne dépasse 2 % de la barre, aucun boss ne meurt, les contrôles restent sous 0,3 s. Limite : la foudre (`bolt`) n'a pas pu être mesurée dans ce banc de test (erreur d'interface du banc, pas du jeu), et certaines capacités sans dégâts directs (invocations, clone) affichent 0 %.

## Boss plus réactifs et recharge de fusion (30/11/2026)
- Recharge de la fusion (niveau 7 et plus) : égale à la moyenne des temps de recharge des capacités fusionnées, avec le niveau de chacune. Exemple mesuré : feu 1,79 s, eau 3,84 s, glace 4,55 s niveau 3 donnent 3,39 s.
- Gardien : sprint x1,4 quand le joueur est à plus de 340 px, charge lancée jusqu'à 780 px et dirigée vers la position prévue du joueur, riposte immédiate s'il est frappé de près, enchaînements jusqu'à 3 coups, recharge de charge 3,8 s, étourdissement après charge 0,75 s.
- Seigneur : sprint x1,4 à plus de 300 px, téléportation de rapprochement plus fréquente (recharge 4,5 s, déclenchée aussi après 1,3 s sans ligne de vue), éclair perforant visé devant le joueur, pluie de foudre favorisée sur un joueur immobile, délai entre attaques réduit (0,4 à 0,85 s).
- Les deux boss choisissent leur cible : le joueur le plus proche, avec une préférence pour un joueur affaibli ou celui qui vient de les frapper.
- Mesuré sur un joueur immobile pendant 40 s : coups reçus en moyenne 17 contre 11 avant (Gardien) et 30 contre 25 (Seigneur). Limite : la vitesse de poursuite n'a pas pu être isolée par un test fiable.


## Chapitre Royaume des Glaces, phase 1 (01/12)
Décision : le plan du niveau 2 est découpé en phases. La phase 1 livre le cadre du chapitre, le thème de glace et la zone 1 jouable. Les autres éléments sont listés dans CHAPITRE_GLACES_ETAT.md avec leur statut exact.
Fichiers : roadice.js (nouveau), road.js, roaddraw.js, roadui.js, roadmap.js, roadfoe.js, audio.js.
Correction d'emballage : le script de synchronisation du dossier de test ne préfixait pas les fichiers dont le nom contient un tiret bas (invoc_art, invoc_shark, invoc_dragon). Les zips précédents chargeaient donc ces trois fichiers hors du dossier js/ et les images des requins, golems et dragons pouvaient manquer. Corrigé. Le dépôt GitHub, à plat, n'était pas touché.

### Chapitre Royaume des Glaces, phase 2 (01/12)
Décision : `WB.isBoss(cls)` remplace les tests `gardien || seigneur` (classes gardien, seigneur, blizzard, zero). Le Gardien du Blizzard utilise le palier de résistance 'mini'. IA et mission dans roadforet.js, dessin dans roadboss.js. Aucune mécanique du niveau 1 modifiée.

### Personnages particuliers (01/12)
Décision utilisateur : après chaque niveau, mini-boss et gardiens vaincus rejoignent la liste des personnages dans la rubrique « Particuliers » (Mon personnage, onglet Particuliers). Ils se jouent dans tous les modes. Capacités propres et fixes : 3 pour un mini-boss ou un gardien, 5 pour un boss suprême ; aucun ramassage de capacité sur la carte. Boss suprême : un seul gratuit au choix, les autres payants (mécanisme existant du niveau 1).
Mise en œuvre : special.js (WB.SPECIALS, WB.applySpecial, WB.drawSpecial), spec.special dans la sauvegarde, f.fixed réutilisé (cases réinitialisées à la réapparition), ramassage refusé si f.fixed, carry du Road Game ignoré pour eux, dessin = corps du boss à taille joueur.
Capacités (provisoires, à valider) : Gardien des Tempêtes = Vitesse, Électricité, Bouclier ; Seigneur de la Foudre = Électricité, Téléportation, Vitesse, Bouclier, Mur ; Gardien du Blizzard = Glace, Téléportation, Saut ; Dieu du Zéro Éternel = Glace, Mur, Bouclier, Annulation, Vitesse (verrouillé, pas encore obtenable).
Limites : ce sont les capacités existantes du jeu, pas encore les attaques propres des boss (ruée, tornade...) ; équilibrage non joué à la main.

### Progression, carte et particuliers renforcés (01/12 soir)
Progression stricte : WB.roadLevelOpen / roadActOpen (roadworld.js). Un niveau n'est ouvert que si le précédent est terminé ; une zone exige la précédente ; garde aussi dans U.roadActStart. Testé : niveaux 2 et 3 fermés au départ, zone 2 fermée avant la zone 1, lancement refusé tant que verrouillé.
Carte de progression (roadworld.js) : chemin qui serpente, étapes terminées (or, coche), étape en cours (vert, halo, héros), étapes verrouillées (cadenas), royaumes en bandes de décor, défilement au doigt ou par flèches.
Particuliers : vie, dégâts et taille propres à chacun (Gardien des Tempêtes x1,8 vie / x1,25 dégâts / taille 1,3 ; Gardien du Blizzard x2,1 / x1,3 / 1,32 ; Seigneur de la Foudre x3,0 / x1,5 / 1,45 ; Dieu du Zéro x3,6 / x1,6 / 1,5). Valeurs provisoires à valider.
Iskarya (zone 3) et compagnons (roadiska.js, roadcomp.js) : un seul compagnon à la fois, K.-O. puis réanimation en maintenant l'action 2 s (touche E ou bouton RÉANIMER).
Conflits avec le cahier des charges des personnages particuliers (à trancher) : (1) capacités exclusives uniques : les capacités actuelles des particuliers sont des capacités ordinaires, provisoires ; (2) cycle de 5 utilisations puis rechargement complet : le jeu recharge actuellement chaque charge individuellement ; (3) cœurs : un seul type (soin fixe de 100), pas de maxi-cœur ni de seuils de dégâts contre les boss ; (4) niveaux de puissance des particuliers non faits.

## Épisode de l'électricité : capacités exclusives (2 décembre)

Source : document « ÉPISODE DE L'ÉLECTRICITÉ » et précisions de recharge de l'utilisateur. Fichier `excl.js`.

Personnages : Le Destructeur de Foudre (mini-boss, 3 capacités) et Le Souverain de l'Orage (boss, 5). Les noms du document remplacent « Gardien des Tempêtes » et « Seigneur de la Foudre ». Les ids internes (`gardien`, `seigneur`) restent identiques, donc les sauvegardes sont conservées.

Règles de recharge implémentées, par capacité :
- 5 charges, chacune se recharge individuellement après une pause (paramètre `rech` de `WB.EXCL`).
- Si les 5 charges sont dépensées, la capacité est bloquée jusqu'au retour des 5, avec un grand compteur en secondes sur l'icône.
- Une capacité en recharge n'empêche pas d'utiliser les autres.
- Les effets déjà posés restent tant qu'ils durent, même si la capacité est réutilisée dans le cycle.
- À la première utilisation d'un nouveau cycle (les 5 charges sont revenues), les effets du cycle précédent disparaissent.

Capacités (dégâts de base avant `dmgMul`, tous esquivables par un télégraphe) :
- Griffes électriques : arc devant, 2 coups rapides, 20 dégâts chacun.
- Prison de foudre : 6 piliers autour de la cible après 0,75 s de marquage, pilier solide (repousse, 12 dégâts), arcs entre piliers (7 dégâts, ralentit), durée 5,5 s.
- Charge du tonnerre : ligne de 0,5 s puis élan rapide, 34 dégâts, traînée au sol 4 s (8 dégâts toutes les 0,5 s).
- Jugement céleste : 6 positions marquées, éclair après 1 s, 52 dégâts, rayon 74.
- Fouet électrique : alterne frontal (arc 340) et circulaire (rayon 270), 40 dégâts.
- Orbes de tempête : 4 sphères à poursuite lente (148 contre 205 pour le joueur), explosion au contact ou après 4,2 s, 36 dégâts.
- Absorption de l'énergie : champ de 3,2 s, attire environ la moitié des projectiles ennemis, chaque projectile absorbé donne +12 % (max +60 %) à la prochaine capacité. Pas d'invulnérabilité, les attaques de mêlée passent.
- Cataclysme électrique : 8 zones qui s'activent une à une, puis 5 éclairs, puis décharge circulaire de 400 qui repousse (6,2 s au total).

Interface : rangée unique d'icônes en bas à droite, pas de stick d'attaque, toucher ou clic pour activer, touches 1 à 5 sur ordinateur. La bombe est remontée au-dessus de la rangée. Les autres personnages gardent leurs commandes.

Valeurs à valider par l'utilisateur : tous les nombres ci-dessus (je les ai choisis, le document n'en donne pas), les 5 charges du Cataclysme avec une recharge de 16 s par charge, le fait que le Souverain s'élève seulement par un halo (pas de décollage du corps), la progression de puissance par niveau (non faite).

Conflit signalé : les capacités ordinaires gardent le système existant (recharge individuelle sans verrou de 5). La règle de cycle du document n'est appliquée qu'aux capacités exclusives. Blizzard et Zéro gardent des capacités ordinaires provisoires en attendant leurs définitions.

## Cœurs, maxi-cœurs et progression des particuliers (2 décembre)

Fichier `hearts.js`, configuration dans `WB.HEARTS` (toutes les valeurs sont provisoires, à valider) :
- Cœur : soin fixe de 100 (règle existante). Maxi-cœur : soin de 50 % de la vie maximale, dessin plus grand avec halo doré.
- Sbire tué : cœur à 30 % (règle existante), maxi-cœur à 5 %.
- Boss : un cœur à chaque 20 % de vie perdue, un maxi-cœur un palier sur deux (20 % cœur, 40 % maxi, 60 % cœur, 80 % maxi).
- Mini-boss et gardiens : même principe, palier de 25 %.
- Les paliers se réarment si la cible se soigne. Au maximum 3 drops par coup.
- Boss reconnus : boss d'arène, Seigneur de la Foudre, Dieu du Zéro Éternel. Mini-boss : Gardien et Gardien du Blizzard.

Progression par niveau des particuliers (`WB.SPEC_LEVEL` dans `special.js`, provisoire) :
- Ils commencent au niveau 1 avec toutes leurs capacités.
- La vie grandit avec le niveau du profil (base 300 + 30 par niveau, puis multiplicateur du personnage).
- Dégâts : +4 % par niveau. Recharge des capacités exclusives : -4 % par niveau, plancher à 60 %.
- Exemple Souverain de l'Orage : niveau 1 = 900 PV et dégâts x1,50, niveau 10 = 1710 PV et dégâts x2,04, recharge à 64 %.

Limites : les capacités ordinaires de Blizzard et Zéro ne suivent pas encore de définition exclusive. Les cœurs de seuil ne s'appliquent qu'aux cibles listées ci-dessus, pas aux autres ennemis du Royaume des Glaces (Commandant, Dieu du Zéro Éternel jouable).

## Reprise après une défaite (2 décembre)

Écran « Mission échouée » du Road Game : le bouton « Reprendre ici » remplace « Réessayer ». La partie repart exactement où elle s'est arrêtée (même étape, même position, ennemis et progression conservés).
- Les joueurs et compagnons tombés se relèvent sur place avec toute leur vie et 3 s d'invulnérabilité.
- Si la défaite venait du prisonnier d'escorte, il est remis en jeu avec toute sa vie.
- La récompense de la défaite (pièces, XP, statistiques) est annulée à la reprise : elle sera donnée à la fin réelle de la mission.
- « Recommencer » relance la mission depuis le début, « Retour » ramène à la carte.
- Reprises illimitées et gratuites pour l'instant. À décider : limite, coût en pièces ou publicité récompensée (PlayGama).
- Non couvert : défaite de Battle Royale (rang final calculé pour tout le monde à la fin) et matchs d'arène (pas de défaite, on réapparaît).

## Royaume de Glace : Colosse des Glaciers (premier gardien, version d'essai)
Toutes les valeurs ci-dessous sont provisoires, à valider.
- Corps : sprite pixel art 128x128, 19 images (repos, marche, coups, blessé), généré par script (pix/colosse.py) puis ouvert dans SpriteForge pour retouche. Fichiers : img/colosse_sheet.png et img/fx_*.png.
- Armure glaciaire : 150 PV de glace, 6 s, absorbe 60 % des dégâts (pas d'invulnérabilité), fissures selon l'usure, éclatement à la fin. Recharge 12 s.
- Éruption de glace : préparation 0,7 s, fissure au sol, 3 anneaux de pics (8/12/16), 30 dégâts + ralentissement, un seul coup par pic. Recharge 6,5 s.
- Avalanche : préparation 0,95 s avec couloir signalé (820x240), vague 640 px/s, 36 dégâts, recul 560 + ralentissement. Recharge 8 s.
- Cycle : 5 utilisations par capacité avant recharge (constante MAXC dans excl.js). CONFLIT À TRANCHER : le document Royaume de Glace parle de « trois utilisations avant recharge », alors que la règle donnée plus tôt pour l'électricité est de 5.
- Le Colosse est débloqué en avant-première (zone 5 pas encore jouable).
- Correctif : l'affichage de l'absorbeur plantait si le combattant n'avait pas d'apparence (clone.js).
- Tests : bureau et mobile paysage, 3 capacités, aucune erreur console. Non testé : combats complets contre le Colosse comme ennemi.

## Royaume de Glace : lot complet (valeurs provisoires, à valider)
Norme de dimensions appliquée : gardiens 144/120 px, mini-boss 168/140 px, boss 240/200 px (cadre / hauteur visible). Affichage : 1 px de sprite = 0,625 px à l'écran pour toutes les catégories (le personnage principal fait environ 50 px pour 80 px de hauteur visible). Tailles de jeu : gardiens 1,5, mini-boss 1,75, boss 2,5 (la zone de contact suit la formule existante du moteur).
- Gardiens : Colosse des Glaciers (maillet), Guerrier du Givre (lance : Frappe cryogénique, Lances de glace, Charge du blizzard), Maître des Tempêtes Polaires (bâton, id interne « blizzard » : Orbes polaires, Prison de cristal, Tempête polaire).
- Mini-boss : Souverain des Profondeurs Gelées (épée géante : Épée du zéro absolu, Cercle de congélation, Déchaînement du glacier).
- Boss : Maître Absolu du Royaume des Glaces (id interne « zero » : Rayon du zéro absolu, Prison éternelle, Pluie de météorites glaciales, Colère du blizzard, Cataclysme du royaume).
- Cataclysme : pics géants en 8 rayons (on passe entre les rayons), puis explosion avec une zone sûre de 130 px autour du boss (cercle vert).
- Limites connues : quelques poses d'attaque touchent le bord du cadre (arme qui dépasse), le halo du boss est rogné de quelques pixels sur 2 images ; la tempête et la colère du blizzard voilent aussi l'interface (superposition d'écran).
- Les gardiens électriques (Destructeur de Foudre, Souverain de l'Orage) restent dessinés avec le corps rond d'origine : à refaire pour respecter la norme.

## Marche en 8 directions du Colosse (2026-12-04, test)
- Planche `img/colosse_walk8.png` : 8 lignes (E, SE, S, SW, W, NW, N, NE) × 6 colonnes, cadre 144×144, même échelle que la norme (0,625 px d'écran par pixel de sprite).
- Générée par script (`walk8.py` : corps en 3D simplifiée projeté selon l'angle, ordre de profondeur des pièces) ; les directions W, SW, NW sont le miroir de E, SE, NE (l'arme passe donc dans la main gauche de ces vues).
- Branchement : `WB.drawGarde` choisit la ligne selon l'angle de `o.fx/o.fy` et la colonne selon `o.walk` quand le personnage se déplace sans pose d'attaque ni coup reçu ; sinon les anciennes images restent utilisées.
- Limites : quelques images touchent le bord gauche ou droit du cadre (arme tendue), jambes peu lisibles sous la jupe en vue de dos, pas de retouche SpriteForge faite, autres personnages pas encore concernés.

## Marche en 8 directions étendue (2026-12-04)
- Planches `guerrier_walk8.png`, `maitre_walk8.png` (144), `souverain_walk8.png` (168), `boss_walk8.png` (240) : même disposition que le Colosse (8 lignes E, SE, S, SW, W, NW, N, NE × 6 colonnes), générées par `walk8_all.py` avec une configuration par personnage (corps à jambes pour Guerrier et Souverain, robe flottante pour Maître et boss).
- `WB.drawGarde` utilise `<clé>8` dès que la planche est chargée, pour tous les gardiens, le mini-boss et le boss.
- Limites : des images touchent encore le bord du cadre (arme, ailes ou halo du boss, pointe de la lance), W/SW/NW sont des miroirs (arme dans l'autre main), robes sans jambes donc marche = flottement, aucune retouche SpriteForge, testé sur ordinateur seulement.

## Réglage de la norme de taille entre catégories (2026-12-04)
- Mesure en jeu de la hauteur visible (principal de base ≈ 51 px) : cibles ×1,5 gardiens, ×1,75 mini-boss, ×2,5 boss. Avant réglage, hors Colosse, les gardiens dépassaient la cible (cornes, ailes, couronne, halo) : Guerrier +12 %, Maître +16 %, Souverain +6 %, boss +15 %.
- Correction : facteur `adj` par planche dans `WB.SHEETS` (guerrier 0,889 ; maître 0,863 ; souverain 0,94 ; boss 0,866), appliqué au dessin sans toucher aux planches, aux hitboxes ni aux capacités. Après réglage : Colosse 78 px, Guerrier 79, Maître 78, Souverain 90, boss 128 (rapports ≈ 1,53 / 1,55 / 1,53 / 1,76 / 2,5).
- `WB.PX` remis à 0,625 (le fichier de travail contenait 0,5, valeur qui ne correspond pas à la norme).
- Non modifié : rayon de collision `f.r = 22×(1+(size−1)×0,6)`, soit 29 / 32 / 42 pour 1,5 / 1,75 / 2,5, donc proportionnellement plus petit que l'apparence.

## Écarts de taille plus visibles (2026-12-04, à la demande de l'utilisateur)
- Principe : le plus puissant est nettement plus grand que son subordonné. Hauteurs visibles en jeu (principal de base ≈ 51 px) : gardiens ≈ 78 px (×1,5), mini-boss ≈ 108 px (×2,1), boss ≈ 154 px (×3). Écarts : +39 % de gardien à mini-boss, +43 % de mini-boss à boss.
- Valeurs provisoires, choisies pour que la différence se voie tout de suite ; elles remplacent les 140 et 200 de la norme initiale pour la taille à l'écran. `adj` souverain 1,118, boss 1,035 (agrandissement du dessin, pixels un peu plus gros que les gardiens).
- Collisions inchangées (29 / 32 / 42), donc plus petites que l'apparence pour le mini-boss et le boss.

## Niveau 1 : nouveaux sprites du mini-boss et du boss (2026-12-05)
- Mini-boss (Gardien des Tempêtes / Destructeur de Foudre) inspiré de l'image 1 : démon rouge musclé, deux longues cornes, casque violet, éclair sur la poitrine, ceinture à œil jaune, bottes à pointes, flamme bleue dans le dos, gantelet-crâne levé à gauche et poing hérissé avec chaîne à droite. Les gantelets tiennent lieu d'arme (la hache n'est plus dessinée).
- Boss (Seigneur de la Foudre / Souverain de l'Orage) inspiré de l'image 2 : colosse en armure dorée, haut pilier-couronne à fentes, yeux cyan sur la tête, les épaules, le ventre et les genoux, cape violette et bleue, fourrure blanche, arcs électriques cyan, marteau doré à gemme (marteau gardé de la spécification d'origine).
- Planches : `gardien1_sheet.png` (cadre 192 : repos 0-3, marche 4-7, coup reçu 8) et `gardien1_walk8.png` ; `seigneur1_sheet.png` (cadre 288) et `seigneur1_walk8.png`. Générées par `walk_t.py`, mêmes règles que les autres personnages (8 directions × 6 images, miroirs pour O, SO, NO).
- Tailles à l'écran : mini-boss ≈ 108 px, boss ≈ 154 px (écart ≈ +43 %). Dans les spéciaux, `size` passe à 1,75 et 2,5 (comme Souverain et Maître Absolu), ce qui change leur rayon de collision (32 et 42).
- Branchement : `special.js` (sprite `gardien1` / `seigneur1`, déblocage en avant-première) et Road Game via `WB.ROAD_BODY.gardien` / `seigneur` (anciens corps vectoriels gardés en secours).
- Limites : pas d'images d'attaque dédiées (les attaques gardent leurs effets et un halo bleu quand le coup se prépare), proportions un peu trapues de face, pas de retouche SpriteForge (l'éditeur est limité à 128 px, les cadres font 192 et 288), testé sur ordinateur seulement.

## Niveau 2 : noms des gardiens et arme du boss (2026-12-05)
- Gardiens renommés selon le plan : Colosse des Glaciers = Le Gardien du Froid Absolu, Guerrier du Givre = Le Gardien du Givre, Maître des Tempêtes Polaires = Le Gardien du Blizzard (ids internes inchangés : colosse, guerrierg, blizzard).
- Boss de glace (Dieu du Zéro Éternel) : sceptre remplacé par une hache à double lame de cristal, car chaque boss doit avoir un type d'arme distinct (le Seigneur de la Foudre porte déjà un marteau). Feuilles img/boss_sheet.png et img/boss_walk8.png régénérées.
- Limite connue : quelques frames de marche rognent le bord de la lame (hache large).

## Niveau 2 : zones 4 et 5 jouables (2026-12-05)
Voir CHAPITRE_GLACES_ETAT.md, section Lot B. Les gardiens du Givre et du Froid Absolu se combattent en Road Game avec leurs sprites ; chaque gardien libéré débloque son personnage et donne une clé.

## Niveau 2 : zone 6 et fin du scénario (2026-12-05)
Détail dans CHAPITRE_GLACES_ETAT.md, section Lot C. Dieu du Zéro Éternel : 5 capacités révélées progressivement, arène évolutive. Pénalité de la trahison : 1 niveau (ou vie maximale divisée par deux au niveau 1), une seule fois. Choix pour le boss : libre, unique, définitif.

## Écran Mon personnage : personnages spéciaux de grande taille (2026-12-05)
Les aperçus des personnages spéciaux sortaient du cadre (échelle fixe 3,3 pour le grand aperçu, 1,3 pour les cartes). La taille est maintenant calculée d'après la hauteur visible réelle de l'image au repos (`specFit` dans ui.js) : grand aperçu 118 px pour un gardien, 1,35 fois pour un mini-boss, 1,75 fois pour un boss (hiérarchie conservée), cartes 52 px de base avec une largeur limitée. Les textes des cartes ont été décalés pour ne plus se chevaucher.

## Niveau 3, Acte 1 (2026-12-06)
Décisions : carte 176x112 tuiles par monde (les modes classiques restent 72x44) ; abysse = tuile 2 avec `W.abyss`, mort après 0,55 s ; 70 hostiles avec ids stables, un cœur par mort ; civils non combattants hors de G.F ; cinématique via `R.cin` (R.cine est réservé au Seigneur de la Foudre). Valeurs provisoires, détail dans CHAPITRE_ABYSSES_ETAT.md.

## Vie des invocations (décision du propriétaire, 16/12/2026, appliquée le 21/12), en attente de validation
Règle : chaque invocation a sa propre vie, et l'adversaire peut s'en débarrasser avant qu'elle n'agisse sur lui. Elle remplace la mention « sans PV » du dragon plus haut.
- Déjà conforme avant : squelettes, chevalier, golems, bras et titan, tourelles, clones, murs de la prison du titan, araignée géante (barre de vie propre).
- Ajouté dans `summons.js` : petites araignées rouges (45 PV), têtes de dragon (100 / 160 / 240 / 340 / 560 PV selon le niveau, touchables dès qu'elles ont émergé), requins à zone durable (niveaux 2, 4 et 5 : 150 / 280 / 450 PV, touchables à la nageoire ou au centre de la flaque). Valeurs de vie provisoires.
- Quand une invocation meurt, ses attaques déjà lancées mais pas encore résolues s'annulent (griffes et crocs du dragon, toiles en file des araignées). Barre de vie au-dessus dès qu'elle est touchée, éclat blanc au coup, éclats à la mort.
- Touché par : zones (`splash`), arcs, élans (Vitesse), projectiles, mêlée de la faux. Jamais par son propre camp.
- Limites connues : les capacités qui ne passent pas par ces cinq chemins de dégâts (rayons de feu, zones de glace, foudre, trou noir, tornades) ne touchent pas encore les invocations. Les bots ne visent pas les invocations exprès. Le temple du nécromancien, les requins instantanés (niveaux 1 et 3) et les flammes au sol du dragon n'ont pas de vie.
- Testé : araignées (45 PV, 2 coups de 30 les tuent, un coup ami ne fait rien), dragon niveau 3 (240 PV) et niveau 1 (2 griffes en cours annulées à la mort), requin niveau 2 (150 PV), 0 erreur JS. Pas testé : téléphone, multijoueur réseau, niveaux 2, 4, 5 du dragon, niveaux 4 et 5 du requin.

## Invocation : précision du propriétaire (21/12/2026)
Le dragon et le requin de l'Invocation n'ont pas de points de vie : ils viennent faire leur attaque puis repartent (cette règle remplace la section "Vie des invocations" pour ces deux-là, les PV provisoires ont été retirés de summons.js). Le golem a ses points de vie et reste en jeu jusqu'à sa destruction. Les petites araignées et l'araignée géante gardent leur propre vie.
Golem : il reste près du propriétaire (rattrapage plus rapide quand il est loin, téléportation à côté de lui au-delà de 520 px) et, quand un ennemi approche, se place entre lui et le propriétaire pour encaisser. Formation animée : cercle au sol, éclats de pierre qui convergent, silhouette qui se solidifie (durée d'apparition portée à 1,1 s pour les petits, 1,8 s colosse, 2,2 s titan). Valeurs de durée provisoires.

## Niveaux des personnages particuliers (décision du propriétaire, 22/12/2026)
Chaque particulier a son propre niveau, séparé du niveau du profil : un gardien démarre au niveau 2, un mini-boss au niveau 4, un boss (choisi ou acheté) au niveau 5, puis tous évoluent jusqu'au niveau 10 avec les éliminations faites en jouant ce particulier (mêmes paliers d'expérience que les personnages principaux). PV et dégâts viennent de la fiche de chaque particulier (special.js) et augmentent avec son niveau ; au niveau de départ ils dépassent déjà un personnage principal de niveau 10 (870 à 1470 PV contre 570). Cette règle remplace la mention "même niveau que le joueur" et la phrase "ils commencent au niveau 1". Sauvegarde : `save.specLv[id] = { lv, kills }`, créé à la première utilisation.
