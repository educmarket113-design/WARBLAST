'use strict';
(function (WB) {
  // Connexions WebRTC directes. Un relais STUN public permet de traverser la plupart des box et réseaux mobiles ; pas de TURN, donc certains réseaux stricts restent impossibles.
  // L'invitation et la réponse SDP sont échangées manuellement entre les téléphones.
  const peers = new Map();
  const N = WB.net = {
    onMessage: null, onState: null, lastAcceptedPeerId: null,
    _pack: v => btoa(unescape(encodeURIComponent(JSON.stringify(v)))),
    _unpack: code => {
      try { return JSON.parse(decodeURIComponent(escape(atob(String(code).trim())))); }
      catch (e) { throw new Error('Code de connexion invalide ou incomplet.'); }
    },
    _waitIce: pc => new Promise(resolve => {
      if (pc.iceGatheringState === 'complete') return resolve();
      let done = false;
      const finish = () => { if (done) return; done = true; pc.removeEventListener('icegatheringstatechange', check); resolve(); };
      const check = () => { if (pc.iceGatheringState === 'complete') finish(); };
      pc.addEventListener('icegatheringstatechange', check);
      setTimeout(finish, 12000);
    }),
    _attach: (id, entry, channel) => {
      entry.channel = channel;
      channel.onopen = () => { if (N.onState) N.onState(id, 'connected'); };
      channel.onclose = () => { if (N.onState) N.onState(id, 'disconnected'); };
      channel.onerror = () => { if (N.onState) N.onState(id, 'error'); };
      channel.onmessage = e => {
        let data; try { data = JSON.parse(e.data); } catch (x) { return; }
        if (N.onMessage) N.onMessage(id, data);
      };
    },
    _new: id => {
      if (!id || peers.has(id)) throw new Error('Identifiant joueur invalide ou déjà utilisé.');
      if (!window.RTCPeerConnection) throw new Error('WebRTC n’est pas disponible dans ce navigateur.');
      const pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] });
      const entry = { pc, channel: null }; peers.set(id, entry);
      pc.onconnectionstatechange = () => {
        // Le canal de données peut s'ouvrir après l'état "connected" du pair.
        // Seul channel.onopen annonce donc une connexion utilisable pour envoyer des messages.
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          if (N.onState) N.onState(id, pc.connectionState);
          peers.delete(id);
        }
      };
      pc.ondatachannel = e => N._attach(id, entry, e.channel);
      return entry;
    },
    createOffer: async id => {
      const e = N._new(id);
      N._attach(id, e, e.pc.createDataChannel('warblast', { ordered: true }));
      await e.pc.setLocalDescription(await e.pc.createOffer());
      await N._waitIce(e.pc);
      return N._pack({ type: 'offer', peerId: id, sdp: e.pc.localDescription.sdp });
    },
    acceptAnswer: async (id, code) => {
      const e = peers.get(id); if (!e) throw new Error('Aucune invitation en attente pour ce joueur.');
      const d = N._unpack(code); if (d.type !== 'answer') throw new Error('Ce code n’est pas une réponse.');
      await e.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }); return true;
    },
    acceptOffer: async (id, code) => {
      const d = N._unpack(code); if (d.type !== 'offer') throw new Error('Ce code n’est pas une invitation.');
      id = d.peerId || id;
      N.lastAcceptedPeerId = id;
      const e = N._new(id);
      await e.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
      await e.pc.setLocalDescription(await e.pc.createAnswer());
      await N._waitIce(e.pc);
      return N._pack({ type: 'answer', peerId: id, sdp: e.pc.localDescription.sdp });
    },
    // Salon à code court : Firestore sert uniquement à échanger les descriptions WebRTC.
    _roomDb: coll => {
      const A = WB.auth;
      if (!A || !A.user || !A.db) throw new Error('Connecte-toi à ton compte WARBLAST pour créer ou rejoindre un salon.');
      return A.db.collection(coll || 'friendRooms');
    },
    createShortRoom: async (id, opts) => {
      opts = opts || {}; const ttl = opts.ttl || 10 * 60 * 1000;
      const db = N._roomDb(opts.coll), alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let code = '', ref = null;
      for (let tries = 0; tries < 12; tries++) {
        code = ''; for (let i = 0; i < 4; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
        ref = db.doc(code);
        const snap = await ref.get(); if (!snap.exists) break;
        ref = null;
      }
      if (!ref) throw new Error('Impossible de trouver un code libre. Réessaie.');
      const offer = await N.createOffer(id);
      await ref.set({
        code, hostUid: WB.auth.user.uid, peerId: id, offer,
        guestUid: null, answer: null, status: 'waiting',
        expiresAt: Date.now() + ttl,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      return { code, ref };
    },
    watchShortRoom: (ref, onAnswer, onClosed) => {
      return ref.onSnapshot(snap => {
        if (!snap.exists) { if (onClosed) onClosed('Le salon a été fermé.'); return; }
        const d = snap.data() || {};
        if (d.expiresAt && d.expiresAt < Date.now()) { if (onClosed) onClosed('Le code a expiré.'); return; }
        if (d.status === 'closed') { if (onClosed) onClosed('Le salon a été fermé.'); return; }
        if (d.answer && d.guestUid && !d.answerApplied) onAnswer(d);
      }, err => { if (onClosed) onClosed('Erreur de salon : ' + (err.message || 'connexion Firestore')); });
    },
    joinShortRoom: async (code, coll) => {
      const clean = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!/^[A-Z0-9]{4}$/.test(clean)) throw new Error('Entre le code de salon à 4 caractères.');
      const db = N._roomDb(coll), ref = db.doc(clean);
      const data = await db.firestore.runTransaction(async tx => {
        const snap = await tx.get(ref);
        if (!snap.exists) throw new Error('Code introuvable. Vérifie les 4 caractères.');
        const d = snap.data();
        if (d.status !== 'waiting' || (d.expiresAt && d.expiresAt < Date.now())) throw new Error('Ce salon est fermé ou son code a expiré.');
        if (d.hostUid === WB.auth.user.uid) throw new Error('Tu ne peux pas rejoindre ton propre salon.');
        if (d.guestUid && d.guestUid !== WB.auth.user.uid) throw new Error('Ce salon a déjà un invité. Demande un autre code.');
        tx.update(ref, { guestUid: WB.auth.user.uid });
        return d;
      });
      const answer = await N.acceptOffer('invite', data.offer);
      const peerId = N.lastAcceptedPeerId || data.peerId;
      await ref.update({ answer, status: 'answered' });
      return { peerId, code: clean };
    },
    // Matchmaking : salons publics en attente (collection matchRooms), hors les miens, dont le code est inférieur à maxCode si donné
    findPublicRooms: async (maxCode) => {
      const snap = await N._roomDb('matchRooms').where('status', '==', 'waiting').limit(12).get();
      const me = WB.auth.user.uid, now = Date.now(), out = [];
      snap.forEach(d => { const v = d.data(); if (v.hostUid !== me && !v.guestUid && (!v.expiresAt || v.expiresAt > now) && (!maxCode || d.id < maxCode)) out.push(d.id); });
      return out;
    },
    closeShortRoom: async ref => {
      if (!ref) return;
      try { await ref.update({ status: 'closed', answer: null }); } catch (e) {}
    },
    send: (id, data) => {
      const e = peers.get(id); if (!e || !e.channel || e.channel.readyState !== 'open') return false;
      e.channel.send(JSON.stringify(data)); return true;
    },
    broadcast: data => {
      let n = 0; peers.forEach(e => { if (e.channel && e.channel.readyState === 'open') { e.channel.send(JSON.stringify(data)); n++; } }); return n;
    },
    connected: () => Array.from(peers.entries()).filter(([,e]) => e.channel && e.channel.readyState === 'open').map(([id]) => id),
    close: id => {
      if (id != null) { const e = peers.get(id); if (e) e.pc.close(); peers.delete(id); return; }
      peers.forEach(e => e.pc.close()); peers.clear();
    }
  };
})(window.WB);
