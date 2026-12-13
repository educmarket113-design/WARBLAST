'use strict';
// Matchmaking en ligne du World Game : le joueur cherche une partie ouverte, sinon en ouvre une et attend d'autres joueurs.
// Réutilise la partie "entre amis" (l'hôte simule, les invités envoient leurs commandes) avec des salons publics (collection matchRooms).
(function (WB) {
  const U = WB.ui, COLL = 'matchRooms', SLOTS = 3, HOST_TTL = 90000, GRACE = 10000, MAX_WAIT = 30000;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function okArena(id) { const P = WB.PREMIUM && WB.PREMIUM[id]; return P && WB.premUnlocked && !WB.premUnlocked(id) ? 'nature' : id; }

  U.openOnlineMatch = function () {
    if (document.getElementById('wb-online')) return;
    if (!WB.auth || !WB.auth.user || !WB.auth.db) { U.showToast && U.showToast('Connecte-toi à ton compte pour jouer en ligne', '#ffb0b0'); return; }
    const ov = document.createElement('div'); ov.id = 'wb-online';
    ov.style.cssText = 'position:fixed;inset:0;z-index:12000;display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;background:#050a18ef;color:#fff;font:15px system-ui,sans-serif';
    ov.innerHTML = '<section style="width:min(100%,440px);background:#111b38;border:1px solid #526b9f;border-radius:18px;padding:20px;box-sizing:border-box;text-align:center">' +
      '<h2 style="margin:0 0 10px;color:#f6c94a">Jouer en ligne</h2>' +
      '<div id="wb-on-status" role="status" style="padding:14px;background:#091329;border-radius:9px;color:#d6e4ff;min-height:46px;line-height:1.4">Recherche de joueurs…</div>' +
      '<div id="wb-on-count" style="margin-top:10px;color:#9fd6ff;font-weight:700"></div>' +
      '<button id="wb-on-retry" style="display:none;width:100%;margin-top:12px;padding:12px;border:0;border-radius:9px;background:#287d52;color:#fff;font-weight:800">Réessayer</button>' +
      '<button id="wb-on-close" style="width:100%;margin-top:12px;padding:11px;border:1px solid #63759d;border-radius:8px;background:transparent;color:#fff">Annuler</button></section>';
    document.body.appendChild(ov);
    const $ = id => ov.querySelector('#' + id), status = m => { $('wb-on-status').textContent = m; };
    let closed = false, launched = false, role = 'search', guestPeer = null, guestLaunching = false, guestLaunchId = null;
    const rooms = [], connected = new Set(); let firstAt = 0, answered = 0, ownMin = null;

    // aucun joueur ou connexion impossible : on joue contre des bots, sans rien demander
    function showRetry(msg) {
      if (launched) return; launched = true; status(msg + ' Partie contre des bots…');
      setTimeout(function () { if (closed) return; cleanup(false).then(function () { U.playType = 'world'; U.startGame(); }); }, 1200);
    }
    async function cleanup(keepNet) {
      closed = true;
      for (const r of rooms) { try { if (r.unsub) r.unsub(); await WB.net.closeShortRoom(r.ref); } catch (e) {} }
      rooms.length = 0;
      if (!keepNet) { WB.net.onState = null; WB.net.onMessage = null; WB.net.close(); }
      ov.remove();
    }
    $('wb-on-close').onclick = function () { cleanup(false); };
    $('wb-on-retry').onclick = function () { cleanup(false).then(function () { U.openOnlineMatch(); }); };

    // ----- côté invité -----
    function guestHandlers() {
      WB.net.onState = function (id, st) { if (st === 'connected') connected.add(id); if (st === 'disconnected' || st === 'failed' || st === 'closed') connected.delete(id); };
      WB.net.onMessage = function (id, msg) {
        if (!msg) return;
        if (msg.type === 'full') { status('La partie est complète.'); return; }
        if (msg.type !== 'match-start' || !msg.cfg) return;
        const launchId = msg.cfg.launchId;
        if (guestLaunching) { if (launchId && launchId === guestLaunchId) { WB.net.send(id, { type: 'match-ready', launchId: launchId }); WB.net.send(id, { type: 'hello', player: { name: U.save.name, spec: U.specOf(), level: U.charLv() } }); } return; }
        guestLaunching = true; guestLaunchId = launchId || null; status('La partie démarre…');
        try {
          U.playType = 'friends';
          U.startGame(Object.assign({}, msg.cfg, { role: 'guest', peerId: id, playerId: id }));
          if (U.screen !== 'game' || !WB.G || !WB.G.cfg.friends || WB.G.cfg.netRole !== 'guest') throw new Error('Le jeu n’a pas confirmé son ouverture.');
          WB.net.send(id, { type: 'hello', player: { name: U.save.name, spec: U.specOf(), level: U.charLv() } });
          WB.net.send(id, { type: 'match-ready', launchId: launchId });
          launched = true; cleanup(true);
        } catch (e) { guestLaunching = false; guestLaunchId = null; showRetry('Impossible d’ouvrir la partie : ' + (e.message || 'erreur inconnue')); }
      };
    }
    async function tryJoin(codes) {
      for (const code of codes) {
        if (closed) return false;
        try {
          guestHandlers();
          const res = await WB.net.joinShortRoom(code, COLL); guestPeer = res.peerId; role = 'guest';
          status('Joueur trouvé, connexion directe en cours…');
          for (let i = 0; i < 40 && !closed; i++) { await wait(500); if (connected.has(guestPeer) || WB.net.connected().includes(guestPeer)) { status('Connecté. En attente du lancement de la partie…'); setTimeout(function () { if (!closed && !launched && !guestLaunching) showRetry('L’hôte n’a pas lancé la partie.'); }, 30000); return true; } }
          WB.net.close(guestPeer); guestPeer = null; role = 'search';   // connexion impossible : on essaie un autre salon
        } catch (e) { /* salon pris ou expiré : suivant */ }
      }
      return false;
    }

    // ----- côté hôte -----
    function hostSetup() {
      role = 'host'; firstAt = 0; answered = 0;
      WB.net.onState = function (id, st) {
        if (st === 'connected') { connected.add(id); if (!firstAt) firstAt = Date.now(); }
        if (st === 'disconnected' || st === 'failed' || st === 'closed') connected.delete(id);
        $('wb-on-count').textContent = (connected.size + 1) + ' joueur' + (connected.size ? 's' : '') + ' dans la partie';
      };
      WB.net.onMessage = null;
    }
    async function openSlots() {
      for (let i = 0; i < SLOTS && !closed; i++) {
        const id = 'net-' + Math.random().toString(36).slice(2, 10);
        const room = await WB.net.createShortRoom(id, { coll: COLL, ttl: HOST_TTL });
        const item = { ref: room.ref, code: room.code, id: id, unsub: null }; rooms.push(item);
        ownMin = ownMin === null || room.code < ownMin ? room.code : ownMin;
        item.unsub = WB.net.watchShortRoom(room.ref, async function (d) {
          if (item.taken) return; item.taken = true; answered++;
          try { await WB.net.acceptAnswer(id, d.answer); item.unsub && item.unsub(); await room.ref.delete(); item.ref = null; }
          catch (e) { item.taken = false; answered--; }
        }, function () {});
      }
    }
    function launch() {
      if (launched || closed) return; const ids = WB.net.connected(); if (!ids.length) return; launched = true;
      const mode = U.sel.mode === 'br' ? 'solo' : U.sel.mode, launchId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const cfg = { arena: okArena(U.sel.arena), mode: mode, duration: U.save.duration || 240, seed: (Math.random() * 1e9) | 0, launchId: launchId };
      try {
        U.playType = 'friends';
        U.startGame(Object.assign({}, cfg, { role: 'host' }));
        if (U.screen !== 'game' || !WB.G || !WB.G.cfg.friends || WB.G.cfg.netRole !== 'host') throw new Error('Le jeu hôte n’a pas confirmé son ouverture.');
      } catch (e) { launched = false; showRetry('Impossible de lancer la partie : ' + (e.message || 'erreur inconnue')); return; }
      cleanup(true);
      ids.forEach(function (id) {
        let n = 0; const iv = setInterval(function () {
          if (!WB.G || !WB.G.cfg || WB.G.cfg.netLaunchId !== launchId || (WB.G.netReadyPeers || {})[id] === launchId || !WB.net.connected().includes(id)) { clearInterval(iv); return; }
          if (++n > 45) { clearInterval(iv); U.showToast && U.showToast('Un joueur n’a pas confirmé son entrée dans la partie.', '#ffb0b0'); return; }
          WB.net.send(id, { type: 'match-start', cfg: cfg });
        }, 400);
      });
    }

    (async function run() {
      try {
        status('Recherche d’une partie ouverte…');
        const open = await WB.net.findPublicRooms();
        if (closed) return;
        if (open.length && await tryJoin(open)) return;
        if (closed) return;
        hostSetup(); await openSlots(); if (closed) return;
        status('Aucune partie ouverte : la tienne est ouverte, en attente d’autres joueurs…');
        $('wb-on-count').textContent = '1 joueur dans la partie';
        const t0 = Date.now(); let lastSearch = Date.now();
        while (!closed && !launched) {
          await wait(1000);
          const now = Date.now();
          if (connected.size && (connected.size >= SLOTS || now - firstAt >= GRACE)) { status('Lancement de la partie…'); launch(); return; }
          if (!connected.size && !answered && now - lastSearch > 7000) {   // deux joueurs peuvent s'ouvrir en même temps : le plus grand code rejoint le plus petit
            lastSearch = now; const low = await WB.net.findPublicRooms(ownMin);
            if (low.length && !closed) { for (const r of rooms) { try { r.unsub && r.unsub(); await WB.net.closeShortRoom(r.ref); } catch (e) {} } rooms.length = 0; if (await tryJoin(low)) return; if (closed) return; hostSetup(); await openSlots(); }
          }
          if (!connected.size && now - t0 > MAX_WAIT) { for (const r of rooms) { try { r.unsub && r.unsub(); await WB.net.closeShortRoom(r.ref); } catch (e) {} } rooms.length = 0; showRetry('Aucun joueur trouvé pour le moment.'); return; }
        }
      } catch (e) { if (!closed) showRetry(e && e.message ? e.message : 'Connexion impossible.'); }
    })();
  };
})(window.WB);
