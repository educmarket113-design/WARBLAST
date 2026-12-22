'use strict';
(function (WB) {
  const U = WB.ui = { screen: 'title', t: 0, save: null, VW: 860, VH: 540, S: 1, W: 0, H: 0, dpr: 1, platformPaused: false, toast: null, playType: 'world', friend: { code: '', fill: true } };
  const PI2 = Math.PI * 2, FONT = '"Trebuchet MS","Segoe UI",Arial,sans-serif';
  let cv, ctx, btns = [], pressed = null, hover = null, mouseX = -1, mouseY = -1;
  const sel = { mode: 'solo', arena: 'nature' }; U.sel = sel;
  U.sel = sel;
  // Les boutons sont recréés à chaque image : on les compare par position, pas par identité d'objet.
  // (Sinon un appui qui dure plus d'une image, donc tout appui réel au doigt, ne déclenche rien.)
  U.sameBtn = function (a, b) { return !!a && !!b && a.id === b.id && Math.abs(a.x - b.x) < 8 && Math.abs(a.y - b.y) < 8; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // ---------- initialisation ----------
  U.applyAudio = function (s) { s = s || U.save; WB.snd.setEnabled(s.sound !== false); WB.snd.setSfxVolume(s.sfxVol == null ? 1 : s.sfxVol); WB.snd.setMusic(s.music !== false, s.musVol == null ? 0.6 : s.musVol); };
  U.init = function (canvas, save) {
    cv = U.cv = canvas; ctx = U.ctx = canvas.getContext('2d'); U.save = save;
    WB.snd.setEnabled(save.sound !== false); U.applyAudio(save);
    U.resize();
    // L'orientation d'un téléphone change parfois sans événement fiable ou avec des valeurs périmées :
    // on écoute tous les signaux possibles et on revérifie à chaque image (voir U.frame).
    window.addEventListener('resize', U.resize);
    window.addEventListener('orientationchange', function () { U.resize(); [100, 300, 700, 1500].forEach(function (d) { setTimeout(U.resize, d); }); });
    window.addEventListener('pageshow', U.resize);
    document.addEventListener('fullscreenchange', function () { U.resize(); setTimeout(U.resize, 300); });
    try { if (window.visualViewport) window.visualViewport.addEventListener('resize', U.resize); } catch (e) {}
    try { if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', function () { [0, 300, 900].forEach(function (d) { setTimeout(U.resize, d); }); }); } catch (e) {}
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} onPointer('down', e); });
    cv.addEventListener('pointermove', function (e) { e.preventDefault(); onPointer('move', e); });
    cv.addEventListener('wheel', function (e) { const AR = U.__arenaRect; if (AR && performance.now() - AR.t < 250) { e.preventDefault(); arenaScroll = Math.max(0, Math.min(AR.max, arenaScroll + (e.deltaY + e.deltaX > 0 ? 1 : -1))); } }, { passive: false });
    cv.addEventListener('pointerup', function (e) { e.preventDefault(); onPointer('up', e); });
    cv.addEventListener('pointercancel', function (e) { onPointer('up', e); });
    cv.addEventListener('lostpointercapture', function (e) { if (U.releasePointer) U.releasePointer(e.pointerId); });
    window.addEventListener('pointerup', function (e) { if (U.releasePointer) U.releasePointer(e.pointerId); });
    window.addEventListener('pointercancel', function (e) { if (U.releasePointer) U.releasePointer(e.pointerId); });
    window.addEventListener('blur', function () { if (U.resetSticks) U.resetSticks(); });
    window.addEventListener('orientationchange', function () { if (U.resetSticks) U.resetSticks(); });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };
  U.resize = function () {
    const de = document.documentElement;
    const iw = (cv && cv.clientWidth) || window.innerWidth || de.clientWidth || 860, ih = (cv && cv.clientHeight) || window.innerHeight || de.clientHeight || 540;
    const w = Math.max(320, iw), h = Math.max(240, ih);
    U.dpr = Math.min(2, window.devicePixelRatio || 1); U.seenW = iw; U.seenH = ih; U.seenR = U.dpr;
    U.W = w; U.H = h; const nw = Math.round(w * U.dpr), nh = Math.round(h * U.dpr); if (cv.width !== nw) cv.width = nw; if (cv.height !== nh) cv.height = nh;   // réaffecter la taille vide le canvas : on ne le fait que si elle change (évite l'écran qui clignote)
    U.S = Math.min(h / 540, w / 860); U.VW = w / U.S; U.VH = h / U.S;
  };
  // ----- saisie du pseudo : vrai champ texte (clavier du téléphone, lettres, chiffres, emojis) -----
  U.editName = function () {
    if (document.getElementById('namebox')) return;
    const ov = document.createElement('div'); ov.id = 'namebox';
    ov.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:50;background:rgba(5,8,22,.88);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font-family:system-ui,sans-serif';
    ov.innerHTML = '<div style="background:#18204a;border:3px solid #6f8cff;border-radius:18px;padding:18px;width:min(92vw,420px);box-sizing:border-box;color:#fff;text-align:center">' +
      '<div style="font-size:20px;font-weight:700;margin-bottom:10px">Ton pseudo</div>' +
      '<input id="nameinput" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Écris ton nom" style="width:100%;box-sizing:border-box;font-size:22px;padding:12px;border-radius:12px;border:2px solid #9db4ff;background:#0d1330;color:#fff;text-align:center;outline:none">' +
      '<div id="namemsg" style="min-height:20px;font-size:14px;color:#ffb0b0;margin:6px 0">16 caractères au maximum. Lettres, chiffres et emojis acceptés.</div>' +
      '<div style="display:flex;gap:10px;justify-content:center"><button id="namecancel" style="flex:1;font-size:18px;padding:12px;border-radius:12px;border:0;background:#4a5378;color:#fff">Annuler</button>' +
      '<button id="namesave" style="flex:1;font-size:18px;font-weight:700;padding:12px;border-radius:12px;border:0;background:#3bbf5a;color:#fff">Enregistrer</button></div></div>';
    document.body.appendChild(ov);
    const inp = ov.querySelector('#nameinput'), msg = ov.querySelector('#namemsg'); inp.value = U.save.name || '';
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    function save() {
      const chars = Array.from(inp.value.replace(/[\u0000-\u001f\u007f]/g, '').trim());
      if (!chars.length) { msg.textContent = 'Écris au moins un caractère.'; return; }
      U.save.name = chars.slice(0, 16).join(''); U.commit(); WB.snd.play('coin'); close(); U.showToast('Nom enregistré : ' + U.save.name, '#9dffb0');
    }
    inp.addEventListener('input', function () { const a = Array.from(inp.value); if (a.length > 16) inp.value = a.slice(0, 16).join(''); msg.textContent = ''; });
    inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') save(); else if (e.key === 'Escape') close(); });
    ov.querySelector('#namesave').addEventListener('click', save); ov.querySelector('#namecancel').addEventListener('click', close);
    setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) {} }, 60);
  };
  U.commit = function () { WB.sdk.save(U.save); };
  U.go = function (s) { U.screen = s; U.t = 0; btns = []; pressed = null; WB.snd.music(s === 'game' ? 'battle' : 'menu'); if (U.resetSticks) U.resetSticks(); };
  U.showToast = function (txt, col) { U.toast = { txt: txt, t: 2.2, col: col || '#fff' }; };

  // ---------- dessin de base ----------
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  U.rr = rr;
  function text(s, x, y, size, col, align, stroke) {
    if (WB.dbg) WB.dbg.t(s, x, y, size, align || 'center');
    ctx.font = 'bold ' + size + 'px ' + FONT; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = stroke; ctx.strokeStyle = 'rgba(10,14,30,.9)'; ctx.strokeText(s, x, y); }
    ctx.fillStyle = col || '#fff'; ctx.fillText(s, x, y);
  }
  U.text = text;
  // largeur du texte à une taille donnée ; réduit la taille pour tenir dans maxW (jamais sous minS)
  function tw(s, size) { ctx.font = 'bold ' + size + 'px ' + FONT; return ctx.measureText(String(s)).width; }
  function fit(s, size, maxW, minS) { const w = tw(s, size); if (w <= maxW) return size; return Math.max(minS || 8, Math.floor(size * maxW / w * 10) / 10); }
  function wrap(s, size, maxW) {
    const out = []; let line = ''; String(s).split(' ').forEach(function (wd) { const t = line ? line + ' ' + wd : wd; if (line && tw(t, size) > maxW) { out.push(line); line = wd; } else line = t; }); if (line) out.push(line); return out;
  }
  // paragraphe dans un cadre : retour à la ligne, et réduction de la taille si les lignes dépassent maxLines
  function para(s, x, y, maxW, size, col, align, stroke, maxLines, lh) {
    let sz = size, lines = wrap(s, sz, maxW); while (lines.length > (maxLines || 99) && sz > 8) { sz -= 0.5; lines = wrap(s, sz, maxW); }
    if (lines.length > (maxLines || 99)) { lines = lines.slice(0, maxLines); lines[lines.length - 1] = lines[lines.length - 1].replace(/\s*\S{0,3}$/, '') + '…'; }
    const step = lh || sz * 1.25; lines.forEach(function (l, i) { text(l, x, y + i * step, sz, col, align, stroke); }); return lines.length;
  }
  U.tw = tw; U.fit = fit; U.wrap = wrap; U.para = para;
  function panel(x, y, w, h, o) {
    if (WB.dbg) WB.dbg.r(x, y, w, h, 'p');
    o = o || {}; ctx.save(); rr(ctx, x, y, w, h, o.r || 14); ctx.fillStyle = o.fill || 'rgba(14,20,44,.82)'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = o.stroke || 'rgba(140,170,255,.35)'; ctx.stroke(); ctx.restore();
  }
  U.panel = panel;
  const STYLES = {
    green: ['#59e07d', '#27a84b', '#165e2b'], blue: ['#6a92ff', '#3358d8', '#1a2f7a'], gold: ['#ffd95a', '#e8a21c', '#8a5a08'],
    red: ['#ff7a7a', '#d43a3a', '#7a1a1a'], gray: ['#7e88a8', '#4c5576', '#262c44'], dark: ['#3a4670', '#252e4e', '#12172c']
  };
  // bouton : enregistre la zone cliquable et dessine
  function button(x, y, w, h, o) {
    if (WB.dbg && !o.hidden) WB.dbg.r(x, y, w, h, 'b');
    const id = btns.length; const b = { x: x, y: y, w: w, h: h, fn: o.fn, id: id, off: !!o.off, snd: o.snd, instant: !!o.instant, tag: o.tag };
    btns.push(b); if (o.hidden) return b;
    const st = STYLES[o.style || 'blue'], isP = U.sameBtn(pressed, b), isH = U.sameBtn(hover, b) && !isP, off = o.off;
    const dy = isP ? 3 : 0;
    ctx.save(); ctx.translate(0, dy);
    rr(ctx, x, y + 5, w, h, h * 0.28 > 16 ? 16 : h * 0.28); ctx.fillStyle = off ? '#1d2238' : st[2]; ctx.fill();
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, off ? '#4a506c' : st[0]); g.addColorStop(1, off ? '#363c58' : st[1]);
    rr(ctx, x, y, w, h, h * 0.28 > 16 ? 16 : h * 0.28); ctx.fillStyle = g; ctx.fill();
    if (isH) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill(); }
    ctx.lineWidth = 2.5; ctx.strokeStyle = o.sel ? '#fff' : 'rgba(0,0,0,.35)'; ctx.stroke();
    if (o.sel) { ctx.lineWidth = 4; ctx.strokeStyle = '#ffd24a'; rr(ctx, x - 3, y - 3, w + 6, h + 6, 18); ctx.stroke(); }
    const cx = x + w / 2, cy = y + h / 2;
    if (o.draw) o.draw(cx, cy, w, h);
    if (o.icon) WB.drawIcon(ctx, o.icon, o.label ? x + h * 0.55 : cx, cy, h * (o.iconScale || 0.6));
    const room = w - 16 - (o.icon ? h * 0.7 : 0);
    if (o.label) text(o.label, o.icon ? cx + h * 0.3 : cx, cy + (o.sub ? -h * 0.14 : 1), fit(o.label, o.size || Math.min(26, h * 0.42), room, 9), off ? '#9aa0b8' : '#fff', 'center', 4);
    if (o.sub) text(o.sub, cx, cy + h * 0.24, fit(o.sub, Math.min(15, h * 0.26), w - 16, 8), '#ffe9a8', 'center', 3);
    ctx.restore(); return b;
  }
  U.button = button;
  function coinIcon(x, y, s) { WB.drawIcon(ctx, 'coin', x, y, s); }

  // ---------- fond animé des menus ----------
  const bgItems = [];
  // ----- fond d'accueil : une vraie partie sur une arène, image renouvelée chaque minute -----
  const TBG = { img: null, key: -1 };
  function makeTitleBg(arena) {
    const saved = WB.G, soundOn = WB.snd.on; let c = null;
    try {
      WB.snd.setEnabled(false);
      WB.startMatch({ arena: arena, mode: 't5', name: U.save.name, spec: Object.assign({}, U.save.spec), playerLevel: 4, ranked: false, duration: 240 });
      const G = WB.G; G.started = true; G.countdown = 0;
      for (let i = 0; i < 780; i++) G.update(1 / 60);
      c = document.createElement('canvas'); c.width = 960; c.height = 540; const g = c.getContext('2d');
      for (let k = 0; k < 12; k++) { g.setTransform(1, 0, 0, 1, 0, 0); WB.renderWorld(g, 960, 540, G, 5 + k * 0.05); }
    } catch (e) { c = null; }
    WB.G = saved; WB.snd.setEnabled(soundOn); return c;
  }
  U.ensureTitleBg = function () {
    const ids = WB.ARENAS.map(function (a) { return a.id; }), k = Math.floor(Date.now() / 60000);
    if (TBG.key === k && TBG.img) return; if (TBG.busy) return; TBG.busy = true; TBG.key = k;
    const img = makeTitleBg(ids[k % ids.length]); if (img) TBG.img = img; TBG.busy = false;
  };
  function photoBg(time) {
    const W = U.VW, H = U.VH, im = TBG.img; if (!im) return false;
    const sc = Math.max(W / 960, H / 540), w = 960 * sc, h = 540 * sc; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(6,10,30,.55)'); g.addColorStop(0.5, 'rgba(6,10,30,.38)'); g.addColorStop(1, 'rgba(6,10,30,.7)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,.5)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    return true;
  }
  function bg(time, photo) {
    if (photo) { U.ensureTitleBg(); if (photoBg(time)) return; }
    const W = U.VW, H = U.VH, g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d2a5e'); g.addColorStop(1, '#0b1026'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.035)'; const T = 48, off = (time * 10) % (T * 2);
    for (let y = -T * 2; y < H + T; y += T) for (let x = -T * 2; x < W + T; x += T) if (((x / T + y / T) & 1) === 0) ctx.fillRect(x + off, y + off * 0.5, T, T);
    if (!bgItems.length) { const ids = WB.ABIL_IDS; for (let i = 0; i < 16; i++) bgItems.push({ id: ids[i % ids.length], x: Math.random(), y: Math.random(), s: 30 + Math.random() * 30, v: 0.01 + Math.random() * 0.02, ph: Math.random() * 6 }); }
    ctx.globalAlpha = 0.16;
    for (const b of bgItems) { const y = ((b.y + time * b.v) % 1.2) - 0.1; WB.drawIcon(ctx, b.id, b.x * W + Math.sin(time + b.ph) * 14, y * H, b.s); }
    ctx.globalAlpha = 1;
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  function logo(cx, cy, sc, time) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
    const word = 'WARBLAST'; ctx.font = 'italic 900 84px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    let tw = 0; const ws = []; for (const ch of word) { const w = ctx.measureText(ch).width + 2; ws.push(w); tw += w; }
    let x = -tw / 2;
    for (let i = 0; i < word.length; i++) {
      const bob = Math.sin(time * 2.2 + i * 0.7) * 4, rot = Math.sin(time * 1.5 + i) * 0.04;
      ctx.save(); ctx.translate(x + ws[i] / 2, bob); ctx.rotate(rot); ctx.textAlign = 'center';
      ctx.lineJoin = 'round'; ctx.lineWidth = 16; ctx.strokeStyle = '#150b02'; ctx.strokeText(word[i], 0, 6);
      ctx.lineWidth = 10; ctx.strokeStyle = '#8a3a06'; ctx.strokeText(word[i], 0, 0);
      const g = ctx.createLinearGradient(0, -40, 0, 40); g.addColorStop(0, '#fff3a0'); g.addColorStop(0.5, '#ffb62e'); g.addColorStop(1, '#ff6a1c'); ctx.fillStyle = g; ctx.fillText(word[i], 0, 0);
      ctx.restore(); x += ws[i];
    }
    ctx.restore();
    // bombe allumée
    WB.drawIcon(ctx, 'bomb', cx + tw * sc / 2 + 8 * sc, cy - 40 * sc + Math.sin(time * 3) * 3, 46 * sc);
  }

  // ---------- écrans ----------
  const screens = {};

  screens.title = function (time) {
    const W = U.VW, H = U.VH; bg(time, true);
    // personnages qui sautillent
    for (let i = 0; i < 10; i++) {
      const sp = { char: i, color: (i * 3 + 1) % 15, cape: i % 2 ? 'c_red' : 'none', armor: 'none', hat: i % 3 === 0 ? 'h_party' : 'none', scarf: i % 4 === 1 ? 's_red' : 'none', shoes: 'none' };
      const x = W * (0.07 + 0.086 * i), y = H * 0.78 + Math.abs(Math.sin(time * 3 + i * 0.8)) * -18 + (i % 2) * 14;
      WB.drawBlob(ctx, sp, x, y, 1.5, { t: time + i, walk: time * 8 + i, moving: true, fx: i % 2 ? 1 : -1, fy: 0 });
    }
    logo(W / 2, H * 0.32, Math.min(1.25, W / 700), time);
    text('Arène de combat en 2D', W / 2, H * 0.32 + 82, 22, '#cfe0ff', 'center', 5);
    const a = 0.55 + 0.45 * Math.sin(time * 3.5);
    ctx.globalAlpha = a; text('Touche l\'écran pour jouer', W / 2, H * 0.55, 28, '#fff', 'center', 6); ctx.globalAlpha = 1;
    button(W / 2 - 130, H * 0.6, 260, 62, { label: 'JOUER', style: 'green', size: 32, fn: function () { WB.snd.unlock(); U.tryLandscape(); U.go('menu'); } });
    text('Playgama', W - 20, H - 16, 14, 'rgba(255,255,255,.35)', 'right');
  };

  // taille d'affichage des personnages spéciaux à sprite : on mesure la hauteur visible de l'image au repos pour la faire tenir dans le cadre
  const figCache = {};
  function figSize(key) {
    if (figCache[key]) return figCache[key]; const D = WB.SHEETS[key]; if (!D) return { h: 100, w: 70 };
    if (!WB.imgReady(key)) return { h: D.fw * 0.85, w: D.fw * 0.6 };
    try {
      const cv = document.createElement('canvas'); cv.width = cv.height = D.fw; const c = cv.getContext('2d'); c.drawImage(WB.IMG[key], D.FR.idle * D.fw, 0, D.fw, D.fw, 0, 0, D.fw, D.fw);
      const a = c.getImageData(0, 0, D.fw, D.fw).data; let t = D.fw, b = -1, l = D.fw, r = -1;
      for (let y = 0; y < D.fw; y++) for (let x = 0; x < D.fw; x++) if (a[(y * D.fw + x) * 4 + 3] > 40) { if (y < t) t = y; if (y > b) b = y; if (x < l) l = x; if (x > r) r = x; }
      return (figCache[key] = b < 0 ? { h: D.fw * 0.85, w: D.fw * 0.6 } : { h: b - t + 1, w: r - l + 1 });
    } catch (e) { return { h: D.fw * 0.85, w: D.fw * 0.6 }; }
  }
  const SPEC_FIT_H = { guardian: 1, mini: 1.35, boss: 1.75 };   // même hiérarchie que dans le jeu : gardien < mini-boss < boss
  function specFit(sp, baseH, maxW) {
    const dd = sp.special && WB.specialDef(sp.special); if (!dd || !dd.sprite || !WB.SHEETS[dd.sprite]) return null;
    const D = WB.SHEETS[dd.sprite], f = figSize(dd.sprite), unit = WB.PX * (D.adj || 1); let s = baseH * (SPEC_FIT_H[dd.tier] || 1) / (f.h * unit);
    if (f.w * unit * s > maxW) s = maxW / (f.w * unit); return s;
  }
  function specOf() { const s = U.save, sp = Object.assign({}, s.spec); if (sp.special && WB.specialOwned && !WB.specialOwned(sp.special)) { s.spec.special = null; sp.special = null; U.commit(); } return sp; }
  // niveau du profil pour les personnages principaux ; un particulier a son propre niveau (voir WB.specProg)
  function curSpecial() { const sp = U.save.spec; return sp && sp.special && WB.specProg && WB.specialDef(sp.special) ? sp.special : null; }
  function charLv() { const id = curSpecial(); return id ? WB.specProg(U.save, id).lv : (U.save.level || 1); }
  function lvKillsOf() { const id = curSpecial(); return id ? WB.specProg(U.save, id).kills : (U.save.lvKills || 0); }
  U.lvKillsOf = lvKillsOf;

  function topBar(title, back) {
    const W = U.VW; panel(0, 0, W, 54, { r: 0, fill: 'rgba(8,12,30,.85)', stroke: 'rgba(120,150,255,.25)' });
    if (back) button(12, 5, 58, 44, { icon: 'back', style: 'gray', fn: function () { WB.snd.play('click'); U.go(back); } });
    if (title) text(title, back ? 82 : 20, 28, 24, '#fff', 'left', 4);
    resBar();
  }
  function resBar() {
    const W = U.VW, s = U.save;
    panel(W - 232, 9, 108, 36, { r: 18 }); coinIcon(W - 214, 27, 24); text(String(s.coins), W - 196, 28, 19, '#ffe27a', 'left', 3);
    panel(W - 118, 9, 108, 36, { r: 18 }); WB.drawIcon(ctx, 'trophy', W - 100, 27, 24); text(String(s.trophies), W - 82, 28, 19, '#fff', 'left', 3);
  }
  U.resBar = resBar;

  screens.menu = function (time) {
    const W = U.VW, H = U.VH; bg(time, true); topBar(null, null);
    const s = U.save, sp = specOf(), lv = charLv(sp.char);
    text(s.name, 16, 24, 22, '#fff', 'left', 4); text('Modifier mon nom', 16, 43, 11, 'rgba(190,210,255,.75)', 'left', 2);
    button(8, 4, 230, 48, { hidden: true, fn: function () { U.editName(); } });
    // personnage central
    const cx = W / 2, cy = H * 0.5;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(cx, cy + 92, 90, 20, 0, 0, PI2); ctx.fill();
    const gl = ctx.createRadialGradient(cx, cy, 10, cx, cy, 150); gl.addColorStop(0, 'rgba(120,160,255,.3)'); gl.addColorStop(1, 'rgba(120,160,255,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, 150, 0, PI2); ctx.fill();
    WB.drawBlob(ctx, sp, cx, cy + Math.sin(time * 2.4) * 4, 3.6, { t: time, walk: 0, moving: false, fx: Math.sin(time * 0.8), fy: 0.2 });
    text(WB.CHARS[sp.char].name, cx, cy + 128, 24, '#fff', 'center', 5);
    text('Niveau ' + lv, cx, cy + 154, 18, '#ffd24a', 'center', 4);
    // boutons gauche
    const bx = Math.max(16, W / 2 - 430);
    button(bx, 80, 230, 76, { label: 'JOUER', sub: 'World Game', style: 'green', size: 32, fn: function () { U.playType = 'world'; U.go('play'); } });
    button(bx, 166, 230, 58, { label: 'ENTRE AMIS', style: 'blue', size: 24, fn: function () { U.playType = 'friends'; if (!U.friend.code) U.friend.code = 'WB-' + Math.random().toString(36).slice(2, 6).toUpperCase(); U.go('play'); } });
    button(bx, 234, 230, 58, { label: 'PERSONNAGES PRINCIPAUX', style: 'gold', size: 17, fn: function () { charTab = 'color'; U.go('char'); } });
    button(bx, 302, 230, 58, { label: 'PARTICULIERS', style: 'blue', size: 21, fn: function () { U.go('special'); } });
    button(bx, 370, 230, 58, { label: 'ROAD GAME', sub: 'Campagne', style: 'red', size: 22, fn: function () { U.go('road'); } });
    // boutons droite
    const rx = Math.min(W - 16 - 230, W / 2 + 200);
    button(rx, 80, 230, 58, { label: 'RÉGLAGES', style: 'gray', size: 22, fn: function () { U.go('settings'); } });
    button(rx, 152, 230, 58, { label: 'COMMENT JOUER', style: 'gray', size: 19, fn: function () { U.go('help'); } });
    if (WB.sdk.rewardedSupported()) button(rx, 224, 230, 66, { label: '+40 pièces', sub: 'regarder une vidéo', icon: 'coin', style: 'gold', size: 21, fn: function () { U.rewardCoins(40, 'menu_coins'); } });
    // statistiques
    text('Parties ' + s.stats.matches + '   Victoires ' + s.stats.wins + '   Éliminations ' + s.stats.kills, W / 2, H - 18, 15, 'rgba(210,225,255,.7)', 'center', 3);
    drawToast();
  };

  U.screens = screens; U.bg = bg; U.topBar = topBar; U.specOf = specOf; U.charLv = charLv;
  // barre de progression du niveau du compte : kills effectués, kills nécessaires, niveau, prochain objectif
  U.levelProgress = function (ctx, cx, y, w, compact) {
    const s = U.save, lv = s.level, T = U.text;
    if (lv >= WB.MAXLV) { T('Niveau maximum atteint', cx, y + 8, 15, '#9dffb0', 'center', 3); return; }
    const need = WB.xpNeed(lv), have = Math.min(need, lvKillsOf()), bx = cx - w / 2;
    T('Niveau ' + lv + '  →  ' + (lv + 1), cx, y, compact ? 13 : 16, '#dfe8ff', 'center', 3);
    ctx.fillStyle = 'rgba(8,12,34,.7)'; U.rr(ctx, bx, y + 12, w, 16, 8); ctx.fill();
    if (have > 0) { ctx.fillStyle = '#ffd24a'; U.rr(ctx, bx, y + 12, Math.max(16, w * have / need), 16, 8); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; U.rr(ctx, bx, y + 12, w, 16, 8); ctx.stroke();
    T(have + ' / ' + need + ' éliminations', cx, y + 21, 12, '#fff', 'center', 3);
    const nl = lv + 1, gain = WB.slotCount(nl) > WB.slotCount(lv) ? 'une case de capacité de plus' : WB.chainMax(nl) > WB.chainMax(lv) ? 'un enchaînement de ' + WB.chainMax(nl) : WB.startLv({ kind: 'player', level: nl }) > WB.startLv({ kind: 'player', level: lv }) ? 'des capacités ramassées plus fortes' : 'un pas de plus vers le niveau ' + WB.MAXLV;
    if (!compact) T('Prochain objectif : encore ' + (need - have) + ' pour ' + gain, cx, y + 42, 13, '#ffd9a0', 'center', 3);
  };
  U.rewardCoins = function (n, placement) {
    WB.sdk.showRewarded(placement, function (ok) {
      if (ok) { U.save.coins += n; U.commit(); U.showToast('+' + n + ' pièces', '#ffe27a'); WB.snd.play('coin'); }
      else U.showToast('Vidéo indisponible pour le moment', '#ffb0b0');
    });
  };
  function drawToast() {
    const t = U.toast; if (!t) return; ctx.globalAlpha = Math.min(1, t.t * 2);
    panel(U.VW / 2 - 170, U.VH - 110, 340, 44, { fill: 'rgba(10,14,34,.92)' }); text(t.txt, U.VW / 2, U.VH - 88, 18, t.col, 'center', 3); ctx.globalAlpha = 1;
  }
  U.drawToast = drawToast;

  // ----- sélection séparée des personnages principaux et des Particuliers -----
  let charTab = 'color';
  const MAIN_TABS = [['color', 'Couleur'], ['cape', 'Cape'], ['armor', 'Armure'], ['hat', 'Chapeau'], ['scarf', 'Écharpe'], ['shoes', 'Souliers']];
  function owned(kind, it) { return it.price === 0 || U.save.owned[kind + ':' + it.id]; }

  // Écran 1 : personnages principaux uniquement. Aucun Particulier n'est affiché ici.
  screens.char = function (time) {
    const W = U.VW, H = U.VH, X0 = (W - 860) / 2, s = U.save;
    const savedSpec = specOf(), sp = Object.assign({}, savedSpec, { special: null });
    bg(time); topBar('Personnages principaux', 'menu');

    // Sélection des 10 personnages principaux : grille fixe de 5 colonnes sur 2 rangées.
    for (let i = 0; i < 10; i++) {
      const col = i % 5, row = (i / 5) | 0, x = X0 + 12 + col * 82, y = 64 + row * 64;
      button(x, y, 76, 58, {
        style: sp.char === i ? 'green' : 'dark', sel: sp.char === i,
        fn: function () { s.spec.char = i; s.spec.special = null; U.commit(); WB.snd.play('click'); },
        draw: function (cx, cy) {
          WB.drawBlob(ctx, Object.assign({}, sp, { char: i }), cx, cy - 7, 0.82, { t: time + i, moving: false, fx: 0.35, fy: 0 });
          text((WB.CHARS[i] && WB.CHARS[i].name) || ('Personnage ' + (i + 1)), cx, cy + 20, 9.5, '#fff', 'center', 2.5);
        }
      });
    }

    // Catégories cosmétiques alignées sur une seule rangée.
    const tabY = 198, tabW = 64, tabGap = 4;
    MAIN_TABS.forEach(function (tab, i) {
      button(X0 + 12 + i * (tabW + tabGap), tabY, tabW, 36, {
        label: tab[1], size: 10.5, style: charTab === tab[0] ? 'gold' : 'dark',
        fn: function () { charTab = tab[0]; WB.snd.play('click'); }
      });
    });

    // Zone de personnalisation. Les éléments sont répartis sur une grille régulière de 5 colonnes.
    const panelX = X0 + 8, panelY = 242, panelW = 420, panelH = H - panelY - 14;
    panel(panelX, panelY, panelW, panelH, { r: 14, fill: 'rgba(10,14,34,.78)' });
    text(MAIN_TABS.find(x => x[0] === charTab)[1] + ' disponibles', panelX + 14, panelY + 17, 13, '#cfe0ff', 'left', 2.5);

    if (charTab === 'color') {
      for (let i = 0; i < WB.COLORS.length; i++) {
        const col = i % 5, row = (i / 5) | 0, x = X0 + 18 + col * 80, y = panelY + 30 + row * 80;
        button(x, y, 72, 72, {
          style: sp.color === i ? 'green' : 'dark', sel: sp.color === i,
          fn: function () { s.spec.color = i; U.commit(); WB.snd.play('click'); },
          draw: function (cx, cy) {
            ctx.fillStyle = WB.COLORS[i]; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(cx, cy - 5, 21, 0, PI2); ctx.fill(); ctx.stroke();
            text(WB.COLOR_NAMES[i], cx, cy + 25, 10, '#fff', 'center', 2.5);
          }
        });
      }
    } else {
      const list = WB.EQUIP[charTab] || [];
      list.forEach(function (it, i) {
        const col = i % 5, row = (i / 5) | 0, x = X0 + 18 + col * 80, y = panelY + 30 + row * 80;
        const have = owned(charTab, it), eq = sp[charTab] === it.id;
        button(x, y, 72, 72, {
          style: eq ? 'green' : 'dark', sel: eq,
          fn: function () {
            if (have) { s.spec[charTab] = it.id; U.commit(); WB.snd.play('click'); }
            else if (s.coins >= it.price) {
              s.coins -= it.price; s.owned[charTab + ':' + it.id] = true; s.spec[charTab] = it.id;
              U.commit(); WB.snd.play('pickup'); U.showToast('Acheté : ' + it.name, '#9dffb0');
            } else { WB.snd.play('hit'); U.showToast('Il manque ' + (it.price - s.coins) + ' pièces', '#ffb0b0'); }
          },
          draw: function (cx, cy) {
            WB.drawBlob(ctx, Object.assign({}, sp, { [charTab]: it.id }), cx, cy - 9, 0.78, { t: time, moving: false, fx: 0.3, fy: 0 });
            text(it.name, cx, cy + 22, 8.7, '#fff', 'center', 2);
            if (!have) { coinIcon(cx - 12, cy + 34, 13); text(String(it.price), cx + 2, cy + 34, 10, s.coins >= it.price ? '#ffe27a' : '#ff9a9a', 'left', 2); }
            else text(eq ? 'Équipé' : 'Possédé', cx, cy + 34, 9, eq ? '#fff' : '#a8c0ff', 'center', 2);
          }
        });
      });
    }

    // Aperçu principal, séparé de la liste et toujours sans personnage spécial.
    const px = X0 + 650, py = 192;
    const gl = ctx.createRadialGradient(px, py, 10, px, py, 170);
    gl.addColorStop(0, 'rgba(120,160,255,.3)'); gl.addColorStop(1, 'rgba(120,160,255,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(px, py, 170, 0, PI2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(px, py + 82, 80, 17, 0, 0, PI2); ctx.fill();
    WB.drawBlob(ctx, sp, px, py + Math.sin(time * 2.4) * 3, 3.25, { t: time, moving: false, fx: Math.sin(time * 0.9), fy: 0.2 });
    const baseChar = WB.CHARS[sp.char] || WB.CHARS[0], lv = charLv(sp.char);
    text(baseChar.name, px, py + 120, 23, '#fff', 'center', 5);
    text('Niveau ' + lv + ' sur ' + WB.MAXLV, px, py + 147, 16, '#ffd24a', 'center', 4);
    const n = WB.slotCount(lv), sw = 36, gap = 6, sx = px - (n * (sw + gap) - gap) / 2;
    for (let i = 0; i < n; i++) {
      ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(sx + i * (sw + gap) + sw / 2, py + 180, sw / 2 - 2, 0, PI2); ctx.stroke(); ctx.setLineDash([]);
    }
    if (WB.chainMax(lv) > 1) text('Enchaînement : ' + WB.chainMax(lv) + ' capacités', px, py + 210, 13, '#ffb0ff', 'center', 3);
    if (lv < WB.MAXLV) {
      const need = WB.xpNeed(lv), have = Math.min(need, lvKillsOf()), bw = 270, bx = px - bw / 2, by = py + 235;
      text('Progression vers le niveau ' + (lv + 1), px, by - 12, 13, '#dfe8ff', 'center', 3);
      ctx.fillStyle = 'rgba(8,12,34,.7)'; U.rr(ctx, bx, by, bw, 18, 9); ctx.fill();
      if (have > 0) { ctx.fillStyle = '#ffd24a'; U.rr(ctx, bx, by, Math.max(18, bw * have / need), 18, 9); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; U.rr(ctx, bx, by, bw, 18, 9); ctx.stroke();
      text(have + ' / ' + need, px, by + 9, 11, '#fff', 'center', 2.5);
    } else text('Niveau maximum', px, py + 238, 16, '#9dffb0', 'center', 4);
    if (WB.sdk.rewardedSupported()) button(px - 116, py + 278, 232, 40, { label: '+40 pièces', sub: 'vidéo', icon: 'coin', style: 'dark', size: 15, fn: function () { U.rewardCoins(40, 'shop_coins'); } });
    drawToast();
  };

  // Écran 2 : catalogue autonome des Particuliers et accompagnateurs du Road Game.
  // Tous les personnages du royaume sont visibles dès que le chapitre est accessible ; les cartes verrouillées restent consultables.
  let specPage = 0;
  screens.special = function (time) {
    const W = U.VW, H = U.VH, X0 = (W - 860) / 2, s = U.save, sp = specOf(), road = WB.roadSave();
    bg(time); topBar('Particuliers', 'menu');
    text('Catalogue des Particuliers', X0 + 16, 70, 18, '#fff', 'left', 3);
    text('Tous les personnages spéciaux et accompagnateurs des royaumes sont regroupés ici, même verrouillés.', X0 + 16, 90, 12, '#cfe0ff', 'left', 2.5);

    // Un seul catalogue Particuliers : les gardiens, mini-boss, boss et accompagnateurs.
    // Les accompagnateurs gardent leur fonction Road Game et ne deviennent pas des personnages principaux.
    const companions = WB.COMPS ? Object.keys(WB.COMPS).map(k => WB.COMPS[k]) : [];
    const encounterOrder = { gardien: 0, seigneur: 1, blizzard: 0, guerrierg: 1, colosse: 2, souverain: 3, zero: 4 };
    const orderedSpecials = WB.SPECIALS.slice().sort((a, b) => (a.level || 99) - (b.level || 99) || (encounterOrder[a.id] == null ? 99 : encounterOrder[a.id]) - (encounterOrder[b.id] == null ? 99 : encounterOrder[b.id]));
    const entries = orderedSpecials.map(d => ({ kind: 'special', data: d }))
      .concat(companions.map(d => ({ kind: 'companion', data: d })));
    const cols = 3, cardW = 272, cardH = 172, gapX = 10, gapY = 10, perPage = 6, pages = Math.max(1, Math.ceil(entries.length / perPage));
    specPage = Math.max(0, Math.min(pages - 1, specPage));
    entries.slice(specPage * perPage, specPage * perPage + perPage).forEach(function (entry, i) {
      const d = entry.data, isComp = entry.kind === 'companion';
      const col = i % cols, row = (i / cols) | 0;
      const x = X0 + 12 + col * (cardW + gapX), y = 104 + row * (cardH + gapY);
      const have = isComp ? !!(road.recruited && road.recruited[d.id]) : (WB.specialOwned(d.id) && !d.later);
      const on = isComp ? road.companion === d.id : sp.special === d.id;
      button(x, y, cardW, cardH, {
        style: on ? 'green' : 'dark', sel: on,
        fn: function () {
          if (!have) {
            WB.snd.play('hit');
            U.showToast(isComp ? 'Accompagnateur verrouillé : termine le niveau 2.' : (d.hint || 'Personnage verrouillé'), '#ffb0b0');
            return;
          }
          if (isComp) {
            road.companion = on ? null : d.id; U.commit(); WB.snd.play('click');
            U.showToast(on ? 'Aucun accompagnateur sélectionné' : d.name + ' t’accompagnera dans le Road Game.', '#9dffb0');
          } else {
            s.spec.special = on ? null : d.id; U.commit(); WB.snd.play('click');
          }
        },
        draw: function (cx, cy) {
          if (isComp) {
            const body = WB.ROAD_BODY && WB.ROAD_BODY[d.id];
            ctx.save(); if (!have) ctx.globalAlpha = 0.58;
            if (body) { ctx.translate(x + 40, cy + 14); ctx.scale(1.25, 1.25); body(ctx, { dir: 1, t: time, walk: 0, moving: false, act: 0 }); }
            ctx.restore();
            const tx = x + 84, mw = cardW - 84 - 12;
            text(d.name, tx, cy - 56, fit(d.name, 15, mw, 10), '#fff', 'left', 2.5);
            text('ACCOMPAGNATEUR', tx, cy - 36, 11, '#ffd24a', 'left', 2);
            para(d.role || '', tx, cy - 14, mw, 12, '#dce8ff', 'left', 2, 4, 15);
            text(have ? (on ? 'SÉLECTIONNÉ' : 'RECRUTÉ') : 'VERROUILLÉ', tx, cy + 66, 12, have ? '#9dffb0' : '#ff9a9a', 'left', 2);
          } else {
            ctx.save(); if (!have) ctx.globalAlpha = 0.58;
            const specialSpec = Object.assign({}, sp, { special: d.id });
            const fs = specFit(specialSpec, 58, 92);
            if (fs) WB.drawBlob(ctx, specialSpec, x + 46, cy + 12, fs, { t: time, moving: false, fx: 1, fy: 0 });
            else WB.drawBlob(ctx, specialSpec, x + 42, cy + 10, 1.15, { t: time, moving: false, fx: 1, fy: 0 });
            ctx.restore();
            const tx = x + 84, mw = cardW - 84 - 12;
            text(d.name, tx, cy - 62, fit(d.name, 14, mw, 9.5), '#fff', 'left', 2.5);
            text('NIVEAU ' + (d.level || '?') + ' · ' + (WB.TIER_NAME[d.tier] || 'Particulier'), tx, cy - 44, fit('NIVEAU ' + (d.level || '?') + ' · ' + (WB.TIER_NAME[d.tier] || 'Particulier'), 11, mw, 8.5), '#ffd24a', 'left', 2);
            const caps = WB.specCapNames(d) || [];
            caps.slice(0, 5).forEach(function (nm, k) { text(nm, tx, cy - 24 + k * 16, fit(nm, 12, mw, 9), '#dce8ff', 'left', 2); });
            text(have ? (on ? 'ÉQUIPÉ' : 'DÉBLOQUÉ') : 'VERROUILLÉ', tx, cy + 66, 12, have ? '#9dffb0' : '#ff9a9a', 'left', 2);
          }
        }
      });
    });
    text('Les Particuliers restent séparés des 10 personnages principaux.', X0 + 16, 516, 12, '#cfe0ff', 'left', 2);
    if (pages > 1) { button(X0 + 604, 496, 54, 36, { label: '‹', style: 'blue', size: 24, off: specPage === 0, fn: function () { specPage = Math.max(0, specPage - 1); WB.snd.play('click'); } }); text('Page ' + (specPage + 1) + ' / ' + pages, X0 + 730, 514, 14, '#fff', 'center', 3); button(X0 + 800 - 0, 496, 54, 36, { label: '›', style: 'blue', size: 24, off: specPage >= pages - 1, fn: function () { specPage = Math.min(pages - 1, specPage + 1); WB.snd.play('click'); } }); }
    drawToast();
  };

  // ----- choix du mode et de la carte -----
  const prevCache = {};
  let arenaScroll = 0;
  // arènes classiques puis premium : celles débloquées passent en premier, les verrouillées restent visibles avec leur condition
  function availableArenas(onlyPlayable) {
    if (WB.roadSave) { try { WB.roadSave(); } catch (e) { } }
    const open = [], shut = [];
    (WB.PREM_ORDER || []).forEach(function (id) { const P = WB.PREMIUM[id], a = { id: id, name: P.name, desc: P.desc, col: P.col, premium: true, level: P.level, locked: !WB.premUnlocked(id) }; (a.locked ? shut : open).push(a); });
    const list = open.concat(WB.ARENAS.slice());
    return onlyPlayable ? list : list.concat(shut);
  }
  function okArena(id) { const P = WB.PREMIUM && WB.PREMIUM[id]; return P && !WB.premUnlocked(id) ? 'nature' : id; }
  function arenaPreview(id) {
    if (prevCache[id]) return prevCache[id];
    if (WB.PREMIUM && WB.PREMIUM[id]) { const pc = WB.premPreview(id); prevCache[id] = pc; return pc; }
    const c = document.createElement('canvas'); c.width = 200; c.height = 110; const g = c.getContext('2d');
    try {
      const S = WB.buildSprites(id), TS = 64; g.scale(0.5, 0.5);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) g.drawImage(S.floors[(x * 3 + y * 5) % 4], x * TS - 20, y * TS - 10);
      for (let x = 0; x < 7; x++) { g.drawImage(S.wall, x * TS - 20, 0); }
      g.drawImage(S.wall, -20, 64); g.drawImage(S.wall, 5 * TS - 20, 96 + 64);
      if (S.water && id === 'nature') for (let x = 4; x < 6; x++) g.drawImage(S.water, x * TS - 20, 128);
      if (S.trees && S.trees.length) { g.drawImage(S.trees[0], 20, 40); g.drawImage(S.trees[1 % S.trees.length], 250, 90); }
      if (S.houses && S.houses.length && id === 'urban') g.drawImage(S.houses[0], 140, 50, S.houses[0].width * 0.5, S.houses[0].height * 0.5);
    } catch (e) { g.fillStyle = '#555'; g.fillRect(0, 0, 200, 110); }
    prevCache[id] = c; return c;
  }

  U.openFriendNetwork = function () {
    if (document.getElementById('wb-friend-network')) return;
    const ov = document.createElement('div'); ov.id = 'wb-friend-network';
    ov.style.cssText = 'position:fixed;inset:0;z-index:12000;display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;background:#050a18ef;color:#fff;font:14px system-ui,sans-serif;overflow:auto';
    ov.innerHTML = '<section style="width:min(100%,520px);max-height:94vh;overflow:auto;background:#111b38;border:1px solid #526b9f;border-radius:18px;padding:18px;box-sizing:border-box">' +
      '<h2 style="margin:0 0 8px;color:#f6c94a;text-align:center">Salon entre amis</h2>' +
      '<p style="color:#c7d5f3;line-height:1.45">Crée un code de 4 caractères et partage-le. Tes amis saisissent ce code pour rejoindre. Internet est nécessaire uniquement pour établir la connexion. Le combat passe ensuite directement entre les téléphones, sur le même Wi-Fi ou partage de connexion.</p>' +
      '<div style="padding:10px;background:#091329;border-radius:8px;color:#9fd6ff;font-weight:700">Joueurs connectés : <span id="wb-fn-count">0 / 9 invités</span></div>' +
      '<div style="display:grid;gap:9px;margin-top:10px">' +
      '<button id="wb-fn-host" style="padding:12px;border:0;border-radius:9px;background:#287d52;color:white;font-weight:800">Créer un code de salon</button>' +
      '<div id="wb-fn-codebox" style="display:none;text-align:center;padding:14px;background:#080f23;border:1px solid #526b9f;border-radius:10px"><div style="font-size:12px;color:#aebfe5">CODE À PARTAGER</div><div id="wb-fn-code" style="font-size:38px;font-weight:900;letter-spacing:9px;color:#f6c94a;margin:7px 0"></div><button id="wb-fn-copy" style="padding:9px 18px;border:1px solid #8297c2;border-radius:8px;background:#24365f;color:white">Copier le code</button></div>' +
      '<div style="border-top:1px solid #34466d;margin:7px 0"></div>' +
      '<label for="wb-fn-join-in" style="font-weight:700">Rejoindre le salon d’un ami</label>' +
      '<input id="wb-fn-join-in" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="CODE À 4 CARACTÈRES" style="width:100%;box-sizing:border-box;text-align:center;text-transform:uppercase;letter-spacing:6px;font-size:24px;font-weight:800;background:#080f23;color:#fff;border:1px solid #526b9f;border-radius:8px;padding:12px">' +
      '<button id="wb-fn-join" style="padding:11px;border:0;border-radius:8px;background:#315b9a;color:white;font-weight:700">Rejoindre la partie</button>' +
      '<button id="wb-fn-start" style="display:none;padding:12px;border:0;border-radius:9px;background:#bd3e35;color:white;font-weight:800">Lancer la partie (maximum 10 joueurs)</button>' +
      '<div id="wb-fn-status" role="status" style="padding:10px;background:#091329;border-radius:8px;color:#d6e4ff;min-height:22px">En attente de connexion.</div>' +
      '<button id="wb-fn-close" style="width:100%;padding:11px;border:1px solid #63759d;border-radius:8px;background:transparent;color:white">Fermer</button></div></section>';
    document.body.appendChild(ov);
    const $ = id => ov.querySelector('#' + id), connected = new Set(), hostPeers = new Set(), roomRefs = [];
    let guestPeerId = null, currentCode = '';
    const status = msg => { $('wb-fn-status').textContent = msg; };
    const refresh = () => {
      WB.net.connected().forEach(id => connected.add(id));
      $('wb-fn-count').textContent = connected.size + ' / 9 invités';
      $('wb-fn-start').style.display = connected.size ? 'block' : 'none';
      $('wb-fn-host').disabled = hostPeers.size >= 9;
      $('wb-fn-host').textContent = hostPeers.size >= 9 ? 'Salon complet' : (hostPeers.size ? 'Créer un autre code' : 'Créer un code de salon');
    };
    $('wb-fn-host').onclick = async function () {
      try {
        if (hostPeers.size >= 9) throw new Error('Le salon est complet : 9 invités maximum.');
        const id = 'ami-' + Math.random().toString(36).slice(2, 10);
        const room = await WB.net.createShortRoom(id);
        hostPeers.add(id); roomRefs.push(room.ref); currentCode = room.code;
        $('wb-fn-code').textContent = room.code; $('wb-fn-codebox').style.display = 'block';
        status('Code créé. Envoie les 4 caractères à ton ami. En attente de sa connexion…');
        const watchRef = { unsubscribe: null };
        watchRef.unsubscribe = WB.net.watchShortRoom(room.ref, async function (d) {
          try {
            if (d.answerApplied) return;
            await WB.net.acceptAnswer(id, d.answer);
            if (watchRef.unsubscribe) watchRef.unsubscribe();
            await room.ref.delete();
            status('Un ami est connecté. Tu peux partager un autre code ou lancer la partie.');
            refresh();
          } catch (e) { status(e.message || 'Impossible de valider la connexion.'); }
        }, status);
        roomRefs.push(watchRef);
      } catch (e) { status(e.message || 'Impossible de créer le salon.'); }
      refresh();
    };
    $('wb-fn-join').onclick = async function () {
      const btn = $('wb-fn-join'); btn.disabled = true;
      try {
        const result = await WB.net.joinShortRoom($('wb-fn-join-in').value);
        guestPeerId = result.peerId;
        status('Code accepté. Connexion directe en cours… Attends que l’hôte lance la partie.');
      } catch (e) { status(e.message || 'Connexion impossible.'); }
      finally { btn.disabled = false; }
    };
    $('wb-fn-copy').onclick = async function () {
      if (!currentCode) return;
      try { await navigator.clipboard.writeText(currentCode); status('Code copié.'); }
      catch (e) { const el = $('wb-fn-code'); const range = document.createRange(); range.selectNodeContents(el); const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range); status('Sélectionne le code affiché puis copie-le.'); }
    };
    WB.net.onState = function (id, state) {
      if (state === 'connected') connected.add(id);
      if (state === 'disconnected' || state === 'failed' || state === 'closed') connected.delete(id);
      refresh(); status(state === 'connected' ? 'Connexion établie avec un joueur.' : 'Joueur ' + id + ' : ' + state);
    };
    let guestLaunching = false, guestLaunchId = null;
    WB.net.onMessage = function (id, msg) {
      if (!msg) return;
      if (msg.type === 'full') { status('Le salon est complet. Maximum 10 joueurs.'); return; }
      if (msg.type === 'match-start' && msg.cfg) {
        const launchId = msg.cfg.launchId;
        if (guestLaunching) {
          if (launchId && launchId === guestLaunchId) {
            WB.net.send(id, { type: 'match-ready', launchId: launchId });
            WB.net.send(id, { type: 'hello', player: { name: U.save.name, spec: specOf(), level: charLv(specOf().char) } });
          }
          return;
        }
        if (!WB.net.connected().includes(id)) { status('Le code est reçu, mais la connexion directe n’est pas encore prête.'); return; }
        guestLaunching = true; guestLaunchId = launchId || null;
        status('L’hôte lance la partie…');
        const cfg = Object.assign({}, msg.cfg, { role: 'guest', peerId: id, playerId: id });
        try {
          U.startGame(cfg);
          if (U.screen !== 'game' || !WB.G || !WB.G.cfg.friends || WB.G.cfg.netRole !== 'guest') throw new Error('Le jeu n’a pas confirmé son ouverture.');
          WB.net.send(id, { type: 'hello', player: { name: U.save.name, spec: specOf(), level: charLv(specOf().char) } });
          WB.net.send(id, { type: 'match-ready', launchId: launchId });
          ov.remove();
        } catch (e) {
          guestLaunching = false; guestLaunchId = null;
          status('Impossible d’ouvrir la partie : ' + (e.message || 'erreur inconnue'));
        }
      }
    };
    $('wb-fn-start').onclick = function () {
      const ids = WB.net.connected();
      if (!ids.length) return status('Aucun ami connecté.');
      const isBr = sel.mode === 'br', arenaId = isBr ? availableArenas(true)[Math.floor(Math.random() * availableArenas(true).length)].id : okArena(sel.arena), modeId = isBr ? 'br_' + (sel.brType || 'solo') : sel.mode;
      const launchId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const cfg = { arena: arenaId, mode: modeId, duration: U.save.duration || 240, seed: (Math.random() * 1e9) | 0, launchId: launchId };
      try {
        U.startGame(Object.assign({}, cfg, { role: 'host' }));
        if (U.screen !== 'game' || !WB.G || !WB.G.cfg.friends || WB.G.cfg.netRole !== 'host') throw new Error('Le jeu hôte n’a pas confirmé son ouverture.');
        ov.remove();
        ids.forEach(function (id) {
          let attempts = 0;
          const retry = setInterval(function () {
            if (!WB.G || !WB.G.cfg || WB.G.cfg.netLaunchId !== launchId) { clearInterval(retry); return; }
            if ((WB.G.netReadyPeers || {})[id] === launchId) { clearInterval(retry); return; }
            if (!WB.net.connected().includes(id)) { clearInterval(retry); return; }
            attempts++;
            if (attempts > 45) {
              clearInterval(retry);
              if (U.showToast) U.showToast('Un joueur n’a pas confirmé son entrée dans la partie.', '#ffb0b0');
              return;
            }
            WB.net.send(id, { type: 'match-start', cfg: cfg });
          }, 400);
        });
      } catch (e) { status('Impossible de lancer la partie : ' + (e.message || 'erreur inconnue')); }
    };
    $('wb-fn-close').onclick = async function () {
      WB.net.onState = null; WB.net.onMessage = null;
      for (const item of roomRefs) {
        if (item && item.unsubscribe) item.unsubscribe();
        else if (item) await WB.net.closeShortRoom(item);
      }
      ov.remove();
    };
    refresh();
  };
  screens.play = function (time) {
    const W = U.VW, H = U.VH, X0 = (W - 860) / 2; bg(time);
    const fr = U.playType === 'friends';
    topBar(fr ? 'Partie entre amis' : 'World Game', 'menu');
    text('Mode de jeu', X0 + 430, 76, 20, '#cfe0ff', 'center', 4);
    WB.MODES.filter(function (m) { return !m.br && !m.hidden; }).concat([{ id: 'br', name: 'Battle Royal', desc: 'Dernier debout', total: 10 }]).forEach(function (m, i) {
      const x = X0 + 10 + i * 213;
      button(x, 92, 203, 78, { style: sel.mode === m.id ? 'green' : 'dark', sel: sel.mode === m.id, fn: function () { sel.mode = m.id; WB.snd.play('click'); }, draw: function (cx, cy) {
        text(m.name, cx, cy - 16, 20, '#fff', 'center', 4); text(m.desc, cx, cy + 8, 13, '#cfe0ff', 'center', 3);
        const n = m.total; for (let k = 0; k < n; k++) { const tc = m.teams ? WB.TEAM_COLORS[Math.floor(k / m.size)] : '#ffd24a'; ctx.fillStyle = tc; ctx.beginPath(); ctx.arc(cx - (n - 1) * 8 + k * 16, cy + 28, 5, 0, PI2); ctx.fill(); }
      } });
    });
    if (sel.mode === 'br') {
      text('Type de partie', X0 + 430, 196, 20, '#cfe0ff', 'center', 4);
      [['solo', 'Solo', 'Chacun pour soi, mort définitive'], ['duo', 'Duo', 'Ton âme peut être ramenée par ton coéquipier']].forEach(function (o, i) {
        const on = (sel.brType || 'solo') === o[0], x = X0 + 20 + i * 424;
        button(x, 212, 412, 110, { style: on ? 'green' : 'dark', sel: on, fn: function () { sel.brType = o[0]; WB.snd.play('click'); }, draw: function (cx, cy) {
          text(o[1], cx, cy - 22, 28, '#fff', 'center', 5); text(o[2], cx, cy + 12, 14, '#cfe0ff', 'center', 3); text(o[0] === 'solo' ? '10 combattants' : '5 duos de 2', cx, cy + 36, 13, '#9fb4ff', 'center', 3);
        } });
      });
      text('Arène tirée au sort, 4 minutes. Le terrain s\'effondre depuis les bords : le dernier présent gagne, même sans élimination.', X0 + 430, 352, 14, '#cfe0ff', 'center', 3);
    } else {
    text('Choisir une arène', X0 + 430, 196, 20, '#cfe0ff', 'center', 4);
    const arenaItems = availableArenas(), arenaMaxScroll = Math.max(0, arenaItems.length - 3);
    const selectedIndex = arenaItems.findIndex(a => a.id === sel.arena);
    // on ne recentre sur l'arène choisie que lorsque le choix change : sinon le défilement revenait toujours en arrière
    if (U.__arenaSeen !== sel.arena) { U.__arenaSeen = sel.arena; if (selectedIndex >= 0 && (selectedIndex < arenaScroll || selectedIndex > arenaScroll + 2)) arenaScroll = selectedIndex; }
    arenaScroll = Math.max(0, Math.min(arenaMaxScroll, arenaScroll));
    U.__arenaRect = { x: X0 + 18, y: 207, w: 824, h: 184, max: arenaMaxScroll, t: performance.now() };
    // Fenêtre horizontale : les cartes défilent sans sortir de la zone de sélection.
    ctx.save(); ctx.beginPath(); ctx.rect(X0 + 18, 207, 824, 184); ctx.clip();
    arenaItems.forEach(function (a, i) {
      const x = X0 + 20 + (i - arenaScroll) * 280, on = sel.arena === a.id;
      if (x > X0 + 842 || x + 262 < X0 + 18) return;
      button(x, 212, 262, 170, { style: on ? 'green' : 'dark', sel: on, fn: function () { if (a.locked) { U.showToast && U.showToast('Termine le niveau ' + a.level + ' pour débloquer', '#ffd24a'); WB.snd.play('click'); return; } sel.arena = a.id; WB.snd.play('click'); }, draw: function (cx, cy) {
        ctx.drawImage(arenaPreview(a.id), cx - 100, cy - 78, 200, 110);
        ctx.strokeStyle = a.premium ? '#ffd24a' : 'rgba(0,0,0,.5)'; ctx.lineWidth = 2; ctx.strokeRect(cx - 100, cy - 78, 200, 110);
        text(a.name, cx, cy + 46, U.fit(a.name, 20, 244, 12), '#fff', 'center', 5); U.para(a.desc, cx, cy + 62, 244, 11, '#cfe0ff', 'center', 3, 2, 13);
        if (a.premium) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(cx - 100, cy - 78, 70, 16); text('PREMIUM', cx - 65, cy - 66, 10, '#3a2600', 'center', 0); }
        if (a.locked) { ctx.fillStyle = 'rgba(5,8,20,.72)'; ctx.fillRect(cx - 100, cy - 78, 200, 110); text('Verrouillée', cx, cy - 30, 18, '#ffd24a', 'center', 4); text('Termine le niveau ' + a.level, cx, cy - 8, 13, '#fff', 'center', 3); }
      } });
    });
    ctx.restore();
    if (arenaMaxScroll > 0) {
      button(X0 + 4, 274, 34, 48, { label: '‹', style: 'blue', size: 25, fn: function () { arenaScroll = Math.max(0, arenaScroll - 1); WB.snd.play('click'); } });
      button(X0 + 822, 274, 34, 48, { label: '›', style: 'blue', size: 25, fn: function () { arenaScroll = Math.min(arenaMaxScroll, arenaScroll + 1); WB.snd.play('click'); } });
      text('Arène ' + (arenaScroll + 1) + '-' + Math.min(arenaItems.length, arenaScroll + 3) + ' sur ' + arenaItems.length, X0 + 680, 196, 12, '#cfe0ff', 'center', 2);
    }
    // durée de la partie : 3, 4 ou 5 minutes au choix du joueur
    text('Durée', X0 + 150, 402, 20, '#cfe0ff', 'center', 4);
    [180, 240, 300].forEach(function (d, i) {
      const on = (U.save.duration || 240) === d;
      button(X0 + 250 + i * 190, 380, 170, 44, { label: (d / 60) + ' min', style: on ? 'green' : 'dark', sel: on, size: 22, fn: function () { U.save.duration = d; U.commit(); WB.snd.play('click'); } });
    });
    }
    if (fr) text('Connexion locale : même Wi-Fi ou partage de connexion. Aucun serveur Internet.', X0 + 430, H - 100, 12.5, '#cfe0ff', 'center', 3);
    else if (curSpecial()) text('Niveau de ce particulier : ' + charLv() + ' sur ' + WB.MAXLV + ' (il évolue séparément des personnages principaux).', X0 + 430, H - 100, 12.5, '#cfe0ff', 'center', 3);
    else text('Ton niveau est ' + charLv() + ' (le même pour tous tes personnages) : ' + WB.slotCount(charLv()) + ' case' + (charLv() > 1 ? 's' : '') + ' de capacité.', X0 + 430, H - 100, 12.5, '#cfe0ff', 'center', 3);
    if (fr) button(W / 2 - 200, H - 86, 400, 64, { label: 'CONNECTER LES AMIS', style: 'red', size: 30, fn: function () { U.openFriendNetwork(); } });
    else { button(W / 2 - 310, H - 86, 300, 64, { label: 'LANCER LA PARTIE', sub: 'contre des bots', style: 'red', size: 24, fn: function () { U.startGame(); } }); button(W / 2 + 10, H - 86, 300, 64, { label: 'JOUER EN LIGNE', sub: 'rencontrer d\'autres joueurs', style: 'blue', size: 24, fn: function () { U.openOnlineMatch(); } }); }
    drawToast();
  };

  U.startGame = function (netOpts) {
    const s = U.save, sp = specOf();
    WB.snd.unlock(); WB.input.reset();
    const br = sel.mode === 'br', arenaList = availableArenas(true), arenaId = br ? arenaList[Math.floor(Math.random() * arenaList.length)].id : okArena(sel.arena), modeId = br ? 'br_' + (sel.brType || 'solo') : sel.mode;
    WB.startMatch({ arena: netOpts && netOpts.arena || arenaId, mode: netOpts && netOpts.mode || modeId, seed: netOpts && netOpts.seed, name: s.name, spec: sp, playerLevel: charLv(sp.char), ranked: U.playType === 'world', friends: U.playType === 'friends', netRole: netOpts && netOpts.role, netPeerId: netOpts && netOpts.peerId, netPlayerId: netOpts && netOpts.playerId, netLaunchId: netOpts && netOpts.launchId, duration: netOpts && netOpts.duration || (br ? 240 : (s.duration || 240)) });
    U.matchCfg = { arena: netOpts && netOpts.arena || arenaId, mode: netOpts && netOpts.mode || modeId }; U.rewardDone = false; U.doubled = false; U.paused = false; U.chainMode = false; U.chainSel = [];
    U.buildMini(); U.go('game'); WB.sdk.hideBanner();
  };

  // ----- réglages et aide -----
  screens.settings = function (time) {
    const W = U.VW, X0 = (W - 860) / 2; bg(time); topBar('Réglages', 'menu');
    const s = U.save;
    function pips(x, y, v) { for (let i = 0; i < 5; i++) { ctx.fillStyle = (i + 1) / 5 <= v + 0.01 ? '#7dff9a' : 'rgba(255,255,255,.18)'; U.rr(ctx, x + i * 20, y - (6 + i * 3), 14, 6 + i * 3 + 6, 3); ctx.fill(); } }
    function audioRow(y, label, icon, onKey, volKey, apply) {
      panel(X0 + 80, y, 700, 70, { r: 16 }); WB.drawIcon(ctx, icon, X0 + 120, y + 35, 34); text(label, X0 + 150, y + 35, 22, '#fff', 'left', 4);
      button(X0 + 360, y + 11, 130, 48, { label: s[onKey] ? 'Activé' : 'Coupé', style: s[onKey] ? 'green' : 'gray', size: 19, fn: function () { s[onKey] = !s[onKey]; apply(); U.commit(); WB.snd.play('click'); } });
      const v = s[volKey]; const stepV = function (d) { s[volKey] = Math.max(0, Math.min(1, Math.round((v + d) * 5) / 5)); apply(); U.commit(); WB.snd.play('click'); };
      button(X0 + 520, y + 13, 44, 44, { label: '-', style: 'dark', size: 26, fn: function () { stepV(-0.2); } });
      pips(X0 + 578, y + 44, v);
      button(X0 + 690, y + 13, 44, 44, { label: '+', style: 'dark', size: 26, fn: function () { stepV(0.2); } });
    }
    audioRow(76, 'Effets sonores', 'bomb', 'sound', 'sfxVol', function () { U.applyAudio(); });
    audioRow(158, 'Musique', 'bolt', 'music', 'musVol', function () { U.applyAudio(); });
    panel(X0 + 80, 240, 700, 70, { r: 16 }); text('Pseudo', X0 + 120, 275, 22, '#fff', 'left', 4);
    button(X0 + 330, 251, 420, 48, { label: s.name, sub: 'Modifier mon nom', style: 'blue', size: 18, fn: function () { U.editName(); } });
    panel(X0 + 80, 322, 700, 70, { r: 16 });
    button(X0 + 94, 333, 212, 48, { label: 'Règles du jeu', style: 'gray', size: 18, fn: function () { U.go('rules'); } });
    button(X0 + 324, 333, 212, 48, { label: 'Les pouvoirs', style: 'gold', size: 18, fn: function () { U.go('powers'); } });
    button(X0 + 554, 333, 212, 48, { label: 'Commandes', style: 'gray', size: 18, fn: function () { U.go('help'); } });
    panel(X0 + 80, 404, 700, 70, { r: 16 }); const au = WB.auth, em = au && au.user ? (au.user.email || au.user.displayName || 'Compte connecté') : 'Mode hors ligne';
    text('Compte', X0 + 120, 428, 16, '#cfe0ff', 'left', 3); text(em, X0 + 120, 452, U.fit ? U.fit(em, 15, 260, 10) : 14, '#ffe27a', 'left', 3);
    button(X0 + 410, 415, 340, 48, { label: au && au.user ? 'Changer de compte' : 'Se connecter', sub: au && au.user ? 'sauvegarde puis déconnexion' : 'retrouver ma progression', style: 'red', size: 18, fn: function () {
      if (au && au.user) { if (!window.confirm('Ta progression est enregistrée en ligne. Se déconnecter pour utiliser un autre compte ?')) return; U.showToast('Sauvegarde en cours...', '#ffe27a'); au.switchAccount().then(function (ok) { if (ok === false) U.showToast('Sauvegarde en ligne impossible, vérifie ta connexion', '#ffb0b0'); }); }
      else { WB.sdk.flush(); location.reload(); } } });
    text('Warblast 1.0', W / 2, 500, 15, 'rgba(210,225,255,.55)', 'center', 3);
  };
  // texte découpé en lignes pour rester dans son cadre
  function wrapLines(str, maxW, size) {
    ctx.font = 'bold ' + size + 'px ' + FONT; const words = String(str).split(' '), out = []; let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  }
  U.wrapLines = wrapLines;
  function paragraph(str, x, y, maxW, size, col, lh) { const ls = wrapLines(str, maxW, size); ls.forEach(function (l, i) { text(l, x, y + i * lh, size, col || '#fff', 'left', 3); }); return ls.length * lh; }

  const RULES = [
    ['But du jeu', 'Tu combats sur une arène contre des bots : chacun pour soi, 2 équipes de 5 ou 3 équipes de 3. Chaque élimination rapporte un point. À la fin du temps choisi (3, 4 ou 5 minutes), le meilleur score, ou la meilleure équipe, gagne.'],
    ['Combat', 'Tu as 300 points de vie au niveau 1 et 5 bombes par partie. Ramasse les cœurs pour te soigner. Le bouton bombe vise l\'ennemi le plus proche. Les capacités se lancent avec le stick d\'attaque. Évite l\'eau, le feu, les araignées, les sbires noirs et les boss rouges.'],
    ['Fruits et capacités', 'Les fruits au sol donnent une capacité dans une case libre. Glisse une capacité dans le stick d\'attaque, puis pousse le stick vers l\'ennemi : elle part toute seule. Chaque capacité a 5 utilisations, puis une recharge. Elle monte de niveau avec les éliminations, jusqu\'au niveau 5 (voir « Les pouvoirs »).'],
    ['Niveau du profil', 'Ton niveau va de 1 à 10 et vaut pour tous tes personnages. Il monte avec tes éliminations, comptées seulement entre deux niveaux : 100, 200, 200, 300, 300, 400, 450, 600 puis 1 000. Chaque niveau donne plus de cases de capacité, de l\'enchaînement et des fruits de départ plus forts.']
  ];
  screens.rules = function (time) {
    const W = U.VW, X0 = (W - 860) / 2; bg(time); topBar('Règles du jeu', 'settings');
    RULES.forEach(function (r, i) {
      const x = X0 + 20 + (i % 2) * 420, y = 70 + Math.floor(i / 2) * 200, w = 400, h = 188;
      panel(x, y, w, h, { r: 14 }); text(r[0], x + 16, y + 24, 19, '#ffd24a', 'left', 4);
      paragraph(r[1], x + 16, y + 52, w - 32, 13.5, '#fff', 19);
    });
    const need = WB.LEVEL_KILLS, tx = X0 + 20, ty = 470;
    text('Éliminations par niveau :', tx, ty, 14, '#cfe0ff', 'left', 3); text(need.map(function (n, i) { return (i + 1) + '→' + (i + 2) + ' : ' + n; }).join('   '), tx, ty + 22, 12, '#dfe8ff', 'left', 3);
  };

  let powSel = 'ice';
  screens.powers = function (time) {
    const W = U.VW, X0 = (W - 860) / 2; bg(time); topBar('Système des pouvoirs', 'settings');
    const ids = WB.ABIL_IDS, cs = 62;
    ids.forEach(function (id, i) {
      const x = X0 + 14 + (i % 5) * (cs + 6), y = 66 + Math.floor(i / 5) * (cs + 6), on = id === powSel;
      button(x, y, cs, cs, { style: on ? 'gold' : 'dark', sel: on, fn: function () { powSel = id; WB.snd.play('click'); }, draw: function (cx, cy) { WB.drawFruit(ctx, id, cx, cy + 1, 38, time); } });
    });
    const gd = WB.GUIDE[powSel], ab = WB.ABIL[powSel], px = X0 + 360, py = 62, pw = 490, ph = 440;
    panel(px, py, pw, ph, { r: 14, stroke: ab.col });
    WB.drawFruit(ctx, powSel, px + 40, py + 42, 52, time); WB.drawIcon(ctx, powSel, px + pw - 40, py + 40, 40);
    text(ab.name, px + 78, py + 26, 22, '#fff', 'left', 4); text(gd[0], px + 78, py + 50, 13.5, '#ffe9a8', 'left', 3);
    let y = py + 82; y += paragraph(gd[1], px + 16, y, pw - 32, 13, '#dfe8ff', 17) + 6;
    for (let L = 0; L < 5; L++) {
      const ls = wrapLines(gd[2][L], pw - 86, 12.5), h = Math.max(30, ls.length * 16 + 10);
      ctx.fillStyle = 'rgba(255,255,255,.06)'; U.rr(ctx, px + 10, y - 2, pw - 20, h, 8); ctx.fill();
      ctx.fillStyle = L === 4 ? '#ff9a3c' : ab.col; ctx.beginPath(); ctx.arc(px + 32, y + h / 2 - 2, 14, 0, PI2); ctx.fill(); text(String(L + 1), px + 32, y + h / 2 - 1, 15, '#10162e', 'center');
      ls.forEach(function (l, i) { text(l, px + 56, y + 9 + i * 16, 12.5, '#fff', 'left', 3); });
      y += h + 4;
    }
    text('Choisis un fruit pour voir ses 5 niveaux.', X0 + 14 + 160, 66 + 4 * (cs + 6) + 12, 12.5, '#cfe0ff', 'center', 3);
  };

  const HELP = [
    ['joystick', 'Stick de gauche : se déplacer. Stick d\'attaque rond, en bas à droite : glisse une capacité dedans, puis pousse-le vers l\'ennemi pour l\'utiliser.'],
    ['bomb', 'Bouton bombe, en bas à droite : une pression lance une bombe sur l\'ennemi le plus proche. Tu en as 5 par partie.'],
    ['spark', 'Ramasse les fruits au sol pour remplir tes cases, à l\'extrême droite. Niveaux 1 à 6 : une capacité dans le stick. Niveaux 7 à 10 : jusqu\'à 5 en même temps. 5 utilisations, puis recharge.'],
    ['trophy', 'Chaque élimination fait monter le niveau de la capacité utilisée, jusqu\'au niveau 5.'],
    ['heart', 'Évite l\'eau, les flammes et les araignées. Les sbires noirs et les boss rouges attaquent tout le monde.'],
    ['coin', 'Les pièces achètent des tenues. Ton niveau monte avec tes éliminations (voir les règles), jusqu\'au niveau 10, pour tous tes personnages.']
  ];
  screens.help = function (time) {
    const W = U.VW; bg(time); topBar('Commandes', 'settings');
    HELP.forEach(function (h, i) {
      const y = 74 + i * 62; panel(W / 2 - 400, y, 800, 54, { r: 12 });
      if (h[0] === 'joystick') { ctx.strokeStyle = '#9ad8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2 - 370, y + 27, 16, 0, PI2); ctx.stroke(); ctx.fillStyle = '#9ad8ff'; ctx.beginPath(); ctx.arc(W / 2 - 370, y + 27, 7, 0, PI2); ctx.fill(); }
      else if (h[0] === 'spark') WB.drawIcon(ctx, 'fire', W / 2 - 370, y + 27, 30); else WB.drawIcon(ctx, h[0], W / 2 - 370, y + 27, 30);
      const ls = wrapLines(h[1], 730, 13.5), y0 = y + 27 - (ls.length - 1) * 9; ls.forEach(function (l, k) { text(l, W / 2 - 340, y0 + k * 18, 13.5, '#fff', 'left', 3); });
    });
    text('Clavier : ZQSD ou flèches pour bouger, souris pour viser, clic pour la bombe, touches 1 à 6 pour les capacités, P pour la pause.', W / 2, 74 + 6 * 62 + 14, 13.5, '#cfe0ff', 'center', 3);
  };

  // ---------- boucle d'affichage des écrans ----------
  U.frame = function (dt, time) {
    // revérifie la taille réelle de l'écran à chaque image : sans cela, une rotation dont l'événement est perdu laisse le jeu bloqué sur l'écran « Tourne ton appareil »
    if ((cv.clientWidth || window.innerWidth) !== U.seenW || (cv.clientHeight || window.innerHeight) !== U.seenH) U.resize();
    U.t += dt; if (U.toast) { U.toast.t -= dt; if (U.toast.t <= 0) U.toast = null; }
    ctx.setTransform(U.dpr, 0, 0, U.dpr, 0, 0);
    ctx.clearRect(0, 0, U.W, U.H);
    if (U.screen === 'game' || U.screen === 'results') { U.gameFrame(dt, time); }
    else {
      ctx.save(); ctx.scale(U.S, U.S); btns = []; hover = null;
      (screens[U.screen] || screens.menu)(time);
      if (mouseX >= 0) for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (mouseX >= b.x && mouseX <= b.x + b.w && mouseY >= b.y && mouseY <= b.y + b.h) { hover = b; break; } }
      ctx.restore();
    }
    if (U.H > U.W * 1.05) { // portrait : demander de tourner
      ctx.fillStyle = 'rgba(6,10,28,.96)'; ctx.fillRect(0, 0, U.W, U.H);
      ctx.save(); ctx.translate(U.W / 2, U.H / 2); const s = Math.min(U.W, U.H) / 360; ctx.scale(s, s);
      ctx.rotate(Math.sin(time * 2) * 0.35 - Math.PI / 2 * 0); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; rr(ctx, -50, -80, 100, 160, 14); ctx.stroke();
      ctx.restore();
      ctx.font = 'bold 20px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('Tourne ton appareil en mode paysage', U.W / 2, U.H / 2 + Math.min(U.W, U.H) * 0.4);
      ctx.font = '15px ' + FONT; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText('Le jeu démarre tout seul dès que l\'écran est à l\'horizontale', U.W / 2, U.H / 2 + Math.min(U.W, U.H) * 0.4 + 28);
    }
  };

  U.tryLandscape = function () {
    try { const el = document.documentElement; if (el.requestFullscreen && !document.fullscreenElement && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) el.requestFullscreen().catch(function () {}); } catch (e) {}
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); } catch (e) {}
  };

  // ---------- pointeurs ----------
  U.touches = {};
  function findBtn(x, y) {
    // zone de toucher : au moins 44 px réels de côté (marge ajoutée autour des petits boutons, 6 unités au plus)
    const need = 44 / U.S;
    for (let i = btns.length - 1; i >= 0; i--) {
      const b = btns[i]; if (b.off) continue;
      const sx = b.w < need ? Math.min(10, (need - b.w) / 2) : 0, sy = b.h < need ? Math.min(10, (need - b.h) / 2) : 0;
      if (x >= b.x - sx && x <= b.x + b.w + sx && y >= b.y - sy && y <= b.y + b.h + sy) return b;
    }
    return null;
  }
  U.findBtn = findBtn;
  U.setButtons = function (l) { btns = l; };
  function onPointer(kind, e) {
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, x = px / U.S, y = py / U.S;
    if (e.pointerType === 'touch') WB.input.touch = true;
    if (e.pointerType === 'mouse') { mouseX = x; mouseY = y; U.mousePx = px; U.mousePy = py; }
    if (kind === 'down') WB.snd.unlock();
    if (U.H > U.W * 1.05) { if (kind === 'down') { U.resize(); U.tryLandscape(); } else if (U.resetSticks) U.resetSticks(); return; }
    if (U.screenPointer && U.screenPointer(kind, x, y, e)) return;
    if (U.screen === 'game' || U.screen === 'results') { U.gamePointer(kind, e, px, py, x, y); return; }
    const AR = U.__arenaRect;
    if (AR && performance.now() - AR.t < 250 && U.screen !== 'game' && U.screen !== 'results') {   // glisser pour faire défiler les arènes (tactile et souris)
      if (kind === 'down' && x >= AR.x && x <= AR.x + AR.w && y >= AR.y && y <= AR.y + AR.h) U.__arenaDrag = { x0: x, s0: arenaScroll, moved: false };
      else if (kind === 'move' && U.__arenaDrag) { const d = U.__arenaDrag, dx = x - d.x0; if (Math.abs(dx) > 14) d.moved = true; if (d.moved) arenaScroll = Math.max(0, Math.min(AR.max, Math.round(d.s0 - dx / 280))); }
      else if (kind === 'up' && U.__arenaDrag) { const d = U.__arenaDrag; U.__arenaDrag = null; if (d.moved) { pressed = null; return; } }
    }
    if (kind === 'down') { pressed = findBtn(x, y); if (U.screen === 'title' && !pressed) { WB.snd.unlock(); U.tryLandscape(); U.go('menu'); } }
    else if (kind === 'up') { const b = pressed; pressed = null; const cur = findBtn(x, y); if (b && cur && U.sameBtn(b, cur) && cur.fn) { if (cur.snd !== false) WB.snd.play('click'); cur.fn(); } }
  }
  U.pressedBtn = function () { return pressed; };
  U.setPressed = function (b) { pressed = b; };
  U.getHover = function () { return hover; };
  U.buttons = function () { return btns; };
  U.mouse = function () { return { x: mouseX, y: mouseY }; };
  U.ctxTransform = function () { ctx.save(); ctx.scale(U.S, U.S); btns = []; };
  U.resetBtns = function () { btns = []; hover = null; };
  U.endTransform = function () {
    if (mouseX >= 0) for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (mouseX >= b.x && mouseX <= b.x + b.w && mouseY >= b.y && mouseY <= b.y + b.h) { hover = b; break; } }
    ctx.restore();
  };
  U.onPlatformPause = function (p) { U.platformPaused = p; if (WB.G && U.screen === 'game' && p) U.paused = true; };
})(window.WB);
