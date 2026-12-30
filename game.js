const $=id=>document.getElementById(id), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), rnd=(a=1)=>(Math.random()-.5)*2*a;
const mobile=matchMedia('(pointer:coarse)').matches;
const R=new THREE.WebGLRenderer({antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.shadowMap.enabled=true;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;document.body.prepend(R.domElement);
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(75,1,.05,200);
cam.rotation.order='YXZ';scene.add(cam);
scene.background=(()=>{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),q=x.createLinearGradient(0,0,0,256);q.addColorStop(0,'#2f5d9e');q.addColorStop(.6,'#f2c9a0');q.addColorStop(1,'#8b8478');x.fillStyle=q;x.fillRect(0,0,4,256);return new THREE.CanvasTexture(c)})();scene.fog=new THREE.Fog(0xc9b7a6,45,130);
function resize(){R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
scene.add(new THREE.HemisphereLight(0xcfe4ff,0x4a3d35,.75));
const sun=new THREE.DirectionalLight(0xffdfae,.9);sun.position.set(20,35,12);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62});sun.shadow.mapSize.setScalar(mobile?1024:2048);scene.add(sun);

function box(w,h,d,color,x,y,z,parent=scene,map){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color,map:map||null}));
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
const S=MAP.size;
box(S*2,1,S*2,0x8b8478,0,-.5,0);
const solids=[];
const barrels=MAP.barrels.map(([x,z])=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,1.4,12),new THREE.MeshLambertMaterial({color:0xd6301f}));m.position.set(x,.7,z);m.castShadow=true;scene.add(m);return {m,t:0,min:V(x-.6,0,z-.6),max:V(x+.6,1.4,z+.6)}});
function explode(b,by){
  b.t=15;b.m.visible=false;const p=b.m.position;for(let i=0;i<5;i++)burst(p,sparkM);
  flash.position.copy(p);flash.intensity=8;sound(40,1,.7);
  for(const e of actors){const d=e.pos.distanceTo(p);if(d<7&&(e===by||mode!=='tdm'||e.team!==by.team))damage(e,by,110-d*14)}
}

// Som (Web Audio)
let ac,noise,master;
function audio(){
  if(ac){ac.resume();return}
  ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd();
}
function sound(freq,vol,len=.18){
  if(!ac||vol<.01)return;master.gain.value=+$('vol').value;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;
  s.buffer=noise;f.type='lowpass';f.frequency.value=freq*10;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
  s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+len);
}

function tone(f,len=.1,vol=.15,delay=0,type='square',bus){
  if(!ac)return;const o=ac.createOscillator(),q=ac.createGain(),t=ac.currentTime+delay;
  o.type=type;o.frequency.value=f;q.gain.setValueAtTime(Math.max(.0001,vol*(bus??$('vol').value)),t);q.gain.exponentialRampToValueAtTime(.001,t+len);
  o.connect(q);q.connect(ac.destination);o.start(t);o.stop(t+len);
}
// Efeitos
const fx=[], bit=new THREE.BoxGeometry(.07,.07,.07), sparkM=new THREE.MeshBasicMaterial({color:0xffd27a}), bloodM=new THREE.MeshBasicMaterial({color:0xff3355});
const lineM=new THREE.LineBasicMaterial({color:0xfff0b0});
const flash=new THREE.PointLight(0xffaa44,0,9);scene.add(flash);
function burst(p,mat){for(let i=0;i<6;i++){const m=new THREE.Mesh(bit,mat);m.position.copy(p);scene.add(m);fx.push({m,v:V(rnd(3),Math.random()*4,rnd(3)),t:.35})}}
function tracer(a,b){const m=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),lineM);scene.add(m);fx.push({m,t:.05,own:true})}

// Modelos das armas
const guns=WEAPONS.map((w,i)=>{
  const g=new THREE.Group();
  box(.09,.11,w.len,w.color,0,0,-w.len/2,g);box(.07,.18,.09,0x222833,0,-.12,-.05,g);
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.25,8),new THREE.MeshLambertMaterial({color:0x1b1f27}));
  barrel.rotation.x=Math.PI/2;barrel.position.set(0,.02,-w.len-.1);g.add(barrel);
  if(i==1||i==3)box(.05,.24,.08,0x222833,0,-.17,-.3,g);
  if(i==2){box(.11,.07,.22,0x5a3a22,0,-.08,-.55,g);box(.08,.12,.25,0x5a3a22,0,-.03,.12,g)}
  if(i>2)box(.07,.07,i==4?.35:.14,0x111111,0,.11,-.28,g);
  g.visible=false;cam.add(g);return g;
});
const muzzle=box(.1,.1,.1,0xffffff,0,0,0,cam);muzzle.material=sparkM;muzzle.visible=false;

// Personagens
function actor(name,color){
  const a={name,pos:V(),vy:0,h:1.8,hp:100,k:0,d:0,dead:false,timer:0,cool:0,hurt:0,see:0,turn:0,side:1,goal:V(),goalT:0};
  if(color!==undefined){
    a.mesh=new THREE.Group();a.w=WEAPONS[Math.floor(Math.random()*WEAPONS.length)];
    box(.65,.75,.35,color,0,.98,0,a.mesh);box(.42,.42,.42,0xf0c9a0,0,1.58,0,a.mesh);box(.44,.1,.05,0x111827,0,1.62,-.22,a.mesh);
    a.legs=[-.17,.17].map(x=>box(.24,.6,.28,0x2b3348,x,.3,0,a.mesh));
    box(.12,.14,.75,0x1b1f27,.3,1.1,-.35,a.mesh);scene.add(a.mesh);
  }
  return a;
}
const me=actor('Você');
const actors=[me,...[['Vega',0xe5484d],['Kira',0x8e4ec6],['Brutus',0xf5a524],['Nix',0x30a46c],['Zed',0x0ea5e9]].map(b=>actor(...b))];
function spawn(a){
  const far=p=>Math.min(...actors.filter(o=>o!==a&&!o.dead).map(o=>Math.hypot(o.pos.x-p[0],o.pos.z-p[1])),99);
  const p=[...MAP.spawns].sort((x,y)=>far(y)-far(x))[Math.floor(Math.random()*2)];
  Object.assign(a,{hp:100,dead:false,vy:0,h:1.8,see:0,goalT:0});a.pos.set(p[0],0,p[1]);
  if(a.mesh){a.mesh.visible=true;a.w=a.main||(a.main=a.w);a.rl=0;a.held=null}
  else{yaw=Math.atan2(p[0],p[1]);pitch=0;ammo=WEAPONS.map(w=>w.mag);reloadT=0}
}

// Colisão
const hits=(x,z,y)=>solids.some(b=>y<b.h-.05&&x>b.min.x-.4&&x<b.max.x+.4&&z>b.min.z-.4&&z<b.max.z+.4);
function move(a,dx,dz,dt){
  if(!hits(a.pos.x+dx,a.pos.z,a.pos.y))a.pos.x+=dx;
  if(!hits(a.pos.x,a.pos.z+dz,a.pos.y))a.pos.z+=dz;
  let floor=0;
  for(const b of solids)if(a.pos.y>=b.h-.1&&a.pos.x>b.min.x-.4&&a.pos.x<b.max.x+.4&&a.pos.z>b.min.z-.4&&a.pos.z<b.max.z+.4)floor=Math.max(floor,b.h);
  a.vy-=22*dt;a.pos.y+=a.vy*dt;
  if(a.pos.y<=floor){a.pos.y=floor;a.vy=0;a.ground=true}else a.ground=false;
}
function slab(o,d,min,max){
  let a=0,b=999;
  for(const k of ['x','y','z']){
    let t1=(min[k]-o[k])/d[k],t2=(max[k]-o[k])/d[k];if(t1>t2)[t1,t2]=[t2,t1];
    a=Math.max(a,t1);b=Math.min(b,t2);if(a>b)return Infinity;
  }
  return a;
}
let wall=(o,d)=>Math.min(100,d.y<0?-o.y/d.y:100,...solids.map(b=>slab(o,d,b.min,b.max)));
const eye=a=>V(a.pos.x,a.pos.y+a.h-.15,a.pos.z);
function canSee(a,b){const o=eye(a),d=eye(b).sub(o),l=d.length();return wall(o,d.normalize())>l}

// Tiro e dano
function shoot(a,o,dir,w,spread,from){
  for(let i=0;i<w.pellets;i++){
    const d=dir.clone().add(V(rnd(spread),rnd(spread),rnd(spread))).normalize();
    let t=wall(o,d),target,part=1;
    for(const e of actors){
      if(e===a||e.dead||(mode==='tdm'&&e.team===a.team))continue;const p=e.pos;
      const up=V(0,1,0),ry=-(e.mesh?e.mesh.rotation.y:yaw),lo=o.clone().sub(p).applyAxisAngle(up,ry),ld=d.clone().applyAxisAngle(up,ry),k=e.h/1.8;
      for(const [x1,x2,y1,y2,mult] of [[-.13,.13,1.5,1.83,2.5],[-.2,.2,.92,1.5,1],[-.34,-.2,.9,1.48,.75],[.2,.34,.9,1.48,.75],[-.2,.2,0,.92,.7]]){
        const n=slab(lo,ld,V(x1,y1*k,-.18),V(x2,y2*k,.18));if(n<t){t=n;target=e;part=mult}}
    }
    let barrel;for(const b of barrels){const n=b.t>0?1e9:slab(o,d,b.min,b.max);if(n<t){t=n;barrel=b;target=null}}
    const end=o.clone().addScaledVector(d,t);tracer(from,end);burst(end,target?bloodM:sparkM);
    if(target)damage(target,a,w.dmg*part*(a===me?1:DIFF[diff][2]),part>2);
    if(barrel&&barrel.t<=0)explode(barrel,a);
  }
}
function damage(v,by,n,head){
  if(v.dead)return;v.hp-=n;v.flinch=.18;v.hurt=5;v.foe=by;
  if(by===me){$('cross').textContent='✕';setTimeout(()=>$('cross').textContent='+',90);sound(600,.15,.05)}
  if(v===me){$('dmg').style.opacity=.7;sound(60,.5,.12);if(navigator.vibrate)navigator.vibrate(40)}
  if(v.hp>0)return;
  v.dead=true;v.timer=3;v.d++;if(by!==v){by.k++;score[by.team]++}
  if(by===me&&v!==me){save.kills++;tone(880,.12);tone(1320,.15,.15,.08)}
  if(v===me)save.deaths++;
  feed.push({s:`${by.name} eliminou ${v.name}${head?' (na cabeça)':''}`,t:5});
}

// Inteligência dos bots
function think(b,dt){
  const enemies=actors.filter(e=>e!==b&&!e.dead&&(mode!=='tdm'||e.team!==b.team)).sort((x,y)=>x.pos.distanceTo(b.pos)-y.pos.distanceTo(b.pos));
  let t=enemies.find(e=>e.pos.distanceTo(b.pos)<35&&canSee(b,e));
  if(b.hurt>0&&b.foe&&!b.foe.dead&&canSee(b,b.foe))t=b.foe;
  const threat=t||(b.hurt>0&&b.foe);
  b.goalT-=dt;b.target=t;if(t)b.last=t.pos.clone();
  if(b.hp<40&&threat){
    const spots=solids.slice(0,MAP.boxes.length).filter(s=>s.h>2).map(s=>{
      const v=V(s.x-threat.pos.x,0,s.z-threat.pos.z).normalize().multiplyScalar(Math.max(s.w,s.d)/2+1);return v.add(V(s.x,0,s.z))});
    b.goal.copy(spots.sort((x,y)=>x.distanceTo(b.pos)-y.distanceTo(b.pos))[0]);
  }else if(b.goalT<=0){
    b.goalT=1.5+Math.random()*2;
    if(t)b.goal.set(b.pos.x+rnd(8),0,b.pos.z+rnd(8));
    else if(b.last){b.goal.copy(b.last);b.last=null;b.goalT=4}
    else{const p=MAP.spawns[Math.floor(Math.random()*MAP.spawns.length)];b.goal.set(p[0]+rnd(5),0,p[1]+rnd(5));b.goalT=7}
  }
  const d=V(b.goal.x-b.pos.x,0,b.goal.z-b.pos.z);let ang=Math.atan2(d.x,d.z);
  b.turn-=dt;if(b.turn>0)ang+=1.7*b.side;
  // Ritmo conforme a situação: anda na patrulha, corre longe ou ferido, desliza sob fogo
  b.slideCd-=dt;b.slide=Math.max(0,b.slide-dt);
  if(b.slideCd<=0&&b.ground&&b.sp>5&&b.hurt>4){b.slide=.7;b.slideCd=5}
  const goalSp=d.length()<=1?0:b.slide>0?9:b.hp<40&&threat?6.5:t?3.6:d.length()>10?6.2:3;
  b.sp=(b.sp||0)+(goalSp-(b.sp||0))*Math.min(1,dt*6);
  const sp=d.length()>1?b.sp*dt:0, old=b.pos.clone();
  move(b,Math.sin(ang)*sp,Math.cos(ang)*sp,dt);
  if(sp&&Math.hypot(b.pos.x-old.x,b.pos.z-old.z)<sp*.5&&b.turn<=0){b.turn=.7;b.side=Math.random()<.5?-1:1;if(b.ground&&Math.random()<.3)b.vy=8}
  b.h+=((b.slide>0?1.1:b.rl>0||b.hp<40&&d.length()<2?1.25:1.8)-b.h)*Math.min(1,dt*12);
  const look=t?t.pos:b.goal;
  const ry=Math.atan2(b.pos.x-look.x,b.pos.z-look.z)-b.mesh.rotation.y;b.mesh.rotation.y+=Math.atan2(Math.sin(ry),Math.cos(ry))*Math.min(1,dt*10);b.mesh.position.copy(b.pos);
  b.see=t?b.see+dt:0;
  if(t&&b.see>DIFF[diff][0]&&mode!=='train'&&b.cool<=0&&!(b.rl>0)&&!(b.sw>0)){
    if(--b.ammo<=0){if(b.w!==WEAPONS[0]&&Math.random()<.5)b.w=WEAPONS[0];else b.rl=b.w.reload}
    b.cool=b.w.rate*(2.4-diff*.5)+Math.random()*.25;
    const o=eye(b), dir=eye(t).add(V(0,-.4,0)).sub(o).normalize();
    shoot(b,o,dir,b.w,b.w.spread+DIFF[diff][1],o);sound(b.w.freq,.5/(1+b.pos.distanceTo(me.pos)/6));
  }
}

// Controles
const keys={};let yaw=0,pitch=0,gun=0,ammo=[],reloadT=0,recoil=0,held=false,slide=0,crouchHeld=false,state='menu',time=240,feed=[],locked=false;
let save={xp:0,coins:0,kills:0,deaths:0,games:0,wins:0,losses:0,points:0,best:0,owned:[0,1,2]},mode='ffa',diff=1,limit=20,score=[],foot=0;
try{Object.assign(save,JSON.parse(localStorage.arena))}catch(e){}
const DIFF=[[.9,.075,.35],[.55,.045,.55],[.25,.022,.75]];
let store=()=>{try{localStorage.arena=JSON.stringify(save)}catch(e){}};
const look=(x,y,s)=>{const k=s*$('sens').value*(keys.aim?.5:1);if(y<-2)window.dragT=performance.now();yaw-=x*k;pitch=Math.max(-1.5,Math.min(1.5,pitch-y*k))};
const swap=i=>{if(i!==gun&&save.owned.includes(i)){tone(300,.06);gun=i;reloadT=0;recoil=.15}};
const reload=()=>{if(!reloadT&&ammo[gun]<WEAPONS[gun].mag){reloadT=WEAPONS[gun].reload;const g=gun;[0,.5,.92].forEach(k=>setTimeout(()=>gun===g&&state==='play'&&sound(500,.5,.04),reloadT*k*1000))}};
function press(k,on){
  if(k==='aim'&&mobile){if(on)keys.aim=!keys.aim;return}
  if(k==='run'&&mobile){if(on)keys.run=!keys.run;return}
  if(on&&k==='KeyR')reload();
  if(on&&k==='swap')swap(save.owned[(save.owned.indexOf(gun)+1)%save.owned.length]);
  if(on&&k==='pause')pause();
  keys[k]=on;
  if(mobile)document.querySelectorAll('#touch button').forEach(b=>b.classList.toggle('on',!!keys[b.dataset.k]));
}
addEventListener('keydown',e=>{
  if(state!=='play')return;
  if(['Space','Tab'].includes(e.code))e.preventDefault();
  if(/^Digit[1-8]$/.test(e.code))swap(+e.code[5]-1);
  if(e.code==='Escape')pause();else press(e.code,true);
});
addEventListener('keyup',e=>keys[e.code]=false);
const cv=R.domElement;
cv.addEventListener('mousedown',e=>{if(!mobile){keys[e.button===2?'aim':'fire']=true;if(!locked)lock()}});
addEventListener('mouseup',e=>keys[e.button===2?'aim':'fire']=false);
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(state==='play'&&!mobile&&(locked||e.buttons))look(e.movementX,e.movementY,.0022)});
function lock(){try{const p=cv.requestPointerLock();if(p)p.catch(()=>{})}catch(e){}}
document.addEventListener('pointerlockchange',()=>{const was=locked;locked=!!document.pointerLockElement;if(was&&!locked&&state==='play')pause()});

// Toque: joystick, câmera e botões
let stick=null,joy={x:0,y:0};const fingers=new Map();
function joyMove(e){const c=v=>Math.max(-1,Math.min(1,v/(innerHeight*.11)));joy={x:c(e.clientX-stick.x),y:c(e.clientY-stick.y)};$('knob').style.transform=`translate(${joy.x*40}px,${joy.y*40}px)`}
function release(){stick=null;joy={x:0,y:0};fingers.clear();$('knob').style.transform=''}
if(mobile){
  $('stick').addEventListener('pointerdown',e=>{const q=$('stick').getBoundingClientRect();stick={id:e.pointerId,x:q.x+q.width/2,y:q.y+q.height/2};joyMove(e)});
  cv.addEventListener('pointerdown',e=>fingers.set(e.pointerId,[e.clientX,e.clientY]));
  addEventListener('pointermove',e=>{
    if(stick&&e.pointerId===stick.id)joyMove(e);
    const f=fingers.get(e.pointerId);if(f){look(e.clientX-f[0],e.clientY-f[1],.006);f[0]=e.clientX;f[1]=e.clientY}
  });
  const end=e=>{if(stick&&e.pointerId===stick.id){stick=null;joy={x:0,y:0};$('knob').style.transform=''}fingers.delete(e.pointerId)};
  addEventListener('pointerup',end);addEventListener('pointercancel',end);
  document.querySelectorAll('#touch button').forEach(b=>{const k=b.dataset.k;
    b.onpointerdown=e=>{e.preventDefault();if(k==='fire')fingers.set(e.pointerId,[e.clientX,e.clientY]);press(k,true)};
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{if(k!=='aim'&&k!=='run')press(k,false)};
  });
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

// Menus e partida
const rank=()=>(mode==='tdm'?`Azul ${score[0]||0} x ${score[1]||0} Vermelho\n`:'')+[...actors].sort((a,b)=>b.k-a.k||a.d-b.d).map((a,i)=>`${i+1}. ${a.name}: ${a.k} elim. / ${a.d} mortes`).join('\n');
function menu(text,btn){
  $('info').textContent=text+`\nNível ${1+Math.floor(save.xp/1000)}, ${save.xp} XP, ${save.coins} moedas\n${save.games} partidas, ${save.wins} vitórias, ${save.losses} derrotas, ${save.kills} eliminações, ${save.deaths} mortes`;shop();$('opts').hidden=state==='pause';$('play').textContent=btn;
  $('quit').hidden=state!=='pause';$('menu').hidden=false;$('touch').style.display='none';
  for(const k in keys)keys[k]=false;release();
}
function pause(){if(state!=='play')return;state='pause';menu('Partida pausada\n'+rank(),'Continuar');if(document.exitPointerLock)document.exitPointerLock()}
let count=0;
$('play').onclick=()=>{
  audio();tone(660,.08);
  const q=+$('quality').value;R.setPixelRatio(Math.min(devicePixelRatio,[.85,1.15,1.5][q]));sun.castShadow=q>0;resize();
  if(state!=='pause'){
    mode=$('mode').value;diff=+$('diff').value;limit=mode==='tdm'?30:20;score=[];time=240;feed=[];window.buildMap(+$('map').value);count=3;
    actors.forEach((a,i)=>{a.team=mode==='tdm'?(i<3?0:1):i;if(a.shirt)a.shirt.color.set(mode==='tdm'?(a.team?0xd9333f:0x2979ff):a.color)});
    barrels.forEach(b=>{b.t=0;b.m.visible=true});actors.forEach(a=>{a.k=a.d=0;a.dead=true});actors.forEach(spawn);
  }
  state='play';$('menu').hidden=true;$('hud').hidden=false;$('play').blur();
  if(mobile)$('touch').style.display='block';else lock();
};
$('quit').onclick=()=>{state='menu';$('hud').hidden=true;menu('Partida encerrada.','Jogar')};
function finish(){
  state='end';const win=mode==='tdm'?(score[0]||0)>(score[1]||0):actors.every(a=>a===me||a.k<me.k);
  const {xp,coins,points}=reward(me.k,me.d,win,diff);
  window.lastMatch={kills:me.k,deaths:me.d,win};
  save.xp+=xp;save.coins+=coins;save.points+=points;save.best=Math.max(save.best,points);save.games++;save[win?'wins':'losses']++;store();
  (win?[523,659,784,1046]:[392,330,262,196]).forEach((f,i)=>tone(f,.3,.2,i*.18));
  menu(`${win?'VITÓRIA':'DERROTA'}: ${points} pontos, +${xp} XP, +${coins} moedas\n${rank()}`,'Jogar novamente');
  if(document.exitPointerLock)document.exitPointerLock();
}
function shop(){
  $('guns').textContent='';
  WEAPONS.forEach((w,i)=>{const b=document.createElement('button'),has=save.owned.includes(i);
    b.className='alt'+(i===gun?' sel':'');b.textContent=has?w.name:`${w.name} (${w.price} moedas)`;
    b.onclick=()=>{if(!has){if(save.coins<w.price)return tone(120,.2);save.coins-=w.price;save.owned.push(i);store()}gun=i;tone(660,.08);shop()};
    $('guns').append(b)});
}

// Jogador
function player(dt){
  const x=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x, z=(keys.KeyS?1:0)-(keys.KeyW?1:0)+joy.y;
  const len=Math.max(1,Math.hypot(x,z)), moving=Math.hypot(x,z)>.1;
  const run=(keys.ShiftLeft||keys.run)&&!keys.aim, crouch=!!keys.KeyC;
  if(crouch&&!crouchHeld&&run&&moving&&me.ground)slide=.7;
  crouchHeld=crouch;slide=Math.max(0,slide-dt);
  me.h+=((crouch||slide?1.15:1.8)-me.h)*Math.min(1,dt*12);
  const sp=(slide?7+slide*9:crouch?3:run?8.5:5.5)*dt/len;
  if(keys.Space&&me.ground)me.vy=8;
  move(me,(x*Math.cos(yaw)+z*Math.sin(yaw))*sp,(z*Math.cos(yaw)-x*Math.sin(yaw))*sp,dt);
  const w=WEAPONS[gun];
  cam.position.copy(eye(me));cam.rotation.set(pitch,yaw,0);
  if(moving&&me.ground&&!slide&&(foot-=dt)<=0){foot=run?.28:.42;sound(45,.25,.08)}
  cam.fov+=((keys.aim?w.zoom:run&&moving?84:75)-cam.fov)*Math.min(1,dt*10);cam.updateProjectionMatrix();
  if(reloadT){reloadT-=dt;if(reloadT<=0){reloadT=0;ammo[gun]=w.mag}}
  if(keys.fire&&me.cool<=0&&!reloadT&&(w.auto||!held)){
    if(!ammo[gun])reload();
    else{
      ammo[gun]--;me.cool=w.rate;cam.updateMatrixWorld();
      const from=cam.localToWorld(V(keys.aim?0:.22,-.16,-w.len-.3));
      shoot(me,cam.position.clone(),cam.getWorldDirection(V()),w,w.spread*(keys.aim?.35:moving?1.4:1),from);
      recoil=.12;pitch+=w.kick;yaw+=rnd(w.kick*.3);flash.position.copy(from);flash.intensity=2.5;
      sound(w.freq,.7,[2,4,7].includes(gun)?.35:.16);if(!ammo[gun])reload();
    }
  }
  held=!!keys.fire;recoil=Math.max(0,recoil-dt*.8);
  guns.forEach((g,i)=>g.visible=i===gun);
  const bob=moving&&me.ground?Math.sin(performance.now()/(run?70:110))*.012:0;
  guns[gun].visible=!(keys.aim&&gun===4);
  guns[gun].position.set(keys.aim?0:.22,(keys.aim?-.13:-.2)+bob-(reloadT?.18:0),-.3+recoil);
  guns[gun].rotation.x=reloadT?-.7:recoil;
  window.viewAnim&&window.viewAnim();
  muzzle.position.set(keys.aim?0:.22,-.16,-w.len-.6);muzzle.visible=me.cool>w.rate-.04;
}

let last=performance.now();
function loop(now){
  requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;
  if(state==='play'&&count>0){count-=dt;$('msg').textContent=Math.ceil(count);cam.position.copy(eye(me));cam.rotation.set(pitch,yaw,0)}
  else if(state==='play'){
    time-=dt;window.hook&&window.hook(dt);
    for(const a of actors){
      a.cool-=dt;a.hurt-=dt;
      if(a.dead){a.timer-=dt;if(a.timer<=0)spawn(a);continue}
      if(mode==='train'&&a===me)a.hp=100;
      if(a.hurt<=0)a.hp=Math.min(100,a.hp+10*dt);
      a===me?player(dt):think(a,dt);
    }
    for(let i=fx.length-1;i>=0;i--){
      const f=fx[i];f.t-=dt;if(f.v){f.v.y-=12*dt;f.m.position.addScaledVector(f.v,dt)}
      if(f.t<=0){scene.remove(f.m);if(f.own)f.m.geometry.dispose();fx.splice(i,1)}
    }
    for(const b of barrels)if(b.t>0&&(b.t-=dt)<=0)b.m.visible=true;
    flash.intensity*=.7;$('dmg').style.opacity*=.93;
    feed=feed.filter(f=>(f.t-=dt)>0).slice(-4);
    $('feed').textContent=feed.map(f=>f.s).join('\n');
    const s=Math.max(0,Math.ceil(time));$('time').textContent=mode==='train'?'Treino':`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
    $('score').textContent=keys.Tab?'':mode==='tdm'?`Azul ${score[0]||0} x ${score[1]||0} Vermelho`:`${me.k}/${limit} elim.`;
    $('hp').textContent='♥ '+Math.max(0,Math.ceil(me.hp));
    $('ammo').textContent=reloadT?'Recarregando':`${ammo[gun]}/${WEAPONS[gun].mag}`;
    $('msg').style.whiteSpace='pre';
    $('msg').textContent=keys.Tab?rank():me.dead?`Você foi eliminado. Voltando em ${Math.ceil(me.timer)}`:'';
    if(mode!=='train'&&(time<=0||score.some(s=>s>=limit)))finish();
  }else if(state==='menu'){
    const t=now/9000;cam.position.set(Math.sin(t)*34,15,Math.cos(t)*34);cam.lookAt(0,0,0);
  }
  window.gfxReady?window.gfxReady.render():R.render(scene,cam);
}
actors.forEach(a=>{if(a.mesh)a.color=a.mesh.children[0].material.color.getHex()});
menu('Escolha o modo e a arma.','Jogar');
requestAnimationFrame(loop);
