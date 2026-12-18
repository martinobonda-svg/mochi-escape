import {randomBytes, randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';

if(!process.env.PLAYER_API_ORIGIN)throw Error('Configurare PLAYER_API_ORIGIN prima della prova online.');
const origin=new URL(process.env.PLAYER_API_ORIGIN);
if(origin.protocol!=='https:'||origin.username||origin.password||origin.href!==origin.origin+'/'){
  throw Error('Indicare soltanto l’origine HTTPS del servizio account.');
}
const api=origin.hostname.endsWith('.supabase.co')?'/functions/v1/player-api':'/player-api';
async function call(method,path,body,token,status=200){
  const res=await fetch(new URL(api+path,origin),{
    method,redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:body?JSON.stringify(body):undefined
  });
  assert.equal(res.status,status,method+' '+path+' HTTP '+res.status);
  return res.json();
}
const health=await call('GET','/health');
assert.equal(health.service,'mochi-morphies-accounts');
assert.equal(health.version,1);
const users=[];
try{
  for(let i=0;i<2;i++){
    const credentials={name:'qa_'+randomBytes(6).toString('hex'),password:randomBytes(24).toString('hex')};
    const {token}=await call('POST','/register',credentials,null,201);
    users.push({...credentials,token});
  }
  const [sender,recipient]=users;
  const inventory=await call('GET','/store/mochi',null,sender.token);
  assert.deepEqual(inventory.skins,[]);
  assert.match(inventory.accountId,/^[a-f0-9]{64}$/);
  assert.equal(typeof inventory.playOffersEnabled,'boolean');
  if(process.env.REQUIRE_PLAY_OFFERS==='true' && !inventory.playOffersEnabled)throw Error('Candidata commerciale: le offerte Google Play sono disattivate.');
  console.log(inventory.playOffersEnabled?'Bazar online con offerte Play abilitate.':'Bazar online con sola valuta di gioco.');
  const progress={journey45:true,complete:2,gems:3,levelStars:{0:1,1:2},owned:['classic'],look:'classic',hat:'none',neck:'none'};
  await call('PUT','/progress/mochi',{version:0,progress},sender.token);
  const second=await call('POST','/login',{name:sender.name,password:sender.password});
  assert.deepEqual(await call('GET','/progress/mochi',null,second.token),{version:1,progress});
  const improved={...progress,gems:5,levelStars:{0:3,1:2}};
  await call('PUT','/progress/mochi',{version:1,progress:improved},second.token);
  await call('PUT','/progress/mochi',{version:1,progress},sender.token,409);
  assert.deepEqual(await call('GET','/progress/mochi',null,sender.token),{version:2,progress:improved});
  assert.equal((await call('GET','/progress/mochi',null,recipient.token)).version,0);
  await call('POST','/friends/mochi/invite',{name:recipient.name},sender.token,201);
  await call('POST','/friends/mochi/accept',{name:sender.name},recipient.token);
  await call('POST','/lives/mochi/spend',{requestId:randomUUID()},recipient.token);
  const gift={name:recipient.name,requestId:randomUUID()};
  await call('POST','/lives/mochi/give',gift,sender.token);
  await call('POST','/lives/mochi/give',gift,sender.token);
  assert.equal((await call('GET','/lives/mochi',null,sender.token)).lives,4);
  const energy=await call('GET','/lives/mochi',null,recipient.token);
  assert.equal(energy.lives,5);
  assert.equal(energy.lastGiftFrom,sender.name);
  const previousSession=sender.token;
  const {code}=await call('POST','/account/code',{password:sender.password},previousSession);
  const replacement=randomBytes(24).toString('hex');
  await call('POST','/recover',{name:sender.name,code,password:replacement});
  sender.password=replacement;
  sender.token=(await call('POST','/login',{name:sender.name,password:replacement})).token;
  await call('GET','/progress/mochi',null,previousSession,401);
  await call('GET','/progress/mochi',null,second.token,401);
  await call('POST','/recover',{name:sender.name,code,password:replacement},null,403);
  assert.deepEqual(await call('GET','/progress/mochi',null,sender.token),{version:2,progress:improved});
  assert.equal((await call('GET','/store/mochi',null,sender.token)).accountId,inventory.accountId);
  console.log('Recupero monouso, chiusura delle sessioni precedenti e conservazione di viaggio e identità Play verificati.');
  console.log('Mochi: secondo accesso, copia online, invito e dono verificati.');
}finally{
  const cleanup=await Promise.allSettled(users.map(u=>call('POST','/account/delete',{password:u.password},u.token)));
  for(const [index,result] of cleanup.entries()){
    if(result.status==='rejected')throw Error('Verificare la rimozione dell’account di prova '+users[index].name,{cause:result.reason});
  }
}
// Check the public deletion route through the same HTTPS ingress as the APK.
const deletionPage=new URL(api+'/elimina-account',origin);
const page=await fetch(deletionPage,{redirect:'error',signal:AbortSignal.timeout(15000)});
assert.equal(page.status,200,'Pagina pubblica di eliminazione account');
if(origin.hostname.endsWith('.supabase.co') && process.env.REQUIRE_PLAY_OFFERS!=='true'){
  assert.match(page.headers.get('content-type')||'',/^text\/plain\b/i);
  assert.match(await page.text(),/Mochi Escape[\s\S]+Elimina account[\s\S]+Elimina definitivamente/);
  console.log('Beta: istruzioni pubbliche e cancellazione in app verificate.');
}else{
assert.match(page.headers.get('content-type')||'',/^text\/html\b/i);
const html=await page.text();
assert.match(html,/<form\b/i);
assert.match(html,/Mochi Escape/);
const script=html.match(/<script\b[^>]*\bsrc=["']([^"']+)["']/i);
assert.ok(script,'Script del modulo di eliminazione mancante');
const scriptUrl=new URL(script[1],deletionPage);
assert.equal(scriptUrl.origin,origin.origin);
const formScript=await fetch(scriptUrl,{redirect:'error',signal:AbortSignal.timeout(15000)});
assert.equal(formScript.status,200,'Script della pagina di eliminazione');
assert.match(formScript.headers.get('content-type')||'',/^(?:text|application)\/javascript\b/i);
console.log('Pagina e modulo di eliminazione raggiungibili senza accesso.');
}
