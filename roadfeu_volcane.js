'use strict';
// Road Game, niveau 4 (Royaume du Feu) : VOLCANE, général fidèle, destructeur, gantelets de basalte.
// Corps dessiné en code (pièces pré-rendues : plaques de basalte arrondies, lave visible entre les plaques, tatouages de feu animés, flammes vivantes).
// Capacités (voir CAPACITES_NIVEAU4_FEU.md) :  1 Veines du volcan   2 Poing du cratère   3 Avalanche de basalte.
// Toutes les valeurs de combat ci-dessous sont PROVISOIRES (à valider par l'auteur). Jamais la même capacité 3 fois de suite.
window.WB = window.WB || {};
(function (WB) {
  const TAU = Math.PI * 2, FX = WB.fire, H = WB.ROAD_H, FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY;
  const { dist, hurt, steer, stop, face, setSt, cdReady, players } = H, snd = H.snd;
  const ease = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u;
  WB.BOSS_CLS.volcane = 1;
  FP.volcane = { name: 'Volcane', hp: 9500, r: 46, speed: 150, aggro: 1500, dmg: 34, scale: 0.72, mini: true, corpse: 2.2,
    c1Wind: 0.9, c1Warn: 0.5, c1Step: 0.12, c1N: 8, c1Gap: 64, c1W: 88, c1Mul: 1.5, c1Rec: 1.0, c1Cd: 7, c1Crust: 4, c1CrustMul: 0.25,
    c2Wind: 1.1, c2Lock: 0.3, c2Steps: 3, c2Step: 130, c2Dur: 0.9, c2W: 100, c2Mul: 1.3, c2CrR: 120, c2CrMul: 1.8, c2Rec: 1.2, c2Cd: 9, c2Pool: 4,
    c3Wind: 1.6, c3Up: 0.35, c3Air: 1.2, c3Lock: 0.3, c3R: 210, c3Mul: 2.6, c3Blocks: 6, c3BlockR: 40, c3Burn: 6, c3Rec: 2.6, c3Cd: 16, tickMul: 0.25, tick: 0.5,
    wRatio: 1.5, flame: '#ff9a1a', revT: 3.4, revHp: 0.4, revC3: 5 };   // wRatio, revT, revHp, revC3 : valeurs provisoires (vie de l'âme = arme, en multiple de la vie du général ; durée à terre, vie au retour, délai avant la prochaine Avalanche)

  // ---------- pièces du corps (construites au premier dessin) ----------
  let PT = null;
  function build() {
    const o = (arr) => arr, P = {};
    const torso = [[-58, -62], [-30, -72], [30, -72], [58, -62], [64, -34], [44, -6], [24, 20], [15, 32], [-15, 32], [-24, 20], [-44, -6], [-64, -34]];
    P.torsoF = FX.part({ outline: torso, seed: 11, cell: 40, gap: 3.4, hot: [[0, -20, 60]], tattoo: [
      [0, -62, -18, -40, -22, -14, -4, 8, 0, 0], [0, -62, 18, -40, 22, -14, 4, 8, 0, 0], [-40, -50, -52, -30, -38, -8, -28, 12], [40, -50, 52, -30, 38, -8, 28, 12],
      [-14, 10, -4, 20, 6, 20, 14, 10], [-30, -40, -20, -30, -12, -34, -8, -22], [30, -40, 20, -30, 12, -34, 8, -22]] });
    P.torsoB = FX.part({ outline: torso, seed: 23, cell: 38, gap: 3.4, hot: [[0, 0, 70]], tattoo: [
      [0, -64, 6, -30, -6, 0, 0, 30], [-36, -48, -20, -30, -34, -10, -18, 10], [36, -48, 20, -30, 34, -10, 18, 10], [-44, -10, -30, 0, -26, 16, -14, 26], [44, -10, 30, 0, 26, 16, 14, 26]] });
    P.head = FX.part({ outline: [[0, -32], [9, -16], [13, 0], [10, 14], [0, 24], [-10, 14], [-13, 0], [-9, -16]], seed: 31, cell: 16, gap: 2.2, tattoo: [[0, -28, -4, -14, 4, -4, 0, 8], [-9, -4, -6, 6, -3, 12, 0, 16], [9, -4, 6, 6, 3, 12, 0, 16]] });
    P.paul = FX.part({ outline: [[-26, -6], [-14, -22], [8, -26], [26, -12], [30, 8], [14, 24], [-10, 24], [-24, 12]], seed: 41, cell: 20, gap: 2.8, tattoo: [[-20, -4, -8, -16, 8, -14, 20, -2], [-16, 10, -4, 16, 8, 14, 18, 6]] });
    P.upper = FX.part({ outline: [[-17, -8], [0, -12], [18, -8], [28, 16], [24, 42], [15, 64], [0, 68], [-15, 64], [-24, 42], [-28, 16]], seed: 51, cell: 22, gap: 2.8, tattoo: [[-10, -2, -16, 16, -6, 32, -10, 50], [10, -2, 16, 16, 6, 32, 10, 50], [0, 2, 4, 20, -4, 34, 0, 48]] });
    P.fore = FX.part({ outline: [[-24, 0], [0, -5], [24, 0], [33, 26], [27, 52], [21, 70], [0, 74], [-21, 70], [-27, 52], [-33, 26]], seed: 61, cell: 24, gap: 3, tattoo: [[-16, 2, -22, 18, -14, 32, -16, 46], [16, 2, 22, 18, 14, 32, 16, 46], [0, 4, -6, 18, 6, 30, 0, 42]] });
    P.hand = FX.part({ outline: [[-17, -12], [0, -17], [17, -12], [19, 6], [9, 18], [-9, 18], [-19, 6]], seed: 71, cell: 14, gap: 2, tattoo: [[-10, -8, -4, 0, 4, 0, 10, -8]] });
    P.plate = [81, 82, 83].map(s => FX.part({ outline: [[0, 0], [12, 6], [9, 34], [0, 66], [-9, 34], [-12, 6]], seed: s, cell: 70, gap: 2.2, tattoo: [[0, 4, -2, 16, 2, 26, 0, 36]] }));
    return P;
  }

  // ---------- poses ----------
  // Chaque état donne : dy (hauteur), lean (inclinaison), sq (écrasement vertical), tw (torsion : largeur du torse), hx/hy (tête), et l'état de chaque bras.
  const A = (sa, eb, fw, heat, fist) => ({ sa: sa, eb: eb, fw: fw || 0, heat: heat == null ? 0.3 : heat, fist: fist || 0 });
  const back = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; const c1 = 2.2; return 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };   // easeOutBack : dépasse puis revient
  function pose(R, o) {
    const t = o.t, st = R.st || 'idle', u = R.sd > 0 ? 1 - Math.max(0, R.tm || 0) / R.sd : 0, bw = Math.sin(t * 2.2), fx = R.fx || 0;
    const P0 = { dy: 0, lean: 0, sq: 1, tw: 1, hx: 0, hy: 0, plate: 0, wm: 'back', out: 0, mv: o.moving ? (fx >= 0 ? 1 : -1) : 0 };
    let L = A(0.5 + 0.04 * bw, 0.45, 0, 0.3), Rr = A(0.5 - 0.04 * bw, 0.45, 0, 0.3);
    P0.lean = 0.025 * Math.sin(t * 1.3); P0.sq = 1 + 0.012 * bw; P0.hx = fx * 4; P0.hy = -1.5 * bw;
    if (o.moving) { const w = Math.sin(t * 6); L.sa += 0.12 * w; Rr.sa -= 0.12 * w; P0.lean = 0.07 * (fx >= 0 ? 1 : -1) + 0.03 * w; P0.dy = -3 * Math.abs(w); P0.tw = 1 - 0.05 * w; P0.plate = -0.2 * (fx >= 0 ? 1 : -1); }
    let e;
    switch (st) {
      case 'c1w': e = ease(Math.min(1, u * 1.3));                                           // il se ramasse, les poings montent au-dessus de la tête, tout chauffe
        P0.dy = 20 * ease(Math.min(1, u * 2)); P0.sq = 1 - 0.1 * ease(u * 2); P0.tw = 1 + 0.06 * e; P0.hy = 6 * e; P0.lean = 0.03 * Math.sin(u * 30) * u;
        L = A(lerp(0.5, 2.3, e), lerp(0.45, -0.8, e), 0, u, u > 0.3 ? 1 : 0); Rr = A(L.sa, L.eb, 0, u, L.fist); break;
      case 'c1s': e = back(Math.min(1, u * 1.6));                                            // chute des poings : très rapide, dépasse, rebondit
        P0.dy = lerp(20, 30, ease(u * 2)); P0.sq = 1 - 0.14 * Math.sin(Math.min(1, u * 2) * Math.PI * 0.5); P0.tw = 1.08; P0.hy = 10;
        L = A(lerp(2.3, 0.4, e), lerp(-0.8, 0.1, e), e, 1, 1); Rr = A(L.sa, L.eb, e, 1, 1); break;
      case 'c1r': e = u;                                                                       // essoufflé, poings plantés, épaules qui se soulèvent
        P0.dy = 30 - 12 * ease(Math.max(0, u - 0.6) * 2.5) + 2 * Math.sin(t * 9); P0.sq = 0.92 + 0.02 * Math.sin(t * 9); P0.hy = 8 - 6 * u; P0.plate = 0.15;
        L = A(0.4 + 0.04 * Math.sin(t * 9), 0.1, 1 - 0.4 * u, 1 - 0.7 * u, 1); Rr = A(L.sa, 0.1, L.fw, L.heat, 1); break;
      case 'die': { const h = ease(Math.min(1, u / 0.2)), k = ease(Math.max(0, (u - 0.2) / 0.8)), j = h * (1 - k);   // rejeté en arrière, puis il s'affaisse, bras morts
        P0.dy = -8 * j + 48 * k; P0.sq = 1 + 0.05 * j - 0.13 * k; P0.lean = -0.2 * j + 0.13 * k; P0.tw = 1 + 0.06 * j - 0.04 * k; P0.hy = -8 * j + 20 * k; P0.hx = 0;
        L = A(lerp(0.5, Math.abs(fx) > 0.62 ? 0.75 : 1.5, j) * (1 - (Math.abs(fx) > 0.62 ? 0.9 : 0.55) * k), lerp(0.45, -0.3, j) * (1 - 0.8 * k), 0, 1 - k, 0); Rr = A(L.sa, L.eb, 0, 1 - k, 0); break; }
      case 'c2w': e = ease(u);                                                                // le poing droit recule et se charge, le gauche garde, le corps se tourne
        P0.dy = 10 * e; P0.lean = -0.16 * e; P0.tw = 1 - 0.14 * e; P0.sq = 1 - 0.05 * e; P0.hx = -fx * 3; P0.hy = 3 * e;
        Rr = A(lerp(0.5, 1.5, e), lerp(0.45, 1.7, e), 0, u, u > 0.2 ? 1 : 0); L = A(lerp(0.5, 0.9, e), lerp(0.45, 1.0, e), 0.3 * e, 0.5 + 0.3 * u, 1); break;
      case 'c2s': { const ph = u * FP.volcane.c2Steps, fr = ph - Math.floor(ph), k = Math.sin(fr * Math.PI), land = fr < 0.18 ? 1 - fr / 0.18 : 0;   // trois pas : il monte, retombe lourdement
        P0.dy = 6 - 12 * k + 10 * land; P0.sq = 1 - 0.1 * land + 0.04 * k; P0.lean = -0.18 + 0.05 * Math.sin(ph * Math.PI * 2); P0.tw = 0.88; P0.hy = 4 + 4 * land; P0.plate = 0.2;
        Rr = A(1.5, 1.7 + 0.1 * land, 0, 1, 1); L = A(0.9, 1.0, 0.3, 0.7, 1); break; }
      case 'c2h': e = back(Math.min(1, u * 2.2));                                              // le coup part très vite, tout le corps suit
        P0.dy = 14; P0.lean = lerp(-0.18, 0.2, e); P0.tw = lerp(0.88, 1.12, e); P0.sq = 0.96; P0.hy = 6;
        Rr = A(lerp(1.5, 0.3, e), lerp(1.7, 0.05, e), e, 1, 1); L = A(0.9, 1.0, 0.3, 0.7, 1); break;
      case 'c2r': P0.dy = 16 - 4 * ease(u); P0.lean = 0.18 - 0.1 * ease(u); P0.tw = 1.1; P0.sq = 0.95; P0.hy = 6;
        Rr = A(0.3, 0.05, 1, 0.9 - 0.4 * u, 1); L = A(0.7, 0.9, 0.3, 0.4, 1); break;
      case 'c3w': { e = ease(Math.min(1, u * 1.15));                                          // il tend le bras dans le dos, tire l'arme, la fait tourner devant lui
        P0.dy = 26 * ease(Math.min(1, u * 1.4)); P0.sq = 1 - 0.18 * e; P0.tw = 1 + 0.1 * e; P0.hy = 6 * e; P0.plate = 0.3 * e;
        const d = ease(Math.min(1, u / 0.55)), sw = ease(Math.max(0, (u - 0.55) / 0.45));
        L = A(lerp(0.5, 0.9, e), 0.3, 0, u, 1);
        if (u < 0.55) { Rr = A(lerp(0.5, 2.75, d), lerp(0.45, -0.1, d), 0, 0.6 + 0.4 * d, 1); P0.wm = 'draw'; P0.out = d; P0.lean = 0.12 * d; }
        else { Rr = A(lerp(2.75, 2.35, sw), lerp(-0.1, -0.6, sw), 0, 1, 1); Rr.wp = 1; P0.wm = 'held'; P0.lean = 0.12 * (1 - sw); }
        break; }
      case 'c3j': e = ease(u); P0.dy = lerp(26, -30, e); P0.sq = lerp(0.8, 1.22, e); P0.tw = 0.92; P0.plate = -0.3; P0.wm = 'held';
        L = A(lerp(0.9, 2.4, e), lerp(0.3, -0.6, e), 0, 1, 1); Rr = A(lerp(2.35, 2.4, e), -0.6, 0, 1, 1); Rr.wp = 1; break;
      case 'c3a': case 'c3d': P0.dy = -30; P0.sq = 1.2; P0.tw = 0.92; P0.wm = 'held'; L = A(2.4, -0.6, 0, 1, 1); Rr = A(2.4, -0.6, 0, 1, 1); Rr.wp = 1; break;
      case 'c3l': e = back(Math.min(1, u * 2.5)); P0.wm = 'held';
        P0.dy = lerp(-10, 30, ease(u * 3)); P0.sq = 1 - 0.22 * Math.sin(Math.min(1, u * 3) * Math.PI * 0.6); P0.tw = 1.12; P0.hy = 10;
        L = A(lerp(2.4, 0.4, e), lerp(-0.6, 0.1, e), e, 1, 1); Rr = A(lerp(2.4, 0.4, e), lerp(-0.6, 0.1, e), e, 1, 1); Rr.wp = 1; break;
      case 'c3r': { P0.dy = 30 - 14 * ease(Math.max(0, u - 0.8) * 5) + 2 * Math.sin(t * 8); P0.sq = 0.92; P0.hy = 8 - 5 * u; P0.plate = 0.15;
        L = A(0.4, 0.1, 1 - 0.4 * u, 1 - 0.6 * u, 1); Rr = A(0.4, 0.1, L.fw, L.heat, 1);
        if (u < 0.8) { Rr.wp = 1; P0.wm = 'held'; } else { P0.wm = 'draw'; P0.out = 1 - ease((u - 0.8) / 0.2); Rr.sa = lerp(0.4, 2.2, ease((u - 0.8) / 0.2)); } break; }
    }
    return Object.assign(P0, { L: L, R: Rr });
  }

  // ---------- dessin ----------
  function drawPlate(c, P, i, t, sx, air) {
    const k = i - 3, swing = Math.sin(t * 2 + i) * 0.06 + (air || 0) * (0.4 + Math.abs(k) * 0.1) * (k < 0 ? -1 : 1) * 0.5;
    c.save(); c.translate(k * 11 * sx, 28 + Math.abs(k) * 1.5); c.rotate(-k * 0.07 + swing); c.scale(1, 1.1 - Math.abs(k) * 0.12); FX.drawPart(c, P.plate[i % 3], t + i, 0.5); c.restore();
  }
  function drawBelt(c, t, sx) {
    for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5, x = u * 62 * sx, y = 28 + Math.cos(u * Math.PI) * 6 + 2, r = 7.5 - Math.abs(u) * 2.6;
      const g = c.createRadialGradient(x - 2, y - 2, 1, x, y, r + 1); g.addColorStop(0, '#9a9a82'); g.addColorStop(0.6, '#6a6a58'); g.addColorStop(1, '#34332c');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,120,30,.55)'; c.lineWidth = 1.4; c.stroke(); }
  }
  function drawFinger(c, a, len, w, heat) {
    c.save(); c.rotate(a); c.lineCap = 'round'; c.strokeStyle = '#120a0b'; c.lineWidth = w + 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, len); c.stroke();
    c.strokeStyle = '#2f2830'; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, len); c.stroke();
    c.strokeStyle = 'rgba(255,' + (110 + heat * 120 | 0) + ',30,' + (0.4 + 0.5 * heat) + ')'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-w * 0.2, 2); c.lineTo(-w * 0.2, len - 1); c.stroke(); c.restore();
  }
  function drawHand(c, P, A_, t, ph) {
    const open = 1 - A_.fist;
    c.save();
    if (open > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, 8, 0, 0, 8, 26); g.addColorStop(0, 'rgba(255,240,150,' + (0.55 + 0.35 * A_.heat) * open + ')'); g.addColorStop(0.5, 'rgba(255,130,30,' + 0.5 * open + ')'); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 8, 26, 0, TAU); c.fill(); c.restore(); }
    for (let i = 0; i < 4; i++) { const sp = (i - 1.5) * 0.3, a = sp * open + (i - 1.5) * 0.04, len = lerp(20, 9, A_.fist); c.save(); c.translate((i - 1.5) * 8, 14); drawFinger(c, a, len, 7.2, A_.heat); c.restore(); }
    FX.drawPart(c, P.hand, t + ph, 0.5 + A_.heat * 0.5);
    c.save(); c.translate(-14 * (ph ? 1 : -1), 4); drawFinger(c, (ph ? 1 : -1) * lerp(-0.9, -0.2, A_.fist), lerp(15, 7, A_.fist), 7, A_.heat); c.restore();
    if (A_.heat > 0.55) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,230,140,' + (A_.heat - 0.55) * 0.9 + ')'; c.beginPath(); c.arc(0, 2, 17, 0, TAU); c.fill(); c.restore(); }
    FX.tuft(c, 0, -12, 14 + 22 * A_.heat * A_.heat, t, ph + 3, 1);
    c.restore();
  }
  let CAP = null;   // pendant le dessin d'un Volcane en jeu : relève où se trouve réellement l'arme (poignée → tête), en repère local du général
  function capture(c) { if (!CAP) return; const M = CAP.inv.multiply(c.getTransform()), a = M.transformPoint(new DOMPoint(0, 0)), b = M.transformPoint(new DOMPoint(0, -255)); CAP.R.wseg = [a.x, a.y, b.x, b.y]; }
  function drawArm(c, P, side, view, sx, a, t) {
    const sgn = side, k = view === 's' ? -1 : -sgn, sh = (view === 's' ? 0 : sgn * 68 * sx), fwS = 1 + 0.35 * a.fw;
    c.save(); c.translate(sh + (view === 's' ? sgn * 10 : 0), -50); c.rotate(k * a.sa); c.scale(fwS, fwS);
    FX.drawPart(c, P.upper, t + sgn, 0.7); c.translate(0, 62); c.rotate(-k * a.eb);
    FX.drawPart(c, P.fore, t + sgn * 2, 0.8);
    c.save(); c.translate(0, 58); c.lineCap = 'round';                                   // bandage de poignet
    for (let i = 0; i < 4; i++) { const y = i * 5 - 2; c.strokeStyle = i % 2 ? '#a58a5c' : '#c9ad7a'; c.lineWidth = 5; c.beginPath(); c.moveTo(-24 + i, y + 1); c.quadraticCurveTo(0, y + 5 + (i % 2) * 2, 24 - i, y - 1); c.stroke(); }
    c.strokeStyle = 'rgba(60,35,15,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-24, 14); c.quadraticCurveTo(0, 18, 24, 12); c.stroke(); c.restore();
    c.save(); c.translate(0, 76); drawHand(c, P, a, t, sgn > 0 ? 1 : 0);
    if (a.wp) { c.rotate(Math.PI); c.translate(0, -6); c.scale(0.8, 0.8); capture(c); FX.weapons.volcane(c, t, true); }
    c.restore();
    FX.tuft(c, 0, 20, 22, t, sgn + 6, 2);
    if (a.fw > 0.25 && a.heat > 0.7) { c.save(); c.translate(0, 76); FX.flame(c, 0, 4, 16 + 14 * a.fw, t * 1.5, sgn + 9, { dx: 0, dy: -1, len: 4.4, n: 7, smoke: true }); c.restore(); }                                             // flammes sur l'avant-bras
    c.restore();
  }
  function drawHead(c, P, view, sx, t, heat) {
    c.save(); c.translate(0, -98); c.scale(1.2, 1.2);
    FX.flame(c, -9, -20, 15 + 8 * heat, t, 1, { dx: -0.3, dy: -1, len: 3.6 }); FX.flame(c, 9, -20, 15 + 8 * heat, t, 2.4, { dx: 0.3, dy: -1, len: 3.6 }); FX.flame(c, -18, -12, 9 + 5 * heat, t, 7, { dx: -0.7, dy: -1, len: 3 }); FX.flame(c, 18, -12, 9 + 5 * heat, t, 8, { dx: 0.7, dy: -1, len: 3 });     // couronne de feu
    FX.flame(c, 0, -26, 19 + 8 * heat, t, 4, { dx: 0, dy: -1, len: 4.2, smoke: true });
    c.scale(0.9 + 0.1 * sx, 1); FX.drawPart(c, P.head, t, 0.8);
    if (view !== 'b') {
      c.save(); c.globalCompositeOperation = 'lighter'; const eyes = view === 'f' ? [-5.5, 5.5] : [4]; for (const ex of eyes) { const g = c.createRadialGradient(ex, -2, 0, ex, -2, 12); g.addColorStop(0, 'rgba(255,255,220,1)'); g.addColorStop(0.4, 'rgba(255,190,60,.8)'); g.addColorStop(1, 'rgba(255,90,10,0)'); c.fillStyle = g; c.beginPath(); c.arc(ex, -2, 12, 0, TAU); c.fill(); }
      c.restore(); c.fillStyle = '#fff6c8'; for (const ex of eyes) { c.beginPath(); c.ellipse(ex, -2, 3.4, 1.3, ex > 0 ? -0.35 : 0.35, 0, TAU); c.fill(); }
    }
    c.restore();
  }
  function shards(c, t, seed) {
    for (let i = 0; i < 9; i++) { const ph = (t * 0.35 + i * 0.113 + seed) % 1, x = Math.sin(i * 5.1 + seed * 7) * 62, y = 48 + ph * 70, s = 4 + (i % 3) * 2.2, a = (1 - ph) * 0.95;
      c.save(); c.translate(x, y); c.rotate(t * 1.5 + i); c.globalAlpha = a; c.fillStyle = '#2b242a'; c.strokeStyle = 'rgba(255,140,40,.9)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.8, s * 0.7); c.lineTo(-s * 0.7, s * 0.5); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  }
  // flammes qui s'échappent du corps : vrai feu qui se tortille, fumée noire, flamme porteuse sous le bassin
  function flames(c, t, po, view, sx, R) {
    const heat = Math.max(po.L.heat, po.R.heat), lean = -po.mv * 0.6;
    const ems = [[-40, -42, -1], [40, -42, 1], [-18, -6, -1], [18, -6, 1], [-64, -26, -1], [64, -26, 1], [0, -64, 0], [-30, -62, -1], [30, -62, 1], [-8, 18, -1], [8, 18, 1]];
    for (let i = 0; i < ems.length; i++) { const e = ems[i], sw = Math.sin(t * 2.3 + i * 1.7); FX.flame(c, e[0] * sx, e[1], 9 + 8 * heat, t, i * 1.3 + 0.5, { dx: e[2] * 0.35 + lean + 0.1 * sw, dy: -1, len: 2.6 + 1.2 * heat, smoke: i % 2 === 0 }); }
    for (const sd of [-1, 1]) FX.smoke(c, sd * 20 * sx, 100, 11, t, sd + 4, { dx: sd * 0.5, dy: 0.7, a: 0.9 });                  // fumée noire sous le bassin, l'air se tord
    c.save(); c.translate(0, 94); FX.flame(c, 0, 0, 26 + 8 * heat + 4 * Math.sin(t * 9), t * 1.2, 2.2, { dx: 0, dy: 1, len: 2.1, n: 9 }); c.restore();
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const ph = (t * 0.9 + i * 0.37) % 1, x = (i - 2.5) * 10 * sx + lean * ph * 30, y = 110 + ph * 40; c.fillStyle = 'rgba(255,' + (150 - ph * 60 | 0) + ',30,' + (1 - ph) * 0.9 + ')'; c.beginPath(); c.ellipse(x, y, 2.4 * (1 - ph * 0.5), 4.5 * (1 - ph * 0.3), 0, 0, TAU); c.fill(); }
    c.restore();
  }
  // ---------- arme : la CALDEIRA, une petite caldeira montée sur une hampe (cratère évasé en anneaux de basalte, crochets, anneau de lave en orbite) ----------
  function ellBand(c, cx, cy, rx, ry, h, lit) {                      // anneau de basalte vu en perspective : flanc sombre, bord de lave
    const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, '#171116'); g.addColorStop(0.45, '#3a3037'); g.addColorStop(1, '#120c10');
    c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy + h, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy); c.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(cx, cy + h, rx, ry, 0, 0.05, Math.PI - 0.05); c.strokeStyle = 'rgba(255,' + (lit ? 130 : 60) + ',25,.95)'; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = '#0c0709'; c.lineWidth = 1; c.stroke();
  }
  FX.weapons = FX.weapons || {};
  FX.weapons.volcane = function (c, t, lit) {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    // hampe : veine de lave puis vertèbres de basalte
    c.strokeStyle = 'rgba(255,90,15,.45)'; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 56); c.lineTo(0, -196); c.stroke(); c.strokeStyle = lit ? '#ffb040' : '#7a2a10'; c.lineWidth = 5; c.stroke();
    for (let i = 0; i < 12; i++) { const y = 50 - i * 21, w = 8 + (i % 2) * 2.5; FX.round(c, [[-w, y], [0, y - 3], [w, y], [w * 0.8, y - 17], [0, y - 20], [-w * 0.8, y - 17]]); const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#171116'); g.addColorStop(0.5, '#41373d'); g.addColorStop(1, '#120c10'); c.fillStyle = g; c.fill(); c.strokeStyle = '#0c0709'; c.lineWidth = 1.2; c.stroke(); }
    c.fillStyle = '#c9ad7a'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-9, -4 + i * 6); c.quadraticCurveTo(0, 0 + i * 6, 9, -4 + i * 6); c.lineTo(9, 0 + i * 6); c.quadraticCurveTo(0, 4 + i * 6, -9, 0 + i * 6); c.closePath(); c.fillStyle = i % 2 ? '#a58a5c' : '#c9ad7a'; c.fill(); }
    // talon : pointe recourbée à anneaux
    c.beginPath(); c.moveTo(-8, 56); c.bezierCurveTo(-10, 76, 4, 90, 14, 104); c.bezierCurveTo(8, 86, 8, 72, 8, 56); c.closePath(); c.fillStyle = '#2a2328'; c.fill(); c.strokeStyle = 'rgba(255,120,30,.9)'; c.lineWidth = 1.6; c.stroke();
    c.translate(0, -84);
    // anneau de lave en orbite (arrière)
    const orb = (back) => { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const a = t * 1.6 + i * TAU / 14, dep = Math.sin(a); if ((dep < 0) !== back) continue; c.strokeStyle = 'rgba(255,' + (150 + 60 * dep | 0) + ',40,' + (0.35 + 0.35 * Math.abs(dep)) + ')'; c.lineWidth = 3.2; c.beginPath(); c.ellipse(0, -150, 66, 17, 0, a, a + 0.3); c.stroke(); }
      for (let k = 0; k < 3; k++) { const a = -t * 1.1 + k * 2.09, dep = Math.sin(a); if ((dep < 0) !== back) continue; const x = Math.cos(a) * 66, y = -150 + dep * 17, r = 5 + 2 * (dep + 1); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#2a2328'; c.strokeStyle = 'rgba(255,130,30,.95)'; c.lineWidth = 1.6; FX.round(c, [[x - r, y - r * 0.6], [x + r * 0.7, y - r * 0.8], [x + r, y + r * 0.5], [x - r * 0.5, y + r * 0.8]]); c.fill(); c.stroke(); } c.restore(); };
    orb(true);
    // crochets arrière
    const hook = (a, back) => { const x0 = Math.cos(a) * 44, y0 = -182 + Math.sin(a) * 12; c.beginPath(); c.moveTo(x0 - 5, y0); c.bezierCurveTo(x0 + Math.cos(a) * 26, y0 + 4, x0 + Math.cos(a) * 34, y0 - 26, x0 + Math.cos(a) * 14, y0 - 46); c.bezierCurveTo(x0 + Math.cos(a) * 20, y0 - 22, x0 + Math.cos(a) * 10, y0 - 8, x0 + 5, y0); c.closePath(); c.fillStyle = '#26202a'; c.fill(); c.strokeStyle = 'rgba(255,130,30,.9)'; c.lineWidth = 1.6; c.stroke(); };
    for (const a of [3.6, 4.3, 5.4, 5.9]) hook(a, true);
    // cratère : cinq anneaux qui s'évasent, ouverture de lave
    for (let k = 0; k < 5; k++) ellBand(c, 0, -118 - k * 12, 12 + k * 7.5, (12 + k * 7.5) * 0.28, 12, lit);
    const rx = 12 + 4 * 7.5 + 2, cy = -118 - 4 * 12;
    c.beginPath(); c.ellipse(0, cy, rx, rx * 0.28, 0, 0, TAU); const lg = c.createRadialGradient(0, cy, 2, 0, cy, rx); lg.addColorStop(0, lit ? '#fff1a0' : '#7a3a1a'); lg.addColorStop(0.5, lit ? '#ff8a20' : '#5a1c08'); lg.addColorStop(1, '#a01a05'); c.fillStyle = lg; c.fill(); c.strokeStyle = '#0c0709'; c.lineWidth = 1.4; c.stroke();
    for (const a of [0.3, 0.9, 2.2, 2.8]) hook(a + 0.2, false);
    orb(false);
    c.restore();
    if (lit) { FX.flame(c, 0, -250, 24, t, 5, { dx: 0, dy: -1, len: 3.4, smoke: true }); }
  };
  FX.generals = FX.generals || ['volcane'];
  function backWeapon(c, t, out, view) {     // arme rangée en diagonale dans le dos ; vue de face : poignée au-dessus de l'épaule, tête qui dépasse vers la hanche ; de dos : en miroir ; de profil : le long du dos
    const e = ease(out), sd = view === 's'; c.save(); if (view === 'b') c.scale(-1, 1);
    c.translate((sd ? -46 : 12) + e * (sd ? -4 : 44), (sd ? -52 : -54) - e * 62); c.rotate(lerp(sd ? Math.PI - 0.5 : Math.PI + 0.62, TAU + 0.35, e)); const k = lerp(0.58, 0.82, e); c.scale(k, k); capture(c); FX.weapons.volcane(c, t, e > 0.05); c.restore();
  }
  BD.volcane = function (c, o) {
    if (!PT) PT = build(); const P = PT, R = o.R || {}, t = o.t;
    CAP = o.R && o.corpse == null ? { R: R, inv: c.getTransform().inverse() } : null;
    if (R.st === 'fall') { const x = R.sd - R.tm, u = Math.min(1, x / 0.9) * Math.min(1, R.tm / 0.9) * 0.6; drawCorpse(c, P, Math.max(0, Math.min(1, u)), t); return; }
    if (o.corpse != null) { drawCorpse(c, P, Math.max(0, Math.min(1, o.corpse)), t); return; }
    const fx = R.fx == null ? 0 : R.fx, fy = R.fy == null ? 1 : R.fy, view = fy < -0.55 ? 'b' : (Math.abs(fx) > 0.62 ? 's' : 'f'), mir = view === 's' && fx < 0 ? -1 : 1;
    const po = pose(R, o), sx = (view === 's' ? 0.62 : 1) * po.tw, air = R.air || 0, bob = Math.sin(t * 2.1) * 4 * (1 - (R.quench || 0));
    if (air > 0.98) return;
    c.save(); c.globalAlpha *= 1 - air * 0.9; c.save(); c.fillStyle = 'rgba(0,0,0,' + (R.noW ? 0 : 0.3 * (1 - air)) + ')'; c.beginPath(); c.ellipse(0, 22, 58 - bob * 1.5, 13, 0, 0, TAU); c.fill(); c.restore();
    c.translate(0, -60 + bob + po.dy - air * 900); c.scale(mir, 1); c.rotate(po.lean * (view === 's' ? 1 : 0.6)); c.translate(0, 40); c.scale(1 + (1 - po.sq) * 0.7, po.sq); c.translate(0, -40);
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, -20, 10, 0, -20, 150); g.addColorStop(0, 'rgba(255,110,20,' + (R.noW ? 0 : 0.28 + 0.1 * Math.sin(t * 3)) + ')'); g.addColorStop(1, 'rgba(255,40,0,0)'); c.fillStyle = g; c.fillRect(-160, -170, 320, 340); c.restore();
    shards(c, t, 0.3);
    if (po.wm === 'back' && !R.noW && view !== 'b') backWeapon(c, t, 0, view);
    if (view === 's') drawArm(c, P, -1, view, sx, po.L, t);
    for (let i = 0; i < 7; i++) drawPlate(c, P, i, t, sx, po.plate);
    c.save(); c.scale(sx, 1); FX.drawPart(c, view === 'b' ? P.torsoB : P.torsoF, t, 0.9); c.restore();
    drawBelt(c, t, sx);
    if (po.wm === 'back' && !R.noW && view === 'b') backWeapon(c, t, 0, view);
    for (const s of view === 's' ? [0] : [-1, 1]) { c.save(); c.translate(s * 66 * sx, -54); FX.drawPart(c, P.paul, t + s, 0.6); FX.tuft(c, 0, -14, 26, t, s * 2 + 1, 2); c.restore(); }
    if (view === 's') { c.save(); c.translate(0, -54); FX.drawPart(c, P.paul, t, 0.6); FX.tuft(c, 0, -14, 26, t, 1, 2); c.restore(); }
    c.save(); c.translate(po.hx, po.hy); drawHead(c, P, view, sx, t, po.L.heat); c.restore();
    if ((R.quench || 0) < 1) { c.save(); c.globalAlpha *= 1 - (R.quench || 0); flames(c, t, po, view, sx, R); c.restore(); }
    if (po.wm === 'draw') backWeapon(c, t, po.out, view);
    if (view !== 's') { drawArm(c, P, -1, view, sx, po.L, t); drawArm(c, P, 1, view, sx, po.R, t); } else drawArm(c, P, 1, view, sx, po.R, t);
    if (!(R.quench > 0.5)) { FX.embers(c, 0, -20, 90, 190, t, 34, 0.2); FX.embers(c, 0, 40, 60, 140, t * 1.4, 18, 0.7); }
    c.restore();
  };
  function drawCorpse(c, P, u, t) {                    // s'effrite en blocs de basalte qui retombent, la lave s'éteint
    const rnd = FX.rng(5); c.save();
    for (let i = 0; i < 22; i++) { const a = rnd() * TAU, d = (10 + rnd() * 70) * (0.4 + u), x = Math.cos(a) * d, y = -50 + Math.sin(a) * d * 0.5 + u * u * 70 * (0.5 + rnd()), s = 8 + rnd() * 14;
      c.save(); c.translate(x, y); c.rotate(a + u * (rnd() * 4)); c.globalAlpha = Math.max(0, 1 - Math.max(0, u - 0.6) * 2.5); c.fillStyle = '#2a2328'; c.strokeStyle = 'rgba(255,' + (100 * (1 - u) + 40 | 0) + ',20,' + (1 - u) + ')'; c.lineWidth = 3; FX.round(c, [[-s, -s * 0.6], [s * 0.8, -s * 0.8], [s, s * 0.5], [-s * 0.5, s * 0.8]]); c.fill(); c.stroke(); c.restore(); }
    FX.embers(c, 0, 0, 60, 120, t, 16, 0.5); c.restore();
  }

  // ---------- cadran des 10 armes (HUD) : une flamme par arme, elle s'éteint quand le général meurt ----------
  FX.drawDial = function (ctx, G, cx, cy, rad, time) {
    const R = G.road, ids = FX.generals; ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(8,2,2,.55)'; ctx.beginPath(); ctx.arc(0, 0, rad + 14, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,150,50,.6)'; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, x = Math.cos(a) * rad, y = Math.sin(a) * rad, id = ids[i], w = id && FX.weapons[id];
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
      if (w) { const alive = R.foes.some(f => f.alive && f.road.cls === id); R.dialSeen = R.dialSeen || {}; if (alive) R.dialSeen[id] = 1; const lit = alive || !R.dialSeen[id]; ctx.scale(0.17, 0.17); ctx.translate(0, 43); w(ctx, time, lit); }
      else { ctx.strokeStyle = 'rgba(255,150,50,.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.stroke(); }
      ctx.restore(); }
    ctx.restore();
  };

  // ---------- IA ----------
  const go = (f, st, dur) => { setSt(f, st, dur); f.road.tm = dur; f.road.sd = dur; };

  // ---------- l'arme est l'âme : elle retient la vie du général ----------
  // Tuer Volcane ne suffit pas : tant que l'arme n'est pas brisée il se relève. Seuls les coups qui touchent L'ARME usent l'âme ; un coup
  // sur le corps n'use que le corps. L'arme n'est une cible que lorsqu'elle est sortie. Aucun texte ne l'indique au joueur.
  // Les attaques du jeu ne touchent que des combattants : l'arme sortie est donc représentée par deux cibles invisibles (tête et hampe),
  // placées là où elle est dessinée, sans visée automatique (le joueur doit viser lui-même).
  FP.feu_ame = { name: '', aggro: 1 };
  AI.feu_ame = function (G, f) { stop(f); };
  function drop(G, p) { p.alive = false; const i = G.F.indexOf(p); if (i >= 0) G.F.splice(i, 1); }
  function weaponTargets(G, f, on) {
    const R = f.road; let L = R.prox || [];
    if (!on || !R.wseg) { for (const p of L) drop(G, p); R.prox = null; return; }
    if (!L.length) L = R.prox = [[1, 48], [0.55, 26]].map(([u, r]) => {
      const p = G.mkFighter({ kind: 'minion', name: '', spec: null, team: 'S', level: 1, maxhp: 1e9, r: r, scale: 1, nslots: 0, x: f.x, y: f.y });
      p.road = { cls: 'feu_ame', st: 'idle', t: 0, cd: {}, owner: f, u: u }; p.noAim = true; p.noPush = true; p.pinned = true; p.hover = true; p.speed = 0; G.F.push(p); return p; });
    const w = R.wseg, k = f.scale;
    for (const p of L) { let u = p.road.u;
      for (;;) { p.x = f.x + (w[0] + (w[2] - w[0]) * u) * k; p.y = f.y + (w[1] + (w[3] - w[1]) * u) * k; if (u <= 0.15 || !G.world.solidAt(p.x, p.y)) break; u -= 0.08; }   // jamais enfoncée dans un mur
      p.vx = p.vy = p.kx = p.ky = 0; }
  }
  function hitSoul(G, f, part, amt, src, ab) {
    const R = f.road; if (!f.alive || !R.wExp || R.wBroken) return;
    if (R.sT === G.t && R.sP !== part && R.sS === src && R.sA === ab) return;   // une même explosion qui couvre tête et hampe ne compte qu'une fois
    R.sT = G.t; R.sP = part; R.sS = src; R.sA = ab;
    R.wHp -= f.res ? Math.min(amt * f.res.damageTaken, f.maxhp * f.res.hitCap) : amt;
    if (!(G.t - R.clang < 0.18)) { R.clang = G.t; snd('el_metal', 0.6); }         // bruit métallique quand l'âme est touchée
    if (R.wHp <= 0) { R.wHp = 0; R.wBroken = true; G.shake(14); G.fx('ring', part.x, part.y, { r: 150, col: '#ffcf70', life: 0.6, w: 9 }); G.fx('burst', part.x, part.y, { col: '#ff9a2a', n: 40, life: 1 }); snd('boom', 0.9);
      G.kill(f, src, ab); }                                                        // âme brisée : le général disparaît, quelle que soit sa vie
  }
  WB.aimsWeapon = function (G, f, ux, uy, au) {
    let best = -1; for (const p of G.F) if (p.alive && p.road && p.road.cls === 'feu_ame') { const d = Math.hypot(p.x - f.x, p.y - f.y) || 1; best = Math.max(best, ((p.x - f.x) * ux + (p.y - f.y) * uy) / d); }
    return best > au.x * ux + au.y * uy;
  };
  const prevSF = WB.shieldFilter;
  WB.shieldFilter = function (t, amt, src, ab, opt) {
    const G = WB.G, R = t && t.road;
    if (G && R && R.cls === 'feu_ame') { if (src && src.team === 0) hitSoul(G, R.owner, t, amt, src, ab); return 0; }
    if (G && R && R.cls === 'volcane' && t.alive && !R.wBroken) {
      const real = t.res ? Math.min(amt * t.res.damageTaken, t.maxhp * t.res.hitCap) : amt;   // ce que le coup ferait après la résistance de mini-boss
      if (real >= t.hp) { t.hp = 1; fall(t); return 0; }                                      // le général tombe, mais son âme le retient
    }
    return prevSF ? prevSF(t, amt, src, ab, opt) : amt;
  };
  const prevDraw = WB.roadDrawFoe;
  WB.roadDrawFoe = function (ctx, f, G, time) { if (f.road.cls !== 'feu_ame') prevDraw(ctx, f, G, time); };   // les cibles de l'arme ne se dessinent pas
  function fall(f) {
    const R = f.road, G = WB.G; R.air = 0; R.tel = []; R.wExp = false; weaponTargets(G, f, false); R.rev = (R.rev || 0) + 1;
    go(f, 'fall', FP.volcane.revT); stop(f); f.st.invuln = FP.volcane.revT + 1; G.shake(12); snd('boom', 0.8);
    G.fx('ring', f.x, f.y, { r: 160, col: '#ff7a1a', life: 0.7, w: 8 }); G.fx('burst', f.x, f.y, { col: '#ffb040', n: 36, life: 0.9 });
  }
  function shk(R, x, y, r, life, pillar) { const rr = FX.rng(Math.floor(x * 7 + y * 13)), deb = []; for (let i = 0; i < 12; i++) deb.push({ a: rr() * TAU, v: 80 + rr() * r * 1.2, vz: 160 + rr() * 260, s: 3 + rr() * 5 }); const cr = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + rr() * 0.4, pts = [[0, 0]]; let d = 0; for (let k = 1; k <= 5; k++) { d += r * (0.08 + rr() * 0.06); pts.push([Math.cos(a + (rr() - 0.5) * 0.35) * d, Math.sin(a + (rr() - 0.5) * 0.35) * d]); } cr.push(pts); } R.shk.push({ x: x, y: y, r: r, age: 0, life: life * 2.2, pillar: +pillar || 0, deb: deb, cr: cr }); }
  function geyserPts(R, P) { const out = []; for (const s of R.fis) for (let i = 0; i < P.c1N; i++) out.push({ s: s, i: i, x: s.x + s.dx * (60 + i * P.c1Gap), y: s.y + s.dy * (60 + i * P.c1Gap) }); return out; }
  function pickAbility(f, d, P) {
    const R = f.road, h = R.hist = R.hist || [], ok = [];
    const can = n => cdReady(f, n) && !(h.length >= 2 && h[h.length - 1] === n && h[h.length - 2] === n);
    if (d < 360 && can('c1')) ok.push('c1', 'c1'); if (d > 200 && d < 900 && can('c2')) ok.push('c2', 'c2'); if (d > 260 && can('c3')) ok.push('c3'); if (d < 300 && can('c3')) ok.push('c3');
    if (!ok.length) return null; const pick = ok[Math.floor(Math.random() * ok.length)]; h.push(pick); if (h.length > 6) h.shift(); R.log = R.log || []; R.log.push(pick); return pick;
  }
  AI.volcane = function (G, f, tg, dt, P) {
    const R = f.road, W = G.world; f.hover = true; R.used = R.used || {}; R.fis = R.fis || []; R.pool = R.pool || []; R.blk = R.blk || []; R.burn = R.burn || []; R.shk = R.shk || []; R.tel = null;
    const tick = (list, w, hMul) => 0;
    // effets persistants (croûte brûlante, flaques de lave, blocs)
    R.tk = (R.tk || 0) - dt; const doTick = R.tk <= 0; if (doTick) R.tk = P.tick;
    for (const s of R.fis) { s.age += dt; if (s.age > s.life) s.dead = true; else if (doTick && s.age > P.c1Warn + P.c1N * P.c1Step) for (const p of players(G)) { const rx = p.x - s.x, ry = p.y - s.y, u = rx * s.dx + ry * s.dy, v = Math.abs(rx * s.dy - ry * s.dx); if (u > 20 && u < 60 + P.c1N * P.c1Gap + 40 && v < P.c1W / 2 + p.r * 0.5) hurt(G, p, P.dmg * P.tickMul, f, {}); } }
    for (const q of R.fis) for (const e of q.gey) { if (!e.done && q.age >= e.at) { e.done = true; e.fx = 0.45; G.shake(3); snd('boom', 0.15); G.fx('burst', e.x, e.y, { col: '#ff9a2a', n: 8, life: 0.4 }); for (const p of players(G)) if (dist(e, p) < P.c1W / 2 + p.r * 0.5) hurt(G, p, P.dmg * P.c1Mul, f, { kb: { x: (p.x - e.x) / (dist(e, p) || 1), y: (p.y - e.y) / (dist(e, p) || 1), f: 300 } }); } if (e.done) e.fx -= dt; }
    R.fis = R.fis.filter(s => !s.dead);
    for (const q of R.pool) { q.age += dt; if (doTick) for (const p of players(G)) if (dist(q, p) < q.r + p.r * 0.5) hurt(G, p, P.dmg * P.tickMul, f, {}); } R.pool = R.pool.filter(q => q.age < q.life);
    for (const q of R.burn) { q.age += dt; if (doTick) for (const p of players(G)) if (dist(q, p) < q.r + p.r * 0.5) hurt(G, p, P.dmg * P.tickMul * 0.5, f, {}); } R.burn = R.burn.filter(q => q.age < q.life);   // gouttes de flamme laissées au sol : petits dégâts
    for (const q of R.shk) q.age += dt; R.shk = R.shk.filter(q => q.age < q.life);
    if (R.lx == null) { R.lx = f.x; R.ly = f.y; } if (f.alive !== false && Math.hypot(f.x - R.lx, f.y - R.ly) > 30 && R.st !== 'spawn') { R.burn.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y + 10 + (Math.random() - 0.5) * 12, age: 0, life: 5, r: 20, ph: Math.random() * 9 }); if (R.burn.length > 40) R.burn.shift(); R.lx = f.x; R.ly = f.y; }
    for (const b of R.blk) { b.age += dt; if (b.age < 0.5) { const u = Math.min(1, b.age / 0.5); b.x = b.x0 + (b.tx - b.x0) * ease(u); b.y = b.y0 + (b.ty - b.y0) * ease(u); } else if (doTick) for (const p of players(G)) if (dist(b, p) < P.c3BlockR + p.r * 0.5) hurt(G, p, P.dmg * P.tickMul, f, {}); } R.blk = R.blk.filter(b => b.age < b.life);
    if (R.st === 'spawn') { if (R.tm == null) go(f, 'spawn', 1.2); stop(f); f.st.invuln = 0.3; R.tm -= dt; if (R.tm <= 0) { setSt(f, 'idle'); R.cd.c1 = 2; R.cd.c2 = 4; R.cd.c3 = 7; R.cd.gap = 1; } return; }
    if (R.wHp == null) R.wHp = R.wMax = f.maxhp * FP.volcane.wRatio;
    f.hover = true;   // il flotte : ni noyade ni chute, qui contourneraient la règle de l'arme
    if (R.st === 'fall') { stop(f); R.tm -= dt; R.wExp = false; f.st.invuln = Math.max(f.st.invuln || 0, 0.5);
      if (R.tm <= 0) { f.hp = f.maxhp * P.revHp; f.st.invuln = 1.2; setSt(f, 'idle'); R.cd.gap = 1; R.cd.c3 = Math.min(R.cd.c3 || 0, P.revC3); G.shake(10); snd('el_reson', 0.8); G.fx('ring', f.x, f.y, { r: 200, col: '#ffcf70', life: 0.7, w: 8 }); G.fx('burst', f.x, f.y, { col: '#ff9a2a', n: 40, life: 1 }); }
      return; }
    if (!tg) { stop(f); R.wExp = false; weaponTargets(G, f, false); return; }
    const d = dist(f, tg), ux = (tg.x - f.x) / (d || 1), uy = (tg.y - f.y) / (d || 1); if (R.st === 'idle' || R.st === 'c1w' || R.st === 'c2w' || R.st === 'c3w') { face(f, tg); R.fx = ux; R.fy = uy; }
    const stt = R.st; R.wExp = (stt === 'c3w' && R.sd - R.tm > 0.5) || stt === 'c3l' || (stt === 'c3r' && R.tm > R.sd * 0.2);
    weaponTargets(G, f, R.wExp);
    if (stt === 'idle') {
      R.air = 0; f.speed = P.speed;
      if (d > 230) steer(G, f, tg.x, tg.y, dt, 200); else stop(f);
      if (cdReady(f, 'gap')) { const a = pickAbility(f, d, P); if (a === 'c1') { go(f, 'c1w', P.c1Wind); snd('el_hcharge', 0.5); } else if (a === 'c2') { go(f, 'c2w', P.c2Wind); R.aim = Math.atan2(uy, ux); snd('el_hcharge', 0.5); } else if (a === 'c3') { go(f, 'c3w', P.c3Wind); snd('el_hcharge', 0.5); } }
      return;
    }
    R.tm -= dt;
    if (stt === 'c1w') { stop(f); if (R.tm <= 0) { go(f, 'c1s', 0.25); } }
    else if (stt === 'c1s') {
      stop(f); if (!R.c1done) { R.c1done = true; G.shake(9); snd('boom', 0.6); const base = Math.atan2(uy, ux);
        for (const da of [-0.4, 0, 0.4]) { const a = base + da, s = { x: f.x, y: f.y, dx: Math.cos(a), dy: Math.sin(a), age: 0, life: P.c1Warn + P.c1N * P.c1Step + P.c1Crust, gey: [] }; for (let i = 0; i < P.c1N; i++) s.gey.push({ x: s.x + s.dx * (60 + i * P.c1Gap), y: s.y + s.dy * (60 + i * P.c1Gap), at: P.c1Warn + i * P.c1Step, done: false, fx: 0 }); R.fis.push(s); }
        G.fx('ring', f.x, f.y + 20, { r: 120, col: '#ff8a2a', life: 0.4, w: 6 }); shk(R, f.x, f.y + 10, 150, 1.4, 0.5); }
      if (R.tm <= 0) { R.c1done = false; go(f, 'c1r', P.c1Rec); R.cd.c1 = P.c1Cd; }
    }
    else if (stt === 'c1r') { stop(f); if (R.tm <= 0) { setSt(f, 'idle'); R.cd.gap = 0.9; } }
    else if (stt === 'c2w') {
      stop(f); if (R.tm > P.c2Lock) R.aim = Math.atan2(uy, ux); R.fx = Math.cos(R.aim); R.fy = Math.sin(R.aim);
      const len = P.c2Steps * P.c2Step; R.tel = [{ kind: 'line', x: f.x, y: f.y, dx: Math.cos(R.aim), dy: Math.sin(R.aim), len: len, w: P.c2W, lock: R.tm <= P.c2Lock }, { kind: 'ring', x: f.x + Math.cos(R.aim) * (len + 70), y: f.y + Math.sin(R.aim) * (len + 70), r: P.c2CrR, a: 1 - R.tm / R.sd }];
      if (R.tm <= 0) { go(f, 'c2s', P.c2Dur); R.cdir = { x: Math.cos(R.aim), y: Math.sin(R.aim) }; R.cx0 = f.x; R.cy0 = f.y; R.hit = false; snd('el_hcharge', 0.4); }
    }
    else if (stt === 'c2s') {
      const u = 1 - R.tm / R.sd, len = P.c2Steps * P.c2Step, ph = u * P.c2Steps, step = Math.floor(ph), fr = ph - step, prog = (step + ease(Math.min(1, fr * 1.4))) / P.c2Steps, tx = R.cx0 + R.cdir.x * len * Math.min(1, prog), ty = R.cy0 + R.cdir.y * len * Math.min(1, prog);
      R.tel = [{ kind: 'line', x: R.cx0, y: R.cy0, dx: R.cdir.x, dy: R.cdir.y, len: len, w: P.c2W, lock: true }, { kind: 'ring', x: R.cx0 + R.cdir.x * (len + 70), y: R.cy0 + R.cdir.y * (len + 70), r: P.c2CrR, a: 1 }];
      if (W.codeAt(tx, ty) === 0) { f.vx = (tx - f.x) / Math.max(dt, 0.001); f.vy = (ty - f.y) / Math.max(dt, 0.001); f.x = tx; f.y = ty; f.vx = f.vy = 0; } else { R.tm = Math.min(R.tm, 0.02); }
      if (fr < 0.06 && step !== R.laststep) { R.laststep = step; G.shake(5); snd('boom', 0.3); G.fx('ring', f.x, f.y + 20, { r: 70, col: '#ff8a2a', life: 0.3, w: 4 }); shk(R, f.x, f.y + 10, 95, 1.0, 0.3); }
      if (!R.hit) for (const p of players(G)) if (dist(f, p) < f.r + p.r + 16) { R.hit = true; hurt(G, p, P.dmg * P.c2Mul, f, { kb: { x: R.cdir.x, y: R.cdir.y, f: 360 } }); }
      if (R.tm <= 0) { go(f, 'c2h', 0.3); R.laststep = -1; }
    }
    else if (stt === 'c2h') {
      stop(f); if (!R.c2done) { R.c2done = true; const cx = f.x + R.cdir.x * 70, cy = f.y + R.cdir.y * 70; G.shake(12); snd('boom', 0.7); G.fx('burst', cx, cy, { col: '#ff9a2a', n: 16, life: 0.5 }); G.fx('ring', cx, cy, { r: P.c2CrR, col: '#ff6a1a', life: 0.5, w: 8 });
        for (const p of players(G)) { const dd = dist({ x: cx, y: cy }, p); if (dd < P.c2CrR + p.r * 0.5) hurt(G, p, P.dmg * P.c2CrMul, f, { kb: { x: (p.x - cx) / (dd || 1), y: (p.y - cy) / (dd || 1), f: 420 } }); }
        R.pool.push({ x: cx, y: cy, r: P.c2CrR * 0.8, age: 0, life: P.c2Pool }); shk(R, cx, cy + 6, P.c2CrR, 1.8, 0.6); }
      if (R.tm <= 0) { R.c2done = false; go(f, 'c2r', P.c2Rec); R.cd.c2 = P.c2Cd; }
    }
    else if (stt === 'c2r') { stop(f); if (R.tm <= 0) { setSt(f, 'idle'); R.cd.gap = 0.9; } }
    else if (stt === 'c3w') { stop(f); if (R.tm <= 0) go(f, 'c3j', P.c3Up); }
    else if (stt === 'c3j') { stop(f); f.st.invuln = 0.3; R.air = ease(1 - R.tm / R.sd); if (R.tm <= 0) { go(f, 'c3a', P.c3Air); R.air = 1; R.tx = tg.x; R.ty = tg.y; snd('el_reson', 0.4); } }
    else if (stt === 'c3a') {
      stop(f); f.st.invuln = 0.3; R.air = 1; if (R.tm > P.c3Lock) { R.tx = lerp(R.tx, tg.x, Math.min(1, dt * 4)); R.ty = lerp(R.ty, tg.y, Math.min(1, dt * 4)); }
      const u = 1 - R.tm / R.sd; R.tel = [{ kind: 'ring', x: R.tx, y: R.ty, r: P.c3R, a: u, grow: ease(u), lock: R.tm <= P.c3Lock }];
      if (R.tm <= 0) { const q = W.nearFloor(R.tx, R.ty, 2); f.x = q.x; f.y = q.y; R.tx = q.x; R.ty = q.y; go(f, 'c3d', 0.15); }
    }
    else if (stt === 'c3d') { stop(f); f.st.invuln = 0.3; R.air = 1 - ease(1 - R.tm / R.sd); R.tel = [{ kind: 'ring', x: f.x, y: f.y, r: P.c3R, a: 1, grow: 1, lock: true }];
      if (R.tm <= 0) { R.air = 0; go(f, 'c3l', 0.35); G.shake(16); snd('boom', 0.9); G.fx('ring', f.x, f.y, { r: P.c3R, col: '#ff7a1a', life: 0.55, w: 10 }); G.fx('burst', f.x, f.y, { col: '#ffb040', n: 24, life: 0.6 }); shk(R, f.x, f.y + 6, P.c3R, 2.4, 1);
        for (const p of players(G)) { const dd = dist(f, p); if (dd < P.c3R + p.r * 0.5) hurt(G, p, P.dmg * P.c3Mul, f, { kb: { x: (p.x - f.x) / (dd || 1), y: (p.y - f.y) / (dd || 1), f: 460 } }); }
        const rr = FX.rng(Math.floor(G.t * 100) + 3); for (let i = 0; i < P.c3Blocks; i++) { const a = i / P.c3Blocks * TAU + rr() * 0.5, dd = 240 + rr() * 140, q = W.nearFloor(f.x + Math.cos(a) * dd, f.y + Math.sin(a) * dd, 2); R.blk.push({ x0: f.x, y0: f.y, x: f.x, y: f.y, tx: q.x, ty: q.y, age: 0, life: P.c3Burn, rot: rr() * TAU, sz: 0.85 + rr() * 0.4 }); } } }
    else if (stt === 'c3l') { stop(f); if (R.tm <= 0) { go(f, 'c3r', P.c3Rec); R.cd.c3 = P.c3Cd; } }
    else if (stt === 'c3r') { stop(f); if (R.tm <= 0) { setSt(f, 'idle'); R.cd.gap = 0.9; } }
  };

  // ---------- recouvrements dessinés dans le monde : télégraphes, fissures, geysers, flaques, blocs, ombre de l'avalanche ----------
  function overlay(ctx, G, time) {
    const Ro = G.road; if (!Ro) return;
    for (const f of Ro.foes) { if (!f.road || f.road.cls !== 'volcane') continue; const R = f.road, P = FP.volcane;
      for (const q of R.pool || []) { const a = Math.min(1, (q.life - q.age) / 1) * 0.9; ctx.save(); ctx.translate(q.x, q.y + 10); ctx.scale(1, 0.62); const g = ctx.createRadialGradient(0, 0, 4, 0, 0, q.r); g.addColorStop(0, 'rgba(255,230,120,' + a + ')'); g.addColorStop(0.55, 'rgba(255,110,20,' + a * 0.9 + ')'); g.addColorStop(1, 'rgba(120,20,5,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, q.r, 0, TAU); ctx.fill(); ctx.restore(); FX.embers(ctx, q.x, q.y, q.r * 0.7, 60, time, 5, q.x * 0.01); }
      for (const q of R.burn || []) { const a = Math.min(1, (q.life - q.age) / 1.2); ctx.save(); ctx.translate(q.x, q.y + 4); ctx.scale(1, 0.55); ctx.fillStyle = 'rgba(15,6,6,' + 0.35 * a + ')'; ctx.beginPath(); ctx.arc(0, 0, q.r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,90,15,' + 0.3 * a + ')'; ctx.beginPath(); ctx.arc(0, 0, q.r * 0.6, 0, TAU); ctx.fill(); ctx.restore(); ctx.save(); ctx.globalAlpha = a; FX.flame(ctx, q.x, q.y + 6, 7 + 2 * Math.sin(time * 6 + q.ph), time, q.ph, { len: 2.2, n: 6 }); ctx.restore(); }
      for (const q of R.shk || []) { const u = q.age / q.life, fade = 1 - Math.max(0, (u - 0.35) / 0.65), tt = q.age;
        ctx.save(); ctx.translate(q.x, q.y); ctx.save(); ctx.scale(1, 0.62);
        for (let k = 0; k < 2; k++) { const uu = Math.min(1, tt / (0.55 + k * 0.15)); if (uu >= 1) continue; ctx.strokeStyle = 'rgba(255,' + (200 - k * 80) + ',90,' + (1 - uu) * 0.8 + ')'; ctx.lineWidth = 7 * (1 - uu) + 1; ctx.beginPath(); ctx.arc(0, 0, q.r * (1 - Math.pow(1 - uu, 2.2)) * (1 - k * 0.15), 0, TAU); ctx.stroke(); }
        ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (const pts of q.cr) { const grow = Math.min(1, tt / 0.22), n = Math.max(2, Math.ceil(pts.length * grow)); ctx.beginPath(); ctx.moveTo(0, 0); for (let i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.strokeStyle = 'rgba(10,4,4,' + 0.85 * fade + ')'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = 'rgba(255,110,25,' + fade + ')'; ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = 'rgba(255,235,150,' + fade * 0.8 + ')'; ctx.lineWidth = 1.2; ctx.stroke(); }
        ctx.restore();
        for (const d of q.deb) { const h = d.vz * tt - 520 * tt * tt / 2; if (h < 0 && tt > 0.1) continue; const dx = Math.cos(d.a) * d.v * tt, dy = Math.sin(d.a) * d.v * tt * 0.62 - Math.max(0, h) * 0.8; ctx.save(); ctx.translate(dx, dy); ctx.rotate(tt * 6 + d.a); ctx.fillStyle = '#2a2328'; ctx.strokeStyle = 'rgba(255,130,30,.9)'; ctx.lineWidth = 1.4; FX.round(ctx, [[-d.s, -d.s * 0.6], [d.s * 0.8, -d.s * 0.8], [d.s, d.s * 0.5], [-d.s * 0.5, d.s * 0.8]]); ctx.fill(); ctx.stroke(); ctx.restore(); }
        if (q.pillar && tt < 1.0) { ctx.globalAlpha = Math.min(1, (1 - tt) * 1.4); FX.flame(ctx, 0, 8, 52 * q.pillar * (1 - tt * 0.4), time * 1.4, q.x * 0.01, { len: 4.6, n: 12, smoke: true }); }
        ctx.restore(); }
      for (const s of R.fis || []) { ctx.save(); ctx.translate(s.x, s.y + 14); ctx.rotate(Math.atan2(s.dy, s.dx)); const L = 60 + P.c1N * P.c1Gap + 20, warn = s.age < P.c1Warn, crust = s.age > P.c1Warn + P.c1N * P.c1Step, fade = Math.min(1, (s.life - s.age) / 1);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        if (warn) { const u = s.age / P.c1Warn; ctx.fillStyle = 'rgba(255,90,20,' + (0.1 + 0.18 * u) + ')'; ctx.fillRect(40, -P.c1W / 2, L - 40, P.c1W); ctx.strokeStyle = 'rgba(255,170,60,' + (0.5 + 0.4 * Math.sin(time * 30)) + ')'; ctx.lineWidth = 3; ctx.strokeRect(40, -P.c1W / 2, L - 40, P.c1W); }
        ctx.beginPath(); ctx.moveTo(40, 0); for (let i = 1; i <= 14; i++) ctx.lineTo(40 + i * (L - 40) / 14, Math.sin(i * 2.3 + s.dx * 7) * 7); ctx.strokeStyle = 'rgba(40,14,8,.9)'; ctx.lineWidth = 15; ctx.stroke(); ctx.strokeStyle = 'rgba(255,110,25,' + fade + ')'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = 'rgba(255,230,140,' + fade * (0.7 + 0.3 * Math.sin(time * 9)) + ')'; ctx.lineWidth = 3.5; ctx.stroke();
        if (crust) { ctx.fillStyle = 'rgba(255,70,10,' + 0.12 * fade + ')'; ctx.fillRect(40, -P.c1W / 2, L - 40, P.c1W); }
        ctx.restore();
        for (const e of s.gey) if (e.done && e.fx > 0) { const u = e.fx / 0.45, h = Math.sin(Math.PI * (1 - u)) * 150; ctx.save(); ctx.translate(e.x, e.y + 14); ctx.fillStyle = 'rgba(255,110,25,' + 0.8 * u + ')'; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.bezierCurveTo(-30, -h * 0.5, -14, -h * 0.9, 0, -h); ctx.bezierCurveTo(14, -h * 0.9, 30, -h * 0.5, 34, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,235,150,' + 0.9 * u + ')'; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(0, -h * 0.9, 15, 0); ctx.closePath(); ctx.fill(); ctx.restore(); } }
      for (const b of R.blk || []) { const a = Math.min(1, (b.life - b.age) / 1), sz = 34 * b.sz; ctx.save(); ctx.translate(b.x, b.y); ctx.fillStyle = 'rgba(255,90,15,' + 0.16 * a + ')'; ctx.beginPath(); ctx.ellipse(0, 12, P.c3BlockR, P.c3BlockR * 0.6, 0, 0, TAU); ctx.fill(); ctx.rotate(b.rot); ctx.fillStyle = '#2a2328'; ctx.strokeStyle = 'rgba(255,' + (120 + 60 * Math.sin(time * 6 + b.rot) | 0) + ',30,' + a + ')'; ctx.lineWidth = 4; FX.round(ctx, [[-sz, -sz * 0.6], [sz * 0.7, -sz * 0.8], [sz * 0.9, sz * 0.5], [-sz * 0.4, sz * 0.8]]); ctx.fill(); ctx.stroke(); ctx.rotate(-b.rot); ctx.globalAlpha = a; FX.tuft(ctx, 0, -sz * 0.4, 22, time, b.rot, 3); ctx.restore(); }
      for (const T of R.tel || []) { ctx.save();
        if (T.kind === 'line') { const a = T.lock ? 0.75 + 0.25 * Math.sin(time * 40) : 0.5; ctx.translate(T.x + T.dx * T.len / 2, T.y + T.dy * T.len / 2 + 14); ctx.rotate(Math.atan2(T.dy, T.dx)); ctx.fillStyle = 'rgba(255,' + (T.lock ? 60 : 130) + ',30,' + 0.16 * a + ')'; ctx.fillRect(-T.len / 2, -T.w / 2, T.len, T.w); ctx.strokeStyle = 'rgba(255,' + (T.lock ? 80 : 160) + ',40,' + a + ')'; ctx.lineWidth = 3; ctx.strokeRect(-T.len / 2, -T.w / 2, T.len, T.w); }
        else { const a = Math.min(1, Math.max(0.3, T.a)), rr = T.grow != null ? T.r * (0.15 + 0.85 * T.grow) : T.r; ctx.translate(T.x, T.y + 14); ctx.scale(1, 0.62); ctx.fillStyle = 'rgba(255,90,20,' + 0.12 * a + ')'; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,' + (T.lock ? 70 : 150) + ',40,' + (0.4 + 0.5 * a) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, T.r, 0, TAU); ctx.stroke(); if (T.grow != null) { ctx.fillStyle = 'rgba(10,0,0,' + 0.35 * T.grow + ')'; ctx.beginPath(); ctx.arc(0, 0, rr * 0.7, 0, TAU); ctx.fill(); } }
        ctx.restore(); }
    }
  }
  const prevHands = WB.drawHands;
  WB.drawHands = function (ctx, G, time) { if (prevHands) prevHands(ctx, G, time); for (const p of G.F.slice()) if (p.road && p.road.cls === 'feu_ame' && (!p.road.owner.alive || !p.road.owner.road.wExp)) drop(G, p); try { overlay(ctx, G, time); } catch (e) { if (!WB._volErr) { WB._volErr = 1; console.error('volcane overlay', e); } } };

  const prevHud = WB.roadHud;
  WB.roadHud = function (ctx, G, W, H2, f) {
    prevHud(ctx, G, W, H2, f); const R = G.road; if (!R || R.cin || R.scn) return;
    const s = R.foes.find(o => o.alive && o.road.cls === 'volcane' && o.road.st !== 'spawn'); if (!s) return; const T = WB.ui.text;
    const bw = Math.max(180, Math.min(420, W - 600)), x = (W - bw) / 2, y = 16, r = Math.max(0, s.hp / s.maxhp);
    // en haut la vie du général (rouge pour tous les généraux), en dessous la vie de son âme à la couleur de sa flamme, sans aucun libellé
    const soul = s.road.wMax ? Math.max(0, s.road.wHp / s.road.wMax) : 1, layer = (ly, h, v, c0, c1, back) => { ctx.fillStyle = back; ctx.fillRect(x, ly, bw, h); const g = ctx.createLinearGradient(0, ly, 0, ly + h); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.fillRect(x, ly, bw * v, h); };
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(x - 3, y - 3, bw + 6, 30);
    layer(y, 14, r, '#ff5c4c', '#a80c10', '#2a0608'); layer(y + 16, 8, soul, '#ffd060', FP.volcane.flame, '#2e1a04');
    ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, bw + 6, 30); ctx.restore();
    T('VOLCANE', W / 2, y + 46, 13, '#ffe2b8', 'center', 3);
  };
})(window.WB);
