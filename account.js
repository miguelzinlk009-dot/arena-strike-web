// Conta do jogador: com login, o servidor é o dono do progresso; sem login, fica só neste aparelho
(()=>{
const sec=$('sec-account'),served=location.protocol.startsWith('http');
sec.innerHTML=`<h2>Minha conta</h2><form id="auth"><input id="user" maxlength="14" placeholder="Nome de jogador" autocomplete="username"><input id="pass" type="password" maxlength="100" placeholder="Senha (mín. 6)" autocomplete="current-password"><br><button id="login">Entrar</button><button id="register" type="button" class="alt">Criar conta</button></form><div id="logged" hidden><p id="who"></p><button id="logout" class="alt">Sair da conta</button></div><pre id="anote"></pre>`;
const note=t=>$('anote').textContent=t;
const getT=()=>{try{return localStorage.arenaToken||''}catch(e){return ''}},putT=v=>{try{localStorage.arenaToken=v}catch(e){}};
const guest={...save,owned:[...save.owned]};
const account=window.account={token:'',name:''};
async function api(path,body){
  const r=await fetch(path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(account.token&&{Authorization:'Bearer '+account.token})},body:body&&JSON.stringify(body)});
  const data=await r.json().catch(()=>({error:'Resposta inválida do servidor.'}));
  if(!r.ok)throw Object.assign(new Error(data.error),{status:r.status});return data;
}
function redraw(){
  if(!save.owned.includes(gun))gun=0;
  $('auth').hidden=!!account.token;$('logged').hidden=!account.token;$('who').textContent=`Conectado como ${account.name}. Progresso salvo na conta.`;
  document.querySelectorAll('.nick').forEach(n=>{n.disabled=!!account.token;if(account.token)n.value=account.name});
  $('nav-account').textContent=account.token?`Conta: ${account.name}`:'Entrar / criar conta';
  window.skin();shop();window.openTab(window.currentTab());
}
account.apply=data=>{account.name=data.name;Object.assign(save,data.save);redraw()};
function signOut(msg){account.token='';account.name='';putT('');Object.assign(save,guest,{owned:[...guest.owned]});redraw();if(msg)note(msg)}
const failed=e=>{if(e.status===401&&account.token)signOut(e.message);else note(e.status?e.message:'Sem conexão com o servidor.')};
async function enter(path){
  if(!served)return note('Contas funcionam quando o jogo é aberto pelo servidor (veja PUBLICAR.md).');
  note('Aguarde...');
  try{window.leaveRoom();const data=await api(path,{name:$('user').value,password:$('pass').value});account.token=data.token;putT(data.token);$('pass').value='';note('');account.apply(data)}catch(e){failed(e)}
}
$('auth').onsubmit=e=>{e.preventDefault();enter('/api/login')};$('register').onclick=()=>enter('/api/register');
$('logout').onclick=()=>{window.leaveRoom();api('/api/logout',{}).catch(()=>{});signOut('Você saiu da conta.')};

// Progresso local só é gravado para convidado
const store0=store;
store=()=>{if(!account.token)return store0();api('/api/prefs',{op:save.op}).catch(failed)};
// Loja: compra confirmada pelo servidor
const shop0=shop;
shop=()=>{
  shop0();if(!account.token){return}
  [...$('guns').children].forEach((b,i)=>{const buy=b.onclick;b.onclick=async()=>{
    if(save.owned.includes(i))return buy();
    try{account.apply(await api('/api/buy',{weapon:i}));gun=i;shop();tone(660,.08)}catch(e){tone(120,.2);failed(e)}
  }});
};
// Solo: pede o bilhete ao começar e envia o resultado ao terminar
let ticket=null;
const play=$('play').onclick;
$('play').onclick=()=>{
  if(state!=='pause')ticket=account.token&&$('mode').value!=='train'?api('/api/match/start',{diff:+$('diff').value}).catch(e=>(failed(e),null)):null;
  play();
};
const finish0=finish;
finish=()=>{
  finish0();const t=ticket,result=window.lastMatch;ticket=null;
  if(!account.token)return;
  const text=$('info').textContent.split('\n')[0];
  Promise.resolve(t).then(async t=>{
    if(!t)throw Object.assign(new Error('Esta partida não foi salva na conta (sem conexão no início).'),{status:400});
    const data=await api('/api/match/end',{ticket:t.ticket,...result});account.apply(data);menu(text+'\nSalvo na sua conta.','Jogar novamente');
  }).catch(e=>{failed(e);$('info').textContent+='\nNão foi possível salvar: '+(e.status?e.message:'sem conexão.')});
};
if(served&&getT()){account.token=getT();api('/api/me').then(account.apply).catch(failed)}
redraw();window.openTab(new URLSearchParams(location.search).get('sala')?'multi':'');
})();
