'use strict';
(function (WB) {
  // Téléphones et tablettes : shadowBlur est très coûteux (chaque forme floutée coûte une passe GPU) et fait ramer ou clignoter l'écran quand il y a beaucoup d'attaques à l'écran.
  // On le neutralise sur écran tactile (les effets principaux ont un halo dessiné). Ajouter ?glow=1 à l'adresse pour le garder.
  try {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    if (coarse && !/[?&]glow=1/.test(location.search)) {
      const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur');
      if (d && d.set) Object.defineProperty(CanvasRenderingContext2D.prototype, 'shadowBlur', { configurable: true, get: function () { return 0; }, set: function () { d.set.call(this, 0); } });
    }
  } catch (e) {}
  const cv = document.getElementById('game');
  let last = performance.now(), booted = false;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = (now - last) / 1000; last = now; if (dt > 0.1) dt = 0.1; if (dt < 0) dt = 0;
    try { WB.ui.frame(dt, now / 1000); }
    catch (e) { if (!loop.err) { loop.err = true; console.error('[Warblast] erreur de rendu', e); setTimeout(function () { loop.err = false; }, 2000); } }
  }
  async function boot() {
    try { await WB.sdk.init(); } catch (e) { console.warn(e); }
    await WB.auth.requireUser();
    let save;
    try { save = await WB.sdk.load(); } catch (e) { save = WB.defaultSave(); }
    try {
      if (!WB.auth.localGuest) save = await WB.auth.syncSave(save);
    } catch (e) {
      console.error('[Warblast] Synchronisation cloud impossible', e);
      const b = document.getElementById('boot');
      if (b) {
        b.classList.remove('off');
        b.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px;padding:24px;box-sizing:border-box;background:#080d20;color:#fff;text-align:center;font:16px system-ui';
        b.innerHTML = '<div style="font-size:24px;font-weight:800;color:#f6c94a">WARBLAST</div><div>La sauvegarde en ligne n’a pas pu être chargée. Vérifie ta connexion puis réessaie.</div><button id="wb-cloud-retry" style="padding:13px 24px;border:0;border-radius:9px;background:#e9b83c;color:#151515;font-weight:800">Réessayer</button>';
        document.getElementById('wb-cloud-retry').addEventListener('click', function () { location.reload(); });
      }
      return;
    }
    WB.ui.init(cv, save);
    const b = document.getElementById('boot'); if (b) { b.classList.add('off'); setTimeout(function () { b.remove(); }, 400); }
    booted = true;
    requestAnimationFrame(function (t) { last = t; loop(t); });
    WB.sdk.msg('game_ready');
    WB.sdk.showBanner();
  }
  window.addEventListener('error', function (e) { console.error('[Warblast]', e.message); });
  boot();
  WB.debug = { get booted() { return booted; } };
})(window.WB);
