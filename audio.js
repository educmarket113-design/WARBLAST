'use strict';
(function (WB) {
  // Sons synthétisés (aucun fichier audio à charger)
  const S = WB.snd = { ctx: null, on: true, platformOn: true, adMute: false, master: null };
  function ok() { return S.on && S.platformOn && !S.adMute; }
  S.unlock = function () {
    if (S.ctx) { if (S.ctx.state === 'suspended') S.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      S.ctx = new AC(); S.master = S.ctx.createGain(); S.master.gain.value = 0.5 * S.sfxVol; S.master.connect(S.ctx.destination);
      const b = S.ctx.createBuffer(1, S.ctx.sampleRate * 0.6, S.ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; S.noiseBuf = b;
    } catch (e) {}
    if (mTheme) { const t = mTheme; mTheme = null; S.music(t); }
  };
  // onglet caché : on suspend le contexte audio, au retour on le reprend
  S.suspend = function (v) { try { if (!S.ctx) return; if (v) S.ctx.suspend(); else S.ctx.resume(); } catch (e) {} };
  S.setEnabled = function (v) { S.on = !!v; };
  // ---------- musique de fond synthétisée (menu calme, combat rythmé) ----------
  S.musicOn = true; S.musicVol = 0.6; S.sfxVol = 1;
  const THEMES = {
    menu:   { bpm: 84,  roots: [220, 174.6, 261.6, 196], third: [3, 4, 4, 4], arp: [0, 7, 12, 7, 15, 12, 7, 12], lead: 'triangle', bass: 'sine', beat: false },
    battle: { bpm: 138, roots: [220, 220, 174.6, 196], third: [3, 3, 4, 4], arp: [0, 12, 7, 12, 0, 15, 7, 19], lead: 'square', bass: 'sawtooth', beat: true },
    // thèmes de combat spéciaux du Road Game : mini-boss (tendu), boss phase 1 (lourd), boss phases 2-3 (frénétique)
    mini:   { bpm: 150, roots: [196, 196, 174.6, 185], third: [3, 3, 3, 3], arp: [0, 7, 0, 12, 3, 12, 7, 15], lead: 'square', bass: 'sawtooth', beat: true, drive: true },
    boss:   { bpm: 160, roots: [146.8, 146.8, 130.8, 138.6], third: [3, 3, 3, 3], arp: [0, 7, 12, 7, 0, 15, 12, 19], lead: 'sawtooth', bass: 'sawtooth', beat: true, drive: true },
    frost:  { bpm: 112, roots: [196, 174.6, 155.6, 164.8], third: [3, 3, 4, 3], arp: [0, 7, 12, 15, 12, 7, 3, 7], lead: 'triangle', bass: 'sine', beat: true },
    // cinématiques du Road Game : une ambiance (pad lent) et une action par royaume. Foudre = mineur, glace = cloches, abysses = sonar, feu = tambours.
    amb_storm: { bpm: 62, roots: [110, 98, 123.5, 110], third: [3, 3, 3, 3], arp: [0, 0, 7, 0, 12, 0, 7, 0], lead: 'triangle', bass: 'sine', beat: false, pad: 'triangle', fx: 'storm' },
    act_storm: { bpm: 150, roots: [110, 110, 98, 82.4], third: [3, 3, 3, 3], arp: [0, 7, 12, 7, 0, 15, 12, 19], lead: 'sawtooth', bass: 'sawtooth', beat: true, drive: true, fx: 'storm2' },
    amb_ice:   { bpm: 58, roots: [196, 174.6, 233.1, 220], third: [3, 4, 4, 3], arp: [0, 7, 12, 7, 0, 12, 7, 15], lead: 'sine', bass: 'sine', beat: false, pad: 'sine', fx: 'ice' },
    act_ice:   { bpm: 132, roots: [196, 174.6, 155.6, 164.8], third: [3, 4, 3, 3], arp: [0, 7, 12, 15, 12, 7, 3, 7], lead: 'triangle', bass: 'sawtooth', beat: true, drive: true, fx: 'ice' },
    amb_abyss: { bpm: 54, roots: [98, 87.3, 77.8, 82.4], third: [3, 3, 3, 3], arp: [0, 0, 7, 0, 0, 3, 7, 0], lead: 'sine', bass: 'sine', beat: false, pad: 'sine', fx: 'abyss' },
    act_abyss: { bpm: 128, roots: [98, 98, 87.3, 82.4], third: [3, 3, 3, 3], arp: [0, 12, 7, 12, 0, 15, 7, 12], lead: 'square', bass: 'sawtooth', beat: true, drive: true, fx: 'abyss' },
    // Feu : ambiance = tambours lents, bourdon grave et grondements de volcan, mode phrygien (demi-ton au-dessus de la tonique) ; action = poursuite au galop, caisse claire, accords de cuivres
    amb_fire:  { bpm: 60, roots: [130.8, 130.8, 123.5, 138.6], third: [3, 3, 3, 3], arp: [0, 1, 7, 1, 12, 8, 7, 1], lead: 'triangle', bass: 'sine', beat: false, pad: 'sawtooth', fx: 'fire' },
    act_fire:  { bpm: 172, roots: [130.8, 130.8, 123.5, 138.6], third: [3, 3, 3, 3], arp: [0, 1, 7, 8, 12, 13, 8, 7], lead: 'sawtooth', bass: 'square', beat: true, drive: true, fx: 'fire2' },
    // musique de la poursuite continue du niveau 4 (à brancher sur le niveau quand il sera jouable) : plus tendue, sirène montante toutes les 4 mesures
    chase_fire: { bpm: 184, roots: [130.8, 138.6, 130.8, 155.6], third: [3, 3, 3, 3], arp: [0, 1, 0, 7, 0, 8, 7, 12], lead: 'sawtooth', bass: 'sawtooth', beat: true, drive: true, fx: 'fire3' },
    boss2:  { bpm: 176, roots: [146.8, 138.6, 130.8, 123.5], third: [3, 3, 3, 3], arp: [0, 12, 7, 15, 0, 19, 12, 24], lead: 'sawtooth', bass: 'square', beat: true, drive: true }
  };
  let mTheme = null, mNext = 0, mStep = 0, mTimer = null, mGain = null;
  const hz = (root, semi) => root * Math.pow(2, semi / 12);
  function mNote(f, t, dur, type, vol, att) {
    const o = S.ctx.createOscillator(), g = S.ctx.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (att || 0.015)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(mGain); o.start(t); o.stop(t + dur + 0.05);
  }
  function mNoise(t, dur, ftype, freq, vol) {
    if (!S.noiseBuf) return; const src = S.ctx.createBufferSource(), f = S.ctx.createBiquadFilter(), g = S.ctx.createGain();
    src.buffer = S.noiseBuf; f.type = ftype; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(mGain); src.start(t); src.stop(t + dur + 0.05);
  }
  // effets propres à chaque royaume (appelés à chaque pas de la musique)
  const MFX = {
    storm: function (th, st, bar, t, spb, root) { if (st % 2 === 0) mNoise(t, 0.12, 'highpass', 6500, 0.025); if (st === 0 && bar % 2 === 0 && Math.random() < 0.55) mNoise(t, 1.8, 'lowpass', 140, 0.3); },
    storm2: function (th, st, bar, t, spb, root) { if (st === 0 || st === 4) mNoise(t, 0.35, 'lowpass', 220, 0.2); if (st === 6 && bar % 2) mNote(hz(root * 4, 0), t, spb * 0.8, 'square', 0.05); },
    ice: function (th, st, bar, t, spb, root) { if (st % 2 === 1 && Math.random() < 0.6) mNote(hz(root * 4, [0, 7, 12, 14, 19][Math.floor(Math.random() * 5)]), t, spb * 3.5, 'sine', 0.05); },
    abyss: function (th, st, bar, t, spb, root) { if (st === 0) mNote(hz(root * 8, 0), t, spb * 6, 'sine', 0.055); if (st === 5) mNote(hz(root * 8, 0), t, spb * 5, 'sine', 0.02); if (st === 0 && bar % 2) mNoise(t, 1.4, 'lowpass', 300, 0.08); },
    // ambiance : coup de tambour grave sur le premier temps, deux coups faibles, grondement de volcan une mesure sur deux, cuivre lointain à la mesure 3
    fire: function (th, st, bar, t, spb, root) {
      if (st === 0) { mNoise(t, 0.35, 'lowpass', 150, 0.34); mNote(62, t, 0.5, 'sine', 0.26); }
      if (st === 3 || st === 6) { mNoise(t, 0.2, 'lowpass', 190, 0.16); mNote(78, t, 0.3, 'sine', 0.12); }
      if (st === 0 && bar % 2 === 1) mNoise(t, 2.2, 'lowpass', 120, 0.2);
      if (st === 0 && bar === 2) { mNote(hz(root, 0), t, spb * 7, 'sawtooth', 0.03, 0.9); mNote(hz(root, 7), t, spb * 7, 'sawtooth', 0.025, 0.9); }
      if (st % 2 === 1 && Math.random() < 0.35) mNoise(t, 0.05, 'highpass', 3500, 0.05);   // crépitement de braises
    },
    // poursuite : galop (temps 0, 3, 6), caisse claire sur 2 et 6, charleston en croches, accord de cuivres à chaque mesure
    fire2: function (th, st, bar, t, spb, root) {
      if (st === 0 || st === 3 || st === 6) { mNoise(t, 0.16, 'lowpass', 200, 0.3); mNote(70, t, 0.18, 'sine', 0.24); }
      if (st === 2 || st === 6) mNoise(t, 0.14, 'bandpass', 1900, 0.13);
      if (st % 2 === 1) mNoise(t, 0.04, 'highpass', 8000, 0.035);
      if (st === 0) { mNote(hz(root, 0), t, spb * 3, 'sawtooth', 0.06); mNote(hz(root, 7), t, spb * 3, 'sawtooth', 0.05); mNote(hz(root * 2, 0), t, spb * 3, 'sawtooth', 0.04); }
      if (st === 4 && bar % 2 === 1) mNoise(t, 0.6, 'bandpass', 900, 0.06);
    },
    // poursuite continue : même galop, plus serré, avec une sirène qui monte sur la dernière mesure et une cymbale à chaque début de cycle
    fire3: function (th, st, bar, t, spb, root) {
      if (st === 0 || st === 2 || st === 3 || st === 6) { mNoise(t, 0.12, 'lowpass', 220, 0.3); mNote(72, t, 0.14, 'sine', 0.24); }
      if (st === 4) mNoise(t, 0.12, 'bandpass', 2100, 0.15);
      mNoise(t, 0.03, 'highpass', 9000, 0.03);
      if (st === 0 && bar === 0) mNoise(t, 1.4, 'highpass', 5000, 0.07);
      if (bar === 3) mNote(hz(root * 4, st * 2), t, spb * 1.2, 'triangle', 0.055);
      if (st === 0) { mNote(hz(root, 0), t, spb * 3.4, 'sawtooth', 0.06); mNote(hz(root, 8), t, spb * 3.4, 'sawtooth', 0.045); }
    }
  };
  function mTick() {
    if (!S.ctx || !mTheme) return;
    if (mGain) mGain.gain.value = (S.musicOn && S.platformOn && !S.adMute) ? 0.32 * S.musicVol : 0;
    if (!S.musicOn || !S.platformOn || S.adMute || S.ctx.state !== 'running') { mNext = S.ctx.currentTime + 0.1; return; }
    const th = THEMES[mTheme] || THEMES.battle, spb = 60 / th.bpm / 2;
    if (mNext < S.ctx.currentTime) mNext = S.ctx.currentTime + 0.05;
    while (mNext < S.ctx.currentTime + 0.6) {
      const bar = Math.floor(mStep / 8) % th.roots.length, st = mStep % 8, root = th.roots[bar], third = th.third[bar];
      const semi = th.arp[st], sm = semi === 15 ? third + 12 : semi;
      mNote(hz(root * 2, sm), mNext, spb * 1.6, th.lead, 0.07);
      if (st === 0 || st === 4) mNote(root / 2, mNext, spb * 3.2, th.bass, th.beat ? 0.16 : 0.2);
      else if (th.drive && st % 2 === 0) mNote(root / 2, mNext, spb * 0.8, th.bass, 0.1);   // pulsation de basse des combats de boss
      if (th.pad && st === 0) { [0, third, 7].forEach(function (sm) { mNote(hz(root, sm), mNext, spb * 7.8, th.pad, 0.04, 0.6); }); }
      if (th.fx && MFX[th.fx]) MFX[th.fx](th, st, bar, mNext, spb, root);
      if (th.beat && S.noiseBuf) { const src = S.ctx.createBufferSource(), f = S.ctx.createBiquadFilter(), g = S.ctx.createGain(); src.buffer = S.noiseBuf; f.type = st % 2 ? 'highpass' : 'lowpass'; f.frequency.value = st % 2 ? 7000 : 400; g.gain.setValueAtTime(st % 2 ? 0.06 : 0.22, mNext); g.gain.exponentialRampToValueAtTime(0.0001, mNext + (st % 2 ? 0.05 : 0.12)); src.connect(f); f.connect(g); g.connect(mGain); src.start(mNext); src.stop(mNext + 0.15); }
      mNext += spb; mStep++;
    }
  }
  // theme : 'menu', 'battle' ou null (silence)
  S.music = function (theme) {
    if (theme === mTheme) return; mTheme = theme; mStep = 0; mNext = 0;
    if (!S.ctx) return; // sera démarrée au premier geste (unlock)
    if (!mGain) { mGain = S.ctx.createGain(); mGain.connect(S.master); }
    if (!mTimer) mTimer = setInterval(mTick, 180); mTick();
  };
  S.setMusic = function (on, vol) { S.musicOn = !!on; if (vol != null) S.musicVol = vol; if (mGain) mGain.gain.value = (S.musicOn && S.platformOn && !S.adMute) ? 0.32 * S.musicVol : 0; };
  S.setSfxVolume = function (v) { S.sfxVol = v; if (S.master) S.master.gain.value = 0.5 * v; };

  S.setPlatformAudio = function (v) { S.platformOn = !!v; };
  S.setAdMute = function (v) { S.adMute = !!v; };
  let VS = 1;
  function tone(f0, dur, type, vol, f1, delay) {
    if (!S.ctx || !ok()) return; vol = (vol || 0.2) * VS;
    const t0 = S.ctx.currentTime + (delay || 0), o = S.ctx.createOscillator(), g = S.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(S.master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, freq, delay) {
    if (!S.ctx || !ok() || !S.noiseBuf) return; vol = (vol || 0.2) * VS;
    const t0 = S.ctx.currentTime + (delay || 0), src = S.ctx.createBufferSource(), f = S.ctx.createBiquadFilter(), g = S.ctx.createGain();
    src.buffer = S.noiseBuf; f.type = 'lowpass'; f.frequency.value = freq || 1500;
    g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(S.master); src.start(t0); src.stop(t0 + dur + 0.02);
  }
  let last = {};
  const J = () => { const k = 0.88 + Math.random() * 0.24; return x => x * k * (0.97 + Math.random() * 0.06); };
  S.play = function (n, vol) {
    if (!S.ctx || !ok()) return;
    const now = performance.now(); if (last[n] && now - last[n] < 60) return; last[n] = now;
    VS = vol == null ? 1 : vol;
    switch (n) {
      // ---- un son propre à chaque capacité (joué au lancement) ----
      case 'ab_ice': tone(2200, 0.5, 'triangle', 0.12, 900); tone(3100, 0.35, 'sine', 0.08, 1500, 0.05); noise(0.25, 0.08, 6000, 0.02); break;
      case 'ab_fire': noise(0.5, 0.22, 900); tone(140, 0.5, 'sawtooth', 0.1, 70); tone(420, 0.3, 'square', 0.04, 200, 0.05); break;
      case 'ab_hole': tone(90, 1.1, 'sine', 0.28, 35); tone(180, 1.0, 'triangle', 0.1, 50, 0.1); tone(60, 1.2, 'sine', 0.2, 30, 0.2); break;
      case 'ab_wall': noise(0.12, 0.3, 300); tone(70, 0.25, 'square', 0.18, 45); noise(0.2, 0.15, 500, 0.12); break;
      case 'ab_shield': tone(520, 0.12, 'sine', 0.14); tone(780, 0.16, 'sine', 0.14, null, 0.08); tone(1170, 0.3, 'sine', 0.12, 1300, 0.16); break;
      case 'ab_tp': tone(1400, 0.18, 'sine', 0.12, 200); tone(300, 0.2, 'sine', 0.12, 1600, 0.15); break;
      case 'ab_dash': noise(0.25, 0.22, 4500); tone(300, 0.25, 'sawtooth', 0.08, 1200); break;
      case 'ab_water': for (let i = 0; i < 4; i++) tone(500 + i * 130, 0.09, 'sine', 0.12, 900 + i * 150, i * 0.07); noise(0.3, 0.1, 2500); break;
      case 'ab_wind': noise(0.7, 0.18, 2200); noise(0.5, 0.1, 6000, 0.1); tone(180, 0.7, 'sine', 0.05, 320); break;
      case 'ab_scythe': noise(0.12, 0.28, 5500); tone(900, 0.14, 'sawtooth', 0.08, 180); noise(0.12, 0.2, 5000, 0.2); tone(800, 0.14, 'sawtooth', 0.07, 160, 0.2); break;
      case 'ab_invis': tone(1200, 0.45, 'sine', 0.1, 250); tone(1800, 0.3, 'sine', 0.05, 400, 0.05); break;
      case 'ab_clone': tone(500, 0.08, 'square', 0.1); tone(750, 0.08, 'square', 0.1, null, 0.08); tone(300, 0.2, 'sawtooth', 0.1, 120, 0.18); break;
      case 'ab_spider': tone(900, 0.06, 'square', 0.08); tone(1000, 0.06, 'square', 0.08, null, 0.07); tone(800, 0.06, 'square', 0.08, null, 0.14); tone(600, 0.18, 'triangle', 0.1, 250, 0.2); break;
      case 'ab_clown': tone(330, 0.12, 'square', 0.12); tone(415, 0.12, 'square', 0.12, null, 0.12); tone(523, 0.12, 'square', 0.12, null, 0.24); tone(660, 0.25, 'square', 0.12, 520, 0.36); break;
      case 'ab_necro': tone(220, 0.35, 'sawtooth', 0.1, 190); tone(261, 0.35, 'sawtooth', 0.08, 220, 0.04); tone(155, 0.6, 'triangle', 0.12, 110, 0.3); break;
      case 'ab_turret': tone(220, 0.05, 'square', 0.12); tone(220, 0.05, 'square', 0.12, null, 0.09); tone(330, 0.05, 'square', 0.12, null, 0.18); noise(0.1, 0.12, 1500, 0.2); break;
      case 'ab_jump': tone(180, 0.35, 'sine', 0.22, 700); tone(500, 0.1, 'triangle', 0.1, 250, 0.3); break;
      case 'ab_bolt': noise(0.06, 0.3, 7000); tone(2600, 0.12, 'sawtooth', 0.1, 400); noise(0.3, 0.25, 2500, 0.15); tone(70, 0.35, 'sawtooth', 0.2, 28, 0.15); break;
      case 'ab_glut': tone(160, 0.12, 'sine', 0.3, 60); tone(130, 0.14, 'sine', 0.3, 50, 0.16); tone(600, 0.08, 'triangle', 0.1, 900, 0.3); break;
      case 'ab_summon': for (let i = 0; i < 5; i++) tone(392 * Math.pow(1.19, i), 0.2, 'triangle', 0.11, null, i * 0.07); tone(120, 0.5, 'sine', 0.18, 60, 0.1); break;
      case 'ab_cancel': tone(500, 0.3, 'sawtooth', 0.1, 120); tone(530, 0.3, 'square', 0.06, 110); noise(0.15, 0.12, 3000, 0.25); break;
      // ---- ROYAUME DES GLACES : sons des capacités du Colosse des Glaciers ----
      case 'gl_charge': { const j = J(); tone(j(110), 0.7, 'sine', 0.16, j(260)); tone(j(1400), 0.6, 'triangle', 0.05, j(3200), 0.1); noise(0.6, 0.06, j(2500), 0.05); break; }
      case 'gl_armor': { const j = J(); noise(0.5, 0.18, j(1800)); tone(j(200), 0.4, 'sawtooth', 0.1, j(90)); for (let i = 0; i < 5; i++) tone(j(1800 + i * 330), 0.08, 'triangle', 0.07, null, 0.08 + i * 0.06); tone(j(90), 0.5, 'sine', 0.22, 50, 0.05); break; }
      case 'gl_armorhit': { const j = J(); noise(0.07, 0.3, j(5200)); tone(j(180), 0.12, 'square', 0.13, 70); tone(j(2600), 0.06, 'triangle', 0.06, j(1500)); break; }
      case 'gl_armorbreak': { const j = J(); noise(0.35, 0.34, j(6500)); tone(j(120), 0.4, 'sawtooth', 0.14, 40); for (let i = 0; i < 6; i++) tone(j(2400 - i * 220), 0.05, 'triangle', 0.08, null, 0.03 + i * 0.045); break; }
      case 'gl_armorend': { const j = J(); noise(0.25, 0.14, j(5000)); for (let i = 0; i < 4; i++) tone(j(2200 - i * 260), 0.05, 'triangle', 0.06, null, i * 0.05); break; }
      case 'gl_slam': { const j = J(); noise(0.5, 0.42, j(700)); tone(j(70), 0.6, 'sine', 0.4, 26); tone(j(160), 0.18, 'square', 0.18, 60); noise(0.12, 0.3, j(6500), 0.03); tone(j(2800), 0.1, 'triangle', 0.08, j(1200), 0.05); break; }
      case 'gl_spike': { const j = J(); tone(j(500), 0.14, 'triangle', 0.1, j(2400)); noise(0.1, 0.16, j(7000), 0.03); tone(j(2600), 0.06, 'square', 0.04, null, 0.09); break; }
      case 'gl_ava': { const j = J(); noise(1.4, 0.4, j(500)); noise(1.2, 0.22, j(2800), 0.1); tone(j(60), 1.3, 'sine', 0.3, 30); tone(j(95), 0.9, 'sawtooth', 0.07, 55, 0.2); break; }
      case 'gl_avahit': { const j = J(); noise(0.3, 0.32, j(1400)); tone(j(95), 0.3, 'sine', 0.3, 38); noise(0.1, 0.2, j(7000)); break; }
      // ---- ROYAUME DES GLACES : Guerrier du Givre et Maître des Tempêtes Polaires ----
      case 'gl_frost': { const j = J(); noise(0.6, 0.4, j(500)); tone(j(55), 0.7, 'sine', 0.42, 24); tone(j(210), 0.12, 'square', 0.2, 70); for (let i = 0; i < 7; i++) { noise(0.05, 0.18, j(7500), 0.05 + i * 0.045); tone(j(2800 - i * 240), 0.04, 'triangle', 0.06, null, 0.05 + i * 0.045); } break; }
      case 'gl_lance': { const j = J(); noise(0.07, 0.22, j(3500)); tone(j(260), 0.16, 'sawtooth', 0.12, j(1500)); tone(j(3200), 0.05, 'square', 0.05, j(2000), 0.07); break; }
      case 'gl_shatter': { const j = J(); noise(0.2, 0.26, j(8000)); for (let i = 0; i < 5; i++) tone(j(3000 - i * 300), 0.03, 'triangle', 0.07, null, i * 0.03); break; }
      case 'gl_blizz': { const j = J(); noise(0.7, 0.2, j(900)); tone(j(180), 0.7, 'sawtooth', 0.07, j(520)); noise(0.55, 0.1, j(5200), 0.1); break; }
      case 'gl_blizz2': { const j = J(); noise(0.45, 0.34, j(2200)); tone(j(900), 0.35, 'sawtooth', 0.1, j(150)); tone(j(80), 0.3, 'sine', 0.26, 40); break; }
      case 'gl_orb': { const j = J(); tone(j(330), 0.55, 'sine', 0.12, j(990)); tone(j(660), 0.45, 'triangle', 0.09, j(1980), 0.08); for (let i = 0; i < 4; i++) tone(j(2000 + i * 400), 0.08, 'sine', 0.05, null, 0.15 + i * 0.1); break; }
      case 'gl_orbfly': { const j = J(); tone(j(1600), 0.3, 'sine', 0.07, j(700)); noise(0.25, 0.08, j(6000)); break; }
      case 'gl_orbhit': { const j = J(); noise(0.2, 0.28, j(5500)); tone(j(140), 0.2, 'sine', 0.3, 50); for (let i = 0; i < 4; i++) tone(j(2600 - i * 300), 0.05, 'triangle', 0.08, null, i * 0.035); break; }
      case 'gl_prison': { const j = J(); for (let i = 0; i < 6; i++) { tone(j(900 + i * 260), 0.1, 'triangle', 0.09, j(2400), i * 0.05); noise(0.05, 0.1, j(6500), i * 0.05); } tone(j(110), 0.4, 'sine', 0.22, 60, 0.1); break; }
      case 'gl_crackle': { const j = J(); for (let i = 0; i < 6; i++) { noise(0.03, 0.12, j(7500), i * 0.12 + Math.random() * 0.05); tone(j(2200 + i * 150), 0.03, 'square', 0.04, null, i * 0.12); } break; }
      case 'gl_prisonend': { const j = J(); noise(0.45, 0.36, j(6000)); tone(j(100), 0.35, 'sawtooth', 0.14, 40); for (let i = 0; i < 8; i++) tone(j(2800 - i * 230), 0.05, 'triangle', 0.08, null, 0.02 + i * 0.04); break; }
      case 'gl_storm': { const j = J(); noise(1.6, 0.34, j(700)); noise(1.3, 0.16, j(3500), 0.2); tone(j(70), 1.4, 'sine', 0.28, 36); tone(j(130), 1.1, 'sawtooth', 0.06, j(260), 0.3); break; }
      case 'gl_wind': { const j = J(); noise(0.7, 0.12, j(1400)); break; }
      case 'gl_meteor': { const j = J(); noise(0.35, 0.34, j(900)); tone(j(75), 0.4, 'sine', 0.34, 30); noise(0.12, 0.2, j(7000), 0.03); break; }
      case 'gl_summon': { const j = J(); tone(j(220), 0.7, 'sawtooth', 0.1, j(880)); noise(0.6, 0.18, j(4500)); for (let i = 0; i < 5; i++) tone(j(1800 + i * 300), 0.07, 'sine', 0.05, null, 0.1 + i * 0.1); break; }
      case 'gl_slash': { const j = J(); noise(0.28, 0.4, j(3200)); tone(j(900), 0.25, 'sawtooth', 0.14, j(120)); tone(j(60), 0.3, 'sine', 0.3, 30, 0.04); break; }
      case 'gl_circle': { const j = J(); tone(j(70), 0.9, 'sine', 0.34, 36); for (let i = 0; i < 8; i++) { noise(0.06, 0.14, j(7000), 0.1 + i * 0.1); tone(j(2400 - i * 160), 0.05, 'triangle', 0.06, null, 0.1 + i * 0.1); } break; }
      case 'gl_rumble': { const j = J(); noise(1.2, 0.3, j(300)); tone(j(48), 1.2, 'sine', 0.34, 32); break; }
      case 'gl_block': { const j = J(); noise(0.4, 0.4, j(700)); tone(j(60), 0.45, 'sine', 0.4, 26); for (let i = 0; i < 5; i++) tone(j(2600 - i * 300), 0.04, 'triangle', 0.07, null, i * 0.03); break; }
      case 'gl_raycharge': { const j = J(); tone(j(120), 1.2, 'sawtooth', 0.1, j(1200)); tone(j(240), 1.2, 'sine', 0.12, j(2400)); noise(1.1, 0.12, j(5000), 0.1); break; }
      case 'gl_ray': { const j = J(); noise(1.4, 0.34, j(2600)); tone(j(180), 1.4, 'sawtooth', 0.16, j(160)); tone(j(900), 1.2, 'square', 0.05, j(700)); tone(j(55), 1.2, 'sine', 0.3, 40); break; }
      case 'gl_gust': { const j = J(); noise(0.9, 0.3, j(1800)); tone(j(260), 0.8, 'sawtooth', 0.05, j(600)); break; }
      case 'gl_cata': { const j = J(); tone(j(50), 3, 'sine', 0.34, 120); tone(j(100), 3, 'sawtooth', 0.08, j(500)); noise(3, 0.22, j(1500)); for (let i = 0; i < 10; i++) tone(j(1200 + i * 280), 0.2, 'sine', 0.04, null, 0.2 + i * 0.25); break; }
      case 'gl_catablast': { const j = J(); noise(1.2, 0.5, j(1200)); tone(j(45), 1.2, 'sine', 0.5, 20); tone(j(300), 0.5, 'sawtooth', 0.2, j(60)); for (let i = 0; i < 10; i++) tone(j(3000 - i * 220), 0.05, 'triangle', 0.08, null, i * 0.04); break; }
      case 'gl_meteorfall': { const j = J(); tone(j(1500), 0.9, 'sine', 0.05, j(300)); noise(0.7, 0.08, j(5000)); break; }
      // ---- élimination, tirs, impacts ----
      // ---- MAÎTRE DE LA FOUDRE (28/11) : une identité sonore par événement, avec de petites variations aléatoires ----
      case 'el_light': { const j = J(); noise(0.12, 0.07, j(6500)); tone(j(2400), 0.05, 'square', 0.03, j(1500)); tone(j(3100), 0.04, 'square', 0.025, j(1900), 0.05); break; }
      case 'el_zap': { const j = J(); noise(0.1, 0.2, j(8000)); tone(j(1800), 0.12, 'sawtooth', 0.1, j(300)); noise(0.18, 0.1, j(3000), 0.06); break; }
      case 'el_charge': { const j = J(); tone(j(300), 0.3, 'sawtooth', 0.07, j(1400)); noise(0.3, 0.08, j(5000)); tone(j(900), 0.25, 'square', 0.03, j(2600), 0.05); break; }
      case 'el_whip': { const j = J(); noise(0.05, 0.32, j(9000)); tone(j(2600), 0.09, 'sawtooth', 0.14, j(500)); tone(j(180), 0.2, 'sine', 0.2, 60, 0.02); noise(0.22, 0.12, j(4000), 0.05); break; }
      case 'el_hit': { const j = J(); noise(0.14, 0.26, j(5200)); tone(j(120), 0.18, 'square', 0.2, 55); tone(j(2100), 0.08, 'sawtooth', 0.1, j(700)); break; }
      case 'el_crack': { const j = J(); for (let i = 0; i < 4; i++) { noise(0.04, 0.09, j(7000), i * 0.06 + Math.random() * 0.03); tone(j(1500 + i * 400), 0.03, 'square', 0.03, null, i * 0.06); } break; }
      case 'el_tp': { const j = J(); noise(0.05, 0.34, j(9500)); tone(j(2900), 0.1, 'sawtooth', 0.15, j(380)); tone(j(260), 0.22, 'sawtooth', 0.12, j(1800), 0.06); noise(0.25, 0.14, j(6000), 0.04); break; }
      case 'el_tpimp': { const j = J(); noise(0.4, 0.34, j(1800)); tone(j(95), 0.4, 'sine', 0.34, 32); noise(0.08, 0.3, j(9000)); tone(j(1700), 0.16, 'sawtooth', 0.12, j(300), 0.03); break; }
      case 'el_orb': { const j = J(); tone(j(220), 0.5, 'sine', 0.14, j(660)); tone(j(440), 0.4, 'triangle', 0.1, j(1320), 0.08); noise(0.35, 0.1, j(4500), 0.05); tone(j(1800), 0.2, 'square', 0.04, j(900), 0.25); break; }
      case 'el_hum': { const j = J(); noise(0.18, 0.03, j(3000)); tone(j(110), 0.2, 'sine', 0.04, null); if (Math.random() < 0.5) tone(j(2600), 0.03, 'square', 0.02); break; }
      case 'el_absorb': { const j = J(); tone(j(900), 0.18, 'sine', 0.13, j(260)); noise(0.12, 0.1, j(5200)); tone(j(1500), 0.08, 'triangle', 0.06, j(500), 0.04); break; }
      case 'el_absorbs': { const j = J(); tone(j(130), 0.35, 'sawtooth', 0.1, j(70)); noise(0.3, 0.1, j(1400)); tone(j(700), 0.3, 'sine', 0.08, j(1700), 0.05); break; }
      case 'el_rise': { const j = J(); tone(j(520), 0.14, 'sine', 0.08, j(900)); tone(j(780), 0.12, 'triangle', 0.05, null, 0.05); break; }
      case 'el_full': { const j = J(); tone(j(880), 0.12, 'square', 0.1); tone(j(1320), 0.12, 'square', 0.1, null, 0.12); tone(j(1760), 0.35, 'triangle', 0.12, j(2200), 0.24); noise(0.3, 0.07, j(6000), 0.2); break; }
      case 'el_boom': { const j = J(); noise(0.8, 0.4, j(900)); tone(j(80), 0.8, 'sine', 0.4, 26); noise(0.1, 0.34, j(9000)); for (let i = 0; i < 4; i++) { noise(0.05, 0.14, j(8000), 0.08 + i * 0.07); tone(j(2200 - i * 300), 0.1, 'sawtooth', 0.07, j(400), 0.08 + i * 0.07); } tone(j(60), 1.0, 'sawtooth', 0.12, 25, 0.15); break; }
      case 'el_hcharge': { const j = J(); tone(j(48), 0.8, 'sawtooth', 0.2, j(95)); tone(j(72), 0.8, 'sine', 0.2, j(140)); noise(0.8, 0.06, j(900)); break; }
      case 'el_hcharge2': { const j = J(); for (let i = 0; i < 6; i++) { noise(0.05, 0.05 + i * 0.015, j(6500), i * 0.07); tone(j(1400 + i * 260), 0.04, 'square', 0.02 + i * 0.006, null, i * 0.07); } break; }
      case 'el_metal': { const j = J(); noise(0.08, 0.4, j(5200)); tone(j(150), 0.3, 'square', 0.3, 40); tone(j(620), 0.55, 'sine', 0.14, j(560), 0.01); tone(j(930), 0.45, 'sine', 0.08, j(880), 0.01); tone(j(1480), 0.3, 'sine', 0.05, null, 0.01); break; }
      case 'el_thunder': { const j = J(); noise(0.1, 0.38, j(9000)); noise(1.5, 0.34, j(500), 0.12); tone(j(55), 1.4, 'sine', 0.32, 22, 0.1); noise(1.0, 0.2, j(260), 0.5); tone(j(38), 1.2, 'sawtooth', 0.08, 20, 0.45); break; }
      case 'el_sky': { const j = J(); noise(0.04, 0.34, j(9500)); tone(j(3000), 0.08, 'sawtooth', 0.15, j(300)); noise(0.3, 0.16, j(2200), 0.04); tone(j(70), 0.3, 'sine', 0.2, 30, 0.03); break; }
      case 'el_reson': { const j = J(); tone(j(430), 1.1, 'sine', 0.07, j(400)); tone(j(645), 1.0, 'sine', 0.045, j(620), 0.02); tone(j(1290), 0.9, 'sine', 0.025, null, 0.02); break; }
      case 'el_print': { const j = J(); tone(j(70), 0.9, 'sine', 0.3, 35); tone(j(140), 0.8, 'triangle', 0.1, j(70), 0.05); tone(j(280), 0.7, 'sine', 0.07, j(560), 0.1); noise(0.5, 0.1, j(1200)); break; }
      case 'el_mag': { const j = J(); tone(j(200), 0.35, 'sine', 0.12, j(520)); tone(j(205), 0.35, 'sine', 0.1, j(530)); noise(0.2, 0.07, j(3500), 0.05); break; }
      case 'el_shock': { const j = J(); noise(0.07, 0.17, j(6800)); tone(j(1300), 0.07, 'square', 0.06, j(350)); tone(j(95), 0.1, 'square', 0.08, 55); break; }
      case 'el_vanish': { const j = J(); tone(j(900), 0.5, 'sine', 0.1, j(180)); noise(0.35, 0.09, j(4500)); tone(j(1500), 0.3, 'triangle', 0.05, j(300), 0.05); break; }
      case 'kill': tone(330, 0.09, 'square', 0.14); tone(495, 0.09, 'square', 0.14, null, 0.08); tone(660, 0.18, 'square', 0.14, 990, 0.16); noise(0.08, 0.15, 4000); break;
      case 'ko': tone(260, 0.3, 'sawtooth', 0.1, 70); noise(0.15, 0.12, 900); break;
      case 'shot': noise(0.08, 0.14, 4500); tone(700, 0.1, 'square', 0.07, 300); break;
      case 'impact': noise(0.1, 0.18, 1800); tone(150, 0.1, 'square', 0.12, 80); break;
      case 'count': tone(520, 0.12, 'square', 0.12); break;
      case 'go': tone(780, 0.25, 'square', 0.14, 1040); tone(1040, 0.3, 'triangle', 0.1, null, 0.12); break;
      case 'respawn': tone(330, 0.1, 'sine', 0.12); tone(495, 0.1, 'sine', 0.12, null, 0.08); tone(740, 0.2, 'sine', 0.12, null, 0.16); break;
      case 'click': tone(660, 0.06, 'square', 0.1); break;
      case 'hit': tone(220, 0.08, 'square', 0.12, 120); break;
      case 'boom': noise(0.45, 0.35, 700); tone(110, 0.3, 'sine', 0.3, 40); break;
      case 'throw': tone(300, 0.12, 'triangle', 0.12, 500); break;
      case 'pickup': tone(520, 0.08, 'triangle', 0.15); tone(780, 0.12, 'triangle', 0.15, null, 0.07); break;
      case 'coin': tone(900, 0.07, 'square', 0.1); tone(1350, 0.1, 'square', 0.1, null, 0.05); break;
      case 'heal': tone(500, 0.1, 'sine', 0.15); tone(750, 0.15, 'sine', 0.15, null, 0.08); break;
      case 'ice': tone(1400, 0.4, 'triangle', 0.15, 500); noise(0.3, 0.1, 4000); break;
      case 'fire': noise(0.3, 0.2, 1200); tone(260, 0.25, 'sawtooth', 0.08, 120); break;
      case 'hole': tone(120, 1.2, 'sine', 0.3, 40); tone(240, 1.2, 'triangle', 0.1, 60); break;
      case 'wall': noise(0.15, 0.2, 400); tone(90, 0.2, 'square', 0.12); break;
      case 'shield': tone(400, 0.3, 'sine', 0.18, 900); break;
      case 'tp': tone(1000, 0.25, 'sine', 0.15, 200); tone(200, 0.25, 'sine', 0.15, 1000, 0.12); break;
      case 'dash': noise(0.15, 0.2, 3000); tone(500, 0.12, 'sawtooth', 0.08, 900); break;
      case 'water': noise(0.35, 0.2, 2500); tone(300, 0.3, 'sine', 0.1, 600); break;
      case 'wind': noise(0.45, 0.2, 5000); break;
      case 'swing': noise(0.15, 0.2, 3500); tone(700, 0.15, 'sawtooth', 0.06, 200); break;
      case 'invis': tone(900, 0.3, 'sine', 0.1, 300); break;
      case 'web': tone(700, 0.2, 'triangle', 0.12, 300); break;
      case 'missile': tone(160, 0.12, 'sawtooth', 0.12, 700); tone(90, 0.4, 'square', 0.08, 300, 0.05); break;
      case 'clown': tone(400, 0.1, 'square', 0.12); tone(600, 0.1, 'square', 0.12, null, 0.1); tone(500, 0.15, 'square', 0.12, null, 0.2); break;
      case 'spear': tone(500, 0.15, 'sawtooth', 0.1, 900); break;
      case 'jump': tone(200, 0.35, 'sine', 0.2, 600); break;
      case 'zap0': tone(2000, 0.3, 'sine', 0.05, 3000); break;
      case 'zap': noise(0.25, 0.35, 6000); tone(80, 0.25, 'sawtooth', 0.2, 30); break;
      case 'die': tone(300, 0.4, 'sawtooth', 0.15, 60); break;
      case 'levelup': tone(520, 0.12, 'square', 0.12); tone(660, 0.12, 'square', 0.12, null, 0.1); tone(880, 0.2, 'square', 0.12, null, 0.2); break;
      case 'win': for (let i = 0; i < 5; i++) tone(440 * Math.pow(1.26, i), 0.18, 'square', 0.12, null, i * 0.12); break;
      case 'lose': tone(330, 0.3, 'triangle', 0.15, 200); tone(220, 0.5, 'triangle', 0.15, 120, 0.25); break;
      case 'eat': tone(300, 0.07, 'square', 0.12, 200); tone(320, 0.07, 'square', 0.12, 210, 0.16); tone(340, 0.07, 'square', 0.12, 220, 0.32); tone(700, 0.15, 'triangle', 0.12, 1100, 0.5); break;
      case 'chest': tone(180, 0.15, 'square', 0.12, 120); noise(0.2, 0.15, 3000, 0.05); tone(880, 0.2, 'triangle', 0.12, 1320, 0.12); break;
      case 'drown': noise(0.5, 0.15, 800); tone(200, 0.5, 'sine', 0.15, 80); break;
    }
    VS = 1;
  };
})(window.WB);
