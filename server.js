// Servidor autoritativo: entrega o jogo, guarda contas e controla salas, equipes, tiros, vida, placar e chat
const http=require('http'),fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),{WebSocketServer}=require('ws');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),v3=read('v3.js');
// Mesmas armas, mapas e recompensas do cliente (sem cópia)
const GAME=vm.runInNewContext(read('data.js')+v3.slice(v3.indexOf('const each='),v3.indexOf('// Uma malha por material'))+';({WEAPONS,MAPS,reward,QUICK})'),{WEAPONS,MAPS,QUICK}=GAME;
let accounts,store;
const SPAWNS=[[-40,-40],[40,40],[-40,40],[40,-40],[0,-40],[0,40],[-40,0],[40,0]],rooms=new Map();
const PUBLIC=/^\/(index\.html|menu\.css|(data|game|gfx|chars|mats|v3|menu|v4|v5|v7|online|account)\.js)$/;
const MATCH=+process.env.MATCH_SECONDS||240,PORT=process.env.PORT||8000;

/* ---------- HTTP: arquivos do jogo e API ---------- */
const hits=new Map();setInterval(()=>hits.clear(),60000).unref();
const listRooms=()=>[...rooms.values()].filter(R=>R.public&&R.players.size<R.max).slice(0,30)
  .map(R=>({code:R.code,host:R.players.get(R.host)?.name,n:R.players.size,max:R.max,map:R.map,mode:R.mode,state:R.state}));
async function api(q,url,body){
  const token=(q.headers.authorization||'').slice(7);
  if(url==='/api/rooms')return {rooms:listRooms()};
  if(q.method!=='POST'&&url!=='/api/me')throw Object.assign(new Error('Método inválido.'),{status:405});
  if(url==='/api/register'||url==='/api/login'){
    const ip=String(q.headers['x-forwarded-for']||q.socket.remoteAddress).split(',').pop().trim();
    hits.set(ip,(hits.get(ip)||0)+1);
    if(hits.get(ip)>20)throw Object.assign(new Error('Muitas tentativas. Espere um minuto.'),{status:429});
    return accounts[url.slice(5)](body);
  }
  if(url==='/api/logout')return accounts.logout(token);
  const u=accounts.byToken(token);if(!u)throw Object.assign(new Error('Entre na sua conta de novo.'),{status:401});
  const fn={'/api/me':()=>accounts.view(u),'/api/buy':()=>accounts.buy(u,body),'/api/prefs':()=>accounts.prefs(u,body),
    '/api/match/start':()=>accounts.matchStart(u,body),'/api/match/end':()=>accounts.matchEnd(u,body)}[url];
  if(!fn)throw Object.assign(new Error('Não encontrado.'),{status:404});
  return fn();
}
const web=http.createServer((q,r)=>{
  let url=q.url.split('?')[0];if(url==='/')url='/index.html';
  if(url==='/healthz'){r.writeHead(200);return r.end('ok')}
  if(url.startsWith('/api/')){
    let raw='';q.on('data',d=>{raw+=d;if(raw.length>2048)q.destroy()});
    q.on('end',async()=>{
      const reply=(code,data)=>{r.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});r.end(JSON.stringify(data))};
      try{let body={};if(raw)try{body=JSON.parse(raw)||{}}catch{return reply(400,{error:'Pedido inválido.'})}reply(200,await api(q,url,body))}
      catch(e){if(!e.status)console.error(e);reply(e.status||500,{error:e.status?e.message:'Erro no servidor.'})}
    });return;
  }
  if(!PUBLIC.test(url)){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':url.endsWith('css')?'text/css':url.endsWith('js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-cache'});r.end(read(url.slice(1)));
});

/* ---------- Salas ---------- */
const send=(p,m)=>p.ws&&p.ws.readyState===1&&p.ws.send(JSON.stringify(m)),all=(R,m)=>R.players.forEach(p=>send(p,m));
const list=R=>[...R.players.values()];
const lobby=R=>all(R,{t:'room',code:R.code,host:R.host,max:R.max,map:R.map,mode:R.mode,public:R.public,state:R.state,players:list(R).map(p=>({id:p.id,name:p.name,team:p.team,on:!!p.ws}))});
const boxes=R=>MAPS[R.map].b;
const inside=(R,x,y,z)=>boxes(R).some(([bx,bz,w,h,d])=>y<h-.3&&Math.abs(x-bx)<w/2+.25&&Math.abs(z-bz)<d/2+.25);
function ray(o,d,min,max){let a=0,b=999;for(let i=0;i<3;i++){let t1=(min[i]-o[i])/d[i],t2=(max[i]-o[i])/d[i];if(t1>t2)[t1,t2]=[t2,t1];a=Math.max(a,t1);b=Math.min(b,t2);if(a>b)return 1e9}return a}
const mates=(R,a,b)=>R.mode==='tdm'&&a.team===b.team;
const smaller=R=>list(R).filter(p=>p.team===0).length<=list(R).filter(p=>p.team===1).length?0:1;
function spawn(R,p){
  const far=s=>Math.min(99,...list(R).filter(o=>o!==p&&!o.dead&&!mates(R,o,p)).map(o=>Math.hypot(o.x-s[0],o.z-s[1])));
  // Entre os pontos mais longe dos inimigos, evita nascer em cima de outro jogador
  const taken=s=>list(R).some(o=>o!==p&&!o.dead&&Math.hypot(o.x-s[0],o.z-s[1])<2);
  const sorted=[...SPAWNS].sort((a,b)=>far(b)-far(a)),[x,z]=sorted.find(s=>!taken(s))||sorted[0];
  Object.assign(p,{x,y:0,z,h:1.8,yaw:Math.atan2(x,z),hp:100,dead:false,ammo:WEAPONS.map(w=>w.mag),reload:0,hurt:0,budget:4,moved:Date.now()});
  send(p,{t:'spawn',x,z});
}
const startMsg=(R,p)=>({t:'start',map:R.map,mode:R.mode,team:p.team});
function start(R){R.state='play';R.begin=Date.now()+3000;R.end=R.begin+MATCH*1000;R.score=[0,0];R.players.forEach(p=>{p.k=p.d=0;p.dead=true});R.players.forEach(p=>send(p,startMsg(R,p)));R.players.forEach(p=>spawn(R,p))}
function finish(R){
  R.state='end';
  const ranked=list(R).sort((a,b)=>b.k-a.k||a.d-b.d),top=ranked[0],tie=R.mode==='tdm'?R.score[0]===R.score[1]:ranked.length>1&&ranked[1].k===top.k&&ranked[1].d===top.d;
  const board=ranked.map(p=>`${p.name}${R.mode==='tdm'?(p.team?' [Vermelho]':' [Azul]'):''}: ${p.k} elim. / ${p.d} mortes`);
  if(R.mode==='tdm')board.unshift(`Azul ${R.score[0]} x ${R.score[1]} Vermelho`);
  for(const p of ranked){
    const win=!tie&&(R.mode==='tdm'?R.score[p.team]>R.score[1-p.team]:p===top);
    send(p,{t:'end',board,result:tie?'EMPATE':win?'VITÓRIA':'DERROTA'});
    // Empate conta como partida sem vitória (entra em derrotas)
    if(p.account){const r=accounts.apply(p.account,{kills:p.k,deaths:p.d,win},1);send(p,{t:'progress',...accounts.view(p.account),reward:r})}
  }
  lobby(R);
}
function shot(R,p,m){
  const w=WEAPONS[p.w],now=Date.now(),dir=m.dir;
  if(R.state!=='play'||now<R.begin||p.dead||p.reload||p.ammo[p.w]<=0||now-p.last<w.rate*850)return;
  if(!Array.isArray(dir)||dir.length!==3||!dir.every(Number.isFinite))return;
  p.last=now;p.ammo[p.w]--;
  const o=[p.x,p.y+p.h-.15,p.z],len=Math.hypot(...dir)||1,spread=w.spread*(m.aim?.35:1.2),ends=[],dmg=new Map();
  for(let i=0;i<w.pellets;i++){
    const d=dir.map(v=>v/len+(Math.random()-.5)*2*spread),l=Math.hypot(...d);d.forEach((v,j)=>d[j]=v/l);
    let t=d[1]<0?Math.min(100,-o[1]/d[1]):100,hit,mult=1;
    for(const [x,z,bw,h,bd] of boxes(R))t=Math.min(t,ray(o,d,[x-bw/2,0,z-bd/2],[x+bw/2,h,z+bd/2]));
    for(const e of R.players.values()){if(e===p||e.dead||mates(R,p,e))continue;const k=e.h/1.8;
      for(const [r,y1,y2,mu] of [[.16,1.5,1.83,2.5],[.32,.9,1.5,1],[.24,0,.9,.7]]){const n=ray(o,d,[e.x-r,e.y+y1*k,e.z-r],[e.x+r,e.y+y2*k,e.z+r]);if(n<t){t=n;hit=e;mult=mu}}}
    ends.push(o.map((v,j)=>v+d[j]*t));if(hit)dmg.set(hit,(dmg.get(hit)||0)+w.dmg*mult);
  }
  all(R,{t:'fx',id:p.id,ends});
  for(const [e,n] of dmg){
    e.hp-=n;e.hurt=now;send(p,{t:'hit',id:e.id,n:Math.round(n)});
    if(e.hp<=0){e.hp=0;e.dead=true;e.back=now+3000;e.d++;p.k++;R.score[p.team]++;all(R,{t:'kill',by:p.name,who:e.name});
      if(R.mode==='tdm'?R.score[p.team]>=30:p.k>=20)return finish(R)}
  }
}
function leave(R,p){clearTimeout(p.drop);R.players.delete(p.id);if(!R.players.size)return rooms.delete(R.code);if(R.host===p.id)R.host=R.players.keys().next().value;lobby(R)}

/* ---------- WebSocket ---------- */
new WebSocketServer({server:web,maxPayload:2048}).on('connection',ws=>{
  let R,p;
  const error=(msg,fatal)=>send({ws},{t:'error',msg,fatal});
  function enter(room,m){
    const account=m.auth?accounts.byToken(m.auth):undefined;
    if(m.auth&&!account)return error('Sua sessão expirou. Entre na conta de novo.',true);
    if(account&&list(room).some(o=>o.account===account))return error('Essa conta já está nesta sala.',true);
    let name=account?account.name:String(m.name||'').replace(/[<>\n]/g,'').trim().slice(0,14)||'Jogador';
    if(!account){const base=name;for(let i=2;list(room).some(o=>o.name===name);i++)name=`${base.slice(0,11)} ${i}`}
    R=room;rooms.set(R.code,R);
    p={id:crypto.randomUUID().slice(0,8),token:crypto.randomUUID(),name,account,ws,team:smaller(R),w:0,k:0,d:0,dead:true,last:0,said:0};
    R.players.set(p.id,p);R.host=R.host||p.id;send(p,{t:'joined',id:p.id,token:p.token,code:R.code});lobby(R);
    if(R.state==='play'){send(p,startMsg(R,p));spawn(R,p)}
  }
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw)}catch{return}if(!m)return;
    const code=String(m.code||'').toUpperCase();
    if(!p){
      if(m.t==='create'){if(rooms.size>=200)return error('Servidor cheio. Tente mais tarde.');
        let c;do c=crypto.randomBytes(3).toString('hex').slice(0,5).toUpperCase();while(rooms.has(c));
        enter({code:c,players:new Map(),max:Math.min(8,Math.max(2,m.max|0)),map:Math.min(MAPS.length-1,Math.max(0,m.map|0)),mode:m.mode==='tdm'?'tdm':'ffa',public:m.public===true,state:'lobby',score:[0,0]},m)}
      else if(m.t==='join'){const room=rooms.get(code);if(!room)error('Sala não encontrada.');else if(room.players.size>=room.max)error('Sala cheia.');else enter(room,m)}
      else if(m.t==='rejoin'){const room=rooms.get(code),old=room&&list(room).find(o=>o.token===m.token);if(!old)return error('A sessão expirou.',true);
        R=room;p=old;const prev=p.ws;p.ws=ws;if(prev)prev.close();clearTimeout(p.drop);send(p,{t:'joined',id:p.id,token:p.token,code});lobby(R);if(R.state==='play'){send(p,startMsg(R,p));send(p,{t:'spawn',x:p.x,z:p.z})}}
      return;
    }
    if(m.t==='start'&&R.host===p.id&&R.state!=='play'){
      if(R.players.size<2)return error('São necessários pelo menos 2 jogadores.');
      if(R.mode==='tdm'&&new Set(list(R).map(o=>o.team)).size<2)return error('Cada equipe precisa de pelo menos 1 jogador.');
      start(R);lobby(R)}
    else if(m.t==='team'&&R.mode==='tdm'&&R.state!=='play'){p.team=m.team?1:0;lobby(R)}
    else if(m.t==='chat'&&QUICK[m.i]&&Date.now()-p.said>1500){p.said=Date.now();all(R,{t:'chat',name:p.name,i:m.i})}
    else if(m.t==='leave'){leave(R,p);p=null;ws.close()}
    else if(m.t==='state'&&!p.dead){
      const {x,y,z,yaw,pitch,h,w}=m;if(![x,y,z,yaw,pitch,h].every(Number.isFinite)||!WEAPONS[w])return;
      const now=Date.now(),dist=Math.hypot(x-p.x,z-p.z);p.budget=Math.min(6,p.budget+(now-p.moved)/1000*14);p.moved=now;
      // Só vale arma desbloqueada (convidado: as três iniciais)
      if(w!==p.w&&(p.account?p.account.save.owned.includes(w):w<3)){p.w=w;p.reload=0}
      p.yaw=yaw;p.pitch=pitch;p.h=Math.min(1.8,Math.max(1.1,h));
      if(dist>p.budget||Math.abs(x)>44.7||Math.abs(z)>44.7||y<-.1||y>12||inside(R,x,y,z))return send(p,{t:'fix',x:p.x,y:p.y,z:p.z});
      p.budget-=dist;Object.assign(p,{x,y,z});
    }
    else if(m.t==='shot')shot(R,p,m);
    else if(m.t==='reload'&&!p.dead&&!p.reload)p.reload=Date.now()+WEAPONS[p.w].reload*900;
  });
  ws.on('close',()=>{if(!p||p.ws!==ws)return;p.ws=null;lobby(R);const room=R,who=p;who.drop=setTimeout(()=>leave(room,who),20000)});
  ws.on('error',()=>{});
});
setInterval(()=>{const now=Date.now();for(const R of rooms.values()){if(R.state!=='play')continue;
  for(const p of R.players.values()){if(p.dead&&now>=p.back)spawn(R,p);if(!p.dead&&now-p.hurt>5000)p.hp=Math.min(100,p.hp+.5);if(p.reload&&now>=p.reload){p.reload=0;p.ammo[p.w]=WEAPONS[p.w].mag}}
  all(R,{t:'snap',time:(R.end-Math.max(now,R.begin))/1000,score:R.score,players:list(R).map(p=>({id:p.id,name:p.name,team:p.team,x:p.x,y:p.y,z:p.z,yaw:p.yaw,h:p.h,w:p.w,hp:p.hp,dead:p.dead,k:p.k,d:p.d,on:!!p.ws}))});
  if(now>=R.end)finish(R)}},50);
require('./store')().then(s=>{store=s;accounts=require('./accounts')(GAME,s);web.listen(PORT,()=>console.log(`Arena Strike em http://localhost:${PORT} (contas em ${s.name})`))})
  .catch(e=>{console.error('Não foi possível abrir as contas:',e.message);process.exit(1)});
// A hospedagem avisa antes de desligar: termina de gravar o progresso
process.on('SIGTERM',()=>Promise.resolve(store?.flush()).then(()=>process.exit(0)));
