'use strict';
// Flammes de Cendrar, dessinées d'après la référence fournie (style « cel ») : pied éclatant en langues recourbées,
// colonne torsadée, volutes de fumée trouées, étincelles et lueur au sol. Flamme blanche : ivoire au cœur, violet au bord.
// Tout est dessiné ici (rien n'est copié d'une image) puis pré-calculé en boucles d'images.
window.WB = window.WB || {};
(function (WB) {
  const TAU = Math.PI * 2;
  const OUT = '#7b72cf', OUT2 = '#d3cdfb', MID = '#ffe6c2', HOT = '#ffffff', SMOKE = '#4a3a7a', SMOKE2 = '#6b59a3';
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

  // contour lissé passant par les points
  function blob(c, pts, col) {
    const n = pts.length; c.beginPath(); c.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    c.closePath(); c.fillStyle = col; c.fill();
  }
  // ruban le long d'une ligne : path(s) -> [x, y], width(s) -> demi-largeur, s de s0 à s1
  function band(c, path, width, s0, s1, n, col, widthR) {
    const A = [], B = [];
    for (let i = 0; i <= n; i++) {
      const s = s0 + (s1 - s0) * i / n, p = path(s), q = path(s + 0.004), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, w = width(s);
      const w2 = widthR ? widthR(s) : w;
      A.push([p[0] - dy / l * w, p[1] + dx / l * w]); B.push([p[0] + dy / l * w2, p[1] - dx / l * w2]);
    }
    blob(c, A.concat(B.reverse()), col);
  }
  // langue recourbée : part de (x, y) dans la direction ang et s'enroule de « curl » vers la pointe
  function tongue(c, x, y, len, wid, ang, curl, col) {
    if (len < 3 || wid < 0.6) return;
    const N = 10, pts = [[x, y]]; let px = x, py = y;
    for (let i = 1; i <= N; i++) { const a = ang + curl * (i / N) * (i / N); px += Math.cos(a) * len / N; py += Math.sin(a) * len / N; pts.push([px, py]); }
    const A = [], B = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N, p = pts[i], q = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
      const w = wid * (s < 0.3 ? 0.55 + 0.45 * Math.sin(s / 0.3 * Math.PI / 2) : Math.pow(1 - (s - 0.3) / 0.7, 1.15));
      A.push([p[0] - dy / l * w, p[1] + dx / l * w]); B.push([p[0] + dy / l * w, p[1] - dx / l * w]);
    }
    blob(c, A.concat(B.reverse()), col);
  }
  function glow(c, x, y, rx, ry, col0, col1) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, col0); g.addColorStop(1, col1);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
  }
  // étincelle allongée
  function spark(c, x, y, len, ang, a, col) {
    if (a <= 0.02) return; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(ang);
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, len, Math.max(0.8, len * 0.3), 0, 0, TAU); c.fill(); c.restore();
  }

  // ---------- la colonne torsadée (tornade). Image 220 x 320, pied en (110, 282) ; deux couches pour placer l'ombre entre elles ----------
  const CW = 220, CH = 320, CN = 24, CB = 282, CS = 1.4;       // CS : finesse des images pré-calculées (la tornade est affichée à cette taille)
  function columnFrame(k) {
    const t = k / CN, ph = t * TAU, back = canvas(CW * CS, CH * CS), front = canvas(CW * CS, CH * CS), b = back.getContext('2d'), f = front.getContext('2d');
    b.scale(CS, CS); f.scale(CS, CS);
    glow(b, 110, CB, 104, 30, 'rgba(255,238,214,.62)', 'rgba(140,120,230,0)');
    glow(b, 110, CB - 90, 92, 130, 'rgba(120,104,210,.30)', 'rgba(60,40,120,0)');

    // 1. volutes de fumée : larges rubans ondulés, percés de trous qui montent
    const smoke = canvas(CW * CS, CH * CS), s = smoke.getContext('2d'); s.scale(CS, CS);
    const plume = (off, amp, wid, col, y0, y1) => band(s, u => [110 + Math.sin(u * 7.2 - ph + off) * amp * (0.35 + u) + Math.sin(u * 15 - ph * 2 + off * 2) * 6 * u, CB - y0 - (y1 - y0) * u],
      u => wid * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) * (1 + 0.18 * Math.sin(u * 18 - ph * 2 + off)), 0, 1, 30, col);
    plume(0, 26, 34, SMOKE, 92, 262); plume(2.3, 34, 22, SMOKE2, 80, 250); plume(4.2, 30, 20, SMOKE, 110, 272);
    s.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 16; i++) {
      const u = (i / 16 + t) % 1, x = 110 + Math.sin(u * 7.2 - ph + i) * 22 * (0.4 + u) + (rnd(i, 1) - 0.5) * 46, y = CB - 110 - u * 165;
      tongue(s, x, y + 8, 16 + 26 * rnd(i, 2) * (0.5 + u), 3 + 5 * rnd(i, 3), -Math.PI / 2 + (rnd(i, 4) - 0.5) * 2.4, (rnd(i, 5) > 0.5 ? 1 : -1) * 2.6, '#000');
    }
    for (let i = 0; i < 6; i++) {
      const u = (i / 6 + t) % 1, y = CB - 118 - u * 150, half = 20 + 30 * u, x = 110 + Math.sin(u * 7.2 - ph) * 22 * (0.4 + u), thick = 6 * Math.sin(Math.PI * u);
      band(s, v => [x - half + 2 * half * v, y + Math.sin(v * 9 + i * 2 + ph) * 8 - Math.sin(v * Math.PI) * 6], v => thick * Math.sin(Math.PI * v), 0, 1, 16, '#000');
    }
    const fade = s.createLinearGradient(0, CB - 290, 0, CB - 170); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)'); s.fillStyle = fade; s.fillRect(0, 0, CW, CH);
    s.globalCompositeOperation = 'source-over';
    // volutes détachées qui s'enroulent au sommet et sur les côtés
    for (let i = 0; i < 8; i++) {
      const u = (i / 8 + t) % 1, side = i % 2 ? 1 : -1, x = 110 + side * (34 + 26 * rnd(i, 6)) * (0.6 + u * 0.6), y = CB - 100 - u * 170;
      s.globalAlpha = Math.sin(Math.PI * u) * 0.95; tongue(s, x, y, 26 + 16 * rnd(i, 7), 6 * (1 - u * 0.5), -Math.PI / 2 + side * 0.7, side * 3.2, i % 3 ? SMOKE2 : OUT);
    }
    s.globalAlpha = 1; b.drawImage(smoke, 0, 0, CW, CH);

    // 2. le corps : deux masses de feu enroulées, souples et épaisses ; tout ce qui est clair à l'intérieur est fait de
    //    langues qui montent le long de la torsade (jamais de traits continus), et des mèches s'arrachent des bords
    const Hh = 188;
    for (let j = 0; j < 2; j++) {
      const a = u => u * 7.4 - ph + j * Math.PI, R = u => 28 - 15 * u + 10 * Math.sin(u * Math.PI);
      const path = u => [110 + Math.sin(a(u)) * R(u), CB - 8 - u * Hh + Math.cos(a(u)) * 6];
      const wid = u => (32 - 31.5 * u) * Math.min(1, 0.6 + u * 4) * (1 + 0.2 * Math.sin(u * 19 - ph * 2 + j * 3) + 0.1 * Math.sin(u * 37 - ph * 3));
      let u0 = 0, fr = Math.cos(a(0)) > 0;
      for (let i = 1; i <= 80; i++) {
        const u = i / 80, now = Math.cos(a(u)) > 0;
        if (now !== fr || i === 80) {
          const c = fr ? f : b, n = Math.max(6, Math.round((u - u0) * 60)), s0 = Math.max(0, u0 - 0.025), s1 = Math.min(1, u + 0.025);
          band(c, path, wid, s0, s1, n, fr ? OUT : '#453a8e');
          band(c, path, v => wid(v) * 0.62, u0, s1, n, fr ? OUT2 : OUT);
          if (fr) band(c, path, v => wid(v) * 0.34 * (1 - v), u0, u, n, MID);
          u0 = u; fr = now;
        }
      }
      // langues : u monte avec le temps ; la pointe suit la torsade et se recourbe
      const lick = (count, shift, fn) => { for (let i = 0; i < count; i++) { const u = (i / count + t * (2 / count) * 2 + shift) % 1; const v = u * 0.88, p = path(v), q = path(v + 0.05); fn(i, u, v, p, Math.atan2(q[1] - p[1], q[0] - p[0]), Math.cos(a(v)) > 0 ? f : b); } };
      // bords : mèches violettes recourbées
      lick(12, j * 0.04, (i, u, v, p, dir, c) => {
        const side = i % 2 ? 1 : -1, len = (24 + 22 * rnd((i % 4) + j * 9, 8)) * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.04)), k2 = 1 - v * 0.55, w = wid(v);
        const x = p[0] + side * w * 0.62, ang = -Math.PI / 2 + side * 0.62, curl = side * (1.8 + rnd(i % 4, 9));
        tongue(c, x, p[1] + 6, len, 9.5 * k2, ang, curl, c === f ? OUT : '#453a8e'); tongue(c, x, p[1] + 6, len * 0.72, 5.6 * k2, ang, curl, c === f ? OUT2 : OUT);
      });
      // intérieur : langues ivoire puis blanches, devant seulement
      lick(16, 0.5 / 16 + j * 0.04, (i, u, v, p, dir, c) => {
        if (c !== f) return; const k2 = (1 - v * 0.75) * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)), side = i % 2 ? 1 : -1;
        const x = p[0] + side * wid(v) * 0.18, ang = dir + side * 0.22, len = (46 + 18 * rnd(i % 4, 12)) * k2;
        tongue(c, x, p[1] + 8, len, 13 * k2, ang, side * 1.5, MID); tongue(c, x + side * 5, p[1] + 4, len * 0.55, 5 * k2, ang - side * 0.7, side * 2.6, MID);
        if (v < 0.72) tongue(c, x, p[1] + 8, len * 0.62, 6.4 * k2, ang, side * 1.3, HOT);
      });
    }

    // 3. le pied : un bouquet de langues recourbées, violet puis ivoire puis blanc
    const burst = (c, col, kl, kw, count, seed) => {
      for (let i = 0; i < count; i++) {
        const u = (t + rnd(i, seed)) % 1, q = i / (count - 1) - 0.5, grow = 0.55 + 0.45 * Math.sin(Math.PI * u), side = q < 0 ? -1 : 1;
        const x = 110 + q * 72 + Math.sin(ph + i) * 3, y = CB - 2 - (0.25 - q * q) * 14 - u * 10;
        tongue(c, x, y, (46 + 46 * rnd(i, seed + 1)) * (1 - Math.abs(q) * 0.7) * grow * kl, (11 + 6 * rnd(i, seed + 2)) * kw, -Math.PI / 2 + q * 1.7 + Math.sin(ph * 2 + i * 1.7) * 0.16, side * (0.6 + 1.9 * Math.abs(q)) + Math.sin(ph + i * 2.3) * 0.7, col);
      }
    };
    blob(f, [[66, CB - 6], [80, CB - 34], [110, CB - 46], [142, CB - 32], [156, CB - 6], [134, CB + 8], [110, CB + 12], [86, CB + 8]], OUT);
    burst(f, OUT, 1.08, 1.15, 13, 11); burst(f, OUT2, 0.9, 0.9, 13, 11);
    blob(f, [[74, CB - 5], [90, CB - 28], [110, CB - 36], [132, CB - 26], [146, CB - 5], [110, CB + 8]], MID);
    burst(f, MID, 0.68, 0.66, 13, 11);
    glow(f, 110, CB - 12, 46, 26, 'rgba(255,255,255,1)', 'rgba(255,246,230,0)');
    burst(f, HOT, 0.4, 0.42, 9, 23);
    // feuilles de feu détachées au ras du pied
    for (let i = 0; i < 10; i++) {
      const u = (i / 10 + t * 1) % 1, side = i % 2 ? 1 : -1, x = 110 + side * (26 + 44 * u), y = CB - 14 - 60 * u * rnd(i, 30) - 8;
      f.globalAlpha = 1 - u; tongue(f, x, y, 14 * (1 - u * 0.5), 4.2 * (1 - u * 0.6), -Math.PI / 2 + side * (0.4 + u), side * 2.4, i % 3 ? MID : OUT2); f.globalAlpha = 1;
    }

    // 4. étincelles qui montent en tournant
    for (let i = 0; i < 34; i++) {
      const u = (rnd(i, 40) + t) % 1, an = u * 7 + i * 2.4, r = 14 + 62 * rnd(i, 41) * (0.4 + u * 0.6), x = 110 + Math.sin(an) * r, y = CB - 24 - u * 235;
      const c = Math.cos(an) > 0 ? f : b;
      glow(c, x, y, 6, 6, 'rgba(255,238,210,' + 0.6 * (1 - u) + ')', 'rgba(255,238,210,0)');
      spark(c, x, y, 2 + 4.5 * rnd(i, 42), -Math.PI / 2 + Math.cos(an) * 0.6, Math.min(1, (1 - u) * 1.6), i % 4 ? HOT : MID);
    }
    return [back, front];
  }

  // ---------- une flamme seule (mur, braises au sol, couronnes). Repère : 120 x 240, base en (60, 205), hauteur 150 ----------
  const FN = 16;
  function flameFrame(variant, k) {
    const cv = canvas(120, 240), c = cv.getContext('2d'), t = k / FN, ph = t * TAU, v = variant * 2.1;
    glow(c, 60, 165, 52, 92, 'rgba(255,236,214,.30)', 'rgba(130,115,220,0)');
    const main = (col, kl, kw) => {
      // corps : une langue montante qui ondule, deux mèches latérales recourbées
      const path = u => [60 + Math.sin(u * 5.6 - ph + v) * 15 * u * u + Math.sin(u * 10 - ph * 2 + v) * 4 * u, 204 - u * 150 * kl];
      const w = u => kw * 25 * (u < 0.2 ? 0.62 + 0.38 * Math.sin(u / 0.2 * Math.PI / 2) : Math.pow(Math.max(0, 1 - (u - 0.2) / 0.8), 1.2)) * (1 + 0.12 * Math.sin(u * 13 - ph * 2 + v));
      band(c, path, w, 0, 1, 22, col);
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1, u = (i / 4 + t + variant * 0.13) % 1, p = path(0.08 + u * 0.42), len = (30 + 26 * rnd(i, variant)) * kl * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1));
        tongue(c, p[0] + side * w(0.08 + u * 0.42) * 0.55, p[1], len, 9 * kw * (1 - u * 0.5), -Math.PI / 2 + side * (0.45 + 0.3 * u), side * (1.9 + Math.sin(ph + i)), col);
      }
    };
    main(OUT, 1.05, 1.08); main(OUT2, 0.94, 0.82); main(MID, 0.74, 0.55); main(HOT, 0.46, 0.3);
    // trous sombres et feuilles arrachées, comme sur la référence
    for (let i = 0; i < 2; i++) {
      const u = (i / 2 + t) % 1, x = 60 + Math.sin(ph + i * 3 + v) * 12 * u, y = 185 - u * 120;
      c.globalCompositeOperation = 'destination-out'; c.globalAlpha = Math.sin(Math.PI * u); tongue(c, x, y, 26, 4.6 * u, -Math.PI / 2 + (i ? 0.5 : -0.5), i ? 2.4 : -2.4, '#000');
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    for (let i = 0; i < 4; i++) {
      const u = (i / 4 + t) % 1, side = i % 2 ? 1 : -1, x = 60 + side * (12 + 20 * u) + Math.sin(ph + i) * 4, y = 140 - u * 115;
      c.globalAlpha = 1 - u; tongue(c, x, y, 18 * (1 - u * 0.6), 4.5 * (1 - u * 0.7), -Math.PI / 2 + side * 0.5, side * 2.6, i % 3 ? MID : OUT2);
      spark(c, x - side * 8, y - 12, 3.2 * (1 - u * 0.5), -Math.PI / 2 + side * 0.3, 1 - u, HOT); c.globalAlpha = 1;
    }
    const back = canvas(120, 240), h = back.getContext('2d'); h.drawImage(cv, 0, 0); h.globalCompositeOperation = 'source-atop'; h.fillStyle = 'rgba(52,40,112,.55)'; h.fillRect(0, 0, 120, 240);
    return [cv, back];
  }

  // calcul étalé : quelques images par appel, pour ne pas figer le jeu
  const flames = [[], [], []], cols = [];
  let fi = 0, ci = 0;
  function bake(n) {
    while (n > 0 && fi < 3 * FN) { flames[(fi / FN) | 0].push(flameFrame((fi / FN) | 0, fi % FN)); fi++; n--; }
    while (n > 0 && ci < CN) { cols.push(columnFrame(ci++)); n -= 2; }
  }
  const idx = (phase, n) => Math.floor((((phase % 1) + 1) % 1) * n);
  WB.cendrarFeu = {
    bake: bake,
    flame(variant, phase, back) { if (fi < 3 * FN) bake(3 * FN - fi); return flames[variant][idx(phase, FN)][back ? 1 : 0]; },
    column(phase) { if (ci < CN) bake(1e9); return cols[idx(phase, CN)]; },
    CW: CW, CH: CH, CB: CB, CS: CS
  };
})(window.WB);
