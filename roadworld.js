'use strict';
// Carte de progression de la campagne : un chemin qui serpente à travers les royaumes, du niveau 1 aux niveaux à venir.
// Règle stricte : un niveau ne s'ouvre que si le précédent est terminé ; dans un niveau, chaque zone exige la précédente.
window.WB = window.WB || {};
(function (WB) {
  const U = WB.ui, PI2 = Math.PI * 2;
  const lastOf = L => L.last || (L.acts && L.acts.length ? L.acts[L.acts.length - 1].id : 'a3');
  WB.roadLevelDone = n => { const L = WB.ROAD_LEVELS[n - 1]; return !!(L && WB.roadSave().done[n + '.' + lastOf(L)]); };
  WB.roadLevelOpen = n => { const L = WB.ROAD_LEVELS[n - 1]; if (!L || !L.ready) return false; return n === 1 || WB.roadLevelDone(n - 1); };
  WB.roadActOpen = function (n, id) {
    const L = WB.ROAD_LEVELS[n - 1], d = WB.roadSave(); if (!WB.roadLevelOpen(n) || !L.acts) return false;
    const i = L.acts.findIndex(a => a.id === id); if (i < 0 || L.acts[i].playable === false) return false; const A = L.acts[i]; if (A.needs) return A.needs.every(k => !!d.done[n + '.' + k]); return i === 0 || !!d.done[n + '.' + L.acts[i - 1].id];
  };
  const REGION = {   // décor de chaque royaume
    1: { name: 'Royaume de la Foudre', c0: '#3b2a7a', c1: '#7b5be0', deco: 'storm' },
    2: { name: 'Royaume des Glaces', c0: '#1d4f86', c1: '#8fd2ff', deco: 'ice' },
    3: { name: 'Royaume des Abysses', c0: '#07506b', c1: '#42c4b8', deco: 'water' }
  };
  const FOG = { name: 'Terres inconnues', c0: '#20243c', c1: '#3a4066', deco: 'fog' };
  let nodes = null, scroll = 0, target = 0, drag = null, lastScreenT = -1;
  function build() {
    nodes = []; WB.ROAD_LEVELS.forEach(function (L) {
      if (L.acts) L.acts.forEach(function (a, i) { nodes.push({ lvl: L.n, act: a.id, name: a.sub, big: i === L.acts.length - 1, bossId: i === L.acts.length - 1 ? L.bossId : null, L: L }); });
      else nodes.push({ lvl: L.n, act: null, name: L.name, big: true, bossId: L.bossId || null, L: L });
    });
    nodes.forEach(function (n, i) { n.x = 80 + i * 118; n.y = 0.5 + 0.30 * Math.sin(i * 0.78 + 0.6) * (i % 2 ? 1 : 0.85); });
  }
  function state(n) {
    const d = WB.roadSave(), L = n.L;
    if (n.act) { const done = !!d.done[n.lvl + '.' + n.act]; return done ? 'done' : WB.roadActOpen(n.lvl, n.act) ? 'open' : 'locked'; }
    return WB.roadLevelDone(n.lvl) ? 'done' : 'locked';
  }
  U.screenPointer = function (kind, x, y, e) {
    if (U.screen !== 'road' || !U.mapRect) return false; const r = U.mapRect;
    if (kind === 'down' && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { drag = { x: x, sc: target, moved: false }; return false; }
    if (kind === 'move' && drag) { const dx = x - drag.x; if (Math.abs(dx) > 8) { drag.moved = true; U.setPressed(null); } if (drag.moved) { target = scroll = drag.sc - dx; } return drag.moved; }
    if (kind === 'up') { const m = drag && drag.moved; drag = null; if (m) { U.setPressed(null); return true; } }
    return false;
  };
  WB.drawWorldMap = function (T, time, x0, y0, w, h, d) {
    const c = U.ctx; if (!nodes) build();
    const cur = nodes.find(n => state(n) === 'open') || nodes[nodes.length - 1], total = nodes.length * 118 + 120;
    if (U.t < 0.05 || lastScreenT > U.t) target = scroll = Math.max(0, Math.min(total - w, cur.x - w / 2)); lastScreenT = U.t;
    target = Math.max(0, Math.min(total - w, target)); if (!drag) scroll += (target - scroll) * 0.18; const sx = scroll;
    U.mapRect = { x: x0, y: y0, w: w, h: h };
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    // Plateau ancien : parchemin, relief peint et bordure gravée.
    const paper = c.createLinearGradient(x0, y0, x0 + w, y0 + h);
    paper.addColorStop(0, '#d9c49a'); paper.addColorStop(.48, '#f0dfb9'); paper.addColorStop(1, '#c8ad7d');
    c.fillStyle = paper; c.fillRect(x0, y0, w, h);
    c.fillStyle = 'rgba(93,59,29,.12)'; c.fillRect(x0, y0, w, 8); c.fillRect(x0, y0+h-8, w, 8);
    c.strokeStyle = '#765333'; c.lineWidth = 5; c.strokeRect(x0+5,y0+5,w-10,h-10);
    c.strokeStyle = 'rgba(255,244,210,.8)'; c.lineWidth = 1.5; c.strokeRect(x0+11,y0+11,w-22,h-22);
    // Grain discret du parchemin, stable pendant l'animation.
    for(let i=0;i<150;i++){ const xx=x0+((i*73+19)%(Math.max(1,w))), yy=y0+((i*47+31)%(Math.max(1,h))); c.fillStyle=i%3?'rgba(100,68,35,.055)':'rgba(255,255,255,.12)'; c.beginPath(); c.arc(xx,yy,1+(i%3)*.45,0,PI2); c.fill(); }
    const px = n => x0 + n.x - sx, py = n => y0 + 52 + n.y * (h - 138);
    const lv = {}; nodes.forEach(n => { (lv[n.lvl] = lv[n.lvl] || []).push(n); });
    const visible = (a,b) => !(b < x0-50 || a > x0+w+50);
    // Territoires peints comme une carte d'aventure, avec collines, rivières et forêts.
    Object.keys(lv).forEach(function(k){
      const ns=lv[k], a=ns[0].x-74, b=ns[ns.length-1].x+74, rg=REGION[k]||FOG, xa=x0+a-sx, xb=x0+b-sx;
      if(!visible(xa,xb)) return;
      const terrain=c.createLinearGradient(0,y0,0,y0+h);
      if(rg.deco==='storm'){terrain.addColorStop(0,'#b6b18b');terrain.addColorStop(1,'#77734d');}
      else if(rg.deco==='ice'){terrain.addColorStop(0,'#d9e8df');terrain.addColorStop(1,'#8daeb0');}
      else if(rg.deco==='water'){terrain.addColorStop(0,'#3c9ba4');terrain.addColorStop(1,'#0b405c');}
      else {terrain.addColorStop(0,'#c4b88f');terrain.addColorStop(1,'#8e896b');}
      c.fillStyle=terrain; c.globalAlpha=.9; c.fillRect(xa,y0+27,xb-xa,h-54); c.globalAlpha=1;
      // reliefs irréguliers
      for(let j=0;j<7;j++){
        const bx=xa+((j*83+31)%(Math.max(1,xb-xa))), by=y0+48+((j*61+17)%(Math.max(1,h-105)));
        c.fillStyle=j%2?'rgba(244,231,184,.24)':'rgba(70,91,55,.16)';
        c.beginPath(); c.ellipse(bx,by,30+(j%3)*13,12+(j%2)*8,(j%3)*.35,0,PI2); c.fill();
      }
      // rivières sinueuses
      c.save(); c.lineCap='round'; c.lineJoin='round'; c.strokeStyle='rgba(44,105,133,.58)'; c.lineWidth=8;
      c.beginPath(); c.moveTo(xa-5,y0+h*.73); c.bezierCurveTo(xa+(xb-xa)*.28,y0+h*.55,xa+(xb-xa)*.42,y0+h*.87,xa+(xb-xa)*.62,y0+h*.48); c.bezierCurveTo(xa+(xb-xa)*.78,y0+h*.18,xb-15,y0+h*.42,xb+8,y0+h*.25); c.stroke();
      c.strokeStyle='rgba(205,231,216,.65)'; c.lineWidth=2.2; c.stroke(); c.restore();
      // forêts en petits bosquets, jamais sur les médaillons
      for(let j=0;j<12;j++){
        const bx=xa+18+((j*67+23)%(Math.max(1,xb-xa-35))), by=y0+38+((j*43+11)%(Math.max(1,h-92)));
        const near=ns.some(n=>Math.hypot((x0+n.x-sx)-bx,(y0+52+n.y*(h-138))-by)<35); if(near) continue;
        c.save(); c.fillStyle='rgba(39,54,34,.28)'; c.beginPath(); c.ellipse(bx+4,by+9,15,6,0,0,PI2); c.fill();
        for(let q=0;q<4;q++){const tx=bx+(q%2)*13-7,ty=by+(q>>1)*10-5;c.fillStyle=['#294b32','#3d653c','#527447'][q%3];c.beginPath();c.arc(tx,ty,10,0,PI2);c.fill();c.strokeStyle='rgba(225,211,157,.28)';c.lineWidth=1;c.stroke();}
        c.restore();
      }
      // montagnes au nord du royaume de glace, collines pour les autres.
      for(let j=0;j<4;j++){
        const bx=xa+28+j*67, by=y0+42+(j%2)*12;
        c.save(); if(rg.deco==='ice'){c.fillStyle='#829da5';c.beginPath();c.moveTo(bx-20,by+27);c.lineTo(bx,by-12);c.lineTo(bx+22,by+27);c.closePath();c.fill();c.fillStyle='#f5f4e9';c.beginPath();c.moveTo(bx-8,by+4);c.lineTo(bx,by-12);c.lineTo(bx+9,by+5);c.closePath();c.fill();}
        else if(rg.deco==='water'){c.strokeStyle='rgba(115,225,210,.7)';c.lineWidth=5;c.beginPath();c.moveTo(bx,by+28);c.bezierCurveTo(bx-18,by+4,bx+18,by-8,bx,by-24);c.stroke();c.fillStyle='rgba(150,245,230,.55)';c.beginPath();c.arc(bx,by-22,7,0,PI2);c.fill();}
        else {c.fillStyle='rgba(99,91,58,.34)';c.beginPath();c.ellipse(bx,by+12,24,10,0,0,PI2);c.fill();} c.restore();
      }
      // titre sur cartouche
      const titleY=y0+31; c.save(); c.fillStyle='rgba(239,222,184,.88)'; c.strokeStyle='#80613d'; c.lineWidth=1.5;
      c.beginPath(); c.roundRect ? c.roundRect((xa+xb)/2-95,titleY-12,190,24,6) : c.rect((xa+xb)/2-95,titleY-12,190,24); c.fill(); c.stroke();
      T(rg.name,(xa+xb)/2,titleY+4,12,'#49351f','center',2); c.restore();
      // forteresse emblématique à l'extrémité du territoire
      const cx=xa+(xb-xa)*.82, cy=y0+h*.72;
      c.save(); c.fillStyle='rgba(39,28,18,.28)'; c.beginPath(); c.ellipse(cx+5,cy+14,35,12,0,0,PI2); c.fill();
      c.fillStyle=rg.deco==='ice'?'#aabfc1':rg.deco==='water'?'#3c8f91':'#8a6747'; c.strokeStyle='#493a2a'; c.lineWidth=2;
      c.fillRect(cx-26,cy-19,52,31); c.strokeRect(cx-26,cy-19,52,31);
      c.fillStyle=rg.deco==='ice'?'#607f91':rg.deco==='water'?'#176078':'#9a4933'; c.beginPath(); c.moveTo(cx-32,cy-19);c.lineTo(cx,cy-38);c.lineTo(cx+32,cy-19);c.closePath();c.fill();c.stroke();
      for(const dx of [-22,0,22]){c.fillStyle='#6c5940';c.fillRect(cx+dx-5,cy-31,10,17);c.fillStyle='#493a2a';c.fillRect(cx+dx-7,cy-34,14,5);}
      c.fillStyle='#f0d49a';c.fillRect(cx-4,cy-5,8,17);c.restore();
    });
    // chemin de terre en relief, tracé derrière les jetons
    const pts=nodes.map(n=>({x:px(n),y:py(n)}));
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i]; if(!visible(Math.min(a.x,b.x)-30,Math.max(a.x,b.x)+30)) continue;
      const bend=(i%2?1:-1)*Math.min(32,h*.12);
      c.save();c.lineCap='round';c.lineJoin='round';
      c.strokeStyle='rgba(65,48,29,.42)';c.lineWidth=20;c.beginPath();c.moveTo(a.x,a.y+5);c.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+bend+5,b.x,b.y+5);c.stroke();
      c.strokeStyle='#9a7545';c.lineWidth=14;c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+bend,b.x,b.y);c.stroke();
      c.strokeStyle='#d7bc83';c.lineWidth=8;c.setLineDash([1,7]);c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+bend,b.x,b.y);c.stroke();c.restore();
    }
    // jalons ronds comme des pièces de jeu, avec métal, gravure et relief.
    nodes.forEach(function(n,i){
      const X=px(n),Y=py(n);if(X<x0-42||X>x0+w+42)return;
      const st=state(n),r=n.big?27:19,isCur=n===cur&&st==='open';
      const gold=st==='done', active=st==='open', metal=gold?'#d6a746':active?'#75a66b':'#8b887d';
      if(isCur){c.save();c.globalAlpha=.5+.35*Math.sin(time*4);c.strokeStyle='#fff4bd';c.lineWidth=3;c.beginPath();c.arc(X,Y,r+8,0,PI2);c.stroke();c.restore();}
      c.save();c.fillStyle='rgba(54,38,21,.35)';c.beginPath();c.ellipse(X+2,Y+r*.83,r*1.05,r*.43,0,0,PI2);c.fill();
      const rg=c.createRadialGradient(X-r*.35,Y-r*.4,2,X,Y,r*1.25);rg.addColorStop(0,active?'#f2edc9':gold?'#fff0b0':'#d1c6a6');rg.addColorStop(.55,metal);rg.addColorStop(1,'#51432e');
      c.fillStyle=rg;c.strokeStyle='#493923';c.lineWidth=3;c.beginPath();c.arc(X,Y,r,0,PI2);c.fill();c.stroke();
      c.strokeStyle='rgba(255,244,207,.8)';c.lineWidth=1.3;c.beginPath();c.arc(X,Y,r-4,0,PI2);c.stroke();
      if(n.big){c.fillStyle=st==='locked'?'#625b50':'#f4df9b';c.strokeStyle='#59452d';c.lineWidth=1.6;c.beginPath();c.moveTo(X-12,Y-r+1);c.lineTo(X-8,Y-r-11);c.lineTo(X,Y-r-5);c.lineTo(X+8,Y-r-11);c.lineTo(X+12,Y-r+1);c.closePath();c.fill();c.stroke();}
      c.restore();
      if(n.bossId&&WB.drawBossSprite) WB.drawBossSprite(c,n.bossId,X,Y,n.big?34:25,!WB.roadLevelDone(n.lvl));
      else if(st==='locked'){c.save();c.strokeStyle='#493923';c.lineWidth=2.2;c.fillStyle='#d9c9a6';c.beginPath();c.rect(X-6,Y-1,12,10);c.fill();c.stroke();c.beginPath();c.arc(X,Y-1,4,Math.PI,0);c.stroke();c.restore();}
      else if(st==='done'){c.save();c.strokeStyle='#34452c';c.lineWidth=3.5;c.lineCap='round';c.beginPath();c.moveTo(X-7,Y);c.lineTo(X-2,Y+6);c.lineTo(X+8,Y-6);c.stroke();c.restore();}
      else T(n.act?n.act.toUpperCase():String(n.lvl),X,Y+1,n.big?16:12,'#49351f','center',0);
      T(''+n.lvl,X,Y+r+12,10,'#4a3827','center',1);
      if(n.lvl<=3&&n.name) T(n.name.length>20?n.name.slice(0,19)+'…':n.name,X,Y+r+24,9,'#49351f','center',1);
      U.button(X-r,Y-r,r*2,r*2,{hidden:true,fn:function(){
        if(!n.L.ready){U.showToast('Niveau '+n.lvl+' : pas encore disponible','#8b342b');return;}
        if(!WB.roadLevelOpen(n.lvl)){U.showToast('Termine d\'abord le niveau '+(n.lvl-1),'#8b342b');return;}
        if(st==='locked'){U.showToast(n.L.acts&&n.L.acts.find(a=>a.id===n.act).playable===false?'Cette zone arrive bientôt':'Termine d\'abord la zone précédente','#8b342b');return;}
        U.roadLevel=n.lvl;U.go('roadlvl');
      }});
    });
    // héros miniaturisé au-dessus du niveau accessible
    {const X=px(cur),Y=py(cur)-(cur.big?62:52)+Math.sin(time*4)*3;if(X>x0-30&&X<x0+w+30){try{WB.drawBlob(c,U.save.spec,X,Y,.82,{t:time,moving:false,fx:1,fy:0});}catch(e){}T('Départ',X,Y-30,10,'#fff1c6','center',2);}}
    c.restore();
    U.button(x0+6,y0+h/2-22,36,44,{label:'‹',style:'dark',size:22,fn:function(){target-=w*.6;}});
    U.button(x0+w-42,y0+h/2-22,36,44,{label:'›',style:'dark',size:22,fn:function(){target+=w*.6;}});
    T('Fais glisser la carte pour explorer',x0+w/2,y0+h-12,10,'#634b2d','center',1);
  };
})(window.WB);
