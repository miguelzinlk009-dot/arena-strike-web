// Materiais PBR procedurais sem emendas (todo o ruído é periódico)
const MATS=(()=>{
const N=mobile?128:256,TAU=Math.PI*2;
let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647,grid=Float32Array.from({length:4096},rand);
// Ruído que se repete exatamente a cada 1 unidade de u e v
function noise(u,v,fx,fy=fx){
  const x=u*fx,y=v*fy,i=Math.floor(x),j=Math.floor(y),s=t=>t*t*(3-2*t),a=s(x-i),b=s(y-j),g=(p,q)=>grid[(p%fx)+(q%fy)*64];
  return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b;
}
const fbm=(u,v)=>noise(u,v,4)*.5+noise(u,v,16)*.3+noise(u,v,64)*.2;
// Cada material devolve [altura, cor, rugosidade]
const KINDS={
  concrete:[2,(u,v)=>{const f=fbm(u,v),pit=noise(u,v,64)>.8?1:0;return [f*.6-pit*.2,.74+f*.34-pit*.12,.9]}],
  asphalt:[2.5,(u,v)=>{const g=noise(u,v,64),f=fbm(u,v);return [g,.55+g*.4+f*.2,.95-g*.1]}],
  metal:[3,(u,v)=>{const rib=Math.sin(u*TAU*8),rust=fbm(u,v)>.62?1:0;return [.5+rib*.3,.86+rib*.07-rust*.2+noise(u,v,64)*.08,rust?.85:.42]}],
  wood:[2,(u,v)=>{const p=Math.floor(v*6),gap=v*6-p<.04,grain=noise((u+p*.17)%1,v,4,64);return [gap?0:.6+grain*.3,gap?.4:.62+grain*.4+(p%2)*.07,.72]}],
  dirt:[3,(u,v)=>{const f=fbm(u,v),stone=noise(u,v,32)>.74?.2:0;return [f+stone,.6+f*.5+stone*.4,1]}],
  sand:[1.5,(u,v)=>{const f=fbm(u,v),w=Math.sin(TAU*(u*2+v*7)+f*5),g=noise(u,v,64);return [w*.2+g*.3,.86+w*.05+g*.14,1]}],
  paint:[.8,(u,v)=>{const f=fbm(u,v),stain=Math.max(0,noise(u,v,8)-.65);return [f*.4,.88+f*.16-stain*.5,.66+stain]}],
  floor:[.7,(u,v)=>{const f=fbm(u,v),scuff=noise(u,v,4,64)>.72?.1:0,g=noise(u,v,64);return [g*.3,.76+f*.25+g*.06-scuff,.5+f*.25+scuff]}]
};
const cache={};
function texture(fn){
  const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N);
  for(let i=0;i<N*N;i++){const p=fn(i%N,i/N|0);im.data.set([p[0]*255,p[1]*255,p[2]*255,255],i*4)}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=mobile?2:8;return t;
}
function maps(kind){
  if(cache[kind])return cache[kind];
  const [bump,fn]=KINDS[kind],data=[];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)data.push(fn(x/N,y/N));
  const at=(x,y)=>data[((y+N)%N)*N+(x+N)%N],gray=v=>[v,v,v];
  return cache[kind]={
    map:texture((x,y)=>gray(Math.min(1,at(x,y)[1]))),
    // linha 0 do canvas é o topo da textura, por isso o eixo Y é invertido
    normalMap:texture((x,y)=>{const dx=(at(x-1,y)[0]-at(x+1,y)[0])*bump,dy=(at(x,y+1)[0]-at(x,y-1)[0])*bump,l=Math.hypot(dx,dy,1);return [dx/l*.5+.5,dy/l*.5+.5,.5/l+.5]}),
    roughnessMap:texture((x,y)=>gray(Math.min(1,at(x,y)[2]))),
    aoMap:texture((x,y)=>gray(Math.min(1,.7+at(x,y)[0]*.35)))
  };
}
const made={};
const get=(kind,vertexColors=true)=>made[kind+vertexColors]||(made[kind+vertexColors]=new THREE.MeshStandardMaterial({...maps(kind),vertexColors,roughness:1,metalness:kind==='metal'?.3:0,envMapIntensity:.5}));
// Qual material cada cor de caixa do mapa representa
const BY={wood:[0xc98a2c,0x8a5a2b,0x6b5a34],metal:[0xb4472f,0x2c6fa8,0x3d8a57,0xa8402c,0x2d5f8a,0x3f7a4a,0xb8862b,0x56627a,0x8a3b2e,0x3f5f7a,0x8d8a80,0x5a6b45,0x222a33],
  paint:[0xa89078,0x8793a3,0x9a6b58,0x7d8c74,0x596040,0x3f4634,0x4b4a3a,0x46503a,0x4a6076,0x6a707a,0x6d4a40],sand:[0xc9a46a,0xb8894f,0xd2b07c],dirt:[0xa08f66]};
return {get,kind:c=>Object.keys(BY).find(k=>BY[k].includes(c))||'concrete',ground:['concrete','asphalt','dirt','sand','floor','floor']};
})();
