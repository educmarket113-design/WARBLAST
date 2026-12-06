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
Fait : carte Iskarya (portes, salle de commandement, quartiers, archives avec passage secret, atelier, entraînement, infirmerie), mission en 11 étapes (assaut, trois dirigeants, épreuve du Commandant en 3 parties, archives, Représentante, choix du compagnon), accompagnateurs Guerrier / Sage / Princesse avec IA, K.-O. et réanimation de 2 s. Le Guerrier invoque trois soldats de glace temporaires et poignarde au contact ; le Sage lance six rafales successives de trois projectiles cristallins ; la Princesse soigne les alliés proches et leur applique une robe de protection absorbant les dégâts. Testé : mission complète win=true. Réanimation mesurée : 1,9 s reste K.-O., 2,1 s relevé, relâcher remet à zéro (Commandant et Gardien du savoir ; la Représentante non confirmée dans le test).
Limites : le Gardien du savoir exige 7 archives et seules 3 existent (zone 3), il reste donc non recruté ; la Représentante exige 3 survivants sauvés en zone 1 ; compagnons non joués à la main ; une anomalie vue en test (un loup semble retrouver sa vie) reste à expliquer ; compagnon choisi non sélectionnable hors zone 3 ; zones 4 à 6 non jouables.

## Lot B : zones 4 et 5 (2026-12-05)
Fichier roadzones.js (nouveau, chargé après roadcomp.js).
- Zone 4, Le Lac des Mille Reflets (map `lac`) : lac au centre, quatre îles reliées par des ponts, six plaques de glace fragile (craquent après 0,9 s de présence, se brisent 1 s plus tard, 18 dégâts, retour après 5 s). Trois miroirs à éveiller, chacun gardé (serpents de glace, reflets du lac, gardiens de cristal). Porte, puis combat contre Le Gardien du Givre (sprite guerrier, lance) : lances de glace en rangée, ruée, onde de choc. Clé du Givre, déblocage du personnage `guerrierg`.
- Zone 5, Les Jardins de Cristal (map `jardin`) : grande place, jardins nord et sud, haies de cristal. Trois graines de gel à purifier, gardées (golems, sentinelles, fleurs prédatrices qui immobilisent, givreurs, gardiens de cristal). Combat contre Le Gardien du Froid Absolu (sprite colosse, maillet) : onde de choc, pluie de pointes, champ de froid, lances de glace. Clé du Froid Absolu, déblocage de `colosse`.
- Phase 2 des deux gardiens à 50 % de vie : enchaînements plus rapides, lances en triple rangée, deux champs de froid.
- Vie provisoire : 4200 (Givre), 4800 (Froid Absolu). Dégâts et vitesses provisoires.
- Non fait : sols glissants (seules les plaques instables sont en place).
- Test : parcours complet scripté des deux zones jusqu'à la clé (6 étapes), états d'attaque des boss vérifiés, glace fragile mesurée. Non testé : coopération à plusieurs, mobile, performance, équilibrage réel.
- Reste à faire : zone 6 (citadelle, Commandant des armées glacées, trahison, Dieu du Zéro Éternel, portail, règles de déblocage).

## Lot C : zone 6, La Citadelle du Roi Dévoré (2026-12-05)
Fichier roadcitadelle.js (nouveau, après roadzones.js). Le niveau 2 est complet de bout en bout.
- Carte : cour, hall des chevaliers corrompus, hall des bourreaux, arène (Commandant puis Dieu), refuge fermé (on y arrive par la scène).
- Mini-boss Commandant des armées glacées (sprite souverain, vie 5400 provisoire) : 3 formes selon la vie (100-66, 66-33, moins de 33 %), chacune avec sa suite d'attaques, aura et taille qui changent. Toutes les 9 à 12 s il charge une attaque dévastatrice : les trois gardiens libérés (Givre, Blizzard, Froid Absolu, présents comme figures scriptées autour de l'arène, pas comme alliés pilotés par une IA) l'interrompent avec un faisceau et il reste exposé 2,6 s. Sa défaite débloque le personnage `souverain`.
- Trahison (scène sans contrôle, 13 s) : le Dieu du Zéro Éternel apparaît, absorbe les trois gardiens, détruit les restes du Commandant, absorbe l'énergie du groupe. Pénalité unique : 1 niveau perdu, ou vie maximale divisée par deux au niveau 1 (drapeau `z6.half`). Aucune récupération gratuite. Le groupe est emporté au refuge. Les rejouages de la zone ne répètent pas la pénalité (`z6.penalized`).
- Refuge : trois conseils stratégiques (les pouvoirs se révèlent au fil des rencontres, les attaques se lisent à leurs cercles, l'arène change), puis portail vers l'arène.
- Dieu du Zéro Éternel (sprite boss avec hache, vie 9000 provisoire) : exactement 5 capacités (Souffle du Zéro, Lances du Zéro, Tempête éternelle, Cage de givre, Cataclysme). Nombre utilisable = min(5, 1 + rencontres + phase - 1) : première rencontre 2 capacités en phase 1, 3 en phase 2, 4 en phase 3 ; la cinquième apparaît dès la deuxième rencontre en phase 3. Chaque capacité est annoncée à sa première utilisation (compteur `z6.rev`, jusqu'à 5/5). Arène : à 66 % l'eau gagne 2 cases de bord, à 33 % 4 cases et quatre plaques de glace fragile apparaissent au centre.
- Libération partielle (le Dieu n'est pas détruit : ciel dégagé, arène restaurée), portail, épreuve finale en trois vagues, puis choix libre et définitif : accepter le pouvoir (débloque `zero` dans Particuliers) ou le refuser. Le choix n'est proposé qu'une fois (`godChoice`).
- Règles de déblocage : Commandant (`souverain`) et les trois gardiens (`blizzard`, `guerrierg`, `colosse`) sont débloqués par leurs combats ; le Dieu seulement par le choix. La zone 7 reste verrouillée.
- Sauvegarde : `road.z6 = {stage, tries, rev, penalized, half, godBeaten}`, `road.godChoice`. Quitter pendant le combat du Dieu reprend au refuge avec les rencontres et capacités déjà vues.
- Test : parcours complet scripté (14 étapes) avec niveau 3 → 2, choix accepté, déblocages `souverain` et `zero` ; interruption du Commandant par les gardiens vérifiée ; tests des capacités du Dieu (5/5 vues, arène inondée, 4 plaques fragiles) ; captures des écrans. Non testé : coopération à plusieurs, mobile, performance, équilibrage réel, conséquences de la perte de niveau sur d'autres modes, fermeture de l'application pendant la scène de trahison.
- Limites : refuge = salle dédiée de la citadelle, pas la carte d'Iskarya ; gardiens aidants non pilotés ; le Dieu ne bénéficie pas d'une cinématique d'entrée dédiée en dehors de la trahison.
 
## Correctif d'architecture du scénario (2026-12-05)

Ce correctif remplace les règles de déblocage et la mise en scène de la zone 6 décrites dans le Lot C ci-dessus.

- Les trois gardiens sont bien affrontés séparément dans leurs propres zones et arènes : Blizzard (zone 2), Givre (zone 4), Froid Absolu (zone 5).
- La victoire contre un gardien enregistre sa libération et sa clé, mais ne débloque plus son personnage jouable.
- Le Commandant des armées glacées ne débloque plus son personnage à sa mort.
- Dans le combat contre le Commandant, les trois gardiens sont désormais de vrais combattants alliés contrôlés par une IA, et non des sprites décoratifs. Ils attaquent le Commandant et disposent d'une attaque combinée périodique.
- Après la mort du Commandant, le Dieu du Zéro arrive dans une cinématique. Il élimine les trois gardiens l'un après l'autre, puis pulvérise les restes du Commandant déjà vaincu.
- La pénalité de trahison reste unique : perte d'un niveau si le joueur est au-dessus du niveau 1 ; au niveau 1, vie maximale divisée par deux.
- Les personnages Blizzard, Givre, Froid Absolu et Commandant sont débloqués ensemble à la dernière étape du chapitre. Le Dieu du Zéro reste débloqué uniquement si le joueur accepte son pouvoir.
- Les capacités définitives des gardiens et mini-boss, ainsi que les portées des rayons, ne sont pas modifiées dans ce correctif.

**État de validation :** correctif enregistré sur la branche `fix/ice-chapter-story-architecture`. Les tests en jeu, notamment le combat réel des trois alliés, leurs combos, la cinématique complète, la sauvegarde et les déblocages, restent à effectuer avant fusion dans `main`.


## Addendum du 2026-12-05 : Gardien du Givre

Le joueur a validé l'arsenal suivant pour le Gardien du Givre :
- Frappe cryogénique : capacité conservée. Onde circulaire de glace, portée d'effet maximale 310 unités, dégâts de base 34, ralentissement.
- Prisonnier du glacier : remplace Lances de glace. Marquage au sol de 0,9 s, sélection d'une cible dans une portée de 760 unités, impact initial de 18 dégâts, immobilisation de 2,7 s si la cible reste dans la zone d'impact, puis fracture de zone de 26 dégâts dans un rayon de 112 unités. Recharge : 9,5 s.
- Miroir des mille glaces : remplace Charge du blizzard. Trois miroirs orbitaux autour du gardien pendant 5,5 s. Chaque miroir peut intercepter un projectile ennemi normal et le renvoyer vers son propriétaire avec un coefficient de 0,82. Les bombes à trajectoire balistique ne sont pas interceptées. Recharge : 11,5 s.

Les effets utilisent un cristal créé dans SpriteForge pour les miroirs, complété par un rendu Canvas procédural pour l'orbitation, les reflets, la cage, les fissures, les éclats et les impacts. Les deux nouvelles capacités utilisent le système commun des cinq charges et des recharges indépendantes.

Équilibrage de départ du trio au niveau 2 :
- Blizzard : 870 PV, résistance 0,29, multiplicateur de dégâts 2,35.
- Givre : 855 PV, résistance 0,27, multiplicateur de dégâts 2,30.
- Froid Absolu : 870 PV, résistance 0,28, multiplicateur de dégâts 2,35.

Ces valeurs rapprochent les trois gardiens sans leur imposer les mêmes statistiques. Elles restent des valeurs de réglage initiales, à confirmer par des essais de combat. Les tests de syntaxe sont passés, mais aucun test de gameplay réel ni test visuel en navigateur n'a encore été effectué.


## Correctif des capacités du Gardien du Froid Absolu (2026-12-05)

- Armure glaciaire : bouclier persistant sans expiration temporelle. Une seule charge spéciale, impossible à relancer tant que le bouclier est actif. Il absorbe 90 % des dégâts reçus et possède 150 points de solidité de base (+10 % par niveau). La recharge de 12 s ne commence qu'après la destruction du bouclier. À la rupture, une onde de fragments frappe les ennemis dans un rayon de 168 unités : 48 dégâts, repoussement et étourdissement de 0,75 s.
- Avalanche : dégâts de base augmentés de 36 à 52, repoussement renforcé (760) et étourdissement de 1,7 s. Portée longitudinale 820 et largeur 240 conservées. Le statut d'étourdissement est appliqué lors de l'impact réel.
- Éruption glaciaire : capacité inchangée à ce stade.
- Validation : changements de code enregistrés sur la branche de travail. Les tests de combat, vérification du rayon réel, collisions, comportement de recharge et rendu mobile restent à exécuter en jeu.


## Suite du scénario : retour au quartier et Royaume englouti (2026-12-06)

Cette section remplace l'ancienne fin de chapitre décrite plus haut. La séquence de boss et les trois combats de gardiens restent inchangés.

- Après la défaite du Dieu du Zéro, le joueur revient dans le refuge du quartier supérieur. Le dialogue confirme que seule une partie de la ville est libérée.
- Trois villageois expliquent successivement que le quartier inférieur est encore gelé, que des créatures aquatiques maintiennent le sceau depuis les profondeurs et que le Cœur de feu peut briser la prison de glace.
- Le choix d'accepter ou de refuser le pouvoir du Dieu du Zéro est conservé. Il ne relance plus le combat et ne réinitialise plus la progression de la citadelle.
- Une porte conduit directement au niveau 3, « Le Royaume englouti ». La sauvegarde du niveau 2 est validée avant le changement de carte.
- Le niveau 3 dispose d'une carte sous-marine, d'un thème visuel dédié et de quatre classes de créatures : Noyeur abyssal, Raie des abysses, Colosse des marées et Méduse spectrale.
- La progression comprend trois vagues de défense. Après leur élimination, le joueur récupère le Cœur de feu. La sauvegarde enregistre `fireHeart` et `cityFreed`.
- Le niveau 3 est marqué comme jouable et sa fin est enregistrée sous `3.a1`.

**Contrôles effectués :** syntaxe des cinq modules modifiés, ordre de chargement, présence de tous les fichiers référencés, enregistrement de la progression, génération de la carte et connectivité du départ jusqu'au Cœur de feu, création du thème sous-marin, exécution des quatre rendus de créatures et simulation de la récupération du Cœur de feu.

**À tester dans le navigateur du jeu :** enchaînement complet depuis la mort du Dieu du Zéro, interactions avec les villageois, sélection du pouvoir, passage par la porte, combats et équilibrage des vagues, affichage mobile et synchronisation Firebase en conditions réelles. Ces essais réels ne sont pas remplacés par les contrôles statiques et les simulations de modules.


## Correctifs de fiabilité après vérification des problèmes en jeu (2026-12-06)

- Réanimation des joueurs alliés : le compagnon recruté est maintenant pris en compte comme allié vivant pour éviter la défaite immédiate lorsqu'il reste seul. Son IA se dirige vers un joueur ou un bot à terre lorsqu'aucun ennemi proche ne l'engage. Le système de réanimation de proximité peut alors le relever.
- Réanimation du compagnon K.-O. : sur PC, maintien de E à proximité pendant 2 secondes ; sur mobile, maintien à proximité pendant 2 secondes, sans dépendre d'une commande tactile inexistante.
- Intégration du compagnon : ajout de `roadfix.js`, chargé après toutes les missions, pour garantir son apparition dans chaque zone où un compagnon recruté doit suivre le groupe. Les appels déjà présents sont protégés contre les doublons.
- Citadelle : les trois gardiens libérés apparaissent dès l'ouverture de la porte de l'arène, avant le début du combat contre le Commandant. Ils sont positionnés sur trois cases de sol libres, disposent d'un repère visuel et restent présents jusqu'à la cinématique où le Dieu du Zéro les élimine.
- Refuge : la barrière entre le refuge et la citadelle s'ouvre après le retour du joueur. Elle est aussi ouverte lorsque le jeu recharge directement le stade du refuge. Le lancement d'une rejouabilité après la fin du chapitre utilise les points de départ de la citadelle, et non ceux du refuge.
- Vérifications réalisées : syntaxe des modules modifiés, présence de tous les scripts référencés, ordre de chargement du correctif transversal, test de connexion des chemins de la Forêt, de la Citadelle et du refuge, simulation de création des trois gardiens alliés aux positions prévues, vérification des conditions de réanimation et de déblocage du niveau 3.

**Limite de validation :** ces contrôles vérifient la logique et la structure du code. Ils ne remplacent pas une partie complète dans un navigateur sur téléphone, ni un test de combat réel avec collisions, IA, Firebase et performances.


## Correctif accompagnateurs, capacités et résistance élémentaire (2026-12-06)

- Après la fin du niveau 2, les trois gardiens (Blizzard, Givre et Froid Absolu) sont débloqués ensemble dans « Particuliers », que le joueur accepte ou refuse le pouvoir du Dieu du Zéro. Leur victoire individuelle dans leur zone ne les débloque pas prématurément.
- Lors d'une rejouabilité de la Citadelle, un gardien déjà choisi comme personnage par un membre de l'équipe n'est pas recréé comme accompagnateur. Aucun substitut n'est généré. Seuls les gardiens non incarnés par l'équipe accompagnent le groupe.
- Les accompagnateurs utilisent leurs trois capacités exclusives réelles : Blizzard (Orbes polaires, Prison de cristal, Tempête polaire), Givre (Frappe cryogénique, Prisonnier du glacier, Miroir des mille glaces), Froid Absolu (Armure glaciaire, Éruption glaciaire, Avalanche). L'IA fait tourner les capacités disponibles au lieu d'utiliser des attaques génériques.
- La résistance élémentaire commune est appliquée aux classes ennemies du niveau 2 : gardiens de glace, Commandant des armées glacées et Dieu du Zéro. Une attaque de glace inflige 10 % de ses dégâts élémentaires normaux avant la réduction générale de résistance. Ce n'est pas une immunité. Le feu reste l'élément de faiblesse.
- Vie de base du Commandant portée de 5 400 à 11 000 pour éviter sa défaite trop rapide. Le multiplicateur de difficulté Road Game continue de s'appliquer.
- Contrôles réalisés : syntaxe JavaScript des fichiers modifiés, correspondance des classes ennemies avec leurs définitions élémentaires, chargement des modules et présence des trois listes de capacités. Le combat complet, l'équilibrage en coopération et le rendu des effets doivent encore être vérifiés dans le navigateur.

- Correctif IA du Commandant (2026-12-06) : l'attaque dévastatrice vérifie désormais les accompagnateurs dans `G.road.helpers` et les personnages gardiens via `H.players(G)`. L'ancien code lisait `R.helpers` sur le mauvais objet et appelait `party()` hors de sa portée, ce qui pouvait interrompre l'IA au premier cycle de cette attaque. Syntaxe vérifiée ; combat réel à confirmer dans le navigateur.
