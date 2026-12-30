// Contas e progresso: senha com scrypt, sessão por token (gravação em store.js)
const crypto=require('crypto'),{promisify}=require('util');
const scrypt=promisify(crypto.scrypt),hash=t=>crypto.createHash('sha256').update(t).digest('hex');
const fail=(msg,status=400)=>{throw Object.assign(new Error(msg),{status})};

module.exports=({WEAPONS,reward},store)=>{
  const users=new Map(Object.entries(store.data));
  const sessions=new Map(),tickets=new Map();
  for(const [key,u] of users)for(const t of u.tokens)sessions.set(t,key);
  const write=()=>store.save(Object.fromEntries(users));
  const view=u=>({name:u.name,save:u.save});
  const open=(key,u)=>{const token=crypto.randomBytes(24).toString('hex'),h=hash(token);u.tokens.push(h);sessions.set(h,key);
    while(u.tokens.length>5)sessions.delete(u.tokens.shift());write();return {token,...view(u)}};
  const byToken=t=>typeof t==='string'?users.get(sessions.get(hash(t))):undefined;
  function apply(u,{kills,deaths,win},diff){
    const s=u.save,r=reward(kills,deaths,win,diff);
    s.xp+=r.xp;s.coins+=r.coins;s.points+=r.points;s.best=Math.max(s.best,r.points);s.kills+=kills;s.deaths+=deaths;s.games++;s[win?'wins':'losses']++;write();return r;
  }
  return {
    byToken,apply,view,
    async register({name,password}){
      name=String(name||'').trim();const key=name.toLowerCase();
      if(!/^[\p{L}\p{N}_ ]{3,14}$/u.test(name))fail('O nome precisa ter de 3 a 14 letras ou números.');
      if(typeof password!=='string'||password.length<6||password.length>100)fail('A senha precisa ter pelo menos 6 caracteres.');
      if(users.has(key))fail('Esse nome já está em uso.',409);
      const salt=crypto.randomBytes(16).toString('hex'),pass=(await scrypt(password,salt,32)).toString('hex');
      if(users.has(key))fail('Esse nome já está em uso.',409);
      const u={name,salt,pass,tokens:[],save:{xp:0,coins:0,kills:0,deaths:0,games:0,wins:0,losses:0,points:0,best:0,op:0,owned:[0,1,2]}};
      users.set(key,u);return open(key,u);
    },
    async login({name,password}){
      const key=String(name||'').trim().toLowerCase(),u=users.get(key);
      if(!u||typeof password!=='string'||!crypto.timingSafeEqual(await scrypt(password,u.salt,32),Buffer.from(u.pass,'hex')))fail('Nome ou senha incorretos.',401);
      return open(key,u);
    },
    logout(token){const u=byToken(token);if(u){const h=hash(token);u.tokens=u.tokens.filter(t=>t!==h);sessions.delete(h);write()}return {}},
    buy(u,{weapon}){
      const w=Number.isInteger(weapon)&&WEAPONS[weapon];if(!w)fail('Arma inválida.');
      if(!u.save.owned.includes(weapon)){if(u.save.coins<w.price)fail('Moedas insuficientes.');u.save.coins-=w.price;u.save.owned.push(weapon);write()}
      return view(u);
    },
    prefs(u,{op}){if([0,1,2].includes(op)){u.save.op=op;write()}return view(u)},
    // Partida solo roda no aparelho: o servidor entrega um bilhete de uso único e recusa resultados impossíveis
    matchStart(u,{diff}){const id=crypto.randomBytes(12).toString('hex');tickets.set(u,{id,at:Date.now(),diff:[0,1,2].includes(diff)?diff:1});return {ticket:id}},
    matchEnd(u,{ticket,kills,deaths,win}){
      const t=tickets.get(u);if(!t||t.id!==ticket)fail('Partida não reconhecida.');tickets.delete(u);
      const secs=(Date.now()-t.at)/1000,int=n=>Number.isInteger(n)&&n>=0;
      if(!int(kills)||!int(deaths)||kills>30||deaths>200||secs<Math.max(+process.env.MIN_MATCH||20,kills*1.5))fail('Resultado de partida recusado.');
      apply(u,{kills,deaths,win:!!win},t.diff);return view(u);
    }
  };
};
