// Onde as contas ficam: banco Redis da Upstash (se configurado) ou arquivo em DATA_DIR
const fs=require('fs'),path=require('path');
module.exports=async()=>{
  const url=process.env.UPSTASH_REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN,key='arena:accounts';
  if(url&&token){
    const run=async cmd=>{const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify(cmd),signal:AbortSignal.timeout(10000)}),d=await r.json();
      if(!r.ok||d.error)throw new Error('Banco de dados: '+(d.error||r.status));return d.result};
    // Falha na leitura derruba o servidor: melhor parar do que gravar por cima das contas
    const first=await run(['GET',key]);let pending=null,busy=null;
    const drain=async()=>{while(pending!==null){const value=pending;pending=null;
      try{await run(['SET',key,value])}catch(e){console.error(e.message);if(pending===null)pending=value;await new Promise(r=>setTimeout(r,3000))}}busy=null};
    return {name:'Upstash',data:first?JSON.parse(first):{},save(data){pending=JSON.stringify(data);busy=busy||drain()},flush:()=>busy||Promise.resolve()};
  }
  const dir=process.env.DATA_DIR||path.join(__dirname,'dados'),file=path.join(dir,'accounts.json');fs.mkdirSync(dir,{recursive:true});
  return {name:'arquivo '+file,data:fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{},
    save(data){fs.writeFileSync(file+'.tmp',JSON.stringify(data));fs.renameSync(file+'.tmp',file)},flush:()=>Promise.resolve()};
};
