import {writeFile} from 'node:fs/promises';

const origin=process.env.PLAYER_API_ORIGIN ?? '';
if(origin){
  if(!/^https:\/\/[a-zA-Z0-9.-]+(:[0-9]+)?$/.test(origin)||origin.trim()!==origin)
    throw Error('PLAYER_API_ORIGIN deve contenere soltanto una origine HTTPS, senza percorso.');
  const prefix=new URL(origin).hostname.endsWith('.supabase.co')?'/functions/v1':'';
  const url=new URL(prefix+'/player-api/health',origin);
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Servizio account non raggiungibile: HTTP '+response.status);
  const health=await response.json();
  if(health?.service!=='mochi-morphies-accounts'||health.version!==1)
    throw Error('Il server configurato non presenta il servizio account previsto.');
}
await writeFile(process.argv[2],origin,'utf8');
console.log(origin?'Servizio account verificato.':'Beta con progressi locali.');
