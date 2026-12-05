'use strict';
// WARBLAST, niveau 3 : LE ROYAUME ENGLOUTI.
// Première zone jouable : les créatures des abysses protègent le Cœur de feu.
window.WB = window.WB || {};
(function (WB) {
  const TS = 64, GW = 72, GH = 44, PI2 = Math.PI * 2;
  const FP = WB.FOE, AI = WB.ROAD_AI, BD = WB.ROAD_BODY, K = WB.roadKit;
  const mk = (w, h, fn) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); return cv; };

  // Le niveau 3 s'ouvre après la porte du quartier libéré.
  WB.ROAD_LEVELS[2] = {
    n: 3, name: 'Le Royaume englouti', boss: 'Les Créatures des Abysses',
    bossId: 'eau', mini: 'Les gardiens de la marée', ready: true, last: 'a1', theme: 'Eau',
    story: 'Sous la ville gelée s’étend un royaume marin. Des créatures abyssales entretiennent le sceau qui emprisonne encore le quartier inférieur. Le Cœur de feu peut rompre cette prison.',
    acts: [{ id: 'a1', name: 'Acte 1', sub: 'Le Sanctuaire des Profondeurs', map: 'abysses' }]
  };
  WB.ROAD_MAP_THEME.abysses = 'water';

  // Décor sous-marin 2D, construit à partir du format de sprites attendu par le moteur.
  WB.ROAD_THEMES.water = function () {
    const S = WB.ROAD_THEMES.ice();
    const flecks = (c, n, col) => { for (let i = 0; i < n; i++) { c.fillStyle = col[i % col.length]; c.beginPath(); c.arc((i * 37 + 11) % TS, (i * 53 + 7) % TS, 1 + (i % 4), 0, PI2); c.fill(); } };
    S.floors = [0,1,2,3,4].map(v => mk(TS, TS, c => {
      const g = c.createLinearGradient(0, 0, TS, TS); g.addColorStop(0, ['#123c59','#10445f','#164b67','#123852','#1a5069'][v]); g.addColorStop(1, '#071e35'); c.fillStyle = g; c.fillRect(0,0,TS,TS);
      flecks(c, 15, ['rgba(110,220,235,.18)','rgba(190,245,255,.12)','rgba(20,130,160,.18)']);
      c.strokeStyle = 'rgba(130,220,230,.12)'; c.lineWidth = 1; c.strokeRect(1,1,TS-2,TS-2);
    }));
    S.wall = mk(TS,TS,c => {
      const g=c.createLinearGradient(0,0,TS,TS);g.addColorStop(0,'#315c70');g.addColorStop(1,'#102c43');c.fillStyle=g;c.fillRect(0,0,TS,TS);
      c.fillStyle='rgba(110,220,220,.2)';c.beginPath();c.moveTo(0,18);c.lineTo(18,5);c.lineTo(34,19);c.lineTo(48,7);c.lineTo(64,20);c.lineTo(64,0);c.lineTo(0,0);c.closePath();c.fill();
      c.strokeStyle='rgba(170,235,240,.45)';c.lineWidth=2;c.beginPath();c.moveTo(8,48);c.lineTo(20,35);c.lineTo(34,43);c.lineTo(48,29);c.stroke();
      c.fillStyle='rgba(0,0,0,.3)';c.fillRect(0,TS-12,TS,12);
    });
    S.wall2 = mk(TS,TS,c => {
      c.fillStyle='#173d53';c.fillRect(0,0,TS,TS);c.strokeStyle='#72c5c9';c.lineWidth=3;
      for(let x=8;x<64;x+=14){c.beginPath();c.moveTo(x,TS);c.quadraticCurveTo(x-8,28,x+2,4);c.stroke();}
      c.fillStyle='rgba(90,220,220,.35)';c.beginPath();c.ellipse(32,45,29,8,0,0,PI2);c.fill();
    });
    S.water = mk(TS,TS,c => {
      c.fillStyle='#031b31';c.fillRect(0,0,TS,TS);c.fillStyle='rgba(35,160,190,.35)';
      for(let i=0;i<6;i++){c.beginPath();c.ellipse((i*13)%64,(i*19)%64,8,2,0,0,PI2);c.fill();}
    });
    S.rock = mk(TS,TS,c => {
      c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(32,54,24,7,0,0,PI2);c.fill();
      for(const [x,h,w,col] of [[18,25,8,'#e07b72'],[31,38,10,'#55c5bd'],[45,28,8,'#d2a66d']]){
        c.fillStyle=col;c.strokeStyle='#153d50';c.lineWidth=2;c.beginPath();c.moveTo(x-w,54);c.quadraticCurveTo(x-w*1.4,34-h*.3,x,54-h);c.quadraticCurveTo(x+w*1.3,34-h*.3,x+w,54);c.closePath();c.fill();c.stroke();
      }
    });
    S.trees = [0,1,2].map(v => mk(128,128,c => {
      c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(64,112,31,9,0,0,PI2);c.fill();
      c.strokeStyle=['#e07872','#53b9a9','#d6a76c'][v];c.lineWidth=8;c.lineCap='round';
      c.beginPath();c.moveTo(64,112);c.bezierCurveTo(50,84,78,68,55,36);c.moveTo(64,112);c.bezierCurveTo(84,85,49,68,83,27);c.moveTo(64,112);c.bezierCurveTo(38,92,30,73,24,58);c.stroke();
      c.fillStyle='rgba(160,245,230,.7)';for(const [x,y] of [[55,36],[83,27],[24,58]]){c.beginPath();c.arc(x,y,8,0,PI2);c.fill();}
    }));
    S.houses = []; S.grass = []; S.arena = 'water'; S.storm = false;
    return S;
  };

  // Créatures marines : silhouettes propres, sans visages caricaturaux.
  FP.noyeur = { name: 'Noyeur abyssal', hp: 210, r: 22, speed: 198, aggro: 850, dmg: 22, wind: 0.42, reach: 68, rec: 0.62, cd: 0.68 };
  FP.raie = { name: 'Raie des abysses', hp: 165, r: 22, speed: 156, aggro: 900, dmg: 20, charge: 0.78, cd: 1.45, keepMin: 220, keepMax: 390, bolt: 720 };
  FP.colosse_marin = { name: 'Colosse des marées', hp: 760, r: 31, speed: 118, aggro: 700, dmg: 40, wind: 0.82, rec: 1.0, slamR: 166, slamT: 0.5, cd: 1.9 };
  FP.meduse = { name: 'Méduse spectrale', hp: 195, r: 21, speed: 132, aggro: 820, dmg: 16, cd: 2.7, warn: 0.95, zoneR: 118, zoneLife: 2.6, keepMin: 250, keepMax: 430 };
  AI.noyeur = AI.soldier; AI.raie = AI.archer; AI.colosse_marin = AI.brute; AI.meduse = AI.mage;
  BD.noyeur = function(ctx,o) {
    ctx.save();ctx.rotate(Math.atan2(o.face.y,o.face.x));ctx.fillStyle='#247f91';ctx.strokeStyle='#082d43';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-23,-13);ctx.lineTo(-9,-22);ctx.lineTo(12,-17);ctx.lineTo(23,0);ctx.lineTo(12,17);ctx.lineTo(-9,22);ctx.lineTo(-23,13);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#5dd5cf';ctx.beginPath();ctx.moveTo(-8,-16);ctx.lineTo(-1,-31);ctx.lineTo(7,-14);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(-8,16);ctx.lineTo(-1,31);ctx.lineTo(7,14);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#8be5df';ctx.lineWidth=4;for(const y of [-9,9]){ctx.beginPath();ctx.moveTo(10,y);ctx.lineTo(25,y*1.8);ctx.stroke();}
    ctx.fillStyle='#d8fbef';ctx.beginPath();ctx.arc(7,-5,2.5,0,PI2);ctx.arc(7,5,2.5,0,PI2);ctx.fill();ctx.restore();
  };
  BD.raie = function(ctx,o) {
    ctx.save();ctx.rotate(Math.atan2(o.face.y,o.face.x));ctx.fillStyle='#536f9c';ctx.strokeStyle='#142c4d';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-23,0);ctx.quadraticCurveTo(-46,-34,-13,-23);ctx.lineTo(0,-12);ctx.lineTo(13,-23);ctx.quadraticCurveTo(46,-34,23,0);ctx.quadraticCurveTo(12,20,0,15);ctx.quadraticCurveTo(-12,20,-23,0);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='#a7d8ef';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,13);ctx.lineTo(-7,31);ctx.stroke();ctx.fillStyle='#b7f2ed';ctx.beginPath();ctx.arc(0,-3,3,0,PI2);ctx.fill();ctx.restore();
  };
  BD.colosse_marin = function(ctx,o) {
    ctx.save();ctx.fillStyle='#426e79';ctx.strokeStyle='#102d3d';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-29,8);ctx.lineTo(-24,-17);ctx.lineTo(-8,-28);ctx.lineTo(18,-24);ctx.lineTo(30,-5);ctx.lineTo(23,22);ctx.lineTo(-20,25);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#8cc6b6';ctx.beginPath();ctx.moveTo(-18,-12);ctx.lineTo(-6,-25);ctx.lineTo(2,-11);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(8,-12);ctx.lineTo(22,-23);ctx.lineTo(24,-5);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#9ad5d1';ctx.lineWidth=5;for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(s*18,8);ctx.lineTo(s*31,18);ctx.stroke();ctx.beginPath();ctx.moveTo(s*12,20);ctx.lineTo(s*17,31);ctx.stroke();}
    ctx.fillStyle='#d9f6ed';ctx.beginPath();ctx.arc(7,-4,3,0,PI2);ctx.fill();ctx.restore();
  };
  BD.meduse = function(ctx,o) {
    ctx.save();ctx.fillStyle='rgba(118,120,202,.88)';ctx.strokeStyle='#30315f';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.ellipse(0,-5,21,19,0,Math.PI,PI2);ctx.lineTo(21,1);ctx.quadraticCurveTo(0,17,-21,1);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='#a5d7ff';ctx.lineWidth=3;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*7,7);ctx.bezierCurveTo(i*10,20,i*5,24+Math.abs(i)*3,i*8,34);ctx.stroke();}
    ctx.fillStyle='#dffcff';ctx.beginPath();ctx.arc(0,-8,3,0,PI2);ctx.fill();ctx.restore();
  };

  // Carte : un couloir marin conduit à un sanctuaire circulaire protégé par plusieurs poches de terrain.
  WB.ROAD_MAPS.abysses = function(W,B) {
    B.rect(1,1,GW-2,GH-2,1);
    B.rect(3,17,12,11,0); B.rect(14,19,13,7,0);
    B.rect(25,14,15,16,0); B.rect(38,17,17,11,0); B.rect(53,13,16,19,0);
    B.rect(19,5,11,9,0); B.rect(25,12,5,4,0);
    B.rect(40,30,12,9,0); B.rect(44,27,5,4,0);
    B.circle(59,22,9,0);
    for(const [x,y] of [[22,18],[22,27],[33,14],[33,29],[43,18],[43,27],[56,15],[56,29]]) if(B.get(x,y)===0) B.set(x,y,5);
    const px=B.px;
    const pts=W.pts={
      start:px(5,22), gate:px(15,22), waveA:px(29,22), waveB:px(43,22),
      waveC:px(58,22), heart:px(63,22), sideNorth:px(24,9), sideSouth:px(46,34),
      crates:[[21,7],[27,7],[44,34]], caches:[px(24,9),px(46,34)], ambush:[], elite:[], hazards:[]
    };
    W.spawns=[px(5,22),px(5,19),px(5,25),px(8,22)];
  };

  // Objets de mission.
  const draw0 = WB.roadIceObjDraw;
  WB.roadIceObjDraw = function(ctx,o,time) {
    if(o.type==='fireheart') {
      ctx.save();ctx.translate(o.x,o.y);const pulse=1+Math.sin(time*4)*.09;
      ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(0,24,29,9,0,0,PI2);ctx.fill();
      ctx.save();ctx.globalCompositeOperation='lighter';const glow=ctx.createRadialGradient(0,-8,2,0,-8,72);glow.addColorStop(0,'rgba(255,180,65,.85)');glow.addColorStop(1,'rgba(255,70,20,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,-8,72,0,PI2);ctx.fill();ctx.restore();
      ctx.scale(pulse,pulse);ctx.fillStyle='#e85b27';ctx.strokeStyle='#68251c';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,30);ctx.bezierCurveTo(-45,0,-29,-35,0,-18);ctx.bezierCurveTo(30,-45,47,0,0,30);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#ffd56b';ctx.beginPath();ctx.moveTo(0,18);ctx.bezierCurveTo(-18,-2,-9,-22,2,-20);ctx.bezierCurveTo(18,-8,18,4,0,18);ctx.closePath();ctx.fill();
      if(o.p>0){ctx.strokeStyle='#fff0b0';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,48,-Math.PI/2,-Math.PI/2+PI2*o.p);ctx.stroke();}
      ctx.restore();return true;
    }
    return draw0?draw0(ctx,o,time):false;
  };

  WB.ROAD_ACTS.abysses = function(G,R,W) {
    const P=W.pts, say=(who,txt,dur)=>K.say(R,who,txt,dur);
    const spawn=(list,group)=>{for(const e of list){const p=W.nearFloor(e[1]*TS+TS/2,e[2]*TS+TS/2,2);WB.roadSpawn(G,e[0],p.x,p.y,{group:group,alert:true,elite:!!e[3]});}};
    return [
      {txt:'Avance jusqu’au portail des abysses',marks:()=>[P.gate],
        init(){R.stormTo=.08;K.banner(R,'NIVEAU 3','Le Royaume englouti');say('Narrateur','La porte se referme derrière toi. L’eau s’étend sous les ruines de la ville. Une lueur rouge pulse au fond du sanctuaire.',5.5);},
        upd(G,R,dt){return K.hold(G,R,'abyssGate',P.gate,145,.9,dt);}
      },
      {txt:'Élimine la première garde abyssale',marks:()=>K.foesOf(G,'abyss1').slice(0,4),sub:()=> 'Créatures restantes : '+K.foesOf(G,'abyss1').length,
        init(){K.banner(R,'GARDE ABYSSALE','Les créatures protègent le passage');spawn([['noyeur',24,19],['noyeur',26,25],['raie',28,17],['raie',29,27],['meduse',31,22]],'abyss1');},
        upd(){return K.foesOf(G,'abyss1').length===0;}
      },
      {txt:'Traverse le sanctuaire et repousse la deuxième vague',marks:()=>[P.waveB],sub:()=> 'Créatures restantes : '+K.foesOf(G,'abyss2').length,
        init(){say('Narrateur','Le premier groupe tombe, mais les profondeurs envoient des créatures plus lourdes pour défendre le sceau.',4.5);spawn([['colosse_marin',40,18],['colosse_marin',40,27],['noyeur',43,15],['noyeur',44,29],['meduse',47,21],['raie',49,25]],'abyss2');},
        upd(G,R,dt){return K.foesOf(G,'abyss2').length===0;}
      },
      {txt:'Brise la dernière défense des profondeurs',marks:()=>[P.waveC],sub:()=> 'Derniers défenseurs : '+K.foesOf(G,'abyss3').length,
        init(){K.banner(R,'LE SCEAU SE FRAGILISE','La chaleur du Cœur de feu devient visible');spawn([['colosse_marin',55,17,true],['colosse_marin',55,27,true],['meduse',58,15],['meduse',58,29],['raie',62,18],['raie',62,26]],'abyss3');},
        upd(){return K.foesOf(G,'abyss3').length===0;}
      },
      {txt:'Récupère le Cœur de feu',marks:()=>R.objs.filter(o=>o.type==='fireheart'),sub:()=> 'Le Cœur de feu attend au centre du sanctuaire',
        init(){R.objs.push({type:'fireheart',x:P.heart.x,y:P.heart.y,p:0});say('Narrateur','Les créatures ne peuvent plus maintenir le sceau. Le Cœur de feu est enfin accessible.',4.5);},
        upd(G,R,dt){
          const o=R.objs.find(x=>x.type==='fireheart');if(!o||!K.hold(G,R,'fireHeart',o,95,1.8,dt))return false;
          const save=WB.roadSave();save.fireHeart=1;save.cityFreed=1;R.objs=R.objs.filter(x=>x!==o);
          R.stats.secrets=(R.stats.secrets||0)+1;R.xp+=80;K.banner(R,'CŒUR DE FEU RÉCUPÉRÉ','La glace qui retient la ville commence à fondre');
          say('Narrateur','Le Cœur de feu s’éveille. Sa chaleur remonte vers la ville et fissure la glace qui emprisonnait le quartier inférieur.',6);
          G.sfx('levelup',1);G.shake(12);G.fx('burst',o.x,o.y,{col:'#ff9b42',n:48,life:1});G.fx('ring',o.x,o.y,{r:230,col:'#ffb45c',life:1,w:10});
          if(WB.ui&&WB.ui.commit)WB.ui.commit();return true;
        }
      }
    ].map((s,i,a)=>{if(i===a.length-1)s.last=true;return s;});
  };
})(window.WB);
