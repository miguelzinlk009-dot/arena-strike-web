// v5: efeitos sonoros sintetizados, phonk original com transição, partículas e feedback
(()=>{
let bus,live=0;
function out(){if(!bus){bus=ac.createDynamicsCompressor();bus.connect(ac.destination)}return bus}
function env(node,vol,len,t,dest){const g=ac.createGain();g.gain.setValueAtTime(Math.max(.0002,vol),t);g.gain.exponentialRampToValueAtTime(.0001,t+len);node.connect(g);g.connect(dest||out())}
function hiss(type,f,vol,len,t=ac.currentTime,dest){const s=ac.createBufferSource(),q=ac.createBiquadFilter();s.buffer=noise;q.type=type;q.frequency.value=f;s.connect(q);env(q,vol,len,t,dest);s.start(t);s.stop(t+Math.min(len,.4))}
function hum(type,f0,f1,vol,len,t=ac.currentTime,dest){const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);env(o,vol,len,t,dest);o.start(t);o.stop(t+len)}
// Cada arma e ação tem receita própria: [filtro, corte, duração, grave inicial, grave final, ganho do grave]
const FX={220:['bandpass',1800,.12,300,80,.5],200:['lowpass',2600,.22,180,45,.9],340:['bandpass',2600,.08,220,90,.35],420:['highpass',2500,.06,340,150,.25],
 90:['lowpass',1100,.38,130,35,1],120:['lowpass',1700,.24,170,45,.8],160:['lowpass',3200,.16,210,55,.7],70:['lowpass',4500,.4,110,28,1.1],
 45:['lowpass',500,.07,90,50,.4],120.5:['bandpass',700,.1,200,380,.2],50:['lowpass',350,.14,100,40,.7],200.5:['bandpass',1200,.4],
 600:['highpass',4000,.04,1500,900,.3],60:['lowpass',800,.14,120,60,.6],40:['lowpass',900,.4,80,25,1.2],500:['highpass',3000,.04,800,500,.2]};
sound=(f,v,l)=>{
  if(!ac||v<.01||live>8)return;if(f===120&&l===.1)f=120.5;if(f===200&&l===.5)f=200.5;
  const r=FX[f]||FX[500],k=v*$('vol').value;
  if(f===45&&(keys.run||keys.ShiftLeft)){r[1]=900}else if(f===45)r[1]=500;
  live++;setTimeout(()=>live--,r[2]*1000);
  hiss(r[0],r[1],k,r[2]);if(r[3])hum('sine',r[3],r[4],k*r[5],r[2]);
};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('button')&&ac&&!e.target.closest('#touch'))hum('triangle',700,1100,.12*$('vol').value,.06)});

/* ---- Phonk original (gerado em tempo real, sem amostras de terceiros) ---- */
const TR=[['Asfalto',130,[41,41,49,37],'x..x..x.x.x..x..',1],['Meia-noite',120,[36,36,44,39],'x.x...x..x.x....',1.5],['Turbo',145,[43,46,43,38],'x.xx.x.xx.x.x.x.',1.25],['Neblina',105,[33,33,40,35],'x.....x...x.....',2]];
const sel=$('track');sel.innerHTML=TR.map((t,i)=>`<option value="${i}">${t[0]}</option>`).join('');
const row=document.createElement('div');row.innerHTML='<button id="mplay" type="button">Pausar música</button><label><input id="ingame" type="checkbox" checked> Música na partida</label>';sel.parentNode.after(row);
let playing=true,gain,cur=-1,step=0,next=0;
$('mplay').onclick=()=>{playing=!playing;$('mplay').textContent=playing?'Pausar música':'Tocar música';audio()};
addEventListener('pointerdown',()=>audio(),{once:true});
const hz=n=>440*2**((n-69)/12);
setInterval(()=>{
  if(!ac)return;const now=ac.currentTime,i=+sel.value;
  if(i!==cur){if(gain){const old=gain;old.gain.setTargetAtTime(0,now,.4);setTimeout(()=>old.disconnect(),2500)}cur=i;gain=ac.createGain();gain.gain.value=0;gain.connect(out());step=0;next=now+.05}
  const on=playing&&!document.hidden&&(state!=='play'||$('ingame').checked);
  gain.gain.setTargetAtTime(on?$('mvol').value*(state==='play'?.3:.7):0,now,.3);
  if(!on){next=now+.05;return}
  const [,bpm,bass,bell,m]=TR[i],d=15/bpm;if(next<now)next=now;
  while(next<now+.25){
    const s=step%16,n=bass[(step/16|0)%4];
    if(s%8===0||s===10){hum('sine',150,hz(n),.9,.14,next,gain);hum('triangle',hz(n),hz(n)*.98,.5,d*5,next,gain)}
    if(s===4||s===12)hiss('bandpass',1600,.55,.14,next,gain);
    if(s%2===0)hiss('highpass',7000,.18,.04,next,gain);
    if(bell[s]==='x'){const f=hz(n+36+(s%3?0:7))*(m>1.4?1:1.0);hum('square',f,f*.99,.09,d*m,next,gain);hum('square',f*1.48,f*1.47,.05,d*m,next,gain)}
    step++;next+=d;
  }
},60);

/* ---- Partículas, sombras e feedback de eliminação ---- */
const opt=document.createElement('div');opt.innerHTML='<label><input id="shad" type="checkbox" checked> Sombras</label><label><input id="parts" type="checkbox" checked> Partículas</label>';$('quality').parentNode.after(opt);
const tex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c)})();
const puffs=[...Array(16)].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xbfae96,transparent:true,depthWrite:false}));s.visible=false;scene.add(s);return {s,t:0}});
let pi=0;const burst0=burst;
burst=(p,m)=>{if(!$('parts').checked)return;burst0(p,m);if(+$('quality').value){const q=puffs[pi++%16];q.s.position.copy(p);q.s.material.color.set(m===bloodM?0xff4a66:0xbfae96);q.t=.4;q.s.visible=true}};
const ban=document.createElement('div');ban.style.cssText='top:62%;width:100%;text-align:center;font-size:24px;color:#ffd23f;opacity:0';$('hud').append(ban);
const dmg0=damage;
damage=(v,by,n,head)=>{const was=v.dead;dmg0(v,by,n,head);if(was||!v.dead||by!==me||v===me)return;
  ban.textContent=(head?'NA CABEÇA: ':'ELIMINOU ')+v.name;ban.t=1.4;
  if(ac)[523,784,1046].forEach((f,i)=>hum('triangle',f,f,.25*$('vol').value,.18,ac.currentTime+i*.07))};
const hook0=window.hook;
window.hook=dt=>{hook0(dt);
  for(const q of puffs)if(q.s.visible){q.t-=dt;q.s.scale.setScalar(.3+(.4-q.t)*2.5);q.s.material.opacity=Math.max(0,q.t*1.8);if(q.t<=0)q.s.visible=false}
  if(ban.t>0){ban.t-=dt;ban.style.opacity=Math.min(1,ban.t*2);ban.style.transform=`scale(${1+Math.max(0,ban.t-1.2)*2})`}
  sun.castShadow=$('shad').checked&&+$('quality').value>0;
};
const css=document.createElement('style');css.textContent='#hud{animation:fade .5s}@keyframes fade{from{opacity:0}}#panels button,#panels label{font-size:14px}';document.head.append(css);
})();
