'use strict';
// Road Game : cinématiques de début et de fin de niveau.
// Titre en lettres de graffiti (contour, dégradé, reflet, coulures, éclaboussures), décor animé et emblème propres à l'élément de chaque royaume,
// musique d'ambiance puis d'action (thèmes amb_* / act_* de audio.js). Tout est dessiné par le code.
window.WB = window.WB || {};
(function (WB) {
  const U = WB.ui, sc = U.screens, TAU = Math.PI * 2;
  const FONT = 'Impact, "Arial Black", "Helvetica Neue", Arial, sans-serif';
  const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // palettes : a/b = dégradé des lettres, edge = liseré, glow = lueur, bg = ciel
  const LV = {
    1: { key: 'storm', title: 'LA ZONE ÉLECTRIQUE', realm: 'Royaume de la Foudre', pal: { a: '#fff6a8', b: '#ffb800', edge: '#5b3bd6', glow: '#ffe566', bg0: '#0d0a26', bg1: '#3b2a7a' }, emblem: 'bolt',
      intro: ['Des montagnes frappées par la foudre, des villages vides, des tours de métal qui grondent.', 'Au sommet, un seigneur tire sa puissance d\'un cœur ancien. Il faut l\'éteindre.'],
      outro: ['Le Seigneur de la Foudre est tombé. Son cœur électrique s\'éteint pour de bon.', 'Mais au nord, un froid étrange se lève sur la montagne.'] },
    2: { key: 'ice', title: 'LA CORRUPTION GLACÉE', realm: 'Royaume des Glaces', pal: { a: '#ffffff', b: '#6ccbff', edge: '#14407a', glow: '#bfe9ff', bg0: '#06122e', bg1: '#1d4f86' }, emblem: 'snow',
      intro: ['Le givre avance et ronge tout ce qu\'il touche. Les gardiens du royaume sont tombés un à un.', 'Au cœur de la citadelle, le Dieu du Zéro Éternel attend.'],
      outro: ['Le Dieu du Zéro Éternel est vaincu. La corruption recule enfin.', 'Un grondement monte pourtant de la mer, au sud. Quelque chose remonte des profondeurs.'] },
    3: { key: 'abyss', title: 'LES TERRES DES ABYSSES', realm: 'Royaume des Abysses', pal: { a: '#d8fff6', b: '#2fd6c0', edge: '#06384f', glow: '#7fe6d8', bg0: '#02111f', bg1: '#07506b' }, emblem: 'trident',
      intro: ['Sous les vagues, un royaume oublié lance ses monstres contre les terres de glace.', 'Cinq territoires à traverser, un roi à vaincre.'],
      outro: ['Le Roi des Abysses est tombé. Retour au royaume de la glace : son peuple apprend qu\'aucun monstre des profondeurs ne l\'attaquera plus.', 'Reste une étape : voler le cœur doré au royaume du feu pour dégeler la partie du royaume encore prisonnière du gel.'], outroScene: 'ice' },
    4: { key: 'fire', title: 'LA POURSUITE DE BRAISE', realm: 'Royaume du Feu', pal: { a: '#fff2a0', b: '#ff5a1f', edge: '#4a0c06', glow: '#ffb347', bg0: '#120403', bg1: '#6a1a0a' }, emblem: 'flame',
      intro: ['Le cœur doré est volé. Le seigneur du royaume du feu entre dans une rage noire.', 'Ses généraux dorés sont lancés à tes trousses. Ne t\'arrête pas.'],
      outro: ['Le cœur doré est enfin à l\'abri des flammes.', 'La glace commence à fondre.'], outroScene: 'fireend' }
  };
  WB.CINE = LV;

  // ---------- décors ----------
  const R0 = rng(77), P = { rain: [], snow: [], bub: [], emb: [], star: [] };
  for (let i = 0; i < 90; i++) P.rain.push({ x: R0(), y: R0(), s: 0.7 + R0() * 0.8, l: 10 + R0() * 16 });
  for (let i = 0; i < 80; i++) P.snow.push({ x: R0(), y: R0(), s: 0.04 + R0() * 0.1, r: 1 + R0() * 2.6, w: R0() * 6 });
  for (let i = 0; i < 46; i++) P.bub.push({ x: R0(), y: R0(), s: 0.05 + R0() * 0.1, r: 2 + R0() * 6 });
  for (let i = 0; i < 90; i++) P.emb.push({ x: R0(), y: R0(), s: 0.05 + R0() * 0.14, r: 1 + R0() * 2.6, w: R0() * 6 });
  for (let i = 0; i < 60; i++) P.star.push({ x: R0(), y: R0() * 0.6, r: 0.6 + R0() * 1.4, p: R0() * 6 });

  function sky(c, W, H, a, b) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function ridge(c, W, H, y, amp, col, seed, step) { const r = rng(seed); c.fillStyle = col; c.beginPath(); c.moveTo(0, H); let x = 0; while (x <= W + step) { c.lineTo(x, y - r() * amp); x += step; } c.lineTo(W, H); c.closePath(); c.fill(); }
  function bolt(c, x, y, s, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y); let px = x, py = y; const r = rng((x * 7 + y) | 0); while (py < y + s) { px += (r() - 0.5) * s * 0.16; py += s * 0.1; c.lineTo(px, py); } c.stroke(); }


  // général doré : silhouette sombre, armure et cimier dorés, cape qui flotte, yeux rougeoyants ; jambes et cape animées par le temps
  function general(c, x, y, s, t, ph) {
    const run = Math.sin(t * 11 + ph), bob = Math.abs(run) * s * 0.12;
    c.save(); c.translate(x, y - bob); c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, bob + 2, s * 0.7, s * 0.14, 0, 0, TAU); c.fill();
    // cape
    c.fillStyle = '#5a0a08'; c.beginPath(); c.moveTo(s * 0.2, -s * 1.3); c.quadraticCurveTo(s * (1.1 + 0.25 * Math.sin(t * 9 + ph)), -s * 0.9, s * (1.5 + 0.35 * Math.sin(t * 8 + ph)), -s * (0.3 - 0.12 * run)); c.quadraticCurveTo(s * 0.7, -s * 0.4, s * 0.1, -s * 0.2); c.fill();
    // jambes
    c.strokeStyle = '#2a1204'; c.lineWidth = s * 0.28; c.beginPath(); c.moveTo(-s * 0.12, -s * 0.5); c.lineTo(-s * 0.12 + run * s * 0.45, -s * 0.02); c.moveTo(s * 0.12, -s * 0.5); c.lineTo(s * 0.12 - run * s * 0.45, -s * 0.02); c.stroke();
    // torse doré
    let g = c.createLinearGradient(0, -s * 1.4, 0, -s * 0.4); g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#a8661a'); c.fillStyle = g; c.strokeStyle = '#3a1a04'; c.lineWidth = s * 0.07;
    c.beginPath(); c.moveTo(-s * 0.42, -s * 1.3); c.lineTo(s * 0.42, -s * 1.3); c.lineTo(s * 0.3, -s * 0.5); c.lineTo(-s * 0.3, -s * 0.5); c.closePath(); c.fill(); c.stroke();
    // épaulières
    c.fillStyle = '#f2c14a'; c.beginPath(); c.arc(-s * 0.46, -s * 1.28, s * 0.22, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(s * 0.46, -s * 1.28, s * 0.22, 0, TAU); c.fill(); c.stroke();
    // bras tendu vers l'avant avec une lance dorée
    c.strokeStyle = '#d9a32c'; c.lineWidth = s * 0.16; c.beginPath(); c.moveTo(-s * 0.4, -s * 1.15); c.lineTo(-s * 0.95, -s * (1.0 + 0.1 * run)); c.stroke();
    c.strokeStyle = '#7a4a10'; c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(-s * 1.7, -s * (0.55 - 0.1 * run)); c.lineTo(-s * 0.4, -s * (1.25 + 0.1 * run)); c.stroke();
    c.fillStyle = '#fff2a0'; c.beginPath(); c.moveTo(-s * 1.95, -s * (0.45 - 0.1 * run)); c.lineTo(-s * 1.65, -s * (0.62 - 0.1 * run)); c.lineTo(-s * 1.7, -s * (0.4 - 0.1 * run)); c.fill();
    // casque, cimier, yeux
    c.fillStyle = '#f2c14a'; c.beginPath(); c.arc(0, -s * 1.55, s * 0.3, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#d83a10'; c.beginPath(); c.moveTo(-s * 0.04, -s * 1.8); c.quadraticCurveTo(s * (0.5 + 0.2 * Math.sin(t * 10 + ph)), -s * 2.15, s * 0.7, -s * 1.7); c.quadraticCurveTo(s * 0.3, -s * 1.8, s * 0.04, -s * 1.76); c.fill();
    c.fillStyle = '#ff4a1a'; c.fillRect(-s * 0.26, -s * 1.57, s * 0.3, s * 0.07);
    c.restore();
  }

  const BG = {
    storm: function (c, W, H, t) {
      sky(c, W, H, '#0b0820', '#3b2a7a');
      const flash = Math.max(0, Math.sin(t * 1.7) * Math.sin(t * 5.3)) > 0.86 ? 1 : 0;
      if (flash) { c.fillStyle = 'rgba(210,200,255,.28)'; c.fillRect(0, 0, W, H); bolt(c, W * (0.2 + 0.6 * ((Math.floor(t * 1.7) * 0.37) % 1)), 0, H * 0.6, '#fff', 3); }
      ridge(c, W, H, H * 0.74, 90, '#1a1240', 5, 46); ridge(c, W, H, H * 0.84, 50, '#0e0a26', 9, 34);
      c.fillStyle = '#0a0720'; for (let i = 0; i < 5; i++) { const x = W * (0.1 + i * 0.2), h = 70 + (i % 3) * 22; c.fillRect(x - 3, H * 0.84 - h, 6, h); c.fillRect(x - 22, H * 0.84 - h + 12, 44, 4); c.fillRect(x - 15, H * 0.84 - h + 26, 30, 3); }
      c.strokeStyle = 'rgba(170,190,255,.45)'; c.lineWidth = 1.3; c.beginPath(); P.rain.forEach(d => { const yy = ((d.y + t * d.s * 1.4) % 1) * H, xx = (d.x * W + yy * 0.2) % W; c.moveTo(xx, yy); c.lineTo(xx - 3, yy + d.l); }); c.stroke();
    },
    ice: function (c, W, H, t) {
      sky(c, W, H, '#050d26', '#1d4f86');
      const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(80,255,200,0)'); g.addColorStop(0.5, 'rgba(120,255,220,.25)'); g.addColorStop(1, 'rgba(170,120,255,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, H * 0.1); for (let x = 0; x <= W; x += 20) c.lineTo(x, H * 0.18 + Math.sin(x * 0.012 + t * 0.7) * 26); for (let x = W; x >= 0; x -= 20) c.lineTo(x, H * 0.42 + Math.sin(x * 0.01 + t * 0.5) * 30); c.fill();
      ridge(c, W, H, H * 0.72, 110, '#bcd8ee', 3, 50); ridge(c, W, H, H * 0.82, 60, '#7fa9cf', 8, 36); ridge(c, W, H, H * 0.92, 34, '#2c5b8c', 12, 28);
      c.strokeStyle = 'rgba(60,10,90,.7)'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { const r = rng(i * 13 + 4); let x = W * (0.08 + i * 0.14), y = H * 0.86; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30; y -= 10 + r() * 14; c.lineTo(x, y); } c.stroke(); }
      c.fillStyle = '#fff'; P.snow.forEach(d => { const yy = ((d.y + t * d.s) % 1) * H, xx = (d.x * W + Math.sin(t + d.w) * 14) % W; c.globalAlpha = 0.8; c.beginPath(); c.arc(xx, yy, d.r, 0, TAU); c.fill(); }); c.globalAlpha = 1;
    },
    abyss: function (c, W, H, t) {
      sky(c, W, H, '#0a6a86', '#010a16');
      c.globalAlpha = 0.16; c.fillStyle = '#aaffef'; for (let i = 0; i < 6; i++) { const x = W * (0.1 + i * 0.17) + Math.sin(t * 0.4 + i) * 20; c.beginPath(); c.moveTo(x - 10, 0); c.lineTo(x + 10, 0); c.lineTo(x + 90, H); c.lineTo(x - 70, H); c.fill(); } c.globalAlpha = 1;
      c.fillStyle = '#031a2b'; ridge(c, W, H, H * 0.86, 60, '#031a2b', 21, 40);
      c.fillStyle = '#021120'; for (let i = 0; i < 6; i++) { const x = W * (0.06 + i * 0.17), h = 90 + (i * 37 % 70); c.fillRect(x, H * 0.9 - h, 26, h); c.beginPath(); c.moveTo(x - 4, H * 0.9 - h); c.lineTo(x + 13, H * 0.9 - h - 26); c.lineTo(x + 30, H * 0.9 - h); c.fill(); }
      c.strokeStyle = '#010a12'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(W * 0.92, H); c.bezierCurveTo(W * 0.78, H * 0.62 + Math.sin(t) * 18, W * 0.98, H * 0.4, W * 0.84, H * 0.22 + Math.cos(t * 0.8) * 12); c.stroke();
      c.strokeStyle = 'rgba(190,255,245,.6)'; c.lineWidth = 1.4; P.bub.forEach(d => { const yy = (1 - ((d.y + t * d.s) % 1)) * H, xx = d.x * W + Math.sin(t * 1.3 + d.r) * 8; c.beginPath(); c.arc(xx, yy, d.r, 0, TAU); c.stroke(); });
    },
    // La Poursuite de Braise : volcan en éruption, coulées de lave, cœur doré qui bat, généraux dorés lancés à la course, braises et chaleur
    fire: function (c, W, H, t) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.3), erupt = Math.max(0, Math.sin(t * 0.9 - 0.4)) ** 3;   // éruption toutes les ~7 s
      sky(c, W, H, '#0a0101', '#8a2408');
      // lueur du cratère qui colore tout le ciel
      let g = c.createRadialGradient(W * 0.5, H * 0.42, 6, W * 0.5, H * 0.42, W * (0.55 + 0.1 * erupt)); g.addColorStop(0, 'rgba(255,200,80,' + (0.55 + 0.3 * erupt) + ')'); g.addColorStop(0.4, 'rgba(255,90,20,.3)'); g.addColorStop(1, 'rgba(255,40,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      // nuages de fumée qui défilent
      for (let k = 0; k < 7; k++) { const x = ((k * 0.19 + t * 0.012 * (1 + k % 3)) % 1.3 - 0.15) * W, y = H * (0.12 + (k % 4) * 0.07); g = c.createRadialGradient(x, y, 4, x, y, 130); g.addColorStop(0, 'rgba(40,12,8,.55)'); g.addColorStop(1, 'rgba(40,12,8,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 190, 62, 0, 0, TAU); c.fill(); }
      // éclairs volcaniques rouges
      if (Math.max(0, Math.sin(t * 2.1) * Math.sin(t * 6.7)) > 0.88) { c.fillStyle = 'rgba(255,120,60,.18)'; c.fillRect(0, 0, W, H); bolt(c, W * (0.3 + 0.4 * ((Math.floor(t * 2.1) * 0.41) % 1)), H * 0.1, H * 0.35, '#ffd9a0', 2.4); }
      // montagnes lointaines
      ridge(c, W, H, H * 0.62, 70, '#2a0a05', 41, 54);
      // le volcan
      const vx = W * 0.5, top = H * 0.44, base = H * 0.9;
      c.fillStyle = '#170503'; c.beginPath(); c.moveTo(W * 0.22, base); c.lineTo(vx - W * 0.055, top + 6); c.lineTo(vx - W * 0.02, top - 4); c.lineTo(vx + W * 0.025, top + 2); c.lineTo(vx + W * 0.06, top + 8); c.lineTo(W * 0.78, base); c.closePath(); c.fill();
      // coulées de lave qui descendent (dégradé animé)
      c.lineCap = 'round'; for (let k = 0; k < 5; k++) { const r = rng(k * 19 + 3); let x = vx + (k - 2) * W * 0.012, y = top + 4; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (k - 2) * W * 0.03 + (r() - 0.5) * 18; y += (base - top) / 6.4; c.lineTo(x, y); } const a = 0.55 + 0.35 * Math.sin(t * 2.2 + k * 1.7); c.strokeStyle = 'rgba(255,' + (110 + k * 22) + ',30,' + a + ')'; c.lineWidth = 5 - k % 3; c.stroke(); c.strokeStyle = 'rgba(255,230,140,' + a * 0.6 + ')'; c.lineWidth = 1.4; c.stroke(); }
      // cratère incandescent et jets de lave (trajectoires paraboliques, relancées en boucle)
      g = c.createRadialGradient(vx, top, 2, vx, top, 70 + 60 * erupt); g.addColorStop(0, 'rgba(255,250,200,.95)'); g.addColorStop(0.35, 'rgba(255,170,50,.7)'); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.beginPath(); c.arc(vx, top, 70 + 60 * erupt, 0, TAU); c.fill();
      for (let k = 0; k < 26; k++) { const ph = ((t * (0.55 + (k % 5) * 0.07) + k * 0.137) % 1), vxk = (((k * 37) % 21) - 10) / 10, hgt = (90 + (k % 7) * 26) * (0.6 + 0.7 * erupt + 0.3 * pulse), x = vx + vxk * W * 0.13 * ph, y = top - (4 * hgt * ph * (1 - ph)) + 30 * ph * ph; c.globalAlpha = 1 - ph * 0.6; c.fillStyle = k % 3 ? '#ff8a2a' : '#ffe27a'; c.beginPath(); c.arc(x, y, 2.4 + (k % 3), 0, TAU); c.fill(); } c.globalAlpha = 1;
      // le cœur doré qui bat, tenu en l'air à gauche, avec ses rayons
      const hx = W * 0.2, hy = H * 0.72, hs = 1 + 0.12 * Math.sin(t * 5.2) ** 2 + 0.05 * pulse;
      g = c.createRadialGradient(hx, hy, 4, hx, hy, 110); g.addColorStop(0, 'rgba(255,240,150,.8)'); g.addColorStop(1, 'rgba(255,190,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(hx, hy, 110, 0, TAU); c.fill();
      c.save(); c.translate(hx, hy); c.rotate(t * 0.3); c.strokeStyle = 'rgba(255,230,140,.35)'; c.lineWidth = 2; for (let k = 0; k < 10; k++) { const a = k * TAU / 10; c.beginPath(); c.moveTo(Math.cos(a) * 36, Math.sin(a) * 36); c.lineTo(Math.cos(a) * (70 + 24 * Math.sin(t * 3 + k)), Math.sin(a) * (70 + 24 * Math.sin(t * 3 + k))); c.stroke(); } c.restore();
      c.save(); c.translate(hx, hy); c.scale(hs, hs); c.beginPath(); c.moveTo(0, 22); c.bezierCurveTo(-34, -2, -22, -30, 0, -14); c.bezierCurveTo(22, -30, 34, -2, 0, 22); c.closePath(); g = c.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, '#fff2a0'); g.addColorStop(1, '#e8a21a'); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = '#7a4a10'; c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-9, -9, 5, 3, -0.6, 0, TAU); c.fill(); c.restore();
      // sol rocheux au premier plan + fissures de lave
      ridge(c, W, H, H * 0.9, 42, '#0b0201', 31, 36);
      c.strokeStyle = 'rgba(255,120,30,' + (0.4 + 0.3 * pulse) + ')'; c.lineWidth = 2; for (let k = 0; k < 9; k++) { const r = rng(k * 5 + 2); let x = W * (0.04 + k * 0.115), y = H * 0.93; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 3; q++) { x += (r() - 0.3) * 40; y += (r() - 0.2) * 8; c.lineTo(x, y); } c.stroke(); }
      // les généraux dorés : une escouade qui traverse l'écran de droite à gauche vers le cœur, plus une seconde ligne plus petite
      for (let k = 0; k < 4; k++) { const sp = 0.07 + k * 0.012, x = W * (1.15 - ((t * sp + k * 0.27) % 1.45)), sz = k % 2 ? 0.8 : 1; general(c, x, H * (k % 2 ? 0.865 : 0.93), 34 * sz, t, k * 1.3); }
      // brume de chaleur (bandes qui ondulent) puis braises
      c.globalAlpha = 0.06; c.fillStyle = '#ffb060'; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(0, H * (0.5 + k * 0.08)); for (let x = 0; x <= W; x += 24) c.lineTo(x, H * (0.5 + k * 0.08) + Math.sin(x * 0.02 + t * 2 + k) * 6); c.lineTo(W, H * (0.5 + k * 0.08) + 22); c.lineTo(0, H * (0.5 + k * 0.08) + 22); c.fill(); } c.globalAlpha = 1;
      P.emb.forEach(d => { const yy = (1 - ((d.y + t * d.s * (1 + erupt)) % 1)) * H, xx = (d.x * W + Math.sin(t * 1.5 + d.w) * 18) % W; c.fillStyle = d.r > 2 ? '#ffd24a' : '#ff6a1a'; c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + d.w); c.beginPath(); c.arc(xx, yy, d.r, 0, TAU); c.fill(); }); c.globalAlpha = 1;
      // vignette rouge qui bat avec l'éruption
      g = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95); g.addColorStop(0, 'rgba(60,0,0,0)'); g.addColorStop(1, 'rgba(60,0,0,' + (0.5 + 0.2 * erupt) + ')'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    },
    // fin du niveau 4 : le cœur doré à l'abri sur un socle de glace, la glace fond goutte à goutte, vapeur et rayons dorés
    fire_end: function (c, W, H, t) {
      sky(c, W, H, '#0d1f3e', '#e9b56a'); BG._stars(c, W, H, t, 0.35);
      const cx = W * 0.5, cy = H * 0.5, beat = 1 + 0.08 * Math.sin(t * 2.6);
      c.save(); c.translate(cx, cy); c.rotate(t * 0.08); for (let k = 0; k < 14; k++) { c.rotate(TAU / 14); const g = c.createLinearGradient(0, 0, W * 0.7, 0); g.addColorStop(0, 'rgba(255,230,150,.28)'); g.addColorStop(1, 'rgba(255,230,150,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -6); c.lineTo(W * 0.7, -34 - 12 * Math.sin(t + k)); c.lineTo(W * 0.7, 34 + 12 * Math.sin(t + k)); c.lineTo(0, 6); c.fill(); } c.restore();
      ridge(c, W, H, H * 0.74, 90, '#cfe6f6', 3, 50); ridge(c, W, H, H * 0.84, 46, '#8fb8da', 8, 36);
      // socle de glace qui fond : le niveau baisse lentement et des gouttes tombent
      const melt = Math.min(1, t / 14);
      c.fillStyle = '#bfe3fb'; c.beginPath(); c.moveTo(cx - 90, H * 0.88); c.lineTo(cx - 62, H * (0.64 + 0.05 * melt)); c.lineTo(cx + 62, H * (0.64 + 0.05 * melt)); c.lineTo(cx + 90, H * 0.88); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(cx - 50, H * (0.64 + 0.05 * melt), 24, H * 0.2);
      for (let k = 0; k < 14; k++) { const ph = (t * (0.5 + (k % 4) * 0.12) + k * 0.31) % 1, x = cx - 80 + (k * 37) % 160; c.fillStyle = 'rgba(150,215,255,' + (0.9 - ph * 0.8) + ')'; c.beginPath(); c.ellipse(x, H * 0.7 + ph * H * 0.18, 2.2, 3.8, 0, 0, TAU); c.fill(); }
      // le cœur doré
      let g = c.createRadialGradient(cx, cy - 20, 6, cx, cy - 20, 170 * beat); g.addColorStop(0, 'rgba(255,245,170,.95)'); g.addColorStop(0.5, 'rgba(255,200,80,.35)'); g.addColorStop(1, 'rgba(255,180,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy - 20, 170 * beat, 0, TAU); c.fill();
      c.save(); c.translate(cx, cy - 20 + Math.sin(t * 1.6) * 4); c.scale(2.6 * beat, 2.6 * beat); c.beginPath(); c.moveTo(0, 22); c.bezierCurveTo(-34, -2, -22, -30, 0, -14); c.bezierCurveTo(22, -30, 34, -2, 0, 22); c.closePath(); g = c.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, '#fffbd0'); g.addColorStop(1, '#f0b020'); c.fillStyle = g; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#8a5a14'; c.stroke(); c.restore();
      // vapeur qui monte de la glace
      for (let k = 0; k < 10; k++) { const ph = (t * 0.1 + k * 0.1) % 1, x = W * (0.12 + k * 0.085) + Math.sin(t + k) * 16, y = H * (0.86 - ph * 0.45); g = c.createRadialGradient(x, y, 2, x, y, 40); g.addColorStop(0, 'rgba(255,255,255,' + 0.35 * (1 - ph) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 40, 0, TAU); c.fill(); }
      c.fillStyle = '#fff'; P.snow.forEach(d => { const yy = ((d.y + t * d.s * 0.5) % 1) * H, xx = (d.x * W) % W; c.globalAlpha = 0.55; c.beginPath(); c.arc(xx, yy, d.r * 0.7, 0, TAU); c.fill(); }); c.globalAlpha = 1;
    },
    // retour au royaume de la glace après les Abysses : ciel clair, village, peuple, lueur dorée du feu au loin
    ice_return: function (c, W, H, t) {
      sky(c, W, H, '#16345f', '#9fd0f2'); BG._stars(c, W, H, t, 0.4);
      const g = c.createRadialGradient(W * 0.92, H * 0.5, 4, W * 0.92, H * 0.5, W * 0.4); g.addColorStop(0, 'rgba(255,190,80,.5)'); g.addColorStop(1, 'rgba(255,120,20,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      ridge(c, W, H, H * 0.7, 100, '#dff0fb', 3, 50); ridge(c, W, H, H * 0.82, 40, '#a9cde8', 8, 34);
      for (let i = 0; i < 5; i++) { const x = W * (0.12 + i * 0.18), y = H * 0.86; c.fillStyle = '#e8f4ff'; c.fillRect(x - 24, y - 26, 48, 26); c.fillStyle = '#7fa9cf'; c.beginPath(); c.moveTo(x - 30, y - 26); c.lineTo(x, y - 52); c.lineTo(x + 30, y - 26); c.fill(); c.fillStyle = 'rgba(255,214,120,' + (0.7 + 0.3 * Math.sin(t * 3 + i)) + ')'; c.fillRect(x - 5, y - 18, 10, 12); }
      c.fillStyle = '#0d2038'; for (let i = 0; i < 9; i++) { const x = W * (0.08 + i * 0.105) + Math.sin(t * 2 + i) * 3, y = H * 0.93; c.beginPath(); c.arc(x, y - 22, 6, 0, TAU); c.fill(); c.fillRect(x - 5, y - 16, 10, 16); }
      c.fillStyle = '#fff'; P.snow.forEach(d => { const yy = ((d.y + t * d.s * 0.6) % 1) * H, xx = (d.x * W) % W; c.globalAlpha = 0.7; c.beginPath(); c.arc(xx, yy, d.r * 0.8, 0, TAU); c.fill(); }); c.globalAlpha = 1;
    },
    _stars: function (c, W, H, t, a) { c.fillStyle = '#fff'; P.star.forEach(s => { c.globalAlpha = a * (0.5 + 0.5 * Math.sin(t * 2 + s.p)); c.beginPath(); c.arc(s.x * W, s.y * H, s.r, 0, TAU); c.fill(); }); c.globalAlpha = 1; }
  };

  // ---------- emblèmes dessinés ----------
  function emblem(c, kind, x, y, s, pal, t, flip) {
    c.save(); c.translate(x, y); c.scale(flip ? -1 : 1, 1); c.rotate(Math.sin(t * 1.4 + (flip ? 2 : 0)) * 0.06);
    const gl = c.createRadialGradient(0, 0, 4, 0, 0, s * 1.2); gl.addColorStop(0, pal.glow + 'aa'); gl.addColorStop(1, pal.glow + '00'); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, s * 1.2, 0, TAU); c.fill();
    c.lineJoin = 'round'; c.lineCap = 'round';
    const paint = () => { c.lineWidth = s * 0.16; c.strokeStyle = pal.edge; c.stroke(); const g = c.createLinearGradient(0, -s, 0, s); g.addColorStop(0, pal.a); g.addColorStop(1, pal.b); c.fillStyle = g; c.fill(); c.lineWidth = s * 0.03; c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke(); };
    if (kind === 'bolt') { c.beginPath(); c.moveTo(s * 0.2, -s); c.lineTo(-s * 0.55, s * 0.1); c.lineTo(-s * 0.05, s * 0.1); c.lineTo(-s * 0.3, s); c.lineTo(s * 0.6, -s * 0.2); c.lineTo(s * 0.08, -s * 0.2); c.closePath(); paint(); }
    else if (kind === 'snow') { c.rotate(t * 0.25); for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s); c.moveTo(0, -s * 0.55); c.lineTo(-s * 0.25, -s * 0.8); c.moveTo(0, -s * 0.55); c.lineTo(s * 0.25, -s * 0.8); c.lineWidth = s * 0.2; c.strokeStyle = pal.edge; c.stroke(); c.lineWidth = s * 0.08; c.strokeStyle = pal.a; c.stroke(); c.restore(); } }
    else if (kind === 'trident') { const sh = () => { c.beginPath(); c.rect(-s * 0.07, -s * 0.5, s * 0.14, s * 1.5); c.moveTo(-s * 0.55, -s); c.lineTo(-s * 0.55, -s * 0.2); c.quadraticCurveTo(-s * 0.55, s * 0.12, 0, s * 0.12); c.quadraticCurveTo(s * 0.55, s * 0.12, s * 0.55, -s * 0.2); c.lineTo(s * 0.55, -s); c.lineTo(s * 0.4, -s * 0.5); c.lineTo(s * 0.4, -s * 0.2); c.quadraticCurveTo(s * 0.4, 0, 0, 0); c.quadraticCurveTo(-s * 0.4, 0, -s * 0.4, -s * 0.2); c.lineTo(-s * 0.4, -s * 0.5); c.closePath(); c.moveTo(0, -s * 1.1); c.lineTo(s * 0.12, -s * 0.5); c.lineTo(-s * 0.12, -s * 0.5); c.closePath(); }; sh(); paint(); }
    else if (kind === 'flame') { c.beginPath(); c.moveTo(0, -s); c.bezierCurveTo(s * 0.2, -s * 0.5, s * 0.75, -s * 0.2, s * 0.6, s * 0.35); c.bezierCurveTo(s * 0.5, s * 0.85, -s * 0.5, s * 0.85, -s * 0.6, s * 0.3); c.bezierCurveTo(-s * 0.7, -s * 0.1, -s * 0.25, -s * 0.2, 0, -s); c.closePath(); paint(); c.beginPath(); c.moveTo(0, -s * 0.1); c.bezierCurveTo(s * 0.3, s * 0.2, s * 0.3, s * 0.65, 0, s * 0.7); c.bezierCurveTo(-s * 0.3, s * 0.65, -s * 0.3, s * 0.2, 0, -s * 0.1); c.fillStyle = '#fff6c0'; c.fill(); }
    c.restore();
  }

  // ---------- titre en graffiti ----------
  function graffiti(c, text, cx, cy, size, pal, t, t0, seed, sprays) {
    c.save(); c.font = 'italic 900 ' + size + 'px ' + FONT; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    const chars = Array.from(text), ws = chars.map(ch => c.measureText(ch).width + size * 0.04), total = ws.reduce((a, b) => a + b, 0), r = rng(seed);
    let x = cx - total / 2;
    chars.forEach(function (ch, i) {
      const jit = (r() - 0.5) * 0.12, dy = (r() - 0.5) * size * 0.08, dripMax = r() < 0.4 ? size * (0.25 + r() * 0.5) : 0;
      const ta = t0 + i * 0.07, k = Math.min(1, Math.max(0, (t - ta) / 0.32));
      if (ch !== ' ' && k > 0) {
        const sc = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.45 - (1 - k) * 0.7 : 1;
        if (sprays && !sprays['c' + seed + i]) { sprays['c' + seed + i] = 1; for (let q = 0; q < 8; q++) sprays.list.push({ x: x + ws[i] / 2, y: cy - size * 0.3, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.7) * 200, life: 0.55, col: Math.random() < 0.5 ? pal.a : pal.b }); }
        c.save(); c.translate(x + ws[i] / 2, cy + dy); c.rotate(jit); c.scale(sc, sc); c.transform(1, 0, -0.1, 1, 0, 0); c.globalAlpha = Math.min(1, k * 1.6);
        c.lineJoin = 'round'; c.lineCap = 'round';
        c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(ch, -ws[i] / 2 + size * 0.07, size * 0.09);
        c.lineWidth = size * 0.24; c.strokeStyle = '#0a0a14'; c.strokeText(ch, -ws[i] / 2, 0);
        c.lineWidth = size * 0.13; c.strokeStyle = pal.edge; c.strokeText(ch, -ws[i] / 2, 0);
        const g = c.createLinearGradient(0, -size * 0.8, 0, 0); g.addColorStop(0, pal.a); g.addColorStop(1, pal.b); c.fillStyle = g; c.fillText(ch, -ws[i] / 2, 0);
        c.lineWidth = Math.max(1.5, size * 0.025); c.strokeStyle = 'rgba(255,255,255,.55)'; c.strokeText(ch, -ws[i] / 2 - size * 0.015, -size * 0.02);
        if (dripMax) { const len = Math.min(dripMax, Math.max(0, (t - ta - 0.4) * size * 0.5)); if (len > 1) { const dx = (r() - 0.5) * ws[i] * 0.3; c.strokeStyle = pal.b; c.lineWidth = size * 0.07; c.beginPath(); c.moveTo(dx, size * 0.04); c.lineTo(dx, size * 0.04 + len); c.stroke(); c.fillStyle = pal.b; c.beginPath(); c.arc(dx, size * 0.06 + len, size * 0.055, 0, TAU); c.fill(); } }
        c.restore();
      }
      x += ws[i];
    });
    c.restore(); return total;
  }
  function splatter(c, cx, cy, spread, pal, t, t0, seed) {
    const r = rng(seed), k = Math.min(1, Math.max(0, (t - t0) / 0.7)); c.save();
    for (let i = 0; i < 46; i++) { const a = r() * TAU, d = (0.25 + r() * 0.75) * spread, rad = 1 + r() * 4.5, col = r() < 0.5 ? pal.b : pal.a; if (i / 46 > k) continue; c.globalAlpha = 0.55; c.fillStyle = col; c.beginPath(); c.arc(cx + Math.cos(a) * d * 1.8, cy + Math.sin(a) * d * 0.55, rad, 0, TAU); c.fill(); }
    c.restore();
  }

  // ---------- lecture ----------
  let S = null;
  U.cinePlay = function (o) {
    const lv = LV[o.level]; if (!lv) { if (o.then) o.then(); return; }
    S = { lv: lv, kind: o.kind, then: o.then, t: 0, last: null, theme: null, sprays: { list: [] }, level: o.level, done: false };
    S.lines = o.kind === 'outro' ? lv.outro : lv.intro;
    S.tTitle = 2.0; S.tLines = 4.6; S.dur = S.tLines + 3.4 * S.lines.length + 1.6;
    S.scene = (o.kind === 'outro' && lv.outroScene === 'ice') ? 'ice_return' : (o.kind === 'outro' && lv.outroScene === 'fireend') ? 'fire_end' : lv.key;
    const d = WB.roadSave(); d.cine = d.cine || {}; d.cine[o.level + '.' + o.kind] = 1; if (U.commit) U.commit();
    U.go('roadcine'); setMusic(true);
  };
  function setMusic(force) {
    if (!S) return; const th = (S.t < S.tTitle || S.t >= S.tLines + 0.4) ? 'amb_' + S.lv.key : 'act_' + S.lv.key;
    if (S.kind === 'outro') { const th2 = S.t < S.tLines ? 'act_' + S.lv.key : 'amb_' + S.lv.key; if (force || S.theme !== th2) { S.theme = th2; WB.snd.music(th2); } return; }
    if (force || S.theme !== th) { S.theme = th; WB.snd.music(th); }
  }
  function finish() { if (!S || S.done) return; S.done = true; const f = S.then; S = null; WB.snd.music('menu'); if (f) f(); else U.go('roadlvl'); }
  function tap(x, y) {
    if (!S) return; const W = U.VW, H = U.VH;
    if (x > W - 150 && y > H - 62) { finish(); return; }
    if (S.t < S.dur - 1.6) { const nxt = S.t < S.tTitle ? S.tTitle : S.t < S.tLines ? S.tLines : S.tLines + 3.4 * Math.min(S.lines.length, Math.floor((S.t - S.tLines) / 3.4) + 1); S.t = Math.min(S.dur - 1.6, nxt); }
    else finish();
  }
  const prevPtr = U.screenPointer;
  U.screenPointer = function (kind, x, y, e) { if (U.screen === 'roadcine') { if (kind === 'down') tap(x, y); return true; } return prevPtr ? prevPtr(kind, x, y, e) : false; };
  window.addEventListener('keydown', function (e) { if (U.screen === 'roadcine' && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { if (e.key === 'Escape') finish(); else tap(0, 0); e.preventDefault(); } });

  sc.roadcine = function (time, dtIn) {
    const c = U.ctx, W = U.VW, H = U.VH; if (!S) { U.go('roadlvl'); return; }
    const now = performance.now(); const dt = S.last == null ? 0 : Math.min(0.1, (now - S.last) / 1000); S.last = now; S.t += dt; setMusic(false);
    const t = S.t, lv = S.lv, pal = lv.pal;
    c.save(); (BG[S.scene] || BG.storm)(c, W, H, t);
    // éclat de l'impact du titre
    if (t > S.tTitle && t < S.tTitle + 0.35) { c.fillStyle = 'rgba(255,255,255,' + 0.35 * (1 - (t - S.tTitle) / 0.35) + ')'; c.fillRect(0, 0, W, H); }
    // bandes de cinéma
    const bar = Math.min(1, t / 0.8) * 44; c.fillStyle = '#000'; c.fillRect(0, 0, W, bar); c.fillRect(0, H - bar, W, bar);
    // "NIVEAU n" en tag, puis titre en deux lignes max
    const k1 = Math.min(1, Math.max(0, (t - 1.0) / 0.6));
    if (k1 > 0) { c.save(); c.globalAlpha = k1; c.translate(W / 2, H * 0.2); c.rotate(-0.04); c.font = 'italic 900 30px ' + FONT; c.textAlign = 'center'; c.lineJoin = 'round'; const tag = (S.kind === 'outro' ? 'NIVEAU ' + S.level + ' TERMINÉ' : 'NIVEAU ' + S.level); c.lineWidth = 9; c.strokeStyle = '#0a0a14'; c.strokeText(tag, 0, 0); c.fillStyle = pal.glow; c.fillText(tag, 0, 0); c.strokeStyle = pal.b; c.lineWidth = 4; const w = c.measureText(tag).width / 2 + 12; c.beginPath(); c.moveTo(-w, 18); c.quadraticCurveTo(0, 28 + Math.sin(t * 3) * 2, w, 14); c.stroke(); c.restore(); }
    const words = lv.title.split(' '); let l1 = lv.title, l2 = '';
    if (lv.title.length > 14) { let best = 1e9; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), d = Math.abs(a.length - b.length); if (d < best) { best = d; l1 = a; l2 = b; } } }
    c.font = 'italic 900 100px ' + FONT; const widest = Math.max(c.measureText(l1).width, l2 ? c.measureText(l2).width : 0) * 1.06, size = Math.max(36, Math.min(96, 100 * (W - 340) / widest));
    const baseY = l2 ? H * 0.46 : H * 0.5;
    splatter(c, W / 2, baseY - size * 0.3, size * 3.4, pal, t, S.tTitle + 0.3, 5 + S.level);
    graffiti(c, l1, W / 2, baseY, size, pal, t, S.tTitle, 11 + S.level, S.sprays);
    if (l2) graffiti(c, l2, W / 2, baseY + size * 1.02, size, pal, t, S.tTitle + 0.07 * l1.length, 31 + S.level, S.sprays);
    // emblèmes
    const ke = Math.min(1, Math.max(0, (t - S.tTitle - 0.2) / 0.6));
    if (ke > 0) { const es = size * 0.95 * ke, ex = Math.min(W / 2 - 150, 120) ; emblem(c, lv.emblem, 80 + 0 * ex, baseY + (l2 ? size * 0.4 : -size * 0.2), es, pal, t, false); emblem(c, lv.emblem, W - 80, baseY + (l2 ? size * 0.4 : -size * 0.2), es, pal, t, true); }
    // particules de spray
    const L = S.sprays.list; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.life -= dt; if (p.life <= 0) { L.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; c.globalAlpha = Math.max(0, p.life * 1.8); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 2.2, 0, TAU); c.fill(); } c.globalAlpha = 1;
    // nom du royaume
    const kr = Math.min(1, Math.max(0, (t - S.tTitle - 1.0) / 0.8)); if (kr > 0) { c.globalAlpha = kr; U.text(lv.realm.toUpperCase(), W / 2, H - 58 - (S.lines.length ? 0 : 0), 14, pal.glow, 'center', 4); c.globalAlpha = 1; }
    // récit, ligne par ligne
    const cur = Math.min(S.lines.length - 1, Math.floor((t - S.tLines) / 3.4));
    if (t >= S.tLines && cur >= 0) {
      const lt = (t - S.tLines) - cur * 3.4, a = Math.min(1, lt / 0.5) * (cur === S.lines.length - 1 ? 1 : Math.min(1, (3.4 - lt) / 0.5));
      const txt = S.lines[cur], shown = txt.slice(0, Math.max(1, Math.floor(lt * 38)));
      c.save(); c.globalAlpha = Math.max(0, a); c.fillStyle = 'rgba(0,0,0,.55)'; U.rr(c, 40, H - 168, W - 80, 78, 10); c.fill(); c.restore();
      c.globalAlpha = Math.max(0, a); const sz = U.fit(txt, 18, W - 120, 11); const full = U.wrap(txt, sz, W - 120), n = shown.length; let used = 0;
      full.forEach(function (ln, i) { const part = ln.slice(0, Math.max(0, n - used)); used += ln.length + 1; if (part) U.text(part, W / 2, H - 150 + i * 24, sz > 17 ? 17 : sz, '#fff', 'center', 4); });
      c.globalAlpha = 1;
    }
    // fondu d'entrée et de sortie
    const fa = Math.max(1 - t / 0.9, (t - (S.dur - 0.9)) / 0.9); if (fa > 0) { c.fillStyle = 'rgba(0,0,0,' + Math.min(1, fa) + ')'; c.fillRect(0, 0, W, H); }
    U.text('Passer  ›', W - 76, H - 22, 13, '#cfd8ff', 'center', 3);
    c.restore();
    if (S && t >= S.dur) finish();
  };

  // ---------- branchements ----------
  const origStart = U.roadActStart;
  U.roadActStart = function (lvl, act, party) {
    const L = WB.ROAD_LEVELS[lvl - 1], d = WB.roadSave(); d.cine = d.cine || {};
    if (L && L.acts && act === L.acts[0].id && !d.cine[lvl + '.intro'] && WB.roadLevelOpen(lvl) && WB.roadActOpen(lvl, act)) { U.cinePlay({ kind: 'intro', level: lvl, then: function () { origStart(lvl, act, party); } }); return; }
    return origStart(lvl, act, party);
  };
  // appelé par l'écran de résultats : joue la cinématique de fin la première fois qu'on termine le dernier acte d'un niveau
  U.afterWin = function (then) {
    const lvl = U.roadLevel || 1, L = WB.ROAD_LEVELS[lvl - 1], d = WB.roadSave(), cfg = U.roadCfg || {}; d.cine = d.cine || {};
    const last = L && (L.last || (L.acts && L.acts[L.acts.length - 1].id));
    if (L && cfg.act === last && WB.roadLevelDone(lvl) && !d.cine[lvl + '.outro']) { U.cinePlay({ kind: 'outro', level: lvl, then: then }); return; }
    then();
  };
})(window.WB);
