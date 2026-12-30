// Gráficos avançados: materiais PBR, céu HDR, reflexo, partículas e pós-processamento
const GFX=(()=>{
// Ruído procedural -> mapas de normais e de rugosidade
const N=128,grid=[...Array(4096)].map(Math.random);
function vn(x,y,f){
  x*=f/N;y*=f/N;const i=x|0,j=y|0,s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),g=(a,b)=>grid[(a%f)+(b%f)*64];
  return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v;
}
const H=(x,y)=>vn((x+N)%N,(y+N)%N,8)*.6+vn((x+N)%N,(y+N)%N,32)*.4;
function map(fn){
  const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)im.data.set([...fn(x,y),255],(y*N+x)*4);
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
const normalMap=map((x,y)=>{const n=V((H(x-1,y)-H(x+1,y))*4,(H(x,y+1)-H(x,y-1))*4,1).normalize();return [n.x*127+128,n.y*127+128,n.z*127+128]});
const roughnessMap=map((x,y)=>{const r=120+H(x,y)*135;return [r,r,r]});
const offset=V(30,22,14),dir=offset.clone().normalize(),sx=V(0,1,0).cross(dir).normalize(),sy=dir.clone().cross(sx);

// Céu HDR procedural (sol com brilho acima de 1) usado também como iluminação ambiente
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{s:{value:dir},tint:{value:new THREE.Vector3(1,1,1)}},
vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
fragmentShader:`varying vec3 d;uniform vec3 s,tint;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.0),f.x),f.y);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.0),a=max(dot(v,s),0.0);
vec3 c=mix(vec3(0.95,0.68,0.48),vec3(0.16,0.34,0.66),pow(y,0.5));
vec2 p=v.xz/(y+0.15)*2.0;float n=vn(p)*0.6+vn(p*3.0)*0.3+vn(p*9.0)*0.1;
c=mix(c,vec3(1.05,0.92,0.85),smoothstep(0.5,0.8,n)*smoothstep(0.02,0.25,y));
c+=vec3(1.0,0.65,0.3)*pow(a,12.0)*0.4+vec3(9.0,7.0,4.5)*pow(a,900.0);
gl_FragColor=vec4(c*tint,1.0);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(150,32,16),skyMat);sky.renderOrder=-1;
const env=new THREE.Scene();env.add(sky);
scene.environment=new THREE.PMREMGenerator(R).fromScene(env,0,1,200).texture;scene.add(sky);
scene.children.find(o=>o.isHemisphereLight).intensity=.35;

// Materiais PBR
scene.traverse(o=>{
  const m=o.material;if(!o.isMesh||!m.isMeshLambertMaterial)return;
  let gun=false;o.traverseAncestors(p=>gun=gun||p===cam);
  o.material=new THREE.MeshStandardMaterial({color:m.color,map:m.map,normalMap,roughnessMap,roughness:gun?.55:.95,metalness:gun?.6:.05,envMapIntensity:gun?1:.45});
});

// Sombras suaves que acompanham o jogador
R.shadowMap.type=THREE.PCFSoftShadowMap;
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:120});sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;sun.intensity=1.1;scene.add(sun.target);

// Reflexo planar: poças (só na qualidade alta)
const pools=THREE.Reflector?[[0,-11,3.5],[0,11,3],[-19,-9,2.5]].map(([x,z,r])=>{
  const p=new THREE.Reflector(new THREE.CircleGeometry(r,32),{textureWidth:512,textureHeight:512,color:0x55606a});
  p.rotation.x=-Math.PI/2;p.position.set(x,.02,z);scene.add(p);return p}):[];

// Partículas: poeira no ar e fumaça das explosões
const pos=new Float32Array(900).map((_,i)=>i%3===1?Math.random()*7:rnd(18));
const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pos,3));
const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xffe2b8,size:.035,transparent:true,opacity:.6,depthWrite:false}));scene.add(dust);
const smoke=[],ball=new THREE.IcosahedronGeometry(.6,1),boom=explode;
explode=(b,by)=>{
  boom(b,by);
  for(let i=0;i<8;i++){const m=new THREE.Mesh(ball,new THREE.MeshBasicMaterial({color:i<3?0xff8a2a:0x44403c,transparent:true,depthWrite:false}));
    m.position.copy(b.m.position).add(V(rnd(1),rnd(.6),rnd(1)));scene.add(m);smoke.push({m,t:1.6})}
};

// Pós-processamento: oclusão de ambiente, luz volumétrica, desfoque de movimento e cor
const rt=new THREE.WebGLRenderTarget(1,1);rt.depthTexture=new THREE.DepthTexture();rt.depthTexture.type=THREE.UnsignedIntType;
const U={tD:{value:rt.texture},tZ:{value:rt.depthTexture},px:{value:new THREE.Vector2()},sp:{value:new THREE.Vector2()},ray:{value:0},vel:{value:new THREE.Vector2()}};
const post=new THREE.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,
vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
fragmentShader:`varying vec2 u;uniform sampler2D tD,tZ;uniform vec2 px,sp,vel;uniform float ray;
float lin(vec2 p){return 20.0/(200.05-(texture2D(tZ,p).x*2.0-1.0)*199.95);}
void main(){float z=lin(u);vec3 c=texture2D(tD,u).rgb;
if(z>1.5){for(int i=1;i<5;i++)c+=texture2D(tD,u+vel*(float(i)/4.0-0.5)).rgb;c/=5.0;}
float ao=0.0,r=clamp(60.0/z,3.0,28.0);
for(int i=0;i<6;i++){float a=float(i)*0.5236;vec2 o=vec2(cos(a),sin(a))*px*r*(0.4+0.12*float(i));
float k=z-2.0/(1.0/lin(u+o)+1.0/lin(u-o));ao+=smoothstep(0.06,0.35,k)*(1.0-smoothstep(0.8,1.6,k));}
if(z<150.0)c*=1.0-ao*0.08;
vec2 q=u,st=(sp-u)/24.0;float g=0.0,w=1.0;
for(int i=0;i<24;i++){q+=st;g+=step(0.99999,texture2D(tZ,q).x)*w;w*=0.93;}
c+=vec3(1.0,0.72,0.42)*g*ray*0.022;
float l=dot(c,vec3(0.299,0.587,0.114));c=mix(vec3(l),c,1.12);
c=(c-0.5)*1.07+0.5;c*=mix(vec3(0.94,0.98,1.07),vec3(1.05,1.0,0.94),smoothstep(0.1,0.8,l));
c*=1.0-dot(u-0.5,u-0.5)*0.45;gl_FragColor=vec4(c,1.0);}`});
const quad=new THREE.Scene(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));
const size=new THREE.Vector2();let ly=0,lp=0;

return {render(){
  const q=+$('quality').value,focus=state==='menu'?V():me.pos;
  const texel=64/sun.shadow.mapSize.x,snap=v=>Math.round(v/texel)*texel;
  const center=sx.clone().multiplyScalar(snap(focus.dot(sx))).addScaledVector(sy,snap(focus.dot(sy))).addScaledVector(dir,focus.dot(dir));
  sun.target.position.copy(center);sun.position.copy(center).add(offset);
  sky.position.copy(cam.position);dust.position.set(focus.x,0,focus.z);dust.rotation.y+=.0006;dust.visible=q===2;
  pools.forEach(p=>p.visible=q===2);
  if(state==='play')for(let i=smoke.length-1;i>=0;i--){const s=smoke[i];s.t-=.016;s.m.position.y+=.025;s.m.scale.multiplyScalar(1.015);s.m.material.opacity=Math.max(0,s.t/1.6)*.7;
    if(s.t<=0){scene.remove(s.m);s.m.material.dispose();smoke.splice(i,1)}}
  const dy=cam.rotation.y-ly,dx=cam.rotation.x-lp;ly=cam.rotation.y;lp=cam.rotation.x;
  if(q<2){R.setRenderTarget(null);R.render(scene,cam);return}
  R.getDrawingBufferSize(size);if(rt.width!==size.x||rt.height!==size.y)rt.setSize(size.x,size.y);
  U.px.value.set(1/size.x,1/size.y);
  const c=v=>state==='play'?Math.max(-.008,Math.min(.008,v*.15)):0;U.vel.value.set(c(dy),c(-dx));
  cam.updateMatrixWorld();
  const facing=cam.getWorldDirection(V()).dot(dir),s=dir.clone().multiplyScalar(100).add(cam.position).project(cam);
  U.sp.value.set(s.x*.5+.5,s.y*.5+.5);U.ray.value=Math.max(0,(facing-.3)*1.4);
  R.setRenderTarget(rt);R.render(scene,cam);R.setRenderTarget(null);R.render(quad,ortho);
}};
})();
window.gfxReady=GFX;
