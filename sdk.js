'use strict';
(function (WB) {
  // Intégration du SDK Playgama Bridge (script officiel chargé dans index.html).
  // Méthodes utilisées, toutes issues de la documentation officielle :
  // bridge.initialize(), bridge.platform.sendMessage / on, bridge.advertisement.*, bridge.storage.get / set
  const S = WB.sdk = { ready: false, bridge: null, platformId: 'aucun', lastInterstitial: Date.now(), pendingReward: null, adOpen: false };
  const KEY = 'wb_save_v1';

  S.init = function () {
    return new Promise(function (resolve) {
      let waited = 0;
      (function wait() {
        if (window.bridge || window.__noBridge || waited >= 4000) return go();
        waited += 100; setTimeout(wait, 100);
      })();
      function go() {
      const b = window.bridge;
      if (!b || typeof b.initialize !== 'function') { console.warn('[Warblast] Playgama Bridge absent : le jeu tourne sans SDK.'); return resolve(false); }
      S.bridge = b;
      let done = false;
      const t = setTimeout(function () { if (!done) { done = true; console.warn('[Warblast] SDK : délai dépassé.'); resolve(false); } }, 6000);
      b.initialize().then(function () {
        if (done) return; done = true; clearTimeout(t);
        S.ready = true;
        try { S.platformId = b.platform.id; } catch (e) {}
        // la documentation demande de démarrer en muet si l'audio de la plateforme est coupé
        try { if (b.platform.isAudioEnabled === false && WB.snd) WB.snd.setPlatformAudio(false); } catch (e) {}
        S.hook();
        resolve(true);
      }).catch(function (e) { if (done) return; done = true; clearTimeout(t); console.warn('[Warblast] Échec init SDK', e); resolve(false); });
      }
    });
  };

  S.hook = function () {
    const b = S.bridge;
    try {
      b.platform.on(b.EVENT_NAME.AUDIO_STATE_CHANGED, function (enabled) { WB.snd && WB.snd.setPlatformAudio(!!enabled); });
      b.platform.on(b.EVENT_NAME.PAUSE_STATE_CHANGED, function (paused) { if (WB.ui) WB.ui.onPlatformPause(!!paused); });
    } catch (e) { console.warn(e); }
    try {
      b.advertisement.on(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, function (state) {
        if (state === 'opened') { S.adOpen = true; WB.snd && WB.snd.setAdMute(true); }
        if (state === 'closed' || state === 'failed') { S.adOpen = false; WB.snd && WB.snd.setAdMute(false); S.lastInterstitial = Date.now(); if (S.interCb) { const cb = S.interCb; S.interCb = null; cb(); } }
      });
      b.advertisement.on(b.EVENT_NAME.REWARDED_STATE_CHANGED, function (state) {
        if (state === 'opened') { S.adOpen = true; WB.snd && WB.snd.setAdMute(true); }
        if (state === 'rewarded') { const cb = S.pendingReward; S.pendingReward = null; if (cb) cb(true); }
        if (state === 'closed' || state === 'failed') {
          S.adOpen = false; WB.snd && WB.snd.setAdMute(false);
          if (S.pendingReward) { const cb = S.pendingReward; S.pendingReward = null; cb(false); }
        }
      });
    } catch (e) { console.warn(e); }
  };

  // vrai seulement si le vrai SDK s'est initialisé ; en test local le jeu l'indique clairement au lieu de simuler
  S.mode = function () { return S.ready ? 'playgama:' + S.platformId : 'dev (SDK absent, aucune simulation)'; };
  S.msg = function (name) { try { if (S.ready) S.bridge.platform.sendMessage(name); } catch (e) {} };

  S.rewardedSupported = function () { try { return !!(S.ready && S.bridge.advertisement.isRewardedSupported); } catch (e) { return false; } };
  S.interstitialSupported = function () { try { return !!(S.ready && S.bridge.advertisement.isInterstitialSupported); } catch (e) { return false; } };

  // La récompense n'est donnée que lorsque le SDK confirme l'état "rewarded".
  S.showRewarded = function (placement, cb) {
    if (!S.rewardedSupported()) { cb(false, 'indisponible'); return; }
    S.pendingReward = function (ok) { cb(ok); };
    try { S.bridge.advertisement.showRewarded(placement); } catch (e) { S.pendingReward = null; cb(false, 'erreur'); }
  };

  // Interstitielle : jamais au démarrage, jamais en pleine partie, au moins 60 s entre deux.
  S.showInterstitial = function (placement, cb) {
    if (!S.interstitialSupported() || Date.now() - S.lastInterstitial < 60000) { cb && cb(); return; }
    let finished = false;
    const end = function () { if (finished) return; finished = true; cb && cb(); };
    S.interCb = end;
    setTimeout(end, 9000);
    try { S.bridge.advertisement.showInterstitial(placement); } catch (e) { end(); }
  };

  S.showBanner = function () { try { if (S.ready && S.bridge.advertisement.isBannerSupported) S.bridge.advertisement.showBanner('bottom', 'menu'); } catch (e) {} };
  S.hideBanner = function () { try { if (S.ready && S.bridge.advertisement.isBannerSupported) S.bridge.advertisement.hideBanner(); } catch (e) {} };

  // ---- Sauvegarde (Bridge storage + copie locale) ----
  function defaults() {
    const chars = {};
    for (let i = 0; i < WB.CHARS.length; i++) chars[i] = { lvl: 1, xp: 0 };
    return { v: 3, ts: 0, level: 1, coins: 0, trophies: 0, lvKills: 0, spec: WB.defaultSpec(), chars: chars, owned: {}, sound: true, music: true, sfxVol: 1, musVol: 0.6, duration: 240, stats: { matches: 0, kills: 0, wins: 0 }, name: 'Joueur', road: { done: {}, unlocked: {}, arenas: {}, best: {}, freeUsed: false, pending: null } };
  }
  WB.defaultSave = defaults;

  function merge(d) {
    const base = defaults();
    if (!d || typeof d !== 'object') return base;
    const r = Object.assign(base, d);
    r.spec = Object.assign(WB.defaultSpec(), d.spec || {});
    r.chars = Object.assign(base.chars, d.chars || {});
    // le niveau appartient au profil : on reprend le meilleur niveau déjà obtenu avec n'importe quel personnage
    let best = Math.max(1, +d.level || 1); for (const k in r.chars) best = Math.max(best, (r.chars[k] && r.chars[k].lvl) || 1);
    r.level = Math.min(WB.MAXLV, best);
    r.name = (typeof d.name === 'string' && d.name.trim()) ? d.name : base.name;
    r.duration = [180, 240, 300].indexOf(+r.duration) >= 0 ? +r.duration : 240;
    r.sfxVol = Math.min(1, Math.max(0, r.sfxVol == null ? 1 : +r.sfxVol)); r.musVol = Math.min(1, Math.max(0, r.musVol == null ? 0.6 : +r.musVol)); r.music = r.music !== false;
    r.stats = Object.assign({ matches: 0, kills: 0, wins: 0 }, d.stats || {});
    r.owned = d.owned || {};
    r.road = Object.assign({ done: {}, unlocked: {}, arenas: {}, best: {}, freeUsed: false, pending: null }, d.road || {});
    return r;
  }

  // Version courante du format de sauvegarde. Chaque ancienne version passe par migrate().
  const SAVE_VERSION = 3;
  WB.SAVE_VERSION = SAVE_VERSION;
  const KEY_BAK = KEY + '_bak';
  S.saveStatus = 'neuve'; // neuve | locale | cloud | secours (copie de secours utilisée après corruption)

  // v1 -> v2 : niveau du profil repris du meilleur personnage (déjà géré par merge) ; v2 -> v3 : ajout de ts et du bloc road.
  function migrate(d) {
    if (!d || typeof d !== 'object') return null;
    const v = +d.v || 1;
    if (v > SAVE_VERSION) return d; // sauvegarde plus récente que le jeu : on n'y touche pas
    if (v < 3) { d.road = d.road || {}; d.ts = +d.ts || 0; }
    d.v = SAVE_VERSION;
    return d;
  }
  function parse(v) {
    try { const d = typeof v === 'string' ? JSON.parse(v) : v; return (d && typeof d === 'object' && !Array.isArray(d)) ? d : null; } catch (e) { return null; }
  }
  function readLocal(key) { try { return parse(localStorage.getItem(key)); } catch (e) { return null; } }

  S.load = function () {
    return new Promise(function (resolve) {
      const localRaw = readLocal(KEY), bak = readLocal(KEY_BAK);
      function pick(cloud) {
        // on garde la plus récente des sauvegardes valides (horodatage ts) ; la copie de secours sert si les deux principales sont illisibles
        const c = migrate(cloud), l = migrate(localRaw);
        let best = null, src = 'neuve';
        if (c && l) { best = (+l.ts || 0) > (+c.ts || 0) ? l : c; src = best === l ? 'locale' : 'cloud'; }
        else if (c) { best = c; src = 'cloud'; }
        else if (l) { best = l; src = 'locale'; }
        else if (bak) { best = migrate(bak); src = 'secours'; console.warn('[Warblast] Sauvegarde principale illisible : copie de secours utilisée.'); }
        S.saveStatus = src;
        resolve(merge(best));
      }
      if (S.ready) {
        try {
          S.bridge.storage.get(KEY).then(function (v) { pick(parse(v)); }).catch(function () { pick(null); });
          return;
        } catch (e) {}
      }
      pick(null);
    });
  };

  let saveTimer = null, pendingData = null;
  function writeNow() {
    if (S.frozen || !pendingData) return;
    const data = pendingData; pendingData = null; clearTimeout(saveTimer); saveTimer = null;
    let s; try { data.v = SAVE_VERSION; data.ts = Date.now(); s = JSON.stringify(data); } catch (e) { return; }
    try {
      const prev = localStorage.getItem(KEY);
      if (prev && parse(prev)) localStorage.setItem(KEY_BAK, prev); // copie de secours = dernier état valide
      localStorage.setItem(KEY, s);
    } catch (e) {}
    if (S.ready) { try { S.bridge.storage.set(KEY, s); } catch (e) {} }
    if (WB.auth && WB.auth.saveCloud) WB.auth.saveCloud(data);
  }
  S.save = function (data) {
    pendingData = data;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(writeNow, 300);
  };
  // écriture immédiate quand la page se cache ou se ferme, pour ne rien perdre
  S.flush = writeNow;
  // changement de compte : on efface la copie locale pour qu'elle ne soit pas poussée dans le compte suivant
  S.clearLocal = function () {
    S.frozen = true; pendingData = null; clearTimeout(saveTimer);
    try { localStorage.removeItem(KEY); localStorage.removeItem(KEY_BAK); } catch (e) {}
    if (S.ready) { try { S.bridge.storage.delete(KEY); } catch (e) {} }
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) writeNow(); });
  window.addEventListener('pagehide', writeNow);
})(window.WB);
