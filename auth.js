'use strict';
(function (WB) {
  const firebaseConfig = {
    apiKey: "AIzaSyDuEghp5YIdlo6-RILbVEZTv14M2yn_4Hg",
    authDomain: "warblast.firebaseapp.com",
    projectId: "warblast",
    storageBucket: "warblast.firebasestorage.app",
    messagingSenderId: "130454787560",
    appId: "1:130454787560:web:a2d96461607e481202005d"
  };

  const A = WB.auth = { user: null, db: null, auth: null, ready: false, localGuest: false };
  A.continueOffline = function () {
    A.localGuest = true;
    A.ready = true;
    if (overlay) { overlay.remove(); overlay = null; }
    if (gateResolve) { const done = gateResolve; gateResolve = null; done(null); }
  };
  let gateResolve = null, gatePromise = null, saveTimer = null;
  let overlay = null;

  function showGate() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'wb-auth-gate';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;background:radial-gradient(ellipse at top,#263b75,#080d20 72%);font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#fff;overflow:auto';
    overlay.innerHTML = '<section style="width:min(100%,430px);box-sizing:border-box;padding:26px;background:#111a35;border:1px solid #52699d;border-radius:20px;box-shadow:0 18px 60px #0009">' +
      '<div style="font-size:29px;font-weight:900;letter-spacing:2px;text-align:center;color:#f6c94a">WARBLAST</div>' +
      '<h2 id="wb-auth-title" style="text-align:center;margin:8px 0 6px;font-size:22px">Ton compte joueur</h2>' +
      '<p style="text-align:center;color:#c6d3f2;font-size:14px;line-height:1.5;margin:0 0 18px">Crée ton compte ou connecte-toi pour retrouver ta progression sur tes appareils.</p>' +
      '<div id="wb-auth-error" role="alert" style="display:none;background:#5a2330;color:#ffdce1;padding:10px;border-radius:9px;font-size:13px;margin-bottom:12px"></div>' +
      '<label style="display:block;font-size:13px;margin:10px 0 5px">Adresse e-mail</label>' +
      '<input id="wb-auth-email" type="email" autocomplete="email" placeholder="nom@exemple.com" style="width:100%;box-sizing:border-box;padding:13px;border-radius:9px;border:1px solid #6477a6;background:#091126;color:#fff;font-size:16px">' +
      '<label style="display:block;font-size:13px;margin:12px 0 5px">Mot de passe</label>' +
      '<input id="wb-auth-password" type="password" autocomplete="current-password" placeholder="6 caractères minimum" style="width:100%;box-sizing:border-box;padding:13px;border-radius:9px;border:1px solid #6477a6;background:#091126;color:#fff;font-size:16px">' +
      '<button id="wb-auth-submit" style="width:100%;margin-top:16px;padding:14px;border:0;border-radius:10px;background:#e9b83c;color:#151515;font-size:16px;font-weight:800">Se connecter</button>' +
      '<button id="wb-auth-toggle" style="width:100%;margin-top:9px;padding:11px;border:1px solid #63759d;border-radius:10px;background:transparent;color:#e4ebff;font-size:14px">Créer un nouveau compte</button>' +
      '<div style="display:flex;align-items:center;gap:10px;color:#8291b5;font-size:12px;margin:16px 0"><span style="height:1px;background:#3a496b;flex:1"></span>OU<span style="height:1px;background:#3a496b;flex:1"></span></div>' +
      '<button id="wb-auth-google" style="width:100%;padding:13px;border:1px solid #aab8d5;border-radius:10px;background:#fff;color:#202536;font-size:15px;font-weight:700">Continuer avec Google</button>' +
      '<button id="wb-auth-offline" style="width:100%;margin-top:10px;padding:12px;border:1px solid #6d83b4;border-radius:10px;background:#17264a;color:#fff;font-size:14px;font-weight:700">Jouer hors ligne sur cet appareil</button>' +
      '<button id="wb-auth-reset" style="display:block;margin:13px auto 0;border:0;background:none;color:#b9c9ef;text-decoration:underline;font-size:13px">Mot de passe oublié ?</button>' +
      '<p style="font-size:11px;color:#8998b9;line-height:1.45;text-align:center;margin:17px 0 0">Ta progression existante sera récupérée lors de la première connexion sur ce compte.</p>' +
      '</section>';
    document.body.appendChild(overlay);
    const $ = id => overlay.querySelector('#' + id);
    $('wb-auth-offline').addEventListener('click', function () { A.continueOffline(); });
    let registering = false, busy = false;
    function error(message) { const el = $('wb-auth-error'); el.textContent = message; el.style.display = 'block'; }
    function clearError() { $('wb-auth-error').style.display = 'none'; }
    function setBusy(value) { busy = value; ['wb-auth-submit','wb-auth-toggle','wb-auth-google','wb-auth-reset'].forEach(id => { $(id).disabled = value; $(id).style.opacity = value ? '.6' : '1'; }); }
    $('wb-auth-toggle').addEventListener('click', function () {
      registering = !registering; clearError();
      $('wb-auth-title').textContent = registering ? 'Créer ton compte WARBLAST' : 'Ton compte joueur';
      $('wb-auth-submit').textContent = registering ? 'Créer mon compte' : 'Se connecter';
      $('wb-auth-toggle').textContent = registering ? 'J’ai déjà un compte' : 'Créer un nouveau compte';
      $('wb-auth-password').autocomplete = registering ? 'new-password' : 'current-password';
    });
    $('wb-auth-submit').addEventListener('click', async function () {
      if (busy) return; clearError();
      const email = $('wb-auth-email').value.trim(), password = $('wb-auth-password').value;
      if (!email || !password) return error('Entre ton adresse e-mail et ton mot de passe.');
      if (registering && password.length < 6) return error('Le mot de passe doit contenir au moins 6 caractères.');
      setBusy(true);
      try {
        if (registering) await A.auth.createUserWithEmailAndPassword(email, password);
        else await A.auth.signInWithEmailAndPassword(email, password);
      } catch (e) { error(authError(e)); }
      finally { setBusy(false); }
    });
    $('wb-auth-google').addEventListener('click', async function () {
      if (busy) return; clearError(); setBusy(true);
      try {
        const provider = new firebase.auth.GoogleAuthProvider();
        await A.auth.signInWithPopup(provider);
      } catch (e) {
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
          try { await A.auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider()); }
          catch (e2) { error(authError(e2)); setBusy(false); }
        } else { error(authError(e)); setBusy(false); }
      }
    });
    $('wb-auth-reset').addEventListener('click', async function () {
      const email = $('wb-auth-email').value.trim();
      if (!email) return error('Entre ton adresse e-mail pour recevoir le lien de réinitialisation.');
      try { await A.auth.sendPasswordResetEmail(email); error('Si cette adresse possède un compte, un e-mail de réinitialisation vient d’être envoyé.'); }
      catch (e) { error(authError(e)); }
    });
  }

  function authError(e) {
    const code = e && e.code;
    const messages = {
      'auth/email-already-in-use': 'Cette adresse e-mail possède déjà un compte. Connecte-toi.',
      'auth/invalid-email': 'Cette adresse e-mail n’est pas valide.',
      'auth/weak-password': 'Choisis un mot de passe plus solide, avec au moins 6 caractères.',
      'auth/user-not-found': 'Aucun compte trouvé avec cette adresse.',
      'auth/wrong-password': 'Mot de passe incorrect.',
      'auth/invalid-credential': 'Adresse e-mail ou mot de passe incorrect.',
      'auth/too-many-requests': 'Trop de tentatives. Réessaie plus tard.',
      'auth/popup-closed-by-user': 'La fenêtre Google a été fermée avant la connexion.',
      'auth/unauthorized-domain': 'Ce domaine n’est pas autorisé dans Firebase Authentication. Ajoute educmarket113-design.github.io aux domaines autorisés.',
      'auth/network-request-failed': 'Connexion Internet indisponible. Vérifie ton réseau.'
    };
    return messages[code] || ('Connexion impossible : ' + (e && e.message ? e.message : 'erreur inconnue'));
  }

  A.requireUser = function () {
    if (gatePromise) return gatePromise;
    gatePromise = new Promise(function (resolve) {
      gateResolve = resolve;
      try {
        if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
        A.auth = firebase.auth();
        A.db = firebase.firestore();
        A.auth.onAuthStateChanged(function (user) {
          A.user = user || null;
          if (user) { A.localGuest = false; A.ready = true; }
          if (user && gateResolve) {
            if (overlay) { overlay.remove(); overlay = null; }
            const done = gateResolve; gateResolve = null; done(user);
          } else if (!user && !A.ready) showGate();
        });
      } catch (e) {
        if (overlay) { overlay.remove(); overlay = null; }
        overlay = document.createElement('div');
        overlay.id = 'wb-auth-init-error';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:22px;box-sizing:border-box;background:#080d20;color:#fff;font:16px system-ui;text-align:center';
        overlay.innerHTML = '<section style="width:min(100%,430px);padding:25px;box-sizing:border-box;background:#111a35;border:1px solid #52699d;border-radius:18px"><h2 style="color:#f6c94a">WARBLAST</h2><p>Le service de connexion ne démarre pas. Tu peux réessayer ou jouer hors ligne avec la sauvegarde de cet appareil.</p><button id="wb-auth-init-retry" style="padding:13px 24px;border:0;border-radius:9px;background:#e9b83c;color:#151515;font-weight:800">Réessayer</button><button id="wb-auth-init-offline" style="display:block;width:100%;margin-top:10px;padding:12px;border:1px solid #6d83b4;border-radius:9px;background:#17264a;color:#fff;font-weight:700">Jouer hors ligne</button></section>';
        document.body.appendChild(overlay);
        document.getElementById('wb-auth-init-retry').addEventListener('click', function () { location.reload(); });
        document.getElementById('wb-auth-init-offline').addEventListener('click', function () { A.continueOffline(); });
        console.error('[Warblast] Initialisation Firebase impossible', e);
      }
    });
    return gatePromise;
  };

  A.syncSave = async function (localSave) {
    if (!A.user || !A.db) throw new Error('Compte WARBLAST non connecté.');
    const ref = A.db.collection('players').doc(A.user.uid);
    const snap = await ref.get();
    const local = localSave && typeof localSave === 'object' ? JSON.parse(JSON.stringify(localSave)) : null;
    if (!snap.exists || !snap.data().save) {
      const first = local || WB.defaultSave();
      first.ts = Math.max(Date.now(), +first.ts || 0);
      await ref.set({ uid: A.user.uid, email: A.user.email || null, displayName: A.user.displayName || first.name || 'Joueur', save: first, createdAt: firebase.firestore.FieldValue.serverTimestamp(), updatedAt: firebase.firestore.FieldValue.serverTimestamp(), migration: 'local-v1' }, { merge: true });
      return first;
    }
    const cloud = snap.data().save;
    const localTs = +(local && local.ts) || 0, cloudTs = +(cloud && cloud.ts) || 0;
    if (local && localTs > cloudTs) {
      local.ts = Math.max(Date.now(), localTs);
      await ref.set({ save: local, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
      return local;
    }
    return cloud;
  };

  // envoie la progression au compte actuel, efface la copie locale, déconnecte, puis recharge sur l'écran de connexion
  A.switchAccount = async function () {
    if (!A.user || !A.db) { location.reload(); return; }
    try {
      WB.sdk.flush();
      const data = JSON.parse(JSON.stringify(WB.ui.save)); data.ts = Date.now();
      await A.db.collection('players').doc(A.user.uid).set({ uid: A.user.uid, email: A.user.email || null, save: data, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
    } catch (e) { return false; }   // sauvegarde en ligne impossible : on ne déconnecte pas, pour ne rien perdre
    WB.sdk.clearLocal();
    try { await A.auth.signOut(); } catch (e) {}
    location.reload(); return true;
  };

  A.saveCloud = function (data) {
    if (!A.user || !A.db || !data) return;
    clearTimeout(saveTimer);
    const copy = JSON.parse(JSON.stringify(data));
    saveTimer = setTimeout(function () {
      A.db.collection('players').doc(A.user.uid).set({
        uid: A.user.uid, email: A.user.email || null,
        displayName: A.user.displayName || copy.name || 'Joueur',
        save: copy, updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(function (e) { console.error('[Warblast] Échec de synchronisation cloud', e); });
    }, 500);
  };
})(window.WB);
