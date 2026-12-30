// [nome,dano,pente,cadência,recarga,dispersão,projéteis,recuo,automática,cano,cor,som,preço,zoom]
const WEAPONS=[
['Pistola',24,12,.24,1.1,.008,1,.025,0,.3,0x8a93a6,220,0,52],
['SMG',14,32,.08,1.6,.028,1,.012,1,.45,0x2f9e8f,340,0,55],
['Shotgun',12,6,.85,2.2,.07,8,.09,0,.7,0x8a5a2b,90,0,58],
['Rifle',22,30,.12,2,.016,1,.018,1,.65,0x55603f,160,300,42],
['Sniper',85,5,1.3,2.6,.002,1,.11,0,.95,0x39424e,70,600,18]
  ,['Revólver',42,6,.45,1.8,.006,1,.06,0,.32,0x777777,200,200,48],
  ['SMG Compacta',12,25,.06,1.4,.04,1,.01,1,.34,0x333333,420,250,56],
  ['Shotgun Tática',9,8,.4,2.4,.085,8,.05,1,.62,0x222222,120,500,58]
].map(([name,dmg,mag,rate,reload,spread,pellets,kick,auto,len,color,freq,price,zoom])=>({name,dmg,mag,rate,reload,spread,pellets,kick,auto,len,color,freq,price,zoom}));

// Caixas: [x,z,largura,altura,profundidade,cor]
const house=(x,z,c)=>[
  [x-4,z-5,4,4,.6,c],[x+4,z-5,4,4,.6,c],[x-4,z+5,4,4,.6,c],[x+4,z+5,4,4,.6,c],
  [x-6,z-3.2,.6,4,3,c],[x-6,z+3.2,.6,4,3,c],[x+6,z-3.2,.6,4,3,c],[x+6,z+3.2,.6,4,3,c],[x,z,2,1.2,2,0xc98a2c]];
const MAP={
  size:45,
  boxes:[
    ...house(-25,-22,0xa89078),...house(25,22,0x8793a3),...house(-25,22,0x9a6b58),...house(25,-22,0x7d8c74),
    [0,0,6,3,6,0x56627a],[0,5,3,1.2,3,0xc98a2c],[0,-5,3,1.2,3,0xc98a2c],
    [-13,-8,8,3,3,0xb4472f],[13,8,8,3,3,0x2c6fa8],[-13,9,3,3,8,0x3d8a57],[13,-9,3,3,8,0xb4472f],
    [-8,2,1,1.3,7,0x8d8f93],[8,-2,1,1.3,7,0x8d8f93],[3,-16,7,1.3,1,0x8d8f93],[-3,16,7,1.3,1,0x8d8f93],
    [-27,0,3,6,8,0x56627a],[27,0,3,6,8,0x56627a],[0,-31,14,3,3,0x2c6fa8],[0,31,14,3,3,0x3d8a57],
    [-38,-9,8,2,2,0x8d8f93],[38,9,8,2,2,0x8d8f93],[-12,-35,2,3,10,0x9a6b58],[12,35,2,3,10,0x9a6b58]
  ],
  barrels:[[-6,-11],[6,11],[-20,4],[20,-4]],
  spawns:[[-40,-40],[40,40],[-40,40],[40,-40],[0,-22],[0,22],[-20,0],[20,0],[-40,0],[40,0]]
};

// Recompensa de uma partida (a mesma conta no cliente e no servidor)
const reward=(kills,deaths,win,diff)=>{const m=[.75,1,1.5][diff]??1;return {
  xp:kills*100+(win?500:0),coins:Math.round((kills*20+(win?100:0))*m),points:Math.round(Math.max(0,kills*100-deaths*25+(win?500:0))*m)}};
// Mensagens rápidas do online
const QUICK=['Vamos!','Preciso de ajuda!','Inimigo aqui!','Cubra-me!','Boa jogada!','Vou pela esquerda','Vou pela direita','GG'];
