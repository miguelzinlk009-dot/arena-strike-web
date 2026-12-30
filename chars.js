// Personagens articulados, armas modeladas, assistência de mira e cartões de armas
(()=>{
const nm=(scene.children.find(o=>o.material&&o.material.normalMap)||{material:{}}).material.normalMap||null;
const mat=(color,roughness=.75,metalness=.05)=>new THREE.MeshStandardMaterial({color,roughness,metalness,normalMap:nm,normalScale:new THREE.Vector2(.35,.35)});
const M={m:mat(0x2b2f35,.35,.85),p:mat(0x1d2024,.7),w:mat(0x7a4a26,.6),t:mat(0x8c7a55,.55,.2),skin:mat(0xc99573,.65),pants:mat(0x39404a,.9),boot:mat(0x17181a,.8),vest:mat(0x22262b,.85),hair:mat(0x2a1a10,.9),glove:mat(0x202226,.8)};
const G=(o=new THREE.Group(),p,x=0,y=0,z=0)=>{o.position.set(x,y,z);p&&p.add(o);return o};
const mesh=(geo,m,p,x,y,z,sx=1,sy=1,sz=1)=>{const o=G(new THREE.Mesh(geo,m),p,x,y,z);o.scale.set(sx,sy,sz);return o};
const cache={},ball=new THREE.SphereGeometry(1,14,10);
// Perfil de revolução: raios de baixo para cima
const lathe=(r,a,b)=>cache[r+'|'+a+b]||(cache[r+'|'+a+b]=new THREE.LatheGeometry(r.map((v,i)=>new THREE.Vector2(v,a+(b-a)*i/(r.length-1))),12));

// Armas: [material, silhueta lateral em cm, largura, peça móvel]
const grip=['p','4,-2 11,-3 8,-14 2,-13',4],stock=['p','1,4 -14,3 -16,-9 -11,-9 -5,-2 1,-2',4];
const GUNS=[
 [['m','0,-1 0,5 27,5 27,-1',4,'slide'],['p','2,-1 25,-1 24,-4 13,-4 11,-15 3,-15 6,-4',3.6]],
 [['m','2,-2 2,5 38,5 38,-2',5],grip,['m','19,-2 24,-2 28,-19 23,-20',3,'mag'],stock],
 [['m','0,-3 0,4 30,4 30,-3',5],['w','1,3 -20,0 -22,-10 -16,-10 1,-3',4],['m','30,-5 68,-5 68,-2 30,-2',3],['w','40,-7 56,-7 56,-1 40,-1',6,'pump']],
 [['m','0,-3 0,5 35,5 35,-3',5],['t','35,-3 35,4 55,4 55,-2',5.5],grip,['m','18,-3 25,-3 32,-18 25,-21',3,'mag'],stock,['m','13,5 14,11 23,11 24,5',3]],
 [['t','0,-4 0,4 50,3 58,0 50,-4',5],['t','1,4 -22,2 -23,-11 -15,-11 -6,-4 1,-4',4],grip,['m','20,-4 27,-4 27,-10 20,-10',3,'mag'],['m','8,6 8,11 14,10 30,10 36,12 36,5 30,7 14,7',4]],
 [['m','3,-2 3,4 13,5 31,3 31,0 13,-1 11,-4',3.5],['w','3,-2 10,-4 6,-15 -1,-14 1,-7',3.8],['m','9,-3 9,3.5 17,3.5 17,-3',6,'mag']],
 [['m','0,-3 0,6 29,6 29,-3',5.5],['p','10,-3 17,-3 16,-14 10,-14',4],['m','11,-14 15,-14 15,-25 11,-25',3,'mag'],['m','2,6 3,9 6,9 6,6',2]],
 [['p','0,-4 0,5 42,5 42,-4',6],stock,grip,['m','22,-4 30,-4 32,-15 24,-15',4,'mag'],['m','6,5 7,8 36,8 37,5',3]]
];
const pts=s=>s.split(' ').map(q=>q.split(',').map(Number));
function model(i){
  const g=new THREE.Group(),len=WEAPONS[i].len;
  for(const [m,s,d,tag] of GUNS[i]){
    const geo=new THREE.ExtrudeGeometry(new THREE.Shape(pts(s).map(([x,y])=>new THREE.Vector2(x,y))),{depth:d-1,bevelThickness:.5,bevelSize:.4,bevelSegments:2});
    geo.scale(.01,.01,.01);
    const holder=G(undefined,g),o=mesh(geo,M[m],holder,-(d-1)/200,0,0);o.rotation.y=Math.PI/2;holder.name=tag||'';
  }
  const barrel=mesh(new THREE.CylinderGeometry(.011,.011,len*.45,10),M.m,g,0,.022,-len*.78);barrel.rotation.x=Math.PI/2;
  mesh(ball,M.m,g,0,.06,-len*.95,.005,.014,.008);
  if(i===4){const s=mesh(new THREE.CylinderGeometry(.028,.028,.3,14),M.p,g,0,.13,-.22);s.rotation.x=Math.PI/2}
  // Detalhes: trilho, alça de mira, guarda-mato e faixa colorida
  const cube=new THREE.BoxGeometry(1,1,1),part=(m,x,y,z,a,b,c)=>mesh(cube,m,g,x,y,z,a,b,c);
  const acc=mat(WEAPONS[i].color,.4,.6);
  for(const s of [-1,1])part(acc,s*.027,.012,-.14,.004,.012,.16);
  if(i!==0&&i!==5)for(let k=0;k<6;k++)part(M.p,0,.056,-.05-k*.045,.026,.012,.022);
  part(M.p,-.012,.068,-.02,.008,.022,.012);part(M.p,.012,.068,-.02,.008,.022,.012);
  const guard=mesh(new THREE.TorusGeometry(.027,.005,6,14,Math.PI),M.m,g,0,-.028,-.11);guard.rotation.set(Math.PI,Math.PI/2,0);
  const tip=mesh(new THREE.CylinderGeometry(.017,.017,.045,10),M.p,g,0,.022,-len);tip.rotation.x=Math.PI/2;
  if(i===2||i===7)for(let k=0;k<4;k++){const c=mesh(new THREE.CylinderGeometry(.009,.009,.045,8),mat(0xb3261e,.5),g,-.034,.005,-.07-k*.028)}
  if(i===4){const lens=mesh(new THREE.CircleGeometry(.024,14),mat(0x2a8cff,.1,.9),g,0,.13,-.069)}
  return g;
}
const templates=WEAPONS.map((w,i)=>model(i));
guns.forEach((g,i)=>{
  g.clear();g.add(...templates[i].clone().children);
  // Mãos e antebraços em primeira pessoa
  [[.02,-.1,-.06],[-.035,-.06,-Math.min(.45,WEAPONS[i].len*.7)]].forEach(([x,y,z],k)=>{
    mesh(ball,M.glove,g,x,y,z,.04,.045,.055);
    const arm=mesh(lathe([0,.038,.045,.058,.065],-.34,0),M.vest,g,x,y,z);arm.rotation.set(-1.1,0,k?-.6:.45);
  });
});

// Rosto pintado em canvas
function face(){
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  x.fillStyle='#c99573';x.fillRect(0,0,256,128);x.fillStyle='#fff';x.fillRect(176,58,11,5);x.fillRect(197,58,11,5);
  x.fillStyle='#2b1b12';x.fillRect(180,58,4,5);x.fillRect(201,58,4,5);x.fillRect(174,52,15,3);x.fillRect(195,52,15,3);
  x.fillStyle='#8d4f43';x.fillRect(183,84,18,4);x.fillStyle='#b07c5e';x.fillRect(190,62,4,14);
  return new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),roughness:.7});
}
const faceMat=face();
function rig(a){
  const root=a.mesh;root.clear();root.rotation.order='YXZ';a.shirt=mat(a.color,.9);
  const hips=G(undefined,root,0,.93,0);mesh(lathe([0,.13,.155,.14,0],-.11,.11),M.pants,hips,0,0,0,1,1,.75);
  const chest=G(undefined,hips,0,.08,0);
  mesh(lathe([0,.125,.13,.17,.2,.19,.08,0],0,.52),a.shirt,chest,0,0,0,1,1,.68);
  mesh(lathe([0,.16,.205,.2,0],.14,.42),M.vest,chest,0,0,0,1,1,.78);
  const head=G(undefined,chest,0,.55,0);
  mesh(lathe([.055,.05],-.06,.05),M.skin,head,0,0,0);
  mesh(ball,faceMat,head,0,.12,0,.105,.13,.11);
  const hair=mesh(new THREE.SphereGeometry(1,14,8,0,6.3,0,1.25),M.hair,head,0,.135,.012,.115,.13,.122);hair.rotation.x=.35;
  mesh(ball,M.skin,head,0,.105,-.11,.018,.025,.02);
  const side=s=>{
    const arm=G(undefined,chest,s*.22,.43,0);mesh(ball,a.shirt,arm,0,0,0,.075,.075,.075);
    mesh(lathe([0,.045,.052,.068,.06],-.29,0),a.shirt,arm,0,0,0);
    const elbow=G(undefined,arm,0,-.28,0);mesh(lathe([0,.03,.042,.05,.045],-.26,.01),M.skin,elbow,0,0,0);
    mesh(ball,M.glove,elbow,0,-.29,0,.035,.06,.045);mesh(ball,M.glove,elbow,-s*.03,-.27,-.02,.015,.035,.018);
    const leg=G(undefined,hips,s*.095,-.04,0);mesh(lathe([0,.062,.075,.095,.085],-.44,.02),M.pants,leg,0,0,0).castShadow=true;
    const knee=G(undefined,leg,0,-.43,0);mesh(lathe([0,.047,.055,.072,.062],-.42,.02),M.pants,knee,0,0,0);
    mesh(ball,M.boot,knee,0,-.415,-.045,.07,.055,.13);
    return {arm,elbow,leg,knee};
  };
  a.rig={root,hips,chest,head,L:side(-1),Rt:side(1)};
  chest.children[0].castShadow=true;
  a.held=null;a.prev=a.pos.clone();a.phase=0;a.fall=0;a.land=0;
}
actors.forEach(a=>a.mesh&&rig(a));

function animate(a,dt){
  const r=a.rig,speed=Math.min(10,Math.hypot(a.pos.x-a.prev.x,a.pos.z-a.prev.z)/dt);a.prev.copy(a.pos);
  if(a.held!==a.w){a.held=a.w;r.gun&&r.chest.remove(r.gun);r.gun=G(templates[WEAPONS.indexOf(a.w)].clone(),r.chest,.1,.23,-.22);a.ammo=a.w.mag;a.sw=.4}
  if(a.rl>0&&(a.rl-=dt)<=0)a.ammo=a.w.mag;a.sw=Math.max(0,a.sw-dt);a.flinch=Math.max(0,(a.flinch||0)-dt);
  a.fall=a.dead?Math.min(1,a.fall+dt*2.2):0;
  r.root.position.copy(a.pos);r.root.rotation.x=a.fall*a.fall*1.5;
  if(a.air&&a.ground)a.land=.2;a.air=!a.ground;a.land=Math.max(0,a.land-dt);
  a.phase+=dt*speed*2.1;
  const k=Math.min(1,dt*14),to=(o,x,y=0,z=0)=>{const q=o.rotation;q.x+=(x-q.x)*k;q.y+=(y-q.y)*k;q.z+=(z-q.z)*k};
  const move=Math.min(1,speed/4),s=Math.sin(a.phase),crouch=a.h<1.6?1:0,idle=Math.sin(performance.now()/600)*.015;
  [r.L,r.Rt].forEach((q,i)=>{
    const w=i?-s:s,swing=w*move*(speed>6?.95:.65);
    if(a.air){to(q.leg,.5+i*.3);to(q.knee,-.9)}
    else{to(q.leg,swing+crouch*(i?.3:1.3));to(q.knee,-Math.max(0,Math.cos(a.phase+i*3.14))*move*1.2-crouch*1.5-a.land*3)}
  });
  r.hips.position.y=.93-crouch*.36-a.land*.6+Math.abs(Math.cos(a.phase))*move*.04+idle*.4;
  const t=a.foe&&!a.foe.dead&&a.see>0?a.foe:a.target,look=t?Math.atan2(t.pos.y-a.pos.y,Math.hypot(t.pos.x-a.pos.x,t.pos.z-a.pos.z)):Math.sin(performance.now()/1700+a.pos.x)*.1;
  const reload=a.rl>0?1:0,low=a.sw>0||speed>6&&!a.see?1:0,kick=Math.max(0,a.cool/a.w.rate-.6)*.3,hit=a.flinch*1.6;
  to(r.chest,-move*.14-crouch*.25+look*.5+hit,s*move*.08);to(r.head,look*.5+idle);
  to(r.Rt.arm,.55-low*.3+kick,0,-.2);to(r.Rt.elbow,1-kick);
  to(r.L.arm,reload?.6+Math.sin(performance.now()/90)*.25:1.2-low*.4,0,reload?.25:.55);to(r.L.elbow,reload?1.4:.35);
  r.gun.rotation.x=-low*.6-reload*.4+kick;
}

// Cartões de armas
const icon=i=>`<svg viewBox="-24 -14 122 40" fill="#eee">${GUNS[i].map(p=>`<polygon points="${pts(p[1]).map(([x,y])=>x+','+-y)}"/>`).join('')}<rect x="20" y="-3" height="2" width="${WEAPONS[i].len*100-20}"/></svg>`;
const bar=$('cards');let sig='',last=gun,swapT=0;
function cards(){
  const own=[...save.owned].sort((a,b)=>a-b),n=own.length,at=own.indexOf(gun);
  const show=n<4?own:[own[(at+n-1)%n],gun,own[(at+1)%n]];
  const now=show+'|'+gun+'|'+ammo[gun]+reloadT;if(now===sig)return;
  if(sig.split('|')[0]!==''+show||bar.children.length!==show.length){
    bar.innerHTML=show.map(i=>`<button data-i="${i}">${icon(i)}<b></b></button>`).join('');
    [...bar.children].forEach(b=>b.onpointerdown=e=>{e.preventDefault();swap(+b.dataset.i)});
  }
  [...bar.children].forEach(b=>{const i=+b.dataset.i;b.classList.toggle('sel',i===gun);b.lastChild.textContent=`${WEAPONS[i].name} ${ammo[i]}/${WEAPONS[i].mag}`});
  sig=now;
}
window.CHARS={rig,animate,M,mat,templates};
window.hook=dt=>{
  actors.forEach(a=>a.rig&&animate(a,dt));window.assist&&window.assist(dt);cards();
  if(gun!==last){last=gun;swapT=.25}swapT=Math.max(0,swapT-dt);
};
// Peças móveis da arma do jogador
window.viewAnim=()=>{
  const w=WEAPONS[gun],p=reloadT?Math.sin(Math.PI*(1-reloadT/w.reload)):0,shot=Math.max(0,me.cool/w.rate);
  guns[gun].position.y-=swapT*1.2;
  for(const c of guns[gun].children){
    if(c.name==='mag')c.position.y=-p*.14;
    if(c.name==='slide')c.position.z=shot>.6?.04:0;
    if(c.name==='pump')c.position.z=shot>.2&&shot<.7?.09:p*.06;
  }
};
})();
