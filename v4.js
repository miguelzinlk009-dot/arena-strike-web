// v4: bots, animações ligadas ao estado real, efeitos de armas, arsenal 3D e cenografia
(()=>{
const {M,mat,templates}=window.CHARS, soft=(c,t,dt,s=10)=>c+(t-c)*Math.min(1,dt*s);
const near=(a,p,r)=>a.mesh&&!a.dead&&a.pos.distanceTo(p)<r;
const hear=(b,p,t=3)=>{if(!b.target){b.goal.set(p.x+rnd(2),0,p.z+rnd(2));b.goalT=t}};

/* ---- Reações dos bots ---- */
const dmg0=damage;
damage=(v,by,n,head)=>{
  const was=v.dead;dmg0(v,by,n,head);if(was||!v.dead)return;
  const f=v===me?0:-Math.sin(v.mesh.rotation.y)*(by.pos.x-v.pos.x)-Math.cos(v.mesh.rotation.y)*(by.pos.z-v.pos.z);
  v.fx=f>=0?1:-1;v.fz=head?(Math.random()<.5?-1:1):0;v.slide=0;
  if(by!==v&&by.mesh)by.cheer=1;
  for(const b of actors)if(b!==by&&near(b,v.pos,20))hear(b,by.pos);
};
const shoot0=shoot;
shoot=(a,o,dir,w,spread,from)=>{for(const b of actors)if(b!==a&&near(b,a.pos,28)&&!b.target&&!(mode==='tdm'&&a.team===b.team))hear(b,a.pos,2.5);shoot0(a,o,dir,w,spread,from)};
const boom=explode;
explode=(b,by)=>{boom(b,by);for(const a of actors)if(near(a,b.m.position,25)){a.flinch=.2;hear(a,b.m.position)}};
const spawn0=spawn;
spawn=a=>{spawn0(a);Object.assign(a,{slide:0,slideCd:2,cheer:0,sp:0,fx:1,fz:0});if(a.mesh)a.mesh.rotation.z=0};

/* ---- Pose extra: deslizar, correr, recarregar, comemorar, queda ---- */
const names=actors.map(a=>{if(!a.ui)return;const d=document.createElement('div');d.textContent=a.name;d.style.cssText='left:50%;bottom:8px;transform:translateX(-50%);font-size:11px;white-space:nowrap';a.ui.append(d);return d});
const hook0=window.hook;
window.hook=dt=>{
  hook0(dt);
  actors.forEach((a,i)=>{
    const r=a.rig;if(!r)return;
    a.wS=soft(a.wS||0,a.slide>0?1:0,dt);a.wR=soft(a.wR||0,a.sp>5&&!a.target?1:0,dt,8);a.cheer=Math.max(0,(a.cheer||0)-dt);
    const mix=(o,x,w,k='x')=>o.rotation[k]+=(x-o.rotation[k])*w;
    if(a.wS>.01){mix(r.L.leg,1.5,a.wS);mix(r.L.knee,-.2,a.wS);mix(r.Rt.leg,.9,a.wS);mix(r.Rt.knee,-1.7,a.wS);mix(r.chest,.5,a.wS);r.hips.position.y-=.45*a.wS}
    if(a.wR>.01){mix(r.chest,-.35,a.wR);mix(r.Rt.arm,.3,a.wR);mix(r.L.arm,.7,a.wR)}
    if(a.cheer>0&&!a.target){mix(r.L.arm,2.8,Math.min(1,a.cheer*3));mix(r.L.elbow,.6+Math.sin(a.cheer*18)*.4,1)}
    if(r.gun){
      const p=a.rl>0?Math.sin(Math.PI*Math.max(0,1-a.rl/a.w.reload)):0;
      for(const c of r.gun.children){if(c.name==='mag')c.position.y=-p*.18;if(c.name==='pump')c.position.z=p*.09}
      r.gun.rotation.z=p*.5+(a.sw>0?a.sw*1.5:0);
    }
    if(a.dead){const f=a.fall*a.fall;r.root.rotation.x=a.fx*f*1.5;r.root.rotation.z=a.fz*f*.45;r.hips.position.y-=Math.sin(Math.PI*a.fall)*.2}
    else r.root.rotation.z=0;
    // Nome sempre visível de perto; a barra de vida vai junto
    const v=V(a.pos.x,a.pos.y+a.h+.3,a.pos.z).project(cam),on=!a.dead&&a.pos.distanceTo(me.pos)<32&&v.z<1&&canSee(me,a);
    a.ui.style.display=on?'block':'none';
    if(on){a.ui.style.transform=`translate(${(v.x+1)*innerWidth/2}px,${(1-v.y)*innerHeight/2}px) translateX(-50%)`;a.ui.f.style.width=Math.max(0,a.hp)+'%';a.ui.f.style.background=a.hp<35?'#ff3b30':'#4cd964';names[i].style.color=mode==='tdm'&&a.team===me.team?'#6bb6ff':'#ff8a80'}
  });
  effects(dt);
};

/* ---- Efeitos: clarão, cápsulas e marcas de impacto (objetos reutilizados) ---- */
const flashM=new THREE.MeshBasicMaterial({color:0xffc45a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
muzzle.geometry=new THREE.OctahedronGeometry(.07);muzzle.material=flashM;muzzle.castShadow=false;
const pool=(n,geo,m,p)=>[...Array(n)].map(()=>{const o=new THREE.Mesh(geo,m);o.visible=false;p.add(o);return {o,t:0,v:V()}});
const shells=pool(10,new THREE.CylinderGeometry(.008,.008,.035,6),mat(0xd2a23c,.3,.9),cam);
const marks=pool(32,new THREE.SphereGeometry(.05,6,4),new THREE.MeshBasicMaterial({color:0x111111}),scene);
let si=0,mi=0,lastCool=0;
const burst0=burst;
burst=(p,m)=>{burst0(p,m);if(m===sparkM){const d=marks[mi++%32];d.o.position.copy(p);d.o.visible=true;d.t=8}};
function effects(dt){
  if(!me.dead&&me.cool>lastCool+.01){const s=shells[si++%10];s.o.position.set(keys.aim?.03:.25,-.14,-.4);s.v.set(.9+Math.random()*.5,1,.2);s.o.visible=true;s.t=.5;muzzle.rotation.z=Math.random()*3;muzzle.scale.set(1+Math.random(),1+Math.random(),2)}
  lastCool=me.cool;
  for(const s of shells)if(s.o.visible){s.v.y-=6*dt;s.o.position.addScaledVector(s.v,dt);s.o.rotation.x+=14*dt;if((s.t-=dt)<=0)s.o.visible=false}
  for(const d of marks)if(d.o.visible&&(d.t-=dt)<=0)d.o.visible=false;
}

/* ---- Primeira pessoa: mira suave, recuo, troca, recarga, deslizamento ---- */
const scope=document.createElement('div');scope.style.cssText='inset:0;opacity:0;background:radial-gradient(circle,transparent 30vmin,#000 31vmin)';$('hud').prepend(scope);
const hands=guns.map(g=>g.children.slice(-2).map(o=>[o,o.position.clone()]));
let aim=0,roll=0,was=performance.now(),land=0,air=false,shown=-1,draw=0;
const view0=window.viewAnim;
window.viewAnim=()=>{
  view0();const now=performance.now(),dt=Math.min(.05,(now-was)/1000);was=now;
  const g=guns[gun],w=WEAPONS[gun],p=reloadT?Math.sin(Math.PI*(1-reloadT/w.reload)):0;
  aim=soft(aim,keys.aim&&!reloadT?1:0,dt,14);
  if(shown!==gun){shown=gun;draw=1}draw=Math.max(0,draw-dt*4);
  if(air&&me.ground)land=1;air=!me.ground;land=Math.max(0,land-dt*5);
  g.position.x=.22*(1-aim);
  g.position.y=-.2+.07*aim+Math.sin(now/90)*.01*(me.ground?Math.min(1,Math.hypot(joy.x,joy.y)+(keys.KeyW|keys.KeyS|keys.KeyA|keys.KeyD)):0)-p*.12-draw*.3-land*.05;
  g.rotation.set(recoil*1.4-p*.55-draw*.8,0,p*.6+(slide>0?.25:0)+recoil*(Math.random()-.5));
  hands[gun].forEach(([o,base])=>{o.position.copy(base);o.position.y-=p*.12;o.position.z+=p*.14});
  roll=soft(roll,slide>0?.07:0,dt);cam.rotation.z=roll;
  g.visible=!(gun===4&&aim>.85);scope.style.opacity=gun===4?Math.max(0,aim*3-2):0;
};

/* ---- Arsenal 3D no menu ---- */
const cv=document.createElement('canvas');cv.style.cssText='width:100%;max-width:360px;height:150px;display:block';$('guns').after(cv);
let pr,ps,pc,cur=-1,model;
(function spin(t){
  requestAnimationFrame(spin);
  if($('menu').hidden||!cv.offsetParent)return;
  if(!pr){try{pr=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true})}catch(e){return}
    pr.setSize(360,150,false);ps=new THREE.Scene();pc=new THREE.PerspectiveCamera(30,2.4,.1,10);pc.position.z=2.5;
    const l=new THREE.DirectionalLight(0xffffff,1.6);l.position.set(1,2,3);ps.add(l,new THREE.HemisphereLight(0xbfd8ff,0x553322,1.2))}
  if(cur!==gun){cur=gun;model&&ps.remove(model);model=new THREE.Group();const c=templates[gun].clone();c.position.z=WEAPONS[gun].len/2;model.add(c);ps.add(model)}
  model.rotation.y=Math.PI/2+Math.sin(t/1400)*.9;
  const p=Math.max(0,Math.sin(t/500));model.children[0].children.forEach(o=>{if(o.name==='mag')o.position.y=-p*.1});
  pr.render(ps,pc);
})(0);

/* ---- Cenografia por mapa: fora da área de jogo, rente ao chão ou no alto (sem colisão falsa) ---- */
const hemi=scene.children.find(o=>o.isHemisphereLight),deco=new THREE.Group();scene.add(deco);
const cube=new THREE.BoxGeometry(1,1,1),cone=new THREE.ConeGeometry(.5,1,7),o3=new THREE.Object3D();
function many(geo,color,list,glow){
  const m=new THREE.InstancedMesh(geo,glow?new THREE.MeshBasicMaterial({color}):new THREE.MeshStandardMaterial({color,roughness:.85}),list.length);
  list.forEach(([x,y,z,w,h,d],i)=>{o3.position.set(x,y,z);o3.scale.set(w,h,d);o3.updateMatrix();m.setMatrixAt(i,o3.matrix)});deco.add(m);
}
const ring=(n,r,f)=>[...Array(n)].map((_,i)=>f(Math.cos(i/n*6.283)*r,Math.sin(i/n*6.283)*r,i));
const corners=[[-48,-48],[48,48],[-48,48],[48,-48]];
const SETS=[
 ()=>{many(cube,0x333a48,corners.map(([x,z])=>[x,7,z,1,14,1]));many(cube,0xfff2c0,corners.map(([x,z])=>[x,14.5,z,4,1.2,1]),1);many(cube,0xff8a1f,ring(40,9,(x,z)=>[x,.02,z,.8,.02,.8]),1)},
 ()=>{many(cube,0x5d6068,ring(18,60,(x,z,i)=>[x,6+i%4*3,z,9,12+i%4*6,9]));many(cube,0xc9c9b8,[...Array(20)].map((_,i)=>[0,.02,i*4.4-42,.3,.02,2]));many(cube,0x2a2d30,ring(8,43,(x,z)=>[x,3.5,z,.3,7,.3]))},
 ()=>{many(cube,0x46503a,ring(48,49,(x,z)=>[x,2,z,.3,4,.3]));many(cube,0x596040,corners.map(([x,z])=>[x*1.1,8,z*1.1,5,3,5]));many(cube,0x2f3326,corners.map(([x,z])=>[x*1.1,3.5,z*1.1,1,7,1]))},
 ()=>{many(cone,0xd2a866,ring(14,70,(x,z,i)=>[x,4,z,34,8+i%3*4,34]));many(cube,0x4f7a3a,ring(12,51,(x,z,i)=>[x,2,z,.8,4+i%3,.8]))},
 ()=>{many(cube,0x6d4a40,corners.map(([x,z])=>[x*1.15,11,z*1.15,4,22,4]));many(cube,0x55585c,[-30,-10,10,30].map(x=>[x,11,0,1.2,1.2,90]));many(cube,0xffb066,[-30,-10,10,30].flatMap(x=>[-24,0,24].map(z=>[x,10.2,z,2,.2,.6])),1)},
 ()=>{many(cube,0x3c424c,[-32,-16,0,16,32].map(z=>[0,10,z,92,.8,.8]));many(cube,0xdfeaff,[-32,-16,0,16,32].flatMap(z=>[-20,0,20].map(x=>[x,9.4,z,5,.2,.6])),1);many(cube,0xffd23f,[-19,19].map(x=>[x,.02,0,.4,.02,50]),1)}
];
const SKY=[[0xcfe4ff,.35],[0x9fb0c4,.55],[0xdde6c0,.45],[0xffe2b0,.5],[0xffc59a,.35],[0xbfd0ff,.65]];
const build0=window.buildMap;
window.buildMap=id=>{build0(id);deco.children.forEach(m=>m.material.dispose());deco.clear();SETS[id]();hemi.color.set(SKY[id][0]);hemi.intensity=SKY[id][1];marks.forEach(d=>d.o.visible=false)};
window.buildMap(0);
})();
