# Niveau 4, Royaume du Feu : les capacités des 10 généraux et du boss (PROPOSITION du 24/12/2026)

Statut : proposition de Claude, à valider par l'auteur avant tout code. Les noms sont provisoires et les images de l'auteur décideront de l'apparence. Pas de PV ni de niveaux ici : ils viennent après validation des capacités.

Règles suivies pour toutes les capacités :
- Un général = une arme = un style. Aucune capacité ne se retrouve chez deux personnages (verbes différents : lancer-rappel, forger, refléter, enchaîner, ressusciter, dégainer, etc.).
- Chaque capacité se joue en trois temps : le corps bouge avant l'effet (préparation lisible), l'effet se déroule, puis une conséquence (feu au sol, armure brisée, brûlure, recul) et souvent une fenêtre de punition où le général est vulnérable.
- Toute zone dangereuse est dessinée avant l'impact, et la zone dessinée est la zone réelle.
- Ce sont des attaques de feu au rendu distinct, mais le feu n'est pas la seule couleur : cendre grise, métal rouge, soufre jaune, obsidienne noire, plumes dorées.

## Les 3 fidèles

### 1. Volcane, le Briseur de Flancs (gantelets de basalte)
Le général le plus brutal. Gantelets de basalte aussi gros que son torse, démarche lourde.
- **Veines du volcan.** Corps : il plante les deux poings dans le sol et les fissures s'illuminent vers le joueur, en trois lignes qui se ramifient. Effet : après un délai court, des geysers de lave jaillissent le long des fissures, un par un, du plus proche au plus loin. Après : la lave refroidit en croûte noire qui reste glissante et brûlante un moment. Fenêtre : il reste accroupi, poings bloqués dans la roche, une seconde.
- **Poing du cratère.** Corps : il recule le bras, le gantelet devient rouge puis blanc, son dos fume. Effet : un seul coup en avant très long (charge de trois pas) ; le sol sous le point d'impact s'enfonce en cratère. Après : toute personne au bord est repoussée et brûlée, et le cratère garde de la lave au fond. Fenêtre : poing coincé dans le cratère.
- **Avalanche de basalte.** Corps : il saute haut, disparaît de l'écran, une ombre grandit. Effet : il retombe sur la cible, des blocs de basalte enflammés tombent en éventail tout autour. Après : les blocs restent comme obstacles brûlants qui se brisent avec le temps et dégagent des étincelles. Fenêtre : longue, le temps qu'il se dégage.

### 2. Cendrar, général à la flamme blanche (grand éventail de fer porté dans le dos)
Version codée le 30/12/2026 (roadfeu_cendrar.js, roadfeu_cendrar_feu.js, roadfeu_cendrar_jeu.js). Elle remplace la proposition du 24/12. Pas encore placé dans un niveau de la campagne. Toutes les valeurs de combat sont provisoires.
- **Mur de cendres.** Il tire l'éventail de son dos, l'ouvre et le balaie : un grand mur de flammes blanches avance, avec un passage. C'est le seul moment où l'arme (son âme) peut être touchée.
- **Tornade blanche.** Il tend la main, jambes écartées ; un point trace un cercle sous le joueur et une tornade de feu jaillit. Le joueur pris disparaît, seule son ombre tourne. Il sort en tournant le stick dans le sens des chevrons, sinon il brûle. Le général garde sa posture tant qu'elle dure.
- **Phalènes ardentes.** Il les crache ; elles tournent autour de lui. Un joueur qui entre dans le rayon visible est poursuivi, même s'il en ressort, pendant un temps limité. Elles explosent et laissent des flammes au sol.

Style des flammes : dessin « cel » d'après une image de référence envoyée par l'auteur (pied éclatant, colonne torsadée, volutes de fumée trouées, étincelles).

### 3. Ardent, le Sabre du Zénith (odachi, calme et le plus fort des trois)
Posé, immobile, regard fixe. Un très long sabre rouge sombre qu'il tient presque toujours rengainé.
- **Dégainé du soleil.** Corps : il s'immobilise, main sur la poignée, la lame brille par la fente du fourreau, le décor s'assombrit. Effet : une seule coupe horizontale instantanée qui traverse la moitié de l'arène, sans possibilité de réaction une fois lancée ; le joueur doit bouger pendant l'immobilité. Après : une ligne de feu blanc reste au sol, brûlante. Fenêtre : il range lentement son sabre.
- **Pluie d'étoiles.** Corps : il plante son sabre en terre, lève deux doigts vers le ciel. Effet : des météores tombent sur cinq points marqués au sol, les marques apparaissent d'abord vides puis se remplissent ; la dernière marque est sous le joueur. Après : cratères enflammés qui brûlent. Fenêtre : sabre planté, il est vulnérable de dos.
- **Cratère du zénith.** Corps : il saute, tourne et abat le sabre sur le sol. Effet : trois anneaux de feu concentriques sortent du point d'impact avec un intervalle entre eux ; il faut les franchir en rythme. Après : la zone au centre reste enflammée. Fenêtre : courte, il arrache son sabre du sol.

## Les 3 gardes des prisons

### 4. Tisonnard, le Geôlier (chaîne à crochet)
Chaîne de forge de trois mètres terminée par un crochet incandescent.
- **Fouet de chaîne.** Corps : il fait tourner la chaîne au-dessus de sa tête, de plus en plus vite. Effet : un grand arc horizontal, puis un revers en sens inverse, la chaîne devient rouge à chaque passage. Après : un maillon incandescent tombe au sol et enflamme le sol sous lui. Fenêtre : la chaîne s'emmêle un instant.
- **Crochet du geôlier.** Corps : il lance le crochet, la chaîne se tend en ligne droite. Effet : s'il touche, le joueur est tiré brutalement vers lui, puis frappé au corps à corps ; le joueur peut couper la chaîne en lui infligeant un coup pendant la traction. Après : le crochet laisse une brûlure qui ralentit. Fenêtre : la chaîne se rembobine.
- **Cercle de fers.** Corps : il plante son crochet dans le sol et recule. Effet : des chaînes rougeoyantes sortent du sol et dessinent un cercle qui se resserre autour du joueur, puis claquent ensemble ; il faut sortir du cercle avant la fermeture. Après : les chaînes restent un instant comme barrière brûlante. Fenêtre : il récupère son crochet.

### 5. Magmar, le Maître de Forge (marteau-enclume)
Un marteau énorme dont la tête est une enclume ; il traîne un petit creuset de métal en fusion.
- **Frappe d'enclume.** Corps : il lève le marteau à deux mains et le porte jusqu'à rougir. Effet : un coup vertical qui écrase le sol et projette des étincelles de métal en gerbe en éventail. Après : les étincelles s'accrochent aux personnages et brûlent légèrement. Fenêtre : le marteau est enfoncé, il le dégage.
- **Fer rouge.** Corps : il plonge la tête du marteau dans le creuset et la ressort incandescente. Effet : son prochain coup est une onde de choc plus large ; si le joueur le laisse faire deux coups, le marteau devient blanc et le coup suivant inflige des dégâts supérieurs. Il s'agit d'une montée en puissance qu'on peut interrompre en lui infligeant assez de dégâts pendant qu'il chauffe. Après : le métal rougi laisse des empreintes au sol. Fenêtre : le marteau refroidit.
- **Coulée.** Corps : il renverse le creuset d'un geste large. Effet : une flaque de métal liquide se répand en spirale ; elle durcit en dalles de métal qui servent de plateformes sûres au milieu de la lave résiduelle. Après : le métal refroidi forme des murs de fonte qu'on peut détruire. Fenêtre : le creuset est vide, il le remplit un instant.

### 6. Soufre, l'Alchimiste du Marais (fioles et lame courte)
Mince, bandoulière de fioles, bonds acrobatiques.
- **Fiole de brume.** Corps : il lance une fiole du bout du pied en pivotant. Effet : un nuage jaune de soufre s'étend et brûle ceux qui restent dedans à petits intervalles. Après : le nuage reste un moment et peut être enflammé par la capacité suivante. Fenêtre : aucune, mais le nuage lui-même est une zone de danger.
- **Étincelle.** Corps : il claque des doigts avec un briquet de silex. Effet : si le nuage est présent, il explose en cascade d'un bord à l'autre (la zone grise se remplit de rouge avant l'explosion) ; sinon une simple étincelle suit le joueur. Après : l'explosion éteint le nuage et laisse une fumée noire. Fenêtre : il se couvre le visage, vulnérable.
- **Bonds du serpent.** Corps : il s'accroupit, saute en arrière puis avant, trois fois, en diagonale. Effet : à chaque atterrissage il balance une fiole de feu liquide devant lui. Après : trois traces de feu alignées au sol. Fenêtre : il termine à genoux.

## Les 4 généraux suprêmes

### 7. Pyrelle, la Danseuse du Cratère (double sabres courbes)
Danseuse de guerre aux sabres en croissant. Brouillard de chaleur autour d'elle, elle semble se dédoubler.
- **Valse de flammes.** Corps : elle commence une danse, bras écartés, sabres derrière le dos. Effet : trois enchaînements de tourbillons, chacun avance de deux pas, et chaque coup laisse un croissant de feu qui reste en l'air une seconde. Après : les croissants se rapprochent du joueur et explosent. Fenêtre : elle termine en révérence, une seconde.
- **Reflets ardents.** Corps : elle écarte les sabres et la chaleur la dédouble. Effet : deux reflets apparaissent, un vrai coup et deux faux ; les reflets attaquent aussi mais leurs flammes sont plus pâles et sans dégâts. Il faut repérer l'original à ses flammes. Après : si le joueur frappe un reflet, il disparaît en fumée et donne l'indice. Fenêtre : si le joueur frappe la vraie, elle est étourdie.
- **Lame du levant.** Corps : elle saute vers le ciel et reste suspendue, sabres croisés. Effet : elle retombe en piqué sur la position du joueur, sabres en pointe, avec un disque de soleil au-dessus d'elle qui marque la zone. Après : le point d'impact devient un cercle de feu qui s'élargit. Fenêtre : elle est à genoux, sabres plantés.

### 8. Brasier, l'Archer de l'Obsidienne (arc long)
Un très grand arc, carquois de flèches incandescentes, tir précis.
- **Flèche de la braise.** Corps : il bande l'arc lentement, le bout de la flèche s'embrase. Effet : tir précis qui ralentit à l'impact, fait brûler. Après : la flèche se plante et reste en feu quelques secondes en tant que zone. Fenêtre : il rajuste son arc.
- **Pluie d'été.** Corps : il tire droit vers le ciel. Effet : une volée de flèches retombe sur une grande zone marquée de petits cercles ; les cercles se remplissent un à un. Après : les flèches plantées brûlent comme des torches. Fenêtre : il cherche une nouvelle flèche.
- **Flèche-soleil.** Corps : il charge une flèche pendant que l'arc brille de plus en plus, trois secondes. Effet : la flèche explose en un grand soleil à l'impact avec une onde de choc ; si elle manque, elle explose à la fin de sa course. Après : l'explosion laisse un cercle de feu. Fenêtre : arc brisé un instant, il en prend un autre.

### 9. Obsidia, la Gardienne de la Mine (bouclier-tour et glaive d'obsidienne)
Une chevalière lourde. Bouclier immense en obsidienne polie, glaive noir.
- **Éclats.** Corps : elle frappe le bouclier du plat de son glaive, un son clair. Effet : le bouclier se fissure et projette des éclats d'obsidienne tranchants en éventail. Après : les éclats restent au sol comme piques noires qui blessent à la marche. Fenêtre : le bouclier est fissuré, ses défenses sont réduites tant qu'il n'est pas reformé.
- **Miroir noir.** Corps : elle lève le bouclier à deux mains, face au joueur. Effet : tout projectile qui touche le bouclier est renvoyé vers son lanceur, avec les dégâts multipliés ; les attaques au corps à corps ne sont pas renvoyées. Après : si le bouclier encaisse trop, il se brise un moment. Fenêtre : elle ne peut pas bouger tant que la posture est tenue.
- **Cage de cristal noir.** Corps : elle plante le glaive, le cristal pousse du sol en cercle. Effet : des colonnes noires enferment le joueur dans un cercle qui se resserre peu à peu ; il peut briser une colonne pour sortir (la plus fine est visible). Après : les colonnes brisées laissent des éclats au sol. Fenêtre : le glaive est planté, elle est exposée.

### 10. Phénix, l'Aile de Cendre (lance à lame de plume)
Lance dorée dont la lame ressemble à une plume, ailes de flammes dans le dos.
- **Piqué de l'aube.** Corps : elle s'élève en battant des ailes jusqu'au bord de l'écran. Effet : plongeon en ligne droite sur le joueur, la lance en avant, ailes repliées, puis remontée en rase-mottes. Après : un sillon de flammes dorées reste sur le trajet. Fenêtre : elle atterrit lourdement.
- **Pluie de plumes.** Corps : elle bat des ailes en place. Effet : des plumes de feu se détachent et dessinent une spirale qui tourne autour d'elle avant de partir en ligne vers les personnages. Après : chaque plume laisse une petite flamme au sol. Fenêtre : ailes affaiblies, elle se pose.
- **Renaissance.** Corps : quand ses PV tombent à zéro, elle se recroqueville dans un œuf de feu. Effet : une fois par combat, elle revient avec 30 % de ses PV, les ailes étendues, et une onde de feu repousse tout. Après : sa vitesse augmente et ses plumes sont plus nombreuses. Fenêtre : l'œuf est vulnérable pendant sa formation, mais il faut l'attaquer vite avant qu'il éclose.

## Le boss : le Souverain de Braise (sceptre-hallebarde)
Arme : une grande hallebarde dont la lame est la flamme. La stature change à chaque forme.

**Forme 1, souverain de cendre** (2 capacités)
- **Couronne ardente.** Corps : il fait tourner la hallebarde au-dessus de lui, un anneau de flammes naît et tourne comme une couronne. Effet : l'anneau s'étend et suit le joueur lentement, il faut le contourner. Après : l'anneau brûle et rétrécit. Fenêtre : il est immobile le temps de l'incantation.
- **Hallebarde du souverain.** Corps : il lève la hallebarde, le fer rougit, le pied glisse en avant. Effet : une longue poussée suivie d'un balayage en arc de cercle. Après : une traînée de flammes derrière la lame. Fenêtre : un temps de recul.

**Forme 2, souverain de magma** (ajoute 1 capacité, soit 3 au total)
- **Fleuve de magma.** Corps : il plante la hallebarde et l'armure se fendille. Effet : une rivière de lave s'ouvre dans l'arène en ligne sinueuse et coule lentement, coupant l'arène en deux ; il faut traverser aux gués. Après : elle refroidit en roche noire après un temps, ce qui rétrécit l'arène. Fenêtre : il est enfoncé à genoux.

**Forme 3, souverain incandescent** (ajoute 2 capacités, soit 5 au total)
- **Souffle du soleil.** Corps : sa poitrine s'ouvre, le second cœur y brille. Effet : un grand faisceau continu balaie l'arène à 360° pendant plusieurs secondes, avec des abris sous forme de piliers de roche. Après : le faisceau laisse un sol blanc et brûlant. Fenêtre : le cœur est exposé, c'est le moment d'attaquer.
- **Naissance de l'astre.** Corps : il lève les bras, un petit soleil naît au-dessus de lui. Effet : le soleil grossit pendant que l'arène se fissure en îlots ; il explose en nova, seuls les îlots sous des ombres sont à l'abri. Après : l'arène est réduite aux îlots restants. Fenêtre : il est affaibli et à genoux.

## Répartition de la puissance (à régler ensuite)
Le plus fort des généraux (Ardent parmi les fidèles, un suprême parmi les quatre) peut rivaliser avec le boss de glace. Le boss du feu en forme 1 et en forme 2 est dépassé par certains généraux suprêmes. En forme 3, aucun général ne peut se mesurer à lui.

## Volcane : arme et animations (25/12/2026, après retour de l'auteur)
- Arme : la CALDEIRA, rangée dans le dos en diagonale (poignée au-dessus de l'épaule droite). Hampe en vertèbres de basalte sur une veine de lave, talon recourbé, tête en cratère évasé (cinq anneaux), crochets, anneau de lave en orbite avec trois pierres. Flamme orange à la pointe pour le cadran.
- Elle est liée à la capacité la plus forte et la plus lente : l'Avalanche de basalte (dégâts x2,6, recharge 16 s). Pendant l'accroupissement, il tend le bras dans le dos, tire la Caldeira, la fait tourner devant lui, saute avec, puis la plante au sol à l'atterrissage (colonne de flammes, onde de choc, fissures, éclats). Elle retourne dans le dos pendant la récupération.
- Feu : vrai feu (sprites doux additifs, turbulence), fumée noire sous le bassin, sur la couronne et sur les jets, flamme porteuse sous le corps. Gouttes de flammes laissées derrière lui quand il se déplace : zones qui brûlent 5 s, petits dégâts au joueur.
- Impacts : anneaux de choc, fissures de lave rayonnantes, éclats de roche (poing au sol, pas de la charge, cratère, atterrissage).
- Valeurs provisoires. Choix de la capacité liée à l'arme à confirmer par l'auteur.

## Règles de l'auteur (25/12/2026)
- Chaque général a une couleur de flamme : orange (normale), rouge, jaune, blanche, violette, noire. Jamais de vert. Volcane : orange.
- À chaque nouveau personnage, annoncer : nom, couleur de flamme proposée, arme, technique la plus puissante (liée à l'arme, la plus lente à recharger) et comment chaque technique est exécutée.
- L'arme est rangée dans le dos et se voit de face, de dos et de profil. La capacité la plus forte commence par le dégainage.
- Le cadran des 10 armes ne s'affiche pas pendant le jeu. Il apparaît seulement dans les scènes : table du trône (sur la table) et derrière le roi, en haut de la salle du trône. Une flamme par arme, qui s'éteint à la mort du général.
- Dans les scènes, les généraux pas encore découverts sont des silhouettes noires avec seulement leur flamme représentative. Les généraux déjà connus sont montrés normalement. On les voit en entier à la table du trône quand le joueur les découvre.
- À faire : nommer l'île-prison flottante au-dessus du monde du feu et la montrer sur la carte.

## L'arme est l'âme (règle de l'auteur, 25/12/2026, appliquée à Volcane le 26/12)
Règle de l'auteur, valable pour les généraux du feu seulement (ni les gardiens des niveaux précédents, ni le boss, qui n'a pas d'arme) : l'arme retient la vie du général. Il revient tant qu'elle n'est pas détruite. Aucune indication au joueur. L'arme reste sortie un temps avant et après la technique, et c'est pendant ce temps qu'on peut l'atteindre.

Appliqué à Volcane (valeurs PROVISOIRES, à valider) :
- vie de l'âme (l'arme) : 1,5 fois la vie du général (14250 en solo), conservée d'une résurrection à l'autre ;
- un coup qui le tuerait le fait tomber en débris pendant 3,4 s, puis il revient avec 40 % de sa vie ; l'Avalanche de basalte redevient disponible 5 s au plus après son retour ;
- arme sortie : environ 1,1 s avant le saut, puis environ 2,4 s après l'atterrissage (recharge de la technique : 16 s) ;
- précision de l'auteur (26/12) : l'âme est l'arme, le corps ne compte pas. Seul un coup qui touche l'arme use l'âme ; un coup sur le corps n'use que la vie du général ;
- pendant que l'arme est sortie, deux zones invisibles la suivent (tête et manche). Tirs, bombes et attaques de zone les touchent. La visée automatique, les tourelles, les araignées et la mini-carte les ignorent : le joueur doit viser l'arme lui-même (manette tactile ou souris). Quand la tête de l'arme est au-dessus d'un mur, la zone remonte le long du manche ;
- quand l'âme est touchée : bruit métallique (demande de l'auteur, 26/12), sans texte ; à sa destruction le général disparaît aussitôt, quelle que soit sa vie restante.
- barre de vie (auteur, 26/12) : en haut la vie du général, rouge pour tous les généraux ; juste en dessous, dans le même cadre, la vie de son âme à la couleur de sa flamme (orange pour Volcane), sans libellé.
La barre de vie de Volcane a été raccourcie pour ne plus recouvrir le panneau du joueur.

## Mort et coup reçu (Volcane et Cendrar) — `roadfeu_morts.js`, 31/12, à valider

- Coup sur le corps : recul à l'opposé de l'attaquant, écrasement bref, éclats (basalte pour Volcane, cendre pour Cendrar). Pas plus d'une réaction toutes les 0,3 s ; les dégâts continus (brûlure) n'en déclenchent pas. Un coup sur l'arme (l'âme) ne montre rien.
- Mort (âme détruite), environ 5 s : l'arme se fissure puis éclate (0,55 s), sa flamme monte et s'éteint, le général tombe à genoux ; Volcane se refroidit et s'écroule en blocs taillés dans son corps ; Cendrar part en cendre blanche de la tête aux pieds et laisse un tas de cendre.
- Sons : ceux du jeu (métal, explosion, mur, disparition), aucun son nouveau.
- Durées et tailles provisoires. Non testé sur téléphone ni en partie à deux.
