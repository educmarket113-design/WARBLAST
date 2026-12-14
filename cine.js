'use strict';
// Capacités animées en plusieurs temps : Glace (flocon puis pointes de cristal qui éclatent), Feu (charge, lancement, pilier de flammes à l'impact),
// Électricité (cercle de charge, foudre dentelée, impact avec éclats). Tout est calculé en fonction du temps : aucun état à mettre à jour.
// Le gameplay (dégâts, portées, délais) n'est pas modifié : ces effets se superposent aux capacités existantes.
(function (WB) {
  const PI2 = Math.PI * 2, SQ = 0.58;   // SQ : écrasement vertical des motifs posés au sol (vue de dessus inclinée)
  const hs = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const cl = (v, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 1 : b, v));
  const ease = u => 1 - Math.pow(1 - cl(u), 3);
  const back = u => { u = cl(u); const c1 = 2.2; return 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };   // dépasse puis se pose
  const seg = (t, a, b) => cl((t - a) / (b - a));   // progression d'une phase entre a et b
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + cl(a) + ')'; };
  function glow(c, x, y, r, col, a) { if (r < 0.6 || a <= 0.01) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); }
  const add = c => { c.save(); c.globalCompositeOperation = 'lighter'; };
  function ell(c, x, y, rx, ry, rot, a0, a1) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, a0 || 0, a1 == null ? PI2 : a1); }

  // ---------------- GLACE ----------------
  function snowflake(c, x, y, R, rot, a) {   // flocon à 6 branches avec ramifications, posé au sol
    c.save(); c.translate(x, y); c.scale(1, SQ); c.rotate(rot); c.lineCap = 'round';
    for (const [w, col, al] of [[7, '#17b6ff', 0.35], [3, '#bff4ff', 0.9], [1.3, '#ffffff', 1]]) {
      c.strokeStyle = rgba(col, al * a); c.lineWidth = w;
      for (let i = 0; i < 6; i++) {
        c.save(); c.rotate(i * PI2 / 6); c.beginPath(); c.moveTo(R * 0.2, 0); c.lineTo(R, 0);
        for (const [p, l] of [[0.45, 0.3], [0.7, 0.22]]) { c.moveTo(R * p, 0); c.lineTo(R * (p + 0.14), R * l); c.moveTo(R * p, 0); c.lineTo(R * (p + 0.14), -R * l); }
        c.stroke(); c.restore();
      }
    }
    c.strokeStyle = rgba('#e8fbff', 0.8 * a); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 6; i++) { const q = i * PI2 / 6; i ? c.lineTo(Math.cos(q) * R * 0.28, Math.sin(q) * R * 0.28) : c.moveTo(Math.cos(q) * R * 0.28, Math.sin(q) * R * 0.28); } c.closePath(); c.stroke();
    c.restore();
  }
  function crystal(c, x, y, h, w, lean, a, k) {   // pointe de cristal à deux facettes, base au sol en (x,y)
    const tx = x + lean * h, ty = y - h;
    add(c); glow(c, x, y - h * 0.35, h * 0.55 + 8, '#1fb6ff', 0.32 * a); c.restore();   // halo bleu autour du cristal
    c.fillStyle = rgba('#27b8ff', 0.7 * a); c.beginPath(); c.moveTo(x - w, y); c.lineTo(tx, ty); c.lineTo(x + w * 0.15, y + w * 0.25); c.closePath(); c.fill();
    c.fillStyle = rgba(k ? '#e8fdff' : '#8fe8ff', 0.75 * a); c.beginPath(); c.moveTo(x + w * 0.15, y + w * 0.25); c.lineTo(tx, ty); c.lineTo(x + w, y); c.closePath(); c.fill();
    c.strokeStyle = rgba('#ffffff', 0.9 * a); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - w, y); c.lineTo(tx, ty); c.lineTo(x + w, y); c.moveTo(tx, ty); c.lineTo(x + w * 0.15, y + w * 0.25); c.stroke();
  }
  function iceNova(c, e) {
    const t = e.t, R = e.r || 160, N = 16, s0 = e._s = e._s != null ? e._s : Math.random() * 100;
    // 1. charge : le flocon se forme sous le lanceur et tourne
    const f1 = back(seg(t, 0, 0.32)), fade = 1 - seg(t, 0.5, 0.85);
    add(c);
    if (fade > 0) { glow(c, e.x, e.y, R * 0.5 * f1, '#17d8ff', 0.28 * fade); snowflake(c, e.x, e.y, R * 0.62 * f1, t * 0.9, fade); }
    for (let i = 0; i < 10; i++) { const ph = seg(t, 0.02, 0.32), ang = i * 0.63 + s0, d = R * (1 - ph) * (0.5 + 0.5 * hs(i + s0)); if (ph < 1) glow(c, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d * SQ, 5, '#eaffff', 0.8 * ph); }   // lumière qui converge
    // 2. onde de choc givrée
    const w = seg(t, 0.3, 0.75);
    if (w > 0 && w < 1) { c.strokeStyle = rgba('#d8fbff', 0.85 * (1 - w)); c.lineWidth = 6 * (1 - w) + 1; ell(c, e.x, e.y, R * ease(w), R * ease(w) * SQ); c.stroke(); glow(c, e.x, e.y, R * ease(w), '#7fe6ff', 0.12 * (1 - w)); }
    c.restore();
    if (e.spikes === false) return;
    // 3. pointes de cristal en couronne : jaillissent en vague, tiennent, puis se brisent
    const L = [];
    for (let i = 0; i < N + 8; i++) {
      const inner = i >= N, a = (inner ? (i - N) / 8 : i / N) * PI2 + hs(i + s0) * 0.3, d = R * (inner ? 0.42 + 0.1 * hs(i) : 0.72 + 0.26 * hs(i + 9));
      L.push({ i: i, x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d * SQ, a: a, inner: inner });
    }
    L.sort((p, q) => p.y - q.y);
    for (const p of L) {
      const dl = 0.3 + (p.a / PI2) * 0.22 + 0.04 * hs(p.i), up = back(seg(t, dl, dl + 0.2)), brk = seg(t, 1.0 + 0.1 * hs(p.i + 3), 1.35 + 0.1 * hs(p.i));
      const H = (p.inner ? 44 : 62 + 40 * hs(p.i + 5)) * up * (1 - brk * 0.9), Wd = (p.inner ? 8 : 11) * (0.5 + 0.5 * up);
      if (H > 1 && brk < 1) { crystal(c, p.x, p.y, H, Wd, (hs(p.i + 2) - 0.5) * 0.3, 1 - brk * 0.6, p.i & 1); if (up < 1) { add(c); glow(c, p.x, p.y, 20 * (1 - up) + 6, '#eaffff', 0.5 * (1 - up)); c.restore(); } }
      if (brk > 0) {   // éclats de verre : projetés puis retombent
        const tau = brk * 0.55; c.save(); c.globalAlpha = 1 - brk;
        for (let k = 0; k < 3; k++) { const ang = hs(p.i * 3 + k) * PI2, v = 90 + 120 * hs(p.i + k * 7), sx = p.x + Math.cos(ang) * v * tau, sy = p.y - 40 - Math.abs(Math.sin(ang)) * 150 * tau + 520 * tau * tau * 0.5;
          c.save(); c.translate(sx, sy); c.rotate(brk * 6 + k); c.fillStyle = rgba('#d8fbff', 0.9); c.beginPath(); c.moveTo(0, -5); c.lineTo(3, 3); c.lineTo(-3, 2); c.closePath(); c.fill(); c.restore(); }
        c.restore();
      }
    }
    // 4. brume froide qui monte et neige qui retombe
    const m = seg(t, 0.9, e.life);
    if (m > 0) { add(c); for (let i = 0; i < 9; i++) { const a = hs(i + s0) * PI2, d = R * 0.85 * Math.sqrt(hs(i + 4)); glow(c, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * SQ - 30 * m - 12 * hs(i), 26 + 14 * hs(i + 2), '#cfefff', 0.22 * Math.sin(m * Math.PI)); } c.restore(); }
  }

  // ---------------- FEU ----------------
  function fireCast(c, e) {   // charge puis lancement : la boule se gonfle, aspire des braises, puis jaillit en gerbe vers l'avant
    const t = e.t, dx = e.dx || 1, dy = e.dy || 0, ox = e.x + dx * 26, oy = e.y + dy * 26 - 4;
    add(c);
    const ch = seg(t, 0, 0.16), rel = seg(t, 0.14, e.life);
    if (rel < 1) {
      const r = (6 + 15 * back(ch)) * (1 - rel * 0.6);
      glow(c, ox, oy, r * 2.6, '#ff3a00', 0.5 * (1 - rel)); glow(c, ox, oy, r * 1.5, '#ff9a00', 0.8 * (1 - rel)); glow(c, ox, oy, r * 0.8, '#fff3b0', 1 - rel * 0.7);
      for (let i = 0; i < 9; i++) { const ph = cl(ch * 1.2 - 0.05 * i), ang = i * 0.7 + e.t * 4, d = 46 * (1 - ph); if (ph < 1 && ph > 0) glow(c, ox + Math.cos(ang) * d, oy + Math.sin(ang) * d * 0.8, 3.5, '#ffd24a', 0.9 * ph); }   // braises aspirées
    }
    if (rel > 0) {   // gerbe de flammes éjectée vers l'avant
      for (let i = 0; i < 7; i++) { const q = i / 7, d = 14 + rel * (50 + 70 * q), sp = (hs(i + e.x) - 0.5) * 0.7 * q; const px = ox + (dx * Math.cos(sp) - dy * Math.sin(sp)) * d, py = oy + (dy * Math.cos(sp) + dx * Math.sin(sp)) * d; glow(c, px, py, 16 * (1 - rel) * (1 - q * 0.4), q < 0.4 ? '#ffe14a' : '#ff5a00', 0.7 * (1 - rel)); }
      c.strokeStyle = rgba('#fff0a0', 0.8 * (1 - rel)); c.lineWidth = 3; ell(c, ox, oy, 12 + 38 * ease(rel), (12 + 38 * ease(rel)) * 0.8); c.stroke();
    }
    c.restore();
  }
  function fireHit(c, e) {   // éclair blanc, onde, pilier de flammes qui monte puis se tord et s'éteint en fumée
    const t = e.t, s0 = e._s = e._s != null ? e._s : Math.random() * 50, x = e.x, y = e.y;
    add(c);
    const fl = 1 - seg(t, 0, 0.16); glow(c, x, y, 70 * (1 - fl * 0.4), '#fff3b0', 0.9 * fl);
    const w = seg(t, 0.02, 0.5); if (w < 1) { c.strokeStyle = rgba('#ffb23a', 0.8 * (1 - w)); c.lineWidth = 5 * (1 - w) + 1; ell(c, x, y + 4, 12 + 58 * ease(w), (12 + 58 * ease(w)) * SQ); c.stroke(); }
    glow(c, x, y + 4, 52, '#ff3a00', 0.35 * (1 - seg(t, 0.5, 1.1)));   // sol brûlé qui luit
    const up = ease(seg(t, 0.05, 0.38)), down = seg(t, 0.55, 1.05), H = 105 * up * (1 - down * 0.85);
    if (H > 3) {
      for (let i = 0; i < 11; i++) {
        const q = i / 10, sway = Math.sin(t * 14 + i * 0.9 + s0) * 9 * q * (1 + down), px = x + sway, py = y - q * H, wd = (24 * (1 - q * 0.75) + 4) * (1 - down * 0.5) * (1 + 0.12 * Math.sin(t * 22 + i));
        glow(c, px, py, wd * 1.5, '#ff2a00', 0.55 * (1 - q * 0.4)); glow(c, px, py, wd, q < 0.45 ? '#ff9a00' : '#ff5a00', 0.8); if (q < 0.65) glow(c, px, py + 3, wd * 0.5, '#fff0a0', 0.9 * (1 - q));
      }
    }
    for (let i = 0; i < 12; i++) { const ph = seg(t, 0.04 + 0.03 * i, 0.9 + 0.05 * i); if (ph > 0 && ph < 1) glow(c, x + (hs(i + s0) - 0.5) * 70 + Math.sin(ph * 9 + i) * 7, y - ph * (60 + 80 * hs(i + 3)), 2.8, '#ffd24a', 0.9 * (1 - ph)); }   // étincelles
    c.restore();
    const sm = seg(t, 0.55, e.life);   // fumée
    if (sm > 0) for (let i = 0; i < 5; i++) { const q = cl(sm * 1.2 - i * 0.1); if (q <= 0) continue; c.fillStyle = 'rgba(40,34,40,' + (0.28 * (1 - q)) + ')'; c.beginPath(); c.arc(x + Math.sin(i * 2 + t * 3) * 14, y - 40 - q * 70 - i * 8, 10 + 16 * q, 0, PI2); c.fill(); }
  }

  // ---------------- ÉLECTRICITÉ ----------------
  function boltPath(x, y, s, top, jit) {
    const pts = [[x + (hs(s) - 0.5) * 20, y - top]]; let py = y - top, px = pts[0][0];
    while (py < y - 30) { py += 28 + 26 * hs(s + py); px += (hs(s * 3 + py) - 0.5) * jit; pts.push([px, py]); }
    pts.push([x, y]); return pts;
  }
  function strokePts(c, pts) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
  function boltWarn(c, e) {   // cercle runique qui se grave au sol, énergie qui monte, colonne de lumière qui s'affine
    const t = e.t, R = e.r || 56, u = cl(t / e.life), g = ease(seg(u, 0, 0.55));
    add(c);
    glow(c, e.x, e.y, R * 1.3, '#ffe94a', 0.22 * u);
    c.strokeStyle = rgba('#fff7a0', 0.5 + 0.5 * u); c.lineWidth = 2.5; ell(c, e.x, e.y, R * g, R * g * SQ); c.stroke();
    c.strokeStyle = rgba('#4aa8ff', 0.8); c.lineWidth = 1.5; ell(c, e.x, e.y, R * g * 0.62, R * g * 0.62 * SQ); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI2 + t * 4, k = i & 1 ? 0.62 : 1; c.strokeStyle = rgba('#ffffff', 0.9 * g); c.lineWidth = 2; c.beginPath(); c.moveTo(e.x + Math.cos(a) * R * g * 0.82, e.y + Math.sin(a) * R * g * 0.82 * SQ); c.lineTo(e.x + Math.cos(a) * R * g * k * 1.08, e.y + Math.sin(a) * R * g * k * 1.08 * SQ); c.stroke(); }
    c.save(); c.translate(e.x, e.y); c.scale(1, SQ); c.rotate(-t * 2.4); c.strokeStyle = rgba('#ffe94a', 0.85 * g); c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i / 3 * PI2, r = R * 0.5 * g; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.stroke(); c.restore();
    for (let i = 0; i < 8; i++) { const ph = (t * 1.6 + hs(i)) % 1, a = hs(i + 4) * PI2, d = R * 0.9 * Math.sqrt(hs(i + 8)); c.strokeStyle = rgba('#fff7a0', 0.8 * (1 - ph)); c.lineWidth = 2; c.beginPath(); c.moveTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * SQ); c.lineTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * SQ - 14 - 30 * ph); c.stroke(); }
    const lw = u * u * 9; if (lw > 0.5) { c.strokeStyle = rgba('#ffffff', 0.35 * u); c.lineWidth = lw; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x, e.y - 320); c.stroke(); }
    c.restore();
  }
  function boltStrike(c, e) {
    const t = e.t, x = e.x, y = e.y, s0 = e._s = e._s != null ? e._s : Math.random() * 90, fk = Math.floor(t * 28);
    add(c);
    const fl = 1 - seg(t, 0, 0.12); glow(c, x, y, 110 * (0.6 + fl * 0.5), '#ffffff', 0.85 * fl); glow(c, x, y, 150, '#4aa8ff', 0.3 * (1 - seg(t, 0, 0.5)));
    const bw = 1 - seg(t, 0.08, 0.4);   // la foudre s'affine puis disparaît, en tremblant
    if (bw > 0) {
      const main = boltPath(x, y, s0 + fk, 460, 46);
      for (const [wd, col, al] of [[22 * bw + 3, '#2f6bff', 0.25], [11 * bw + 2, '#7fd0ff', 0.6], [4.5 * bw + 1, '#ffffff', 1]]) { c.strokeStyle = rgba(col, al); c.lineWidth = wd; c.lineJoin = 'round'; strokePts(c, main); }
      for (let b = 0; b < 3; b++) { const k = 3 + b * 2, o = main[Math.min(main.length - 2, k)], dir = b & 1 ? 1 : -1; const br = [o]; let bx = o[0], by = o[1]; for (let j = 0; j < 4; j++) { bx += dir * (14 + 14 * hs(s0 + fk + b * 9 + j)); by += 18 + 14 * hs(b + j + fk); br.push([bx, by]); } c.strokeStyle = rgba('#bfe8ff', 0.8 * bw); c.lineWidth = 2; strokePts(c, br); }
    }
    const w = seg(t, 0.02, 0.55); if (w < 1) { c.strokeStyle = rgba('#d8f4ff', 0.9 * (1 - w)); c.lineWidth = 5 * (1 - w) + 1; ell(c, x, y, 14 + 90 * ease(w), (14 + 90 * ease(w)) * SQ); c.stroke(); }
    const ck = 1 - seg(t, 0.1, 0.9);   // fissures lumineuses au sol
    if (ck > 0) for (let i = 0; i < 7; i++) { const a = i / 7 * PI2 + hs(i + s0) * 0.5, L = (30 + 40 * hs(i + 3)) * ease(seg(t, 0.02, 0.2)); c.strokeStyle = rgba(i & 1 ? '#7fd0ff' : '#ffffff', 0.85 * ck); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L * 0.5 + (hs(i) - 0.5) * 8, y + Math.sin(a) * L * 0.5 * SQ); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * SQ); c.stroke(); }
    for (let i = 0; i < 16; i++) { const a = hs(i + s0) * PI2, v = 120 + 200 * hs(i + 5), tau = t * 0.9, d = v * tau, a1 = 1 - seg(t, 0.15, 0.7); if (a1 > 0) { c.strokeStyle = rgba(i & 1 ? '#ffffff' : '#7fd0ff', a1); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d * SQ - 26 * tau * 4 + 300 * tau * tau); c.lineTo(x + Math.cos(a) * (d + 10), y + Math.sin(a) * (d + 10) * SQ - 26 * tau * 4 + 300 * tau * tau); c.stroke(); } }
    // arcs résiduels qui rampent au sol
    const af = seg(t, 0.18, 0.8); if (af > 0 && af < 1 && (fk & 1)) for (let i = 0; i < 3; i++) { const a = hs(i + fk * 0.3 + s0) * PI2, r0 = 20 + 20 * hs(i + 7); c.strokeStyle = rgba('#bfe8ff', 0.8 * (1 - af)); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * SQ); c.lineTo(x + Math.cos(a + 0.3) * (r0 + 14) + (hs(fk + i) - 0.5) * 12, y + Math.sin(a + 0.3) * (r0 + 14) * SQ - 6); c.lineTo(x + Math.cos(a + 0.5) * (r0 + 26), y + Math.sin(a + 0.5) * (r0 + 26) * SQ); c.stroke(); }
    c.restore();
    // débris hexagonaux projetés puis retombés
    const db = seg(t, 0.03, 0.8); if (db > 0 && db < 1) for (let i = 0; i < 9; i++) { const a = hs(i + s0 + 2) * PI2, v = 70 + 90 * hs(i + 1), tau = db * 0.85, px = x + Math.cos(a) * v * tau, py = y - 150 * tau * (0.6 + hs(i)) + 360 * tau * tau * 0.8 + Math.sin(a) * 12; c.save(); c.translate(px, py); c.rotate(db * 7 + i); c.fillStyle = rgba(i & 1 ? '#8fdcff' : '#e8fbff', 1 - db); c.beginPath(); for (let k = 0; k < 6; k++) { const q = k / 6 * PI2; k ? c.lineTo(Math.cos(q) * 5, Math.sin(q) * 5) : c.moveTo(5, 0); } c.closePath(); c.fill(); c.restore(); }
  }

  WB.cineCrystal = crystal; WB.cineSnowflake = snowflake;
  WB.cineFx = function (c, e) {
    switch (e.type) {
      case 'cn_ice': case 'cn_flake': if (e.type === 'cn_flake') e.spikes = false; iceNova(c, e); return true;
      case 'cn_firecast': fireCast(c, e); return true;
      case 'cn_firehit': fireHit(c, e); return true;
      case 'cn_warn': boltWarn(c, e); return true;
      case 'cn_bolt': boltStrike(c, e); return true;
    }
    return false;
  };
})(window.WB);
