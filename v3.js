// Mira pegajosa, estamina, mapas, dano/vida, otimizações, FPS e música
(()=>{
const el=(id,css,p=$('hud'))=>{const d=document.createElement('div');d.id=id;d.style.cssText=css;p.append(d);return d};

/* ---------- Otimizações: efeitos reutilizados e raycast sem alocação ---------- */
const sparks=[...Array(48)].map(()=>{const m=new THREE.Mesh(bit,sparkM);m.visible=false;scene.add(m);return {m,v:V(),t:0}});
const lines=[...Array(16)].map(()=>{const m=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(),V()]),lineM);m.visible=false;m.frustumCulled=false;scene.add(m);return {m,t:0}});
let si=0,li=0;
burst=(p,mat)=>{for(let i=0;i<3;i++){const s=sparks[si++%48];s.m.material=mat;s.m.position.copy(p);s.m.visible=true;s.v.set(rnd(3),Math.random()*4,rnd(3));s.t=.3}};
tracer=(a,b)=>{const l=lines[li++%16],g=l.m.geometry.attributes.position;g.setXYZ(0,a.x,a.y,a.z);g.setXYZ(1,b.x,b.y,b.z);g.needsUpdate=true;l.m.visible=true;l.t=.05};
wall=(o,d)=>{let t=d.y<0?Math.min(100,-o.y/d.y):100;for(const s of solids){const n=slab(o,d,s.min,s.max);if(n<t)t=n}return t};
const see=canSee,seen=new Map();
canSee=(a,b)=>{const k=a.name+b.name,now=performance.now();let c=seen.get(k);if(!c||now-c.t>150){c={t:now,v:see(a,b)};seen.set(k,c)}return c.v};
const play0=sound;let voices=0;
sound=(f,v,l=.18)=>{if(voices>7||v<.01)return;voices++;setTimeout(()=>voices--,l*1000);play0(f,v,l)};

/* ---------- Assistência de mira: gruda, acompanha e solta ---------- */
let lock=null,age=0,wait=0,lastYaw=0;
window.assist=dt=>{
  const manual=Math.abs(yaw-lastYaw)>.045;wait-=dt;
  if(!$('assist').checked||!(keys.fire||keys.aim)||me.dead){lock=null;lastYaw=yaw;return}
  const o=eye(me),ok=e=>e!==me&&!e.dead&&!(mode==='tdm'&&e.team===me.team)&&e.pos.distanceTo(me.pos)<=+$('adist').value&&canSee(me,e);
  if(lock&&(manual||!ok(lock))){lock=null;wait=.3}
  if(!lock&&wait<=0){
    const f=cam.getWorldDirection(V());let best=$('arange').value*Math.PI/180;
    for(const e of actors)if(ok(e)){const a=f.angleTo(V(e.pos.x,e.pos.y+e.h*.68,e.pos.z).sub(o));if(a<best){best=a;lock=e;age=0}}
  }
  if(lock){
    age+=dt;
    const dx=lock.pos.x-o.x,dz=lock.pos.z-o.z,flat=Math.hypot(dx,dz),at=h=>Math.atan2(lock.pos.y+lock.h*h-o.y,flat);
    const power=$('apower').value*(age<.7?1:Math.max(0,1-(age-.7)/.6)),k=1-Math.exp(-dt*22*power),dy=Math.atan2(-dx,-dz)-yaw;
    yaw+=Math.atan2(Math.sin(dy),Math.cos(dy))*k;
    const chest=at(.68),head=at(.91),up=performance.now()-(window.dragT||0)<350;
    // Entre o peito e a cabeça o jogador manda; arrastando para cima, a mira freia na cabeça
    if(pitch>head)pitch+=(head-pitch)*k;else if(pitch<chest&&!up)pitch+=(chest-pitch)*k*.7;
    if(age>1.3){lock=null;wait=.6}
  }
  lastYaw=yaw;
};

/* ---------- Estamina ---------- */
const bar=el('stam','bottom:3px;left:50%;width:220px;margin-left:-110px;height:7px;background:#0008');
const fill=el('stamf','left:0;top:0;height:100%;width:100%',bar);
let stam=100,rest=0,wasSlide=0,air=false;
window.getStam=()=>stam;
const player0=player;
player=dt=>{
  const s=keys.ShiftLeft,r=keys.run,j=keys.Space;
  if(stam<=0){keys.ShiftLeft=keys.run=false;}
  if(stam<10)keys.Space=false;
  const running=(keys.ShiftLeft||keys.run)&&!keys.aim&&(joy.x||joy.y||keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD);
  const ground=me.ground;
  player0(dt);
  if(ground&&me.vy>0){stam-=10;sound(120,.2,.1)}
  if(air&&me.ground)sound(50,.45,.15);air=!me.ground;
  if(slide>0&&!wasSlide){stam-=15;sound(200,.35,.5)}wasSlide=slide>0;
  if(running){stam-=7*dt;rest=.9}else if((!(s||r)||!(joy.x||joy.y||keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD))&&(rest-=dt)<=0)stam+=12*dt;
  stam=Math.max(0,Math.min(100,stam));
  keys.ShiftLeft=s;keys.run=stam>0&&r;keys.Space=j;
  fill.style.width=stam+'%';fill.style.background=stam<25?'#ff4d4d':'#ffd23f';
};

/* ---------- Números de dano e barras de vida ---------- */
const place=(d,p)=>{const v=p.clone().project(cam);if(v.z>1)return false;d.style.transform=`translate(${(v.x+1)*innerWidth/2}px,${(1-v.y)*innerHeight/2}px) translateX(-50%)`;return true};
const nums=[...Array(10)].map(()=>({d:el('','left:0;top:0;font-weight:700;display:none'),t:0,p:V()}));
let ni=0;
const damage0=damage;
damage=(v,by,n,head)=>{
  if(v.dead)return;
  if(by===me&&v!==me){
    let q=nums.find(q=>q.v===v&&performance.now()-q.born<30);
    if(!q){q=nums[ni++%10];Object.assign(q,{v,born:performance.now(),n:0,head:false});q.p.set(v.pos.x+rnd(.3),v.pos.y+v.h,v.pos.z)}
    q.n+=Math.min(n,v.hp);q.head=q.head||head;q.t=.8;
    q.d.textContent=(q.head?'CAPA ':'')+Math.round(q.n);q.d.style.color=q.head?'#ffd23f':'#fff';q.d.style.fontSize=q.head?'24px':'18px';
    if(head)tone(1900,.09,.2,0,'triangle');
  }
  v.barT=4;damage0(v,by,n,head);
};
actors.forEach(a=>{if(a.mesh){a.ui=el('','left:0;top:0;width:54px;height:6px;background:#000a;display:none');a.ui.f=el('','left:0;top:0;height:100%',a.ui);a.lod=[];a.mesh.traverse(o=>{if(o.isMesh&&o.scale.x<.05)a.lod.push(o)})}});

const hook0=window.hook;
window.hook=dt=>{
  hook0(dt);
  for(const s of sparks)if(s.m.visible){s.v.y-=12*dt;s.m.position.addScaledVector(s.v,dt);if((s.t-=dt)<=0)s.m.visible=false}
  for(const l of lines)if(l.m.visible&&(l.t-=dt)<=0)l.m.visible=false;
  for(const q of nums){q.t-=dt;q.p.y+=dt*.8;const on=q.t>0&&place(q.d,q.p);q.d.style.display=on?'block':'none';q.d.style.opacity=Math.min(1,q.t*2)}
  for(const a of actors)if(a.ui){
    a.barT-=dt;const on=!a.dead&&a.barT>0&&canSee(me,a)&&place(a.ui,V(a.pos.x,a.pos.y+a.h+.3,a.pos.z));
    a.ui.style.display=on?'block':'none';
    if(on){a.ui.f.style.width=Math.max(0,a.hp)+'%';a.ui.f.style.background=a.hp<35?'#ff3b30':'#4cd964'}
    const near=a.pos.distanceToSquared(me.pos)<500;for(const o of a.lod)o.visible=near;
  }
};

/* ---------- Seis mapas ---------- */
const each=(list,f)=>list.flatMap(f),both=[-1,1];
const car=(x,z,c)=>[[x,z,4.4,1,2,c],[x-.3,z,2.2,1.7,1.9,0x222a33]];
const MAPS=[
 {b:MAP.boxes,ground:0x8b8478,fog:0xc9b7a6,sun:0xffdfad,tint:[1,1,1]},
 // Cidade abandonada
 {b:[...each([-30,-12,12,30],x=>each([-24,24],z=>[[x,z,9,x*z>0?9:6,10,x<0?0x8a7a6e:0x6f767d],[x,z-Math.sign(z)*6,3,1.2,1,0x777777]])),...car(-20,-8,0x8a3b2e),...car(8,5,0x3f5f7a),...car(22,-6,0x8d8a80),...car(-4,13,0x5a6b45),[0,-10,10,1.5,1,0x8d8f93],[-24,7,1,3,9,0x9a6b58]],ground:0x45474a,fog:0x8e9499,sun:0xcfd6e0,tint:[.7,.75,.8]},
 // Base militar
 {b:[...each(both,s=>[[s*26,-18,16,3.5,7,0x596040],[s*26,18,16,3.5,7,0x596040],[s*12,0,1.2,1.3,10,0xa08f66],[s*8.8,s*5.5,5,1.3,1.2,0xa08f66],[s*34,0,4,8,4,0x4b4a3a],[0,s*30,10,3,4,0x46503a],[s*8,s*20,3,2.2,3,0x6b5a34]]),[0,0,5,4,5,0x3f4634]],ground:0x6d6a4f,fog:0xaab49a,sun:0xfff0c8,tint:[.9,1,.9]},
 // Deserto
 {b:[...[[-28,-20,7],[-10,-26,4],[18,-22,9],[30,6,5],[10,22,6],[-20,18,8],[-32,4,3]].flatMap(([x,z,w])=>[[x,z,w,1.2,w,0xc9a46a],[x,z,w*.55,2.6,w*.55,0xb8894f]]),...each(both,s=>[[s*8,0,1,3.5,9,0xd2b07c],[s*4.5,s*8,6,1.4,1,0xd2b07c],[s*16,s*-9,2,5,2,0xd2b07c]])],ground:0xd9b77a,fog:0xf0cf9a,sun:0xffd08a,tint:[1.15,.98,.75]},
 // Cidade industrial
 {b:[...each([-24,-8,8,24],(x)=>each([-22,0,22],z=>Math.abs(x)===8&&z===0?[[x,z,4,1.4,4,0x666a6e]]:[[x,z,3,3,11,[0xa8402c,0x2d5f8a,0x3f7a4a,0xb8862b][(Math.abs(x+z)/2|0)%4]]])),[-34,-30,4,12,4,0x6d4a40],[34,30,4,12,4,0x6d4a40],[0,0,3,6,3,0x55585c]],ground:0x55524d,fog:0x9a8f88,sun:0xffb27a,tint:[.95,.8,.75]},
 // Galpão de treinamento
 {b:[...each(both,s=>[[s*24,0,2,8,56,0x6a707a],[0,s*28,46,8,2,0x6a707a],...each([-16,0,16],z=>[[s*13,z,1.4,2.8,9,0x8a5a2b]]),[s*5,s*11,4,1.2,2,0xc98a2c],[s*5,s*-6,2,2.4,2,0x4a6076]]),[0,0,7,1.2,1,0x8d8f93]],ground:0x777b80,fog:0x6f7580,sun:0xdfe8ff,tint:[.6,.65,.75]}
];
// Uma malha por material: poucas chamadas de desenho
const level=new THREE.Group();level.name='level';scene.add(level);
const ground=scene.children.find(o=>o.geometry&&o.geometry.parameters&&o.geometry.parameters.width===90);
{const g=ground.geometry,uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*22.5,uv.getY(i)*22.5);uv.needsUpdate=true;g.setAttribute('uv2',uv)}
const skyM=scene.children.find(o=>o.material&&o.material.uniforms&&o.material.uniforms.tint);
window.buildMap=id=>{
  const m=MAPS[id],walls=[[-46,0,2,4,90],[46,0,2,4,90],[0,-46,90,4,2],[0,46,90,4,2]].map(w=>[...w,0x4b5263]);
  stam=100;MAP.boxes=m.b;MAP.spawns=[[-40,-40],[40,40],[-40,40],[40,-40],[0,-40],[0,40],[-40,0],[40,0]];
  const bins={};solids.length=0;seen.clear();
  [...m.b,...walls].forEach(([x,z,w,h,d,c],n)=>{
    solids.push({x,z,w,d,h,min:V(x-w/2,0,z-d/2),max:V(x+w/2,h,z+d/2)});
    const b=bins[MATS.kind(c)]||(bins[MATS.kind(c)]={position:[],normal:[],uv:[],color:[]});
    const g=new THREE.BoxGeometry(w,h,d).toNonIndexed().translate(x,h/2,z),p=g.attributes.position,q=g.attributes.normal;
    const col=new THREE.Color(c).multiplyScalar(1.05+(n*7%5)*.05);
    for(let i=0;i<p.count;i++){
      const px=p.getX(i),py=p.getY(i),pz=p.getZ(i),nx=q.getX(i),ny=q.getY(i),nz=q.getZ(i);
      // UV em coordenadas do mundo: mesma escala em tudo e continuidade entre blocos
      const [u,v]=Math.abs(ny)>.5?[px,-pz*ny]:Math.abs(nx)>.5?[-pz*nx,py]:[px*nz,py];
      b.position.push(px,py,pz);b.normal.push(nx,ny,nz);b.uv.push(u/4,v/4);b.color.push(col.r,col.g,col.b);
    }
    g.dispose();
  });
  level.children.forEach(o=>o.geometry.dispose());level.clear();
  for(const kind in bins){
    const g=new THREE.BufferGeometry();
    for(const [name,a] of Object.entries(bins[kind]))g.setAttribute(name,new THREE.Float32BufferAttribute(a,name==='uv'?2:3));
    g.setAttribute('uv2',g.attributes.uv);
    const o=new THREE.Mesh(g,MATS.get(kind));o.castShadow=o.receiveShadow=true;level.add(o);
  }
  ground.material=MATS.get(MATS.ground[id],false);
  ground.material.color.set(m.ground);scene.fog.color.set(m.fog);sun.color.set(m.sun);if(skyM)skyM.material.uniforms.tint.value.set(...m.tint);
};
buildMap(0);

/* ---------- FPS, resolução dinâmica e música phonk sintetizada ---------- */
const fps=el('fps','top:36px;left:50%;transform:translateX(-50%);font-size:12px');
let frames=0,since=performance.now(),scale=1;
(function count(now){
  requestAnimationFrame(count);frames++;
  if(now-since<1000)return;
  const f=Math.round(frames*1000/(now-since));frames=0;since=now;fps.textContent='FPS: '+f;
  if(state==='play'&&$('dyn').checked){
    const next=f<40?Math.max(.6,scale-.1):f>56?Math.min(1,scale+.1):scale;
    if(next!==scale){scale=next;R.setPixelRatio(Math.min(devicePixelRatio,[.85,1.15,1.5][$('quality').value])*scale);resize()}
  }
})(since);
})();
