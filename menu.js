// Lobby cinematográfico integrado ao jogo
(()=>{
const make=(tag,p,text='',id='')=>{const e=document.createElement(tag);e.textContent=text;if(id)e.id=id;p&&p.append(e);return e};
const m=$('menu'),old=[...m.children],side=make('div',0,'','side'),panels=make('div',0,'','panels');
m.append(side,panels); // precisa estar no documento para $() achar os controles movidos
const title=m.querySelector('h1'),labels=m.querySelectorAll(':scope>label'),help=m.querySelector(':scope>p'),sec={};
for(const id of ['play','multi','friends','account','arms','ops','config','stats'])sec[id]=make('section',panels,'','sec-'+id);
side.append(title);
// Os controles originais são movidos, então continuam ligados ao jogo
sec.play.append($('info'),$('opts'),$('play'),$('quit'));
sec.config.append(...labels);
const q=make('label',sec.config,'Gráficos ');q.append($('quality'));
const amb=make('label',sec.config,'Volume do ambiente ');amb.insertAdjacentHTML('beforeend','<input id="amb" type="range" min="0" max="1" step="0.05" value="0.4">');
sec.config.append(help);
$('vol').parentNode.firstChild.textContent='Volume dos efeitos ';
make('h2',sec.arms,'Armamentos');sec.arms.append($('guns'));const spec=make('pre',sec.arms);
make('h2',sec.ops,'Operadores');
const OPS=[['Brasa',0xc2571a,0x3a2418],['Sentinela',0x4d5d3a,0x1f261a],['Fantasma',0x5b6470,0x14171c]];
const opButtons=OPS.map(([n],i)=>{const b=make('button',sec.ops,n);b.onclick=()=>{save.op=i;store();skin();tone(660,.08)};return b});
make('pre',sec.ops,'Muda o uniforme no lobby e as mangas e luvas em primeira pessoa.');
make('h2',sec.stats,'Estatísticas');const stats=make('pre',sec.stats);
let tab='';const nav={};
function open(id){
  tab=id;for(const k in sec){sec[k].classList.toggle('on',k===id);nav[k].classList.toggle('on',k===id)}
  const w=WEAPONS[gun];
  spec.textContent=`${w.name}\nDano ${w.dmg}${w.pellets>1?' x '+w.pellets:''}, pente ${w.mag}\n${(1/w.rate).toFixed(1)} tiros/s, recarga ${w.reload} s`;
  stats.textContent=`Nível ${1+Math.floor(save.xp/1000)} (${save.xp} XP)\nMoedas: ${save.coins}\nPontos: ${save.points}\nRecorde numa partida: ${save.best}\nPartidas: ${save.games}\nVitórias: ${save.wins}\nDerrotas: ${save.losses}\nEliminações: ${save.kills}\nMortes: ${save.deaths}\nK/D: ${(save.kills/Math.max(1,save.deaths)).toFixed(2)}`;
}
[['play','Jogar solo'],['multi','Jogar online'],['friends','Criar sala com amigos'],['account','Minha conta'],['arms','Armamentos'],['ops','Operadores'],['config','Configurações'],['stats','Estatísticas']].forEach(([id,n])=>{
  const b=nav[id]=make('button',side,n,'nav-'+id);if(['play','multi','friends'].includes(id))b.className='main';b.onclick=()=>{audio();tone(520,.06);open(tab===id?'':id)};b.onpointerenter=e=>{if(e.pointerType==='mouse')tone(900,.03,.05)};
});
old.forEach(e=>{if(e.parentNode===m)e.remove()});m.append(side,panels);
window.openTab=open;window.currentTab=()=>tab;
$('guns').addEventListener('click',()=>open('arms'));
new MutationObserver(()=>{if(!m.hidden)open(state==='menu'?'':state==='end'&&window.endTab||'play')}).observe(m,{attributes:true,attributeFilter:['hidden']});

/* ---------- Cena 3D do lobby ---------- */
const {rig,animate,M,mat}=window.CHARS,at=V(0,0,-14);
const op={name:'op',color:OPS[0][1],mesh:new THREE.Group(),pos:at.clone(),h:1.8,ground:true,cool:0,see:0,dead:false,w:WEAPONS[gun]};
scene.add(op.mesh);rig(op);op.mesh.rotation.y=.4;
const ball=new THREE.SphereGeometry(1,20,12),gear=(p,mm,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(ball,mm);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;p.add(o);return o};
const helmet=new THREE.Mesh(new THREE.SphereGeometry(.14,20,10,0,6.3,0,1.6),mat(0x30352c,.6,.3));helmet.position.set(0,.16,0);op.rig.head.add(helmet);
gear(op.rig.head,mat(0xff7a18,.2,.6),0,.14,-.1,.09,.025,.025);
gear(op.rig.chest,M.vest,0,.27,.17,.16,.2,.1);
for(const x of [-.09,0,.09])gear(op.rig.chest,M.vest,x,.19,-.16,.04,.07,.035);
for(const l of [op.rig.L,op.rig.Rt]){gear(l.knee,M.boot,0,-.02,-.06,.065,.08,.04);gear(l.arm,M.vest,0,-.02,0,.09,.07,.09)}
const sleeve=M.vest.clone(),glove=M.glove.clone();
guns.forEach(g=>g.traverse(o=>{if(o.material===M.vest)o.material=sleeve;if(o.material===M.glove)o.material=glove}));
function skin(){const [,c,d]=OPS[save.op||0];op.shirt.color.set(c);sleeve.color.set(c);glove.color.set(d);opButtons.forEach((b,i)=>b.className=i===(save.op||0)?'sel':'alt')}
skin();window.skin=skin;
// Luz de recorte, brasas e bancos de névoa
const rim=new THREE.PointLight(0xff7a18,2.4,9),key=new THREE.PointLight(0x9fc4ff,.7,9);rim.position.set(-1.6,2.3,-12.6);key.position.set(2,2,-16.5);
const stage=new THREE.Group();stage.add(rim,key);scene.add(stage);
const n=140,pos=new Float32Array(n*3).map((_,i)=>i%3===0?rnd(5):i%3===1?Math.random()*3.5:-14+rnd(4));
const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(pos,3));
stage.add(new THREE.Points(eg,new THREE.PointsMaterial({color:0xff8c2a,size:.025,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})));
const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);
gr.addColorStop(0,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);
const puff=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),color:0x6d6f7a,transparent:true,opacity:.16,depthWrite:false});
const mist=[...Array(9)].map((_,i)=>{const s=new THREE.Sprite(puff);s.position.set(rnd(9),.5+Math.random(),-11+i*.6);s.scale.set(7,2.6,1);stage.add(s);return s});

/* ---------- Som ambiente com volume próprio ---------- */
let air;
addEventListener('pointerdown',()=>{
  audio();if(air)return;
  air=ac.createGain();air.gain.value=0;air.connect(ac.destination);
  const wind=ac.createBufferSource(),f=ac.createBiquadFilter();wind.buffer=noise;wind.loop=true;f.frequency.value=260;wind.connect(f);f.connect(air);wind.start();
  for(const hz of [55,55.6,82.4]){const o=ac.createOscillator(),v=ac.createGain();o.type='triangle';o.frequency.value=hz;v.gain.value=.25;o.connect(v);v.connect(air);o.start()}
});

const base=window.gfxReady;let inLobby=false,last=performance.now();
window.gfxReady={render(){
  const now=performance.now(),dt=Math.min(.05,(now-last)/1000)||.016,t=now/1000,lobby=state==='menu'||state==='end';last=now;
  if(air)air.gain.value=lobby&&!document.hidden?$('amb').value*.35:0;
  if(lobby!==inLobby){
    inLobby=lobby;stage.visible=op.mesh.visible=lobby;
    if(lobby){buildMap(2);$('hud').hidden=true;actors.forEach(a=>a.mesh&&(a.mesh.visible=false))}
    scene.fog.near=lobby?3:45;scene.fog.far=lobby?34:130;sun.intensity=lobby?.55:1.1;R.toneMappingExposure=lobby?1:1.15;
    if(lobby){scene.fog.color.set(0x232630);sun.color.set(0xffa25c);const s=scene.children.find(o=>o.material&&o.material.uniforms&&o.material.uniforms.tint);if(s)s.material.uniforms.tint.value.set(.3,.28,.36)}
  }
  if(lobby){
    op.w=WEAPONS[gun];animate(op,dt);guns.forEach(g=>g.visible=false);muzzle.visible=false;
    const tall=innerHeight>innerWidth;
    cam.position.set(.2+Math.sin(t*.23)*.25,1.45+Math.sin(t*.31)*.07,tall?-19:-17.4);cam.lookAt(tall?0:1.15,tall?1.35:1.12,-14);
    cam.fov=45;cam.updateProjectionMatrix();
    for(let i=1;i<n*3;i+=3){pos[i]+=dt*.25;if(pos[i]>3.5)pos[i]=0}eg.attributes.position.needsUpdate=true;
    mist.forEach((s,i)=>s.position.x=Math.sin(t*.07+i*2)*5);
  }
  base.render();
}};
stage.visible=op.mesh.visible=false;open('');
})();
