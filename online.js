// Online: salas públicas e privadas, equipes, convite, jogadores remotos e mensagens rápidas
(()=>{
const {rig,animate}=window.CHARS,multi=$('sec-multi'),friends=$('sec-friends');
const served=location.protocol.startsWith('http'),q=new URLSearchParams(location.search);
const MAPNAMES=[...$('map').options].map(o=>o.text),TEAM=['Azul','Vermelho'],TEAMC=[0x2979ff,0xd9333f];
const el=(tag,p,text='',id='')=>{const e=document.createElement(tag);e.textContent=text;if(id)e.id=id;p&&p.append(e);return e};
multi.innerHTML=`<h2>Jogar online</h2><div class="off"><input class="nick" maxlength="14" placeholder="Seu nome"><br><input id="code" maxlength="5" placeholder="Código da sala" autocomplete="off"><button id="jn">Entrar na sala</button><h2>Salas públicas</h2><div id="rooms">Carregando...</div><button id="ref" class="alt">Atualizar lista</button></div>`;
friends.innerHTML=`<h2>Criar sala com amigos</h2><div class="off"><input class="nick" maxlength="14" placeholder="Seu nome"><br>
<select id="vis" aria-label="Tipo de sala"><option value="0">Sala privada (só com código)</option><option value="1">Sala pública</option></select>
<select id="rmode" aria-label="Modo"><option value="ffa">Todos contra todos</option><option value="tdm">Equipes</option></select>
<select id="rmap" aria-label="Mapa">${MAPNAMES.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select>
<select id="max" aria-label="Vagas">${[2,4,6,8].map(n=>`<option value="${n}"${n===8?' selected':''}>Até ${n} jogadores</option>`).join('')}</select><br><button id="mk">Criar sala</button></div>`;
const inr=el('div',0,'','inr');inr.hidden=true;
inr.innerHTML=`<h2 id="rc"></h2><a id="wa" class="btn" target="_blank" rel="noopener">Convidar pelo WhatsApp</a><button id="copy" class="alt">Copiar link</button><div id="pl"></div><div id="teams" hidden><button data-t="0">Equipe Azul</button><button data-t="1">Equipe Vermelha</button></div><button id="go">Iniciar partida</button><button id="lv" class="alt">Sair da sala</button>`;
const net=el('pre',0,'','net');multi.append(inr,net);
const nicks=[...document.querySelectorAll('.nick')];
const get=k=>{try{return localStorage[k]||''}catch(e){return ''}},put=(k,v)=>{try{localStorage[k]=v}catch(e){}};
nicks.forEach(n=>{n.value=get('nick');n.oninput=()=>nicks.forEach(o=>o!==n&&(o.value=n.value))});
$('code').value=(q.get('sala')||'').toUpperCase().slice(0,5);
const note=t=>net.textContent=t;
let ws,id,token,code='',host,tries=0,online=false,team=0,roomMode='ffa',invite='',result='';
const prev=new Map();let sendT=0,wasReload=0,bots=[];
const send=m=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));

/* ---- Conexão ---- */
function connect(first){
  if(!served)return note('Abra o jogo pelo endereço do servidor para jogar online (veja PUBLICAR.md).');
  try{ws=new WebSocket(location.origin.replace(/^http/,'ws'))}catch(e){return note('Não foi possível conectar.')}
  const sock=ws;note('Conectando...');
  sock.onopen=()=>{note('');send(first)};
  sock.onmessage=e=>sock===ws&&on(JSON.parse(e.data));
  sock.onclose=()=>{if(sock!==ws)return;if(token&&tries++<8){note('Reconectando...');setTimeout(()=>token&&connect({t:'rejoin',code,token}),2000)}else{ws=null;reset();note('Sem conexão com o servidor.')}};
}
function enter(t,room){
  if(ws)return;
  put('nick',nicks[0].value);tries=0;
  connect({t,name:nicks[0].value,auth:window.account?.token,code:room||$('code').value,max:+$('max').value,map:+$('rmap').value,mode:$('rmode').value,public:$('vis').value==='1'});
}
$('mk').onclick=()=>enter('create');$('jn').onclick=()=>enter('join');$('go').onclick=()=>send({t:'start'});
document.querySelectorAll('#teams button').forEach(b=>b.onclick=()=>send({t:'team',team:+b.dataset.t}));
$('copy').onclick=()=>navigator.clipboard?.writeText(invite).then(()=>note('Convite copiado.'),()=>note(invite))??note(invite);
async function refresh(){
  const box=$('rooms');if(!served)return box.textContent='Disponível quando o jogo é aberto pelo servidor.';
  try{
    const {rooms}=await (await fetch('/api/rooms')).json();box.textContent=rooms.length?'':'Nenhuma sala pública agora. Crie a primeira!';
    for(const r of rooms){const row=el('div',box);row.className='row';
      el('span',row,`${r.host} · ${r.mode==='tdm'?'Equipes':'Todos x todos'} · ${MAPNAMES[r.map]} · ${r.n}/${r.max}${r.state==='play'?' · em jogo':''}`);
      el('button',row,'Entrar').onclick=()=>enter('join',r.code)}
  }catch(e){box.textContent='Não foi possível carregar as salas.'}
}
$('ref').onclick=refresh;
$('nav-multi').addEventListener('click',refresh);
// A sala aparece na aba aberta (online ou criar sala)
function place(){const tab=window.currentTab(),host=tab==='friends'?friends:multi;host.append(inr,net);
  document.querySelectorAll('.off').forEach(o=>o.hidden=!!code)}
['nav-multi','nav-friends'].forEach(i=>$(i).addEventListener('click',place));

/* ---- Jogadores remotos ---- */
const board=el('pre',$('hud'),'','board');board.style.cssText='position:absolute;top:64px;left:10px;margin:0;font-size:12px;text-shadow:0 1px 3px #000';
function peer(d){
  const color=roomMode==='tdm'?TEAMC[d.team]:[0xe5484d,0x8e4ec6,0xf5a524,0x30a46c,0x0ea5e9,0xd6409f,0xffd60a,0x9ba1a6][prev.size%8];
  const a={name:d.name,team:d.team,color,pos:V(d.x,d.y,d.z),to:V(d.x,d.y,d.z),h:1.8,ground:true,cool:0,see:0,w:WEAPONS[d.w],mesh:new THREE.Group()};
  scene.add(a.mesh);rig(a);a.tag=el('div',$('hud'),d.name);a.tag.style.cssText='position:absolute;left:0;top:0;font-size:12px;white-space:nowrap;text-shadow:0 1px 3px #000';
  if(roomMode==='tdm')a.tag.style.color=d.team===team?'#6bb6ff':'#ff8a80';
  prev.set(d.id,a);return a;
}
const drop=k=>{const a=prev.get(k);scene.remove(a.mesh);a.tag.remove();prev.delete(k)};
function offlineBots(show){
  if(!show&&!bots.length){bots=actors.splice(1);bots.forEach(b=>{b.mesh.visible=false;b.ui.style.display='none'})}
  else if(show&&bots.length){actors.push(...bots.splice(0));actors.forEach(a=>a.mesh&&(a.mesh.visible=true))}
}

/* ---- Mensagens rápidas: botão na tela ou tecla T e depois 1-8 ---- */
const chat=el('div',$('hud'));chat.style.cssText='position:absolute;right:10px;top:8px;text-align:right;pointer-events:auto';chat.hidden=true;
const open=el('button',chat,mobile?'Chat':'Chat (T)'),menuq=el('div',chat),log=el('pre',$('hud'),'','chatlog');
open.style.cssText='font-size:13px;padding:8px 12px;margin:0;background:#000a;color:#fff';
menuq.hidden=true;menuq.style.cssText='display:flex;flex-direction:column;align-items:flex-end';
log.style.cssText='position:absolute;left:10px;bottom:45%;margin:0;font:inherit;font-size:14px;text-shadow:0 1px 3px #000';
const showMenu=v=>{menuq.hidden=!v;menuq.style.display=v?'flex':'none'};showMenu(false);
const say=i=>{send({t:'chat',i});showMenu(false)};
QUICK.forEach((t,i)=>{const b=el('button',menuq,`${i+1}. ${t}`);b.style.cssText='font-size:13px;padding:6px 10px;margin:2px 0 0;background:#000c;color:#fff';b.onpointerdown=e=>{e.preventDefault();say(i)}});
open.onpointerdown=e=>{e.preventDefault();showMenu(menuq.hidden)};
addEventListener('keydown',e=>{
  if(!online||state!=='play')return;
  if(e.code==='KeyT'){showMenu(menuq.hidden);e.stopImmediatePropagation()}
  else if(!menuq.hidden&&/^Digit[1-8]$/.test(e.code)){say(+e.code[5]-1);e.stopImmediatePropagation()}
},true);
let lines=[];const drawLog=()=>log.textContent=lines.join('\n');

/* ---- Sala ---- */
function reset(){
  token='';code='';inr.hidden=true;[...prev.keys()].forEach(drop);offlineBots(true);board.textContent='';lines=[];drawLog();chat.hidden=true;place();
  if(online){online=false;mode='ffa';state='menu';$('hud').hidden=true;menu('Você saiu da sala.','Jogar')}
}
function quit(){send({t:'leave'});const s=ws;ws=null;s&&s.close();reset();refresh()}
$('lv').onclick=quit;window.leaveRoom=()=>code&&quit();
const play0=$('play').onclick,quit0=$('quit').onclick;
$('play').onclick=()=>{if(ws&&state!=='pause')quit();if(state!=='pause')window.endTab='';play0()};
$('quit').onclick=()=>{if(code)quit();else quit0()};
function room(m){
  host=m.host===id;roomMode=m.mode;inr.hidden=false;place();
  $('rc').textContent=`Sala ${m.public?'pública':'privada'} · código ${m.code}`;
  invite=`Bora jogar Arena Strike! Entre na minha sala ${m.code}: ${location.origin}${location.pathname}?sala=${m.code}`;
  $('wa').href='https://wa.me/?text='+encodeURIComponent(invite);
  const box=$('pl');box.textContent=`Jogadores conectados (${m.players.filter(p=>p.on).length}/${m.max}):`;
  for(const p of m.players){const row=el('div',box);row.className='row';
    el('span',row,p.name+(p.id===id?' (você)':'')+(p.id===m.host?' · anfitrião':'')+(p.on?'':' · reconectando'));
    if(m.mode==='tdm')el('span',row,TEAM[p.team]).style.color=p.team?'#ff8a80':'#6bb6ff';
    if(p.id===id)team=p.team}
  $('teams').hidden=m.mode!=='tdm'||m.state==='play';
  $('go').hidden=!host||m.state==='play';$('go').textContent=m.state==='end'?'Jogar de novo':'Iniciar partida';
  [...prev.keys()].forEach(k=>m.players.some(p=>p.id===k)||drop(k));
}
function on(m){
  if(m.t==='joined'){id=m.id;token=m.token;code=m.code;tries=0;note('')}
  else if(m.t==='error'){const msg=m.msg;if(m.fatal||!code){const s=ws;ws=null;s.close();reset()}note(msg)}
  else if(m.t==='room')room(m);
  else if(m.t==='chat'){lines=[...lines,`${m.name}: ${QUICK[m.i]}`].slice(-4);drawLog();tone(700,.08);setTimeout(()=>{lines.shift();drawLog()},6000)}
  else if(m.t==='progress')window.account?.apply(m);
  else if(m.t==='start'){
    if(online&&state!=='end'&&state!=='menu')return;
    // Remonta os remotos a cada partida (a equipe pode ter mudado)
    [...prev.keys()].forEach(drop);online=true;roomMode=m.mode;team=m.team;offlineBots(false);chat.hidden=false;
    window.endTab='multi';const solo=[$('mode').value,$('map').value];$('mode').value=m.mode;$('map').value=m.map;state='menu';play0();me.team=m.team;[$('mode').value,$('map').value]=solo;
    barrels.forEach(b=>{b.t=1e9;b.m.visible=false});
  }
  else if(!online)return;
  else if(m.t==='spawn'){me.pos.set(m.x,0,m.z);me.dead=false;me.hp=100;me.vy=0;yaw=Math.atan2(m.x,m.z);pitch=0;ammo=WEAPONS.map(w=>w.mag);reloadT=0}
  else if(m.t==='fix')me.pos.set(m.x,m.y,m.z);
  else if(m.t==='snap'){
    time=Math.max(1,m.time);if(roomMode==='tdm')score=m.score;
    for(const d of m.players){
      if(d.id===id){if(d.dead&&!me.dead){me.dead=true;me.timer=3;$('dmg').style.opacity=.8}if(d.dead)me.timer=Math.max(.5,me.timer);else{if(d.hp<me.hp-3)$('dmg').style.opacity=.7;me.hp=d.hp}me.k=d.k;me.d=d.d;continue}
      const a=prev.get(d.id)||peer(d);a.to.set(d.x,d.y,d.z);if(a.to.distanceTo(a.pos)>5)a.pos.copy(a.to);
      a.yaw=d.yaw;a.h=d.h;a.w=WEAPONS[d.w];a.hp=d.hp;a.dead=d.dead;a.on=d.on;a.mesh.visible=d.on;
    }
    board.textContent=[...m.players].sort((a,b)=>b.k-a.k).map(p=>`${p.name} ${p.k}/${p.d}`).join('\n');
  }
  else if(m.t==='fx'&&m.id!==id){
    const a=prev.get(m.id);if(!a)return;a.cool=a.w.rate;const from=V(a.pos.x,a.pos.y+a.h-.4,a.pos.z);
    for(const e of m.ends){const end=V(...e);tracer(from,end);burst(end,sparkM)}sound(a.w.freq,.5/(1+a.pos.distanceTo(me.pos)/6));
  }
  else if(m.t==='hit'){const a=prev.get(m.id);if(a){burst(V(a.pos.x,a.pos.y+1.2,a.pos.z),bloodM);sound(600,.15,.05)}}
  else if(m.t==='kill')feed.push({s:`${m.by} eliminou ${m.who}`,t:5});
  else if(m.t==='end'){result=m.result;state='end';showMenu(false);$('hud').hidden=true;if(document.exitPointerLock)document.exitPointerLock();
    menu('','Jogar');window.openTab('multi');place();note(result+'\n'+m.board.join('\n'))}
}
const shoot0=shoot;
shoot=(a,o,dir,w,spread,from)=>{if(online&&a===me){sendState();send({t:'shot',dir:[dir.x,dir.y,dir.z],aim:!!keys.aim})}shoot0(a,o,dir,w,spread,from)};
function sendState(){send({t:'state',x:me.pos.x,y:me.pos.y,z:me.pos.z,yaw,pitch,h:me.h,w:gun})}
const hook0=window.hook;
window.hook=dt=>{
  hook0(dt);if(!online)return;
  if((sendT-=dt)<=0){sendT=.05;sendState()}
  if(reloadT>wasReload){sendState();send({t:'reload'})}wasReload=reloadT;
  for(const a of prev.values()){
    a.pos.lerp(a.to,Math.min(1,dt*15));a.cool-=dt;a.mesh.rotation.y=a.yaw||0;animate(a,dt);
    const v=V(a.pos.x,a.pos.y+a.h+.3,a.pos.z).project(cam),vis=a.on&&!a.dead&&v.z<1&&canSee(me,a);a.tag.style.display=vis?'block':'none';
    if(vis){a.tag.textContent=`${a.name} ${Math.ceil(a.hp)}`;a.tag.style.transform=`translate(${(v.x+1)*innerWidth/2}px,${(1-v.y)*innerHeight/2}px) translateX(-50%)`}
  }
};
// Link de convite: abre direto na tela de entrar
if(q.get('sala')){window.openTab('multi');place();refresh();note('Você foi convidado. Digite seu nome e toque em "Entrar na sala".')}
})();
