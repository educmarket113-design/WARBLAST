'use strict';
(function (WB) {
  // Connexions WebRTC directes, sans serveur STUN/TURN : transport limité au réseau local.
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
      const pc = new RTCPeerConnection({ iceServers: [] });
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
