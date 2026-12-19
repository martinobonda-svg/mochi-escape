'use strict';
const $=id=>document.getElementById(id);
function newJourneyId(){
  if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
if (window.MochiJourney && !window.MochiPlayers) {
  // An offline Android build can resume WebView storage from an online build.
  sessionStorage.removeItem('mochi-player-session');
} else if (typeof window.MochiPlayers?.sessionHandle === 'function') {
  const restored = window.MochiPlayers.sessionHandle();
  if (restored) sessionStorage.setItem('mochi-player-session', restored);
  else if (sessionStorage.getItem('mochi-player-session')?.startsWith('device.')) sessionStorage.removeItem('mochi-player-session');
}
const playerCalls=new Map();
let playerRequestId=0;
window.playerReply=(id,status,body)=>{
  const finish=playerCalls.get(id);
  if(finish){playerCalls.delete(id);finish({ok:status>=200&&status<300,status,json:async()=>JSON.parse(body)})}
};
function playerFetch(path,options={}){
  if(!window.MochiPlayers)return fetch('/player-api'+path,options);
  const id=++playerRequestId;
  return new Promise((resolve,reject)=>{
    playerCalls.set(id,resolve);
    try{window.MochiPlayers.request(id,path,options.method||'GET',(options.headers?.Authorization||'').replace(/^Bearer /,''),options.body||'')}
    catch(error){playerCalls.delete(id);reject(error)}
  });
}
function paintTile(el,n){
 const palettes=[['#4e93bb','#dcb451','#9480b4','#d58da0','#86aa64'],['#74a6c3','#a4bccc','#90a4c3','#a4b4ce','#79abb7'],['#8678b8','#aa87b9','#776bab','#948ac2','#ad8cae']];
 el.style.setProperty('--pigment',n>=6?['#737381','#9bd1e6','#b7dceb','#987754','#9f84c8'][n-6]:palettes[level().biome][n-1]);el.dataset.mark=n;
}
const cells=[],buttons=[],sprites=new Map();
const hero=document.createElement('img');hero.id='pip';hero.alt='Lea';
for(let angle=0;angle<5;angle++)for(let pose=0;pose<4;pose++){
  const img=new Image();img.src='assets/walk'+angle+pose+'.webp';sprites.set(angle*4+pose,img);
}
let board,chosen,moves,spent,phase,position,drag,sequence=0;
const friends={
  mochi:{name:'Timo',ability:'Un passo in più',description:'Aggiunge una mossa al tentativo.',at:2},
  luma:{name:'Oria',ability:'Seconda luce',description:'Rende disponibili i pezzi già usati.',at:4},
  neve:{name:'Nives',ability:'Passi leggeri',description:'Riporta il tavoliere a prima dell’ultima mossa.',at:7},
  bruma:{name:'Brugo',ability:'Soffio di drago',description:'Spezza un blocco a tua scelta, anche di pietra.',at:13},
  lumi:{name:'Lumi',ability:'Stella cucita',description:'Regala una mossa e, se trova un passaggio, ti mostra dove posare un pezzo.',at:20},
  talpa:{name:'Dodo',ability:'Piccola galleria',description:'Scava attraverso due blocchi affiancati, da sinistra a destra.',at:35},
  riccio:{name:'Ago',ability:'Spine di rovo',description:'Libera tutte le radici della riga che tocchi.',at:50},
  lontra:{name:'Riva',ability:'Onda gentile',description:'Ripristina tutti i pezzi e aggiunge una mossa.',at:65}
};
const legacyFriends=new Set();
for(const [id,f] of Object.entries(friends)){
  f.legacyAt=f.at;
  f.at=Radura.levels.findIndex(room=>room.friend===id)+1;
}
const isSaved=f=>f && (f.at<=complete||legacyFriends.has(f.name));
let albumPage=0;
const realSave='radura-viaggio-1';
function nativeJourneyKey(key){
  return window.MochiJourney && ([realSave,'mochi-attempt-24','mochi-guest-lives-v1','mochi-cloud-sync-v1'].includes(key)||/^mochi-losses-[a-f0-9]{64}$/.test(key));
}
function readJourneyItem(key){
  if(nativeJourneyKey(key)){
    const value=window.MochiJourney.read(key);
    if(value!=null)return value;
  }
  return localStorage.getItem(key);
}
function writeJourneyItem(key,value){
  if(nativeJourneyKey(key)){
    if(!window.MochiJourney.write(key,value))throw Error('Salvataggio non riuscito');
  }else localStorage.setItem(key,value);
}
const replayTutorial=sessionStorage.getItem('mochi-replay-tutorial')==='1';
sessionStorage.removeItem('mochi-replay-tutorial');
const previewMode=replayTutorial?'start':'real';
const saveKey=previewMode==='real'?realSave:'mochi-preview-'+previewMode;
if(previewMode!=='real'&&!readJourneyItem(saveKey)){
  let previous={};try{previous=JSON.parse(readJourneyItem(realSave)||'{}')}catch{}
  writeJourneyItem(saveKey,JSON.stringify({...previous,journey45:true,legacyFriends:[],knownBlocks:[],bookReveals:[],complete:0}));
}

function journeyList(field,legacyKey){
  try{
    const journey=JSON.parse(readJourneyItem(saveKey)||'{}');
    const suffix=previewMode==='real'?'':'-'+previewMode;
    const values=journey[field]??JSON.parse(localStorage.getItem(legacyKey+suffix)||'[]');
    return new Set(Array.isArray(values)?values:[]);
  }catch{return new Set()}
}
const learned=journeyList('knownBlocks','mochi-known-blocks');
const rescued=journeyList('bookReveals','mochi-book-reveals');
let baseAccessories={hat:'none',neck:'none'};
let complete=0,equipped=null,owned=['classic'],look='classic',hat='none',neck='none',lastMove=null,breaking=false;
const prices={classic:0,honey:4,moon:8,copper:12,silver:16,umber:20,dawn:24,aurora:28};
const coats=Wardrobe.costumes.map(([id,name])=>({id,name,price:prices[id]}));
let gems=0,hintsByRoom={},levelStars={},hintReceipt=null;
const paidHints=new Set();
function validPaidHint(key){
  return typeof key==='string'&&/^(?:0|[1-9]\d?):[1-7]:[0-7]:[0-9ab]{36}$/.test(key)
    &&Number(key.split(':',1)[0])<Radura.levels.length;
}
function amberButtons(amount){return amount+(amount===1?' bottone':' bottoni')+' d’ambra'}
function amberAmount(amount,reward=false){
  const label=document.createElement('span');
  label.className=reward?'amber-amount amber-reward':'amber-amount';
  label.textContent=(reward?'+':'')+amberButtons(amount);
  return label;
}
function starCount(){
  return Radura.starsForMoves(moves);
}
function bestStars(i){return Number(levelStars[i])||(i<complete?1:0)}
function starLabel(count){return count+(count===1?' stella':' stelle')+' su 3'}
function starBadge(count){
  const badge=document.createElement('span');badge.className='star-award';badge.style.setProperty('--fill',(100*count/3)+'%');
  badge.setAttribute('role','img');badge.setAttribute('aria-label',starLabel(count));
  for(let i=0;i<3;i++){const star=document.createElement('i');star.setAttribute('aria-hidden','true');star.dataset.lit=i<count;badge.append(star)}
  return badge;
}
let trinkets=[];
const trinketPrices={leaf:2,flower:3,lagoon:3,rose:4,knit:5,moss:5,star:3,clover:3};
let refreshTailorInventory=null;
let playWardrobe = {session:null, skins:new Set()};
function ownsItem(id){
  return id==='none'||owned.includes(id)||trinkets.includes(id)||
    (playWardrobe.session!==null && playWardrobe.session===sessionStorage.getItem('mochi-player-session') && playWardrobe.skins.has(id));
}
function updatePlayWardrobe(session, skins){
  playWardrobe={session,skins:new Set(skins.filter(id=>coats.some(coat=>coat.id===id)))};
  MochiPlayShop.refreshRestore();
  if(!ownsItem(look)){
    ({look,hat,neck}=Wardrobe.restore({...baseAccessories,look:'classic'}));
    document.body.dataset.look=look;
  }
  refreshTailorInventory?.({look,hat,neck});
}
let playRecovery=null;
let playWardrobeNeedsRefresh=false;
function refreshPlayOnEntry(){
  const session=sessionStorage.getItem('mochi-player-session');
  if(previewMode!=='real'||!session||(!playWardrobeNeedsRefresh&&playWardrobe.session===session)||playRecovery?.session===session)return;
  const job={session,manual:false,result:recoverPlayWardrobe()};
  playRecovery=job;
  job.result.then(()=>{
    if(session!==sessionStorage.getItem('mochi-player-session'))return;
    playWardrobeNeedsRefresh=false;
    if(job.manual)return;
    const room=$('home').dataset.tab;
    if(room==='shop'&&!$('panel').open)tab(room);
  }).catch(()=>{}).finally(()=>{if(playRecovery===job)playRecovery=null});
}
function refreshPlayAfterReturn(){
  playWardrobeNeedsRefresh=true;
  const room=$('home').dataset.tab;
  if($('home').hidden||previewMode!=='real'||(room!=='tailor'&&room!=='shop'))return;
  refreshPlayOnEntry();
  if(room==='shop'&&window.MochiPlay)MochiPlayShop.refresh(true);
}
window.addEventListener('online',refreshPlayAfterReturn);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPlayAfterReturn()});
async function recoverPlayWardrobe(){
  const previous=playWardrobe;
  const session=sessionStorage.getItem('mochi-player-session');
  if(!session||previewMode!=='real')throw Error('Accedi al tuo account per recuperare i costumi.');
  const response=await playerFetch('/store/mochi',{headers:{Authorization:'Bearer '+session},cache:'no-store'});
  if(!response.ok)throw Error('Recupero non riuscito. Riprova dal Bazar.');
  const result=await response.json();
  if(session!==sessionStorage.getItem('mochi-player-session'))throw Error('L’account è cambiato. Riapri il Bazar.');
  if(!Array.isArray(result.skins))throw Error('Inventario non disponibile.');
  if(playWardrobe===previous)updatePlayWardrobe(session,result.skins);
  return playWardrobe.skins.size;
}
try{const current=readJourneyItem(saveKey);let data;
if(current){data=JSON.parse(current)}else{
  const previous=JSON.parse(localStorage.getItem('mochi-staircase-v1')||'null');
  if(previous){data={complete:Math.max(Number(previous.unlocked)||0,previous.stars?.[14]>0?15:0)}}
  else {
    const old=Number(localStorage.getItem('mochi-level-v1'))||0;
    const end=localStorage.getItem('mochi-complete-v03')==='1'?30:old===19&&localStorage.getItem('mochi-complete-v02')==='1'?20:old;
    data={complete:[0,1,2,3,4,10,11,12,13,19,20,21,23,26,29].filter(i=>i<end).length};
  }
}
if(Array.isArray(data.paidHints))for(const key of data.paidHints)if(validPaidHint(key))paidHints.add(key);
hintReceipt=typeof data.hintReceipt==='string'?data.hintReceipt:null;complete=Math.max(0,Math.min(Radura.levels.length,parseInt(data.complete)||0));owned=coats.filter(c=>!c.price||data.owned?.includes(c.id)).map(c=>c.id);gems=Number.isSafeInteger(data.gems)?Math.max(0,data.gems):Math.max(0,complete-(owned.includes('honey')?2:0)-(owned.includes('moon')?4:0));if(data.hintsByRoom&&typeof data.hintsByRoom==='object'){
  for(const room of Radura.levels){const n=data.hintsByRoom[room.originalIndex];if(Number.isInteger(n)&&n>=0&&n<=3)hintsByRoom[room.originalIndex]=n}
}else if(Number.isInteger(data.freeHints)&&Radura.levels[complete]){
  hintsByRoom[Radura.levels[complete].originalIndex]=Math.max(0,Math.min(3,data.freeHints));
};levelStars=data.levelStars||{};if(coats.some(c=>c.id===data.look)&&!owned.includes(data.look))owned.push(data.look);const base=Wardrobe.restore({...data,...data.baseAccessories,look:'classic'});
baseAccessories={hat:base.hat,neck:base.neck};
trinkets=Object.keys(trinketPrices).filter(id=>data.trinkets?.includes(id)||Object.values(baseAccessories).includes(id));
({look,hat,neck}=Wardrobe.restore({...baseAccessories,look:data.look}));for(const f of Object.values(friends)){
  if((!data.journey45&&Array.isArray(data.legacyFriends)&&5+Object.values(friends).indexOf(f)*10<=complete)||data.legacyFriends?.includes(f.name)||(!Array.isArray(data.legacyFriends)&&f.legacyAt<=complete))legacyFriends.add(f.name);
}
if(isSaved(friends[data.friend]))equipped=data.friend}catch{}
function journeySnapshot(){return {journey45:true,legacyFriends:[...legacyFriends],complete,friend:equipped,gems,hintsByRoom,paidHints:[...paidHints],levelStars,owned,trinkets,look:owned.includes(look)?look:'classic',hat,neck,baseAccessories,knownBlocks:[...learned],bookReveals:[...rescued]}}
// Postgres jsonb may reorder object fields. Preserve array order and JSON types.
function journeyContent(value){
  return JSON.stringify(value,(_,item)=>item && typeof item==='object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]]))
    : item);
}
const autoJourney=(()=>{
  let timer,busy=false;
  const deviceStorage={
    getItem:readJourneyItem,setItem:writeJourneyItem,removeItem:key=>writeJourneyItem(key,'null')
  };
  function locationForSession(){
    const token=sessionStorage.getItem('mochi-player-session');
    if(!token||previewMode!=='real')return null;
    // The Android handle is device-local. Browser bearer tokens stay in session storage.
    return token.startsWith('device.')
      ? {storage:deviceStorage,key:'mochi-cloud-sync-v1',token}
      : {storage:sessionStorage,key:'mochi-auto-web',token};
  }
  function state(){
    const place=locationForSession();
    if(!place)return null;
    const record=JSON.parse(place.storage.getItem(place.key)||'null');
    return record?.session===place.token?record:null;
  }
  function statusText(record){
    if(record.expired)return 'Viaggio salvato sul telefono. Accedi di nuovo per aggiornare la copia online.';
    if(record.conflict)return 'Salvataggio automatico in pausa. Scegli quale copia conservare.';
    return record.pending?'Salvataggio automatico · aggiornamento in attesa.':'Copia online aggiornata · salvataggio automatico attivo.';
  }
  function store(record){
    const place=locationForSession();
    if(place?.token!==record.session)return;
    place.storage.setItem(place.key,JSON.stringify(record));
    const tile=document.getElementById('profileSync');
    if(tile?.dataset.syncId===record.id)describeTile(tile,record);
    const label=document.getElementById('journeySyncStatus');
    if(label?.dataset.syncId===record.id){
      label.classList.toggle('sync-warning',!!(record.conflict||record.expired));
      if(label.textContent!==statusText(record))label.textContent=statusText(record);
      if(record.expired&&document.getElementById('panel')?.open)label.refreshExpired?.();
    }
  }
  function describeTile(tile,record){
    tile.dataset.syncId=record.id;
    tile.classList.toggle('sync-warning',!!(record.conflict||record.expired));
    if(record.expired){
      tile.querySelector('strong').textContent='Accedi di nuovo';
      tile.querySelector('small').textContent='Viaggio salvato sul telefono';
      return;
    }
    tile.querySelector('strong').textContent=record.conflict?'Confronta salvataggi':'Salvataggi';
    tile.querySelector('small').textContent=record.conflict?'Due copie diverse · invio in pausa':
      record.pending?'Aggiornamento in attesa':'Salvataggio automatico attivo';
  }
  function observeCloud(id,cloud,current){
    const record=state();
    // A read may finish after a new login, a save or a restore. The writer
    // reconciles its own pending acknowledgements, including lost responses.
    if(!record||record.id!==id||record.pending||record.sending||
      !Number.isSafeInteger(cloud.version)||cloud.version<=record.version)return;
    record.conflict=journeyContent(cloud.progress)!==journeyContent(current);
    if(!record.conflict)record.version=cloud.version;
    store(record);
  }
  function schedule(delay=400){
    clearTimeout(timer);timer=setTimeout(()=>flush().catch(()=>schedule(30000)),delay);
  }
  function enable(version){
    const place=locationForSession();
    if(place)store({session:place.token,id:newJourneyId(),version,pending:null,conflict:false});
  }
  function disable(){
    const place=locationForSession();
    if(place)place.storage.removeItem(place.key);
    clearTimeout(timer);
  }
  function changed(snapshot){
    const record=state();
    if(!record||record.conflict)return;
    record.pending=snapshot;store(record);if(!record.expired)schedule();
  }
  function expire(id){
    const latest=state();
    if(latest?.id!==id)return;
    latest.expired=true;
    latest.sending=null;
    store(latest);
  }
  async function flush(){
    const record=state();
    if(busy||!record?.pending||record.conflict||record.expired)return;
    const sent=record.sending??record.pending;
    if(!record.sending){record.sending=sent;store(record)}
    busy=true;
    let delay=30000;
    try{
      const path='/progress/mochi',headers={Authorization:'Bearer '+record.session,'Content-Type':'application/json'};
      const put=await playerFetch(path,{method:'PUT',headers,body:JSON.stringify({version:record.version,progress:sent})});
      if(put.status===401)return expire(record.id);
      let version;
      if(put.ok)version=(await put.json()).version;
      else if(put.status===409){
        const get=await playerFetch(path,{headers,cache:'no-store'});
        if(get.status===401)return expire(record.id);
        if(!get.ok)return;
        const remote=await get.json();
        if(journeyContent(remote.progress)===journeyContent(sent))version=remote.version;
        else{
          const latest=state();
          if(latest?.id===record.id){
            latest.conflict=true;store(latest);
            document.getElementById('journeySyncStatus')?.refreshConflict?.(remote);
          }
          return;
        }
      }else return;
      const latest=state();
      if(latest?.id!==record.id||!Number.isSafeInteger(version))return;
      latest.version=version;latest.sending=null;
      if(journeyContent(latest.pending)===journeyContent(sent))latest.pending=null;
      store(latest);delay=400;
    }finally{
      busy=false;
      const next=state();if(next?.pending&&!next.conflict&&!next.expired)schedule(delay);
    }
  }
  window.addEventListener('online',()=>schedule(0));
  window.addEventListener('pageshow',()=>schedule(0));
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')schedule(0)});
  return {state,enable,disable,changed,statusText,describeTile,observeCloud,retry:()=>schedule(0)};
})();
function save(){
  const snapshot=journeySnapshot();
  try{writeJourneyItem(saveKey,JSON.stringify({...snapshot,hintReceipt}))}catch{return false}
  try{autoJourney.changed(snapshot)}catch{console.warn('Aggiornamento della copia online non accodato.')}
  return true;
}
let journeyFrom=null,mapRegion=Archipelago.at(Math.min(complete,Radura.levels.length-1)),travelling=false;
// Opening bounds and foot contacts, measured on the six painted staircases.
const gatePaths=[
  [[.30,.27,.41,.30],[[.47,.961],[.51,.859],[.53,.763],[.52,.692],[.51,.634],[.50,.583]]],
  [[.27,.243,.42,.29],[[.47,.931],[.49,.814],[.54,.724],[.55,.653],[.53,.598],[.50,.551]]],
  [[.23,.245,.47,.334],[[.48,.961],[.52,.860],[.50,.763],[.50,.695],[.48,.636],[.47,.589]]],
  [[.27,.237,.43,.325],[[.48,.922],[.53,.803],[.52,.722],[.50,.660],[.50,.609],[.49,.569]]],
  [[.27,.238,.48,.30],[[.52,.941],[.55,.829],[.53,.731],[.53,.651],[.51,.594],[.50,.545]]],
  [[.24,.263,.51,.31],[[.54,.944],[.54,.843],[.54,.744],[.52,.686],[.54,.631],[.53,.587]]]
];
const overlookFeet=[[.45,.837],[.48,.819],[.47,.825],[.49,.846],[.47,.841],[.46,.820]];
function gateLayout(scene,id,image,other){
  const w=scene.clientWidth,h=scene.clientHeight,iw=image.naturalWidth||910,ih=image.naturalHeight||1728;
  const scale=Math.max(w/iw,h/ih),aw=iw*scale,ah=ih*scale;
  const point=([x,y])=>[(w-aw)/2+x*aw,(h-ah)*.53+y*ah];
  const [bounds,steps]=gatePaths[id],[x,y]=point(bounds);
  const window=scene.querySelector('.painted-window');
  Object.assign(window.style,{left:x+'px',top:y+'px',width:bounds[2]*aw+'px',height:bounds[3]*ah+'px',backgroundImage:'url("islands/overlook-'+other+'.webp")'});
  const opening={left:x,top:y,width:bounds[2]*aw,height:bounds[3]*ah,bottom:y+bounds[3]*ah};
  const sill=[x+opening.width/2,opening.bottom];
  const contacts=steps.map(point).filter(p=>p[1]<h*.97&&p[1]>sill[1]+2);
  if(!contacts.length)contacts.push([sill[0],sill[1]+Math.min(36,h*.08)]);
  return {opening,marks:[...contacts,sill]};
}
function portalWalk(canvas,poses,scene,approach,arrival){
  const w=scene.clientWidth,h=scene.clientHeight,opening=approach.opening,sill=opening.bottom/h,marks=approach.marks;

  const ctx=canvas.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.scale(dpr,dpr);
  const smooth=t=>t*t*(3-2*t);
  let planted=0;
  const draw=ms=>{
    ctx.clearRect(0,0,w,h);
    const crossing=ms>=3220;
    const progress=Math.min(1,Math.max(0,(ms-470)/2750))*(marks.length-1);
    const step=Math.min(marks.length-2,Math.floor(progress)),t=progress-step;
    const contact=Math.min(marks.length-1,Math.floor(progress+.16));
    if(contact>planted&&!crossing){planted=contact;Feedback.step('ground')}
    const [x0,y0]=marks[step],[x1,y1]=marks[step+1];
    // Plant, transfer weight, lift over the riser, then settle on the next tread.
    const transfer=smooth(Math.max(0,Math.min(1,(t-.23)/.58)));
    let x=x0+(x1-x0)*transfer,y=y0+(y1-y0)*transfer;
    let lift=Math.sin(Math.PI*transfer)*Math.min(9,Math.abs(y1-y0)*.18);
    const depth=(y-marks[0][1])/Math.min(-1,marks.at(-1)[1]-marks[0][1]);
    const near=Math.min(w*.32,h*.185);
    let size=near*(1-depth*.40);
    const gait=(Math.floor(t*4)+step*4)%8;
    const settling=progress>=marks.length-1;
    let pose=ms<470?poses.turn[Math.min(4,Math.floor(ms/94))]:poses[step===0?'diagonal':'back'][settling?0:gait];
    if(crossing){
      // We are still looking forward. Lea plants her feet on the near
      // lip of the ridge and looks out over the vista from the opening.
      const settle=smooth(Math.min(1,(ms-3220)/360));
      x=arrival.x;y=arrival.y;size=near*.93;
      lift=(1-settle)*2.5;
      pose=poses.back[0];
    }
    if(!(pose.image.naturalWidth||pose.image.width))return;
    ctx.save();
    // Foot shadows belong to horizontal surfaces even while the body is in flight.
    const shadow=(sx,sy,weight)=>{if(weight<=0)return;ctx.fillStyle='rgba(46,37,29,'+(.28*weight)+')';ctx.beginPath();ctx.ellipse(sx,sy,size*.18,size*.027,0,0,Math.PI*2);ctx.fill()};
    if(crossing)shadow(x,y,1);
    else{shadow(x0,y0,(1-transfer)**2);shadow(x1,y1,transfer**2)}
    ctx.drawImage(pose.image,pose.x,pose.y,pose.side,pose.side,x-size*.51,y-size*.95-lift,size,size);ctx.restore();
    // Waves originate where Lea's shoulder meets the membrane. The stone rim
    // bounds their travel. The soft contact light conceals the reverse cut.
    const impact=(ms-2960)/770;
    if(impact>0&&impact<1){
      ctx.save();const cx=opening.left+opening.width*.5,cy=sill*h-near*.31;
      ctx.beginPath();ctx.ellipse(cx,opening.top+opening.height*.5,opening.width*.5,opening.height*.5,0,0,Math.PI*2);ctx.clip();
      const light=ctx.createRadialGradient(cx,cy,0,cx,cy,opening.height*.85);
      const peak=Math.exp(-Math.pow((ms-3220)/140,2));
      light.addColorStop(0,'rgba(255,251,226,'+peak+')');light.addColorStop(.52,'rgba(227,247,247,'+peak*.91+')');light.addColorStop(1,'rgba(221,246,250,0)');
      ctx.fillStyle=light;ctx.fillRect(opening.left,opening.top,opening.width,opening.height);
      for(const delay of [0,.20]){
        const r=impact-delay;if(r<=0)continue;
        ctx.beginPath();ctx.ellipse(cx,cy,opening.width*r*.91,opening.height*r*.72,0,0,Math.PI*2);
        ctx.strokeStyle='rgba(233,255,255,'+((1-r)*.88)+')';ctx.lineWidth=1.6;ctx.stroke();
      }
      ctx.restore();
    }
  };
  draw(0);
  return draw;
}
function waitForSceneImage(img){
  if(img.complete)return Promise.resolve();
  return new Promise(resolve=>{
    const done=()=>{clearTimeout(timer);img.removeEventListener('load',done);img.removeEventListener('error',done);resolve()};
    const timer=setTimeout(done,2000);
    img.addEventListener('load',done);img.addEventListener('error',done);
    if(img.complete)done();
  });
}
async function passagePoses(outfit,reduced){
  // The crossing keeps the camera behind Lea on arrival.
  const rows=reduced?[[2],[3],[4]]:[[2,2.25,2.5,2.75,3],Array(8).fill(3),Array(8).fill(4)];
  let sheet;
  if(!reduced&&outfit.hat==='none'&&outfit.neck==='none'){
    const img=new Image();img.src='islands/passage-'+outfit.look+'.webp';
    await waitForSceneImage(img);
    if(img.naturalWidth===2560&&img.naturalHeight===1600)sheet=img;
  }
  const individual=new Map();
  const frames=rows.map((angles,row)=>angles.map((angle,col)=>{
    if(sheet)return {image:sheet,x:col*320,y:row*320,side:320};
    // Hold each illustrated half-step during the turn to preserve the plush silhouette.
    const heading=row===0?Math.round(angle*2)/2:angle;
    const gait=0,key=heading+'-'+gait;
    if(!individual.has(key)){
      const img=new Image();img.src=Wardrobe.frame(outfit,heading,gait,384);
      individual.set(key,img);
    }
    return {image:individual.get(key),x:0,y:0,side:384};
  }));
  await Promise.all(Array.from(individual.values(),waitForSceneImage));
  const [turn,diagonal,back]=frames;
  return {turn,diagonal,back};
}
async function travelRegion(target,toLevel=false){
  const region=Archipelago.regions[target];if(travelling||!region||region.first>complete||target===mapRegion)return;
  Feedback.prepareSound();
  const from=mapRegion;
  travelling=true;const veil=document.createElement('div');veil.className='journey-passage';veil.setAttribute('role','status');
  const picture=id=>'islands/gate-scene-'+id+'.webp';
  veil.innerHTML='<div class="passage-departure"><span class="painted-window"></span><canvas class="passage-footsteps" aria-hidden="true"></canvas><span class="passage-sparks"></span></div><strong>'+region.name+'</strong>';
  const departure=veil.firstElementChild,arrival=document.createElement('div');
  departure.style.backgroundImage='url("'+picture(from)+'")';
  arrival.className='passage-arrival';arrival.dataset.region=target;
  arrival.style.backgroundImage='url("islands/overlook-'+target+'.webp")';
  veil.insertBefore(arrival,departure);
  const walker=departure.querySelector('canvas');
  departure.after(walker);
  if(target===1){
    for(let i=0;i<16;i++){
      const flake=document.createElement('i');flake.style.left=((i*43+7)%100)+'%';flake.style.top=((i*31+11)%88)+'%';
      flake.style.setProperty('--flake-size',(2+i%4)+'px');arrival.append(flake);
    }
  }
  veil.style.setProperty('--portal-light',['#ffe69c','#b6f6ff','#dfc1ff','#ffd491','#ffb391','#afffe0'][target]);
  const sparks=departure.querySelector('.passage-sparks');
  for(let i=0;i<12;i++){const spark=document.createElement('i');spark.style.setProperty('--ray',i*30+'deg');sparks.append(spark)}
  const scenes=[$('home'),$('stage')];scenes.forEach(scene=>{scene.inert=true});
  veil.style.visibility='hidden';document.body.append(veil);const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;

  let footsteps=0;
  try{
    const prepared=passagePoses({look,hat,neck},reduced);
    const vistas=[picture(from),'islands/overlook-'+target+'.webp'];
    const landscapes=vistas.map(src=>{const img=new Image();img.src=src;return img});
    await Promise.all(landscapes.map(waitForSceneImage));
    const poses=await prepared;
    const inbound=gateLayout(departure,from,landscapes[0],target);
    const vista=landscapes[1],iw=vista.naturalWidth||910,ih=vista.naturalHeight||1728;
    const w=arrival.clientWidth,h=arrival.clientHeight,scale=Math.max(w/iw,h/ih);
    const [groundX,groundY]=overlookFeet[target];
    const outbound={x:w*.5+(groundX-.5)*iw*scale,y:h*.84+(groundY-.84)*ih*scale};
    const opening=inbound.opening;
    const draw=portalWalk(walker,poses,departure,inbound,outbound);
    veil.style.setProperty('--gate-center',(opening.top+opening.height*.54)+'px');
    veil.classList.add('crossing');
    if(reduced){draw(4900);departure.hidden=true;Feedback.passage(target)}
    veil.style.visibility='visible';
    if(!reduced){
      const start=performance.now();
      let sounded=false;
      const tick=now=>{if(!sounded&&now-start>=2100){sounded=true;Feedback.passage(target)}draw(Math.max(0,now-start));if(now-start<4900)footsteps=requestAnimationFrame(tick)};
      footsteps=requestAnimationFrame(tick);
    }
    await pause(reduced?120:4900);
    mapRegion=target;Feedback.landscape(target);journeyFrom=null;arrivalFocus=target<from?region.last:region.first;
    if(toLevel){arrivalFocus=null;enter(region.first,null,true)}else home();
    const duration=reduced?60:540;
    const fade=veil.animate([{opacity:1},{opacity:0}],{duration});
    await Promise.race([fade.finished,pause(duration+150)]);
  }finally{cancelAnimationFrame(footsteps);veil.remove();scenes.forEach(scene=>{scene.inert=false});travelling=false;if(toLevel&&phase==='ready')explainNewBlocks()}
}
let arrivalFocus=null, mapBookmark=null;
let index=0,bonus=0,powerUsed=false,guestPosition=null;
const guest=document.createElement('img');guest.className='friend';guest.hidden=true;
const attemptKey='mochi-attempt-24'+(previewMode==='real'?'':'-'+previewMode);
let attemptId=null;
// Local guest balance survives app restarts. Account balances are managed by the server.
function guestEnergy(lossId=null){
  const key='mochi-guest-lives-v1', now=Date.now(), interval=30*60000;
  let state;
  try{state=JSON.parse(readJourneyItem(key))}catch{}
  if(!state||!Number.isInteger(state.lives)||state.lives<0||state.lives>5||
     (state.lives<5&&!Number.isFinite(state.nextAt)))state={lives:5,nextAt:null,lastLoss:null};
  if(state.lives<5&&now>=state.nextAt){
    const gained=1+Math.floor((now-state.nextAt)/interval);
    state.lives=Math.min(5,state.lives+gained);
    state.nextAt=state.lives===5?null:state.nextAt+gained*interval;
  }
  if(lossId&&state.lastLoss!==lossId&&state.lives>0){
    if(state.lives===5)state.nextAt=now+interval;
    state.lives--;
    state.lastLoss=lossId;
    writeJourneyItem(key,JSON.stringify(state));
  }
  return state;
}
let lifeAccount=null;
async function spendAccountLife(token,requestId){
  const response=await playerFetch('/lives/mochi/spend',{method:'POST',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({requestId})});
  if(response.status===409)return null;
  if(!response.ok)throw Error('Vite non aggiornate');
  return response.json();
}
function pendingAccountLosses(owner){
  if(!/^[a-f0-9]{64}$/.test(owner))throw Error('Profilo non disponibile');
  const stored=JSON.parse(readJourneyItem('mochi-losses-'+owner)??'[]');
  const pending=new Set(stored);
  const legacyPrefix='mochi-pending-loss/'+owner+'/';
  for(const key of Object.keys(localStorage))if(key.startsWith(legacyPrefix))pending.add(key.slice(legacyPrefix.length));
  return pending;
}
function acknowledgeAccountLoss(owner,requestId){
  const pending=pendingAccountLosses(owner);
  // Remove the old receipt before committing the new list. Replays use the same server request ID.
  localStorage.removeItem('mochi-pending-loss/'+owner+'/'+requestId);
  pending.delete(requestId);
  writeJourneyItem('mochi-losses-'+owner,JSON.stringify([...pending]));
}
function recordLoss(){
  if(previewMode!=='real'||!attemptId)return null;
  const token=sessionStorage.getItem('mochi-player-session');
  if(!token)return {energy:guestEnergy(attemptId)};
  const owner=lifeAccount,pending=pendingAccountLosses(owner);
  pending.add(attemptId);
  writeJourneyItem('mochi-losses-'+owner,JSON.stringify([...pending]));
  return {token,owner,requestId:attemptId};
}
async function showLossBalance(panel,loss=recordLoss()){
  if(!loss)return;
  if(loss.energy){const status=document.createElement('p');status.textContent='Vite rimaste: '+loss.energy.lives+' / 5';panel.append(status);return}
  const {requestId,token,owner}=loss;
  const status=document.createElement('p');
  status.setAttribute('role','status');panel.append(status);
  const dialog=panel.closest('dialog');
  const listeners=new AbortController();
  // A queued close from the previous use of this dialog can arrive after reopening.
  dialog?.addEventListener('close',()=>{
    if(!dialog.open||!status.isConnected)listeners.abort();
  },{signal:listeners.signal});
  let busy=false;
  async function record(){
    if(busy||listeners.signal.aborted||!status.isConnected||sessionStorage.getItem('mochi-player-session')!==token)return;
    busy=true;
    status.textContent='Aggiornamento delle vite…';
    try{
      const energy=await spendAccountLife(token,requestId);
      acknowledgeAccountLoss(owner,requestId);
      listeners.abort();
      if(!energy){status.textContent='Vite esaurite.';return}
      status.textContent='Vite rimaste: '+energy.lives+' / '+energy.capacity;
    }catch{
      status.textContent='Conferma della vita in attesa. ';
      const retry=document.createElement('button');retry.textContent='Riprova aggiornamento';
      retry.className='wood';retry.onclick=record;status.append(retry);
    }finally{busy=false}
  }
  window.addEventListener('online',record,{signal:listeners.signal});
  await record();
}
function discardAttempt(){try{
  if(nativeJourneyKey(attemptKey))writeJourneyItem(attemptKey,'null');
  else localStorage.removeItem(attemptKey);
}catch{}}
function rememberAttempt(){
  if(phase!=='ready')return false;
  const previous=lastMove?{...lastMove,spent:[...lastMove.spent]}:null;
  const owner=previewMode==='real'&&sessionStorage.getItem('mochi-player-session')?lifeAccount:null;
  try{writeJourneyItem(attemptKey,JSON.stringify({roomId:level().originalIndex,attemptId,owner,index,complete,board,chosen,moves,trayOrder,spent:[...spent],bonus,powerUsed,lastMove:previous}));return true}catch{return false}
}
function readAttempt(){
  try{
    const state=JSON.parse(readJourneyItem(attemptKey));
    if(previewMode==='real'&&state?.attemptId){
      if(state.owner&&pendingAccountLosses(state.owner).has(state.attemptId))return null;
      if(!state.owner&&guestEnergy().lastLoss===state.attemptId)return null;
    }
    if(!state||(state.roomId??state.index)!==Radura.levels[state.index]?.originalIndex||state.complete!==complete||!Number.isInteger(state.index)||state.index<0||state.index>complete)return null;
    const level=Radura.levels[state.index];if(!level)return null;
    function valid(step){
      return step&&Array.isArray(step.board)&&step.board.length===36&&step.board.every((v,i)=>Number.isInteger(v)&&v>=-1&&v<=10&&(v===-1)===(level.initial[i]===-1))
        &&Number.isInteger(step.moves)&&step.moves>=0&&step.moves<=6&&Number.isInteger(step.chosen)&&step.chosen>=0&&step.chosen<3
        &&Array.isArray(step.spent)&&step.spent.length<=2&&step.spent.every(i=>Number.isInteger(i)&&i>=0&&i<3)&&!step.spent.includes(step.chosen);
    }
    return valid(state)&&(state.lastMove===null||valid(state.lastMove))&&[0,1].includes(state.bonus)&&typeof state.powerUsed==='boolean'?state:null;
  }catch{return null}
}
function level(){return Radura.level}
function goal(){return level().friend?'Trova '+friends[level().friend].name:'Al portale'}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
for(let i=0;i<36;i++){
  const cell=document.createElement('button');cell.className='cell';cell.dataset.index=i;
  cell.onclick=()=>phase==='ready'&&!breaking&&fieldNotes[board[i]]?inspectBlock(board[i]):play(i);cells.push(cell);$('board').append(cell);
}
$('board').append(guest,hero);
function outfitFrame(angle,gait,mirror=false){return Wardrobe.frame({look,hat,neck},angle,gait,384,mirror)}
function orient(angle,frame,mirror=false){hero.src=outfitFrame(angle,frame,mirror);hero.style.setProperty('--turn',mirror?-1:1)}
function stand(i){
  const cell=cells[i];position=i;hero.style.width=cell.offsetWidth*1.09+'px';
  hero.style.setProperty('--x',cell.offsetLeft-cell.offsetWidth*.045+'px');hero.style.setProperty('--y',cell.offsetTop-cell.offsetWidth*.06+'px');
}
function choose(i){
  if(phase!=='ready'||spent.has(i))return;
  if(chosen!==i)Feedback.play('select');chosen=i;rememberAttempt();buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
}
function buildPieces(){buttons.length=0;$('pieces').replaceChildren();for(const [i,shape] of level().shapes.entries()){
  const button=document.createElement('button'),pattern=document.createElement('span');
  button.className='piece';button.setAttribute('aria-label','Pezzo '+(i+1));pattern.className='shape';
  shape.forEach(([x,y])=>{const u=document.createElement('i');u.className='unit';u.style.gridArea=(y+1)+' / '+(x+1);paintTile(u,[1,2,4][i]);pattern.append(u)});
  button.append(pattern);button.style.touchAction='none';button.onclick=()=>choose(i);
  button.onpointerdown=e=>{
    if(drag||phase!=='ready'||spent.has(i)||breaking)return;
    choose(i);const r=$('board').getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY,rect:r,slot:i,anchor:-1,request:0,active:false};
    button.setPointerCapture(e.pointerId);
  };
  button.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;drag.x=e.clientX;drag.y=e.clientY;
    if(!drag.active&&Math.hypot(drag.x-drag.originX,drag.y-drag.originY)<5)return;
    if(!drag.active){drag.active=true;const ghost=$('dragGhost');ghost.replaceChildren(pattern.cloneNode(true));ghost.style.setProperty('--unit',drag.rect.width/6+'px');ghost.hidden=false}
    if(!drag.request)drag.request=requestAnimationFrame(paintDrag);
  };
  button.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;const anchor=anchorAt(e.clientX,e.clientY,drag.rect);
    endDrag();if(anchor!==-1)play(anchor);
  };
  button.onlostpointercapture=button.onpointercancel=e=>{if(drag?.id===e.pointerId)endDrag()};
  buttons.push(button);$('pieces').append(button);
}
}
function anchorAt(x,y,r){
  if(x<r.left||x>=r.right||y<r.top||y>=r.bottom)return -1;
  return Math.floor((y-r.top)*6/r.height)*6+Math.floor((x-r.left)*6/r.width);
}
function endDrag(){
  if(drag?.request)cancelAnimationFrame(drag.request);drag=null;$('dragGhost').hidden=true;
  for(const c of cells)c.classList.remove('preview');
}
function paintDrag(){
  if(!drag)return;drag.request=0;const {x,y,rect,slot}=drag,k=anchorAt(x,y,rect);
  $('dragGhost').style.transform='translate3d('+(x-rect.width/12)+'px,'+(y-rect.height/12)+'px,0)';
  if(k===drag.anchor)return;drag.anchor=k;for(const c of cells)c.classList.remove('preview');
  for(const i of Radura.fit(board,slot,k)||[])cells[i].classList.add('preview');
}
function render(){
  cells.forEach((cell,i)=>{
    const visual=[index,board[i],i===level().exit].join('/');
    cell.classList.remove('suggest','route','preview');
    if(cell.dataset.visual===visual)return;
    cell.dataset.visual=visual;cell.className='cell';delete cell.dataset.tile;delete cell.dataset.mark;
    cell.classList.toggle('void',board[i]===-1);cell.disabled=board[i]===-1;if(board[i]>0){cell.dataset.tile=board[i];paintTile(cell,board[i])}
    if(i===level().exit)cell.classList.add('gate');
    cell.setAttribute('aria-label','Riga '+(Math.floor(i/6)+1)+', colonna '+(i%6+1)+', '+(board[i]===-1?'fuori dal sentiero':board[i]>=6?['roccia','crosta di cenere','crosta incrinata','radici','loti gemelli'][board[i]-6]:board[i]?'occupata':i===level().exit?'portale':i===level().start?'Lea':i===level().friendCell?friends[level().friend].name:'libera'));
  });
  buttons.forEach((b,i)=>{b.disabled=spent.has(i)||phase!=='ready';b.setAttribute('aria-pressed',String(i===chosen))});
  rememberAttempt();
  let meter=document.querySelector('#stage header .move-meter');
  if(!meter){
    meter=starBadge(3);meter.classList.add('move-meter');
    $('counter').after(meter);
  }
  const remaining=6+bonus-moves;
  $('counter').textContent='Livello '+(index+1)+' · '+remaining+(remaining===1?' mossa':' mosse');
  updateHintAllowance();
  const stars=phase==='lost'?0:starCount();
  const [gold,silver]=level().starLimits;
  const start=[0,silver+1,gold+1,0][stars];
  const end=[0,6+bonus+1,silver+1,gold+1][stars];
  const fill=stars===0?0:(stars-Math.min(1,(moves-start)/Math.max(1,end-start)))/3;
  meter.style.setProperty('--fill',(100*fill)+'%');
  meter.setAttribute('aria-label',starLabel(stars));
  [...meter.children].forEach((icon,i)=>icon.dataset.lit=i<stars);
  $('support').dataset.active=equipped?'yes':'no';$('support').innerHTML=equipped?'<img src="assets/'+equipped+'.webp" alt="'+friends[equipped].name+'">': '<img src="islands/charm-friends.webp" alt="">' ;
  $('support').disabled=phase!=='ready';
  $('leave').disabled=phase==='moving'||phase==='walking';

}
let trayOrder=[0,1,2],trayLevel=-1;
function arrangeTray(resume){
  const valid=Array.isArray(resume?.trayOrder)&&resume.trayOrder.length===3&&
    [0,1,2].every(id=>resume.trayOrder.includes(id));
  const orders=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
  if(resume)trayOrder=valid?resume.trayOrder.slice():orders[0];
  else{
    const options=orders.filter(order=>index!==trayLevel||order.some((id,i)=>trayOrder[i]!==id));
    trayOrder=options[Math.floor(Math.random()*options.length)];
  }
  trayLevel=index;
  for(const id of trayOrder)$('pieces').append(buttons[id]);
}
function reset(resume=null){
  attemptId=resume?.attemptId || newJourneyId();
  arrangeTray(resume);
  sequence++;endDrag();cells.forEach(c=>c.classList.remove('arriving'));lastMove=null;breaking=false;bonus=0;powerUsed=false;guestPosition=level().friendCell??null;
  hero.classList.remove('enterPortal');guest.classList.remove('enterPortal');
  guest.hidden=!level().friend;if(level().friend){setGuestPortrait(1);guest.alt=friends[level().friend].name;placeGuest(guestPosition)}
  $('stageTitle').textContent=level().title;
  board=level().initial.slice();chosen=0;moves=0;spent=new Set();phase='ready';
  if(resume){
    board=resume.board;chosen=resume.chosen;moves=resume.moves;spent=new Set(resume.spent);bonus=resume.bonus;powerUsed=resume.powerUsed;
    lastMove=resume.lastMove?{...resume.lastMove,spent:new Set(resume.lastMove.spent)}:null;
  }
  hero.classList.remove('walking');orient(1,0);stand(level().start);render();Voyage.stage();
  $('pieces').hidden=false;$('again').hidden=true;$('hint').hidden=false;$('restart').hidden=false;
  $('message').textContent=level().friend?'Accompagna '+friends[level().friend].name+' al portale.':index===0?'Posa il pezzo singolo e completa la riga per aprire il sentiero.':level().originalIndex===15?'Libera una linea accanto alle radici per scioglierle.':level().originalIndex===35?'Completa due linee sulla crosta di cenere per spezzarla.':level().originalIndex===55?'Libera un loto gemello per farli fiorire tutti.':'';
}
async function play(i){
  if(phase!=='ready'||$('panel').open)return;
  if(breaking){
    const targets=powerTargets(equipped,board,i);
    if(!targets.length)return;
    const nextBoard=board.slice();for(const target of targets)nextBoard[target]=0;
    if(moves===0&&Radura.path(nextBoard).length){breaking=false;$('message').textContent='Questo aiuto aprirebbe il portale. Gioca prima un pezzo.';return}
    breaking=false;powerUsed=true;const serial=sequence;phase='moving';render();
    await CompanionMagic.cast(equipped,targets.map(k=>cells[k]),()=>{
      if(serial!==sequence)return;
      Voyage.contact(targets,true);board=nextBoard;Feedback.play('clear');StoryArt.clear(cells,targets);render();
    });
    if(serial===sequence)await resolveMove(serial);return;
  }
  const result=Radura.move(board,chosen,i);
  if(!result){Feedback.play('invalid');$('message').textContent='Qui il pezzo non entra.';return}
  const serial=sequence;phase='moving';$('leave').disabled=true;lastMove={board:board.slice(),chosen,spent:new Set(spent),moves};spent.add(chosen);moves++;
  if(spent.size===3)spent.clear();
  for(const k of Radura.fit(board,chosen,i)){delete cells[k].dataset.visual;cells[k].dataset.tile=1;paintTile(cells[k],[1,2,4][chosen])}
  Voyage.contact([...result.clear],true);
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
    const rim=document.createElement('i');rim.className='tray-flurry';rim.ariaHidden='true';
    rim.style.left=(12+(i%6)*14)+'%';$('pieces').append(rim);
    const flight=rim.animate([{opacity:0,transform:'translate(6px,-14px) rotate(-20deg)'},{offset:.65,opacity:.95,transform:'translate(0,0) rotate(8deg)'},{opacity:0,transform:'translate(-2px,0) rotate(14deg)'}],{duration:850});
    flight.onfinish=flight.oncancel=()=>rim.remove()
  }
  Feedback.play(result.clear.size?'clear':'place');
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){for(const k of Radura.fit(board,chosen,i))if(!result.clear.has(k))cells[k].animate([{transform:'scale(.82)'},{transform:'scale(1.04)',offset:.65},{transform:'scale(1)'}],{duration:200})}
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
    for(let k=0;k<board.length;k++)if(board[k]>=7&&result.next[k]!==board[k]){
      const fx=document.createElement('i');fx.className='block-release';fx.textContent=board[k]===10?'✿':board[k]===9?'❧':'✧';cells[k].append(fx);
      fx.animate([{opacity:1,transform:'scale(.6)'},{opacity:.95,offset:.36},{opacity:0,transform:'translateY(-45%) rotate(22deg) scale(1.4)'}],{duration:360}).finished.finally(()=>fx.remove());
    }
  }
  StoryArt.clear(cells,result.clear);
  board=result.next;
  for(const k of result.clear){cells[k].animate([{opacity:1},{opacity:.1}],{duration:180})}
  if(result.clear.size)await pause(160);if(sequence!==serial)return;
  chosen=buttons.findIndex((_,j)=>!spent.has(j));render();
  await resolveMove(serial);
}
function saveVictory(stars){
  const best=bestStars(index),reward=Math.max(0,stars-best);
  const oldComplete=complete,oldStars=levelStars[index];
  const friend=complete===index?level().friend:null;
  const newReveal=friend&&!rescued.has(friend);
  levelStars[index]=Math.max(best,stars);
  gems+=reward;
  if(newReveal)rescued.add(friend);
  complete=Math.max(complete,index+1);
  if(!save()){
    complete=oldComplete;
    if(oldStars===undefined)delete levelStars[index];else levelStars[index]=oldStars;
    gems-=reward;
    if(newReveal)rescued.delete(friend);
    return null;
  }
  if(oldComplete===index){journeyFrom=index;newIsland=index+1}
  return reward;
}
async function resolveMove(serial){
  const route=Radura.path(board);
  if(moves===0||!route.length){
    if(moves>=6+bonus||!buttons.some((_,j)=>!spent.has(j)&&board.some((_,k)=>Radura.fit(board,j,k)))){
      let loss;
      try{loss=recordLoss()}catch{
        phase='saving';
        dialog('Salva la partita');
        $('panelBody').textContent='Il dispositivo non è riuscito a registrare la sconfitta. Puoi riprovare il salvataggio.';
        action('Riprova il salvataggio',()=>{if(sequence===serial&&phase==='saving'){closePanel();resolveMove(serial)}});
        action('Torna alla mappa',()=>{closePanel();home()});
        return;
      }
      discardAttempt();Feedback.play('lost');phase='lost';render();$('leave').disabled=false;$('again').textContent='Riprova';$('pieces').hidden=true;$('again').hidden=false;$('hint').hidden=true;$('restart').hidden=true;$('message').textContent='La strada è ancora chiusa.';dialog('Sentiero chiuso', 'lost');$('panelBody').textContent=moves>=6+bonus?'Hai esaurito le mosse.':'Nessun pezzo disponibile entra nel tavoliere.';$('panelBody').prepend(starBadge(0));pendingLoss=showLossBalance(document.getElementById("panelBody"),loss);action('Al viaggio',()=>{closePanel();home()});action('Riprova',()=>{closePanel();retryLevel()});
    }else{phase='ready';render();$('message').textContent=''}
    return;
  }
  const stars=starCount();
  const previousBest=bestStars(index);
  const reward=saveVictory(stars);
  if(reward===null){
    phase='saving';
    dialog('Salva la vittoria');
    $('panelBody').textContent='Il dispositivo non è riuscito a salvare le stelle e i bottoni d’ambra. Puoi riprovare qui.';
    action('Torna alla mappa senza premio',()=>{closePanel();home()});
    action('Riprova il salvataggio',()=>{if(sequence===serial&&phase==='saving'){closePanel();resolveMove(serial)}});
    return;
  }
  discardAttempt();
  phase='walking';$('message').textContent='';$('hint').hidden=true;
  hero.classList.add('walking');let facing=1;
  let together=false;
  for(const next of route.slice(1)){
    if(together)placeGuest(position);if(next===level().friendCell)together=true;
    const d=next-position,target=d===1?2:d===-1?6:d===-6?4:0;
    while(facing!==target){
      const delta=(target-facing+12)%8-4;facing=(facing+Math.sign(delta)*.25+8)%8;
      orient(Math.min(facing,8-facing),0,facing>4);await pause(21);if(sequence!==serial)return;
    }
    cells[next].style.setProperty('--heading',({1:'90deg','-1':'-90deg',6:'180deg','-6':'0deg'})[d]);cells[next].classList.add('route');stand(next);
    for(let frame=0;frame<8;frame++){
      if(frame===4)Feedback.step(Voyage.foot(next));
      orient(Math.min(facing,8-facing),frame,facing>4);await pause(32);if(sequence!==serial)return;
    }
  }
  cells[level().exit].classList.add('arriving');hero.classList.add('enterPortal');
  if(together){placeGuest(level().exit);await pause(250);if(sequence!==serial)return;guest.classList.add('enterPortal')}
  await pause(350);if(sequence!==serial)return;
  Feedback.play('win');phase='ended';render();$('again').textContent='Torna al viaggio';$('message').textContent=level().friend?friends[level().friend].name+' è nella collezione!':'Lea ha raggiunto il portale!';$('pieces').hidden=true;$('again').hidden=false;$('restart').hidden=true;
  function appendResult(target){
    if(reward){target.append(amberAmount(reward,true));return}
    const record=document.createElement('span');
    record.style.display='block';
    record.textContent=stars<previousBest?'Il tuo record resta di '+previousBest+' stelle.':'Hai eguagliato il tuo record.';
    target.append(record);
  }
  if(index===74&&complete>=75&&!replayTutorial){
    return celebrateHome(stars,reward);
  }
  const nextRegion=Archipelago.at(index+1);
  if(nextRegion>=0&&nextRegion!==Archipelago.at(index)){
    const region=Archipelago.regions[nextRegion];let n=0;
    try{n=(Number(localStorage.getItem('mochi-gate-scene'))||0)%3;localStorage.setItem('mochi-gate-scene',String((n+1)%3))}catch{}
    dialog(['Oltre la soglia','Un nuovo sentiero','La porta si risveglia'][n],'win',{region:nextRegion,variant:n});
    $('panel').dataset.crossing=nextRegion;
    $('panelBody').textContent=['Lea scorge il prossimo sentiero.','Una luce filtra dalle pietre.','Le rune tornano a brillare.'][n]+' '+region.name+' ti aspetta.';
    $('panelBody').prepend(starBadge(stars));
    appendResult($('panelBody'));
    action('Esplora la mappa',()=>{closePanel();travelRegion(nextRegion)});
    action('Attraversa il portale',()=>{closePanel();travelRegion(nextRegion,true)});return;
  }
  dialog(index===Radura.levels.length-1?'Il viaggio è completo!':level().friend?friends[level().friend].name+' è al sicuro!':'Via libera!', 'win');
  $('panel').dataset.outcome=$('stage').dataset.biome;
  const recap=document.createElement('p');recap.textContent='Percorso aperto in '+moves+(moves===1?' mossa.':' mosse.');appendResult(recap);$('panelBody').append(starBadge(stars),recap);
  if(level().friend){
    const pal=friends[level().friend],gift=document.createElement('p');gift.className='rescue-gift';
    gift.textContent=pal.ability+' · '+pal.description;$('panelBody').prepend(gift)
  }
  action('Al viaggio',()=>{closePanel();home()});if(!replayTutorial && index<Radura.levels.length-1)action('Livello '+(index+2),()=>{closePanel();enter(index+1)});
}

let guestPortraitRequest=0;
function setGuestPortrait(heading){
  const id=level().friend, request=++guestPortraitRequest;
  guest.src=Wardrobe.companionFrame(id,heading);
  if(!TAILOR.companions[id])Wardrobe.loadCompanion(id).then(()=>{
    if(request===guestPortraitRequest && level().friend===id && !guest.hidden)
      guest.src=Wardrobe.companionFrame(id,heading);
  });
}
function placeGuest(i){
  if(level().friend&&guestPosition!=null&&i!==guestPosition){
    const step=i-guestPosition,heading=step===1?2:step===-1?6:step<0?4:0;
    setGuestPortrait(heading);
  }
  guestPosition=i;const cell=cells[i];guest.style.width=cell.offsetWidth+'px';
  guest.style.left=cell.offsetLeft+'px';guest.style.top=cell.offsetTop+'px';
}
function findHint(){
  const remaining=6+bonus-moves;
  const scripted=Radura.authoredHint(board,spent,remaining);if(scripted)return scripted;
  const anchors=Array.from({length:36},(_,i)=>i);
  function search(state,used,depth){
    for(let slot=0;slot<3;slot++)if(!used.has(slot))for(const i of anchors){
      const m=Radura.move(state,slot,i);if(!m)continue;
      if(Radura.path(m.next).length)return [slot,i];
      if(depth>1){const next=new Set(used);next.add(slot);if(next.size===3)next.clear();if(search(m.next,next,depth-1))return [slot,i]}
    }
    return null;
  }
  for(let d=1;d<=Math.min(2,remaining);d++){const result=search(board,spent,d);if(result)return result}
  return null;
}
function updateHintAllowance(){
  const remaining=hintsByRoom[level().originalIndex]??3;
  const repeat=hintReceipt===hintPosition()||paidHints.has(paidHintKey());
  const badge=$('hintAllowance');
  badge.textContent=repeat?'Rivedi':remaining?remaining+' gratis':'1 bottone';
  $('hint').setAttribute('aria-label',repeat?'Rivedi lo stesso indizio gratuitamente':
    remaining?'Indizio. Indizi gratuiti rimasti in questo livello: '+remaining:'Indizio al costo di un bottone d’ambra');
}
function hintPosition(){
  return JSON.stringify([attemptId,index,moves,bonus,[...spent].sort(),board]);
}
// Match the solver inputs, independent of the attempt and visual tray order.
function paidHintKey(){
  let used=0;
  for(const slot of spent)used|=1<<slot;
  return [level().originalIndex,6+bonus-moves,used,board.map(v=>(v+1).toString(12)).join('')].join(':');
}
$('hint').onclick=()=>{
  if(phase!=='ready'||breaking||$('panel').open)return;
  const move=findHint();
  if(!move){$('message').textContent='Prova a liberare una linea vicino al portale.';return}
  const position=hintPosition();
  function reveal(){
    Feedback.play('hint');showHintMove(move);updateHintAllowance();
  }
  const key=paidHintKey();
  if(position===hintReceipt||paidHints.has(key)){reveal();return}
  const room=level().originalIndex;
  const freeHints=hintsByRoom[room]??3;
  function recordHint(){
    // Persist the resumable position before consuming a hint for it.
    if(!rememberAttempt())return false;
    const previousReceipt=hintReceipt;
    if(freeHints>0)hintsByRoom[room]=freeHints-1;
    else {gems--;paidHints.add(key)}
    hintReceipt=position;
    if(save())return true;
    hintReceipt=previousReceipt;
    if(freeHints>0)hintsByRoom[room]=freeHints;
    else {gems++;paidHints.delete(key)}
    return false;
  }
  const saveError='Non riesco a salvare questo indizio. Il saldo e gli indizi gratuiti sono intatti. Riprova.';
  if(freeHints>0){
    if(!recordHint()){$('message').textContent=saveError;return}
    reveal();
    $('message').textContent+=' Indizi gratuiti rimasti in questo livello: '+hintsByRoom[room]+'.';
    return;
  }
  dialog('Un indizio per Lea','hintScene');
  const body=$('panelBody');
  if(gems<1){
    body.append('Serve ',amberAmount(1),'. Puoi guadagnarlo migliorando le stelle di un livello.');
    action('Torna al livello',closePanel);return;
  }
  body.append('Costo: ',amberAmount(1),document.createElement('br'),'Dopo l’indizio: ',amberAmount(gems-1));
  action('Annulla',closePanel);
  action('Usa un bottone',()=>{
    if(!$('panel').open||phase!=='ready'||position!==hintPosition()||hintReceipt===position||paidHints.has(key)||gems<1)return;
    if(!recordHint()){body.textContent=saveError;return}
    closePanel();reveal();
  });
};
function showHintMove(move){
  choose(move[0]);
  document.querySelectorAll('.hint-spark').forEach(el=>el.remove());
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
    const from=buttons[move[0]].getBoundingClientRect(),to=cells[move[1]].getBoundingClientRect();
    const sx=from.left+from.width/2,sy=from.top+from.height/2;
    const spark=document.createElement('span');spark.className='hint-spark';spark.ariaHidden='true';spark.textContent='✦';
    Object.assign(spark.style,{left:sx+'px',top:sy+'px'});$('stage').append(spark);
    const dx=to.left+to.width/2-sx,dy=to.top+to.height/2-sy;
    const flight=spark.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:0},{offset:.17,opacity:1},
      {offset:.55,transform:'translate('+dx*.48+'px,'+(dy*.65-16)+'px) scale(1.15)'},
      {transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.5)',opacity:0}],{duration:900,easing:'ease-in-out'});
    flight.onfinish=flight.oncancel=()=>spark.remove();
  }
  cells.forEach(c=>c.classList.remove('suggest'));cells[move[1]].classList.add('suggest');$('message').textContent='Tocca la casella illuminata.';
};
const fieldNotes={
  6:['Masso','Il masso resta fermo anche quando completi una linea. Fai passare Lea intorno.'],
  7:['Crosta di cenere','Servono due mosse. Completa una linea che attraversa la crosta per incrinarla. Completane un’altra sulla stessa casella per liberarla.'],
  8:['Crosta incrinata','È già incrinata. Basta un’altra riga o colonna completa su questa casella per liberarla.'],
  9:['Radici','Completa una linea che passa sulle radici oppure elimina una tessera a contatto con loro, sopra, sotto o di lato.'],
  10:['Loti gemelli','Completa una linea con un loto. Anche gli altri loti fioriscono e liberano le loro caselle.']
};
function inspectBlock(id){
  const types=[id];
  const ash=board.includes(7)?7:board.includes(8)?8:null;
  if(id===6 && ash)types.push(ash);
  if((id===7 || id===8) && board.includes(6))types.push(6);
  explainBlocks(types,types.length===2?'Masso e crosta di cenere':null);
}
function explainBlocks(types,title=null){
  if(!types.length)return;
  dialog(title??(types.length===1?fieldNotes[types[0]][0]:'Blocchi sul sentiero'),'fieldGuide');
  for(const id of types){
    const note=document.createElement('div');note.className='field-note';
    const sample=cells[board.indexOf(id)];
    const tile=document.createElement('span');tile.className='note-tile';tile.dataset.type=id;tile.textContent=({6:'◆',7:'▧',8:'ϟ',9:'⌁',10:'✿'})[id];
    if(sample){const bg=getComputedStyle(sample).backgroundImage;if(bg.includes('url(')){tile.style.backgroundImage=bg;tile.textContent=''}}
    const text=document.createElement('span');text.innerHTML=(types.length>1?'<strong>'+fieldNotes[id][0]+'</strong>':'')+fieldNotes[id][1];note.append(tile,text);$('panelBody').append(note);
  }
  action('Ho capito',()=>{for(const id of types)learned.add(id===8?7:id);save();closePanel();
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)cells.forEach((c,i)=>{if(types.includes(board[i]))c.animate([{outline:'3px solid #fff1a1'},{outline:'3px solid transparent'}],{duration:800})});
  });
}
function explainNewBlocks(){
  const first=index===0&&moves===0,team=index===friends.mochi.at&&isSaved(friends.mochi);
  const guide=first?'first-piece':team?'first-companion':'';
  if(guide&&!learned.has(guide)){
    dialog(first?'Il primo sentiero':'In squadra con Timo','fieldGuide');
    const card=document.createElement('div');card.className='lesson-intro';
    const portrait=new Image();portrait.src=first?outfitFrame(1,0):'assets/mochi.webp';portrait.alt=first?'Lea':'Timo';
    const copy=document.createElement('p');copy.textContent=first?'Scegli un pezzo in basso e tocca una casella vuota. Completa una riga o una colonna per aprire un passaggio fino al portale.':'Timo ti regala una mossa. Tocca il suo ritratto in alto, scegli Timo e usa «Un passo in più». Puoi chiedere un aiuto per tentativo.';
    card.append(portrait,copy);$('panelBody').append(card);
    action(first?'Mostrami la prima mossa':'Conosci Timo',()=>{
      learned.add(guide);save();closePanel();
      if(first){const move=findHint();if(move)showHintMove(move)}else collection(true);
    });
    action('Gioca',()=>{learned.add(guide);save();closePanel();explainNewBlocks()});return
  }
  explainBlocks([...new Set(board.filter(n=>fieldNotes[n]&&!learned.has(n===8?7:n)))])}
let newIsland=null;
let checkingLives=false;
let pendingLoss=null;
function showEmptyLives(energy,recheck,online){
  dialog('Vite esaurite');
  const panel=$('panel'), message=document.createElement('span');
  $('panelBody').replaceChildren(message);
  action('Al viaggio',()=>{closePanel();home()});
  action('Ricontrolla',()=>{closePanel();recheck()});
  const retry=$('panelActions').lastElementChild;
  const reminder=window.MochiLifeReminder;
  let reminderButton;
  if(reminder){
    action('Avvisami',()=>{
      if(reminder.scheduled()>Date.now())reminder.cancel();
      else reminder.remind(energy.nextAt);
    });
    reminderButton=$('panelActions').lastElementChild;
    paintReminder();
    window.addEventListener('mochi-reminder',paintReminder);
  }
  function paintReminder(){
    if(!reminderButton)return;
    const active=reminder.scheduled()>Date.now();
    const label=active?'Annulla promemoria':'Avvisami';
    if(reminderButton.textContent!==label)reminderButton.textContent=label;
    return active;
  }

  const session=online?sessionStorage.getItem('mochi-player-session'):null;
  let timer,busy=false,checkedDeadline=null,nextCheck=Date.now()+30000;
  function readyToPlay(balance){
    $('panelTitle').textContent='Si riparte!';
    message.textContent=online?'Hai di nuovo una vita disponibile.':'Una vita si è rigenerata.';
    retry.textContent='Gioca';
    homeLives(balance);
    if(reminderButton){reminderButton.hidden=true;reminder.cancel()}
    stop();
  }
  async function checkBalance(){
    if(!session||busy||document.hidden||Date.now()<nextCheck)return;
    nextCheck=Date.now()+30000;
    busy=true;
    try{
      const response=await playerFetch('/lives/mochi',{headers:{Authorization:'Bearer '+session},cache:'no-store'});
      if(!response.ok)return;
      const latest=await response.json();
      if(!panel.open||!message.isConnected||session!==sessionStorage.getItem('mochi-player-session'))return;
      if(latest.lives>0)readyToPlay(latest);
      else if(Number.isFinite(latest.nextAt))energy=latest;
    }catch{}finally{busy=false}
  }
  function resume(){nextCheck=0;refresh()}
  function stop(){
    clearTimeout(timer);
    document.removeEventListener('visibilitychange',resume);
    window.removeEventListener('online',resume);
    panel.removeEventListener('close',onClose);
    window.removeEventListener('mochi-reminder',paintReminder);
  }
  function onClose(){if(!panel.open||!message.isConnected)stop()}
  function refresh(){
    clearTimeout(timer);
    if(!panel.open||!message.isConnected){stop();return}
    const remaining=Math.max(0,Math.ceil((energy.nextAt-Date.now())/1000));
    if(!remaining&&session&&!document.hidden&&!busy&&checkedDeadline!==energy.nextAt){
      checkedDeadline=energy.nextAt;nextCheck=0;
    }
    checkBalance();
    if(remaining===0){
      if(!online){readyToPlay(guestEnergy());return}
      if(reminderButton)reminderButton.hidden=true;
      message.textContent='È il momento di verificare la prossima vita.';
      retry.textContent='Ricontrolla';
      if(!document.hidden)timer=setTimeout(refresh,1000);
      return
    }
    if(reminderButton)reminderButton.hidden=false;
    const active=paintReminder();
    retry.textContent='Ricontrolla';
    const clock=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
    message.textContent='Prossima vita tra '+clock+'.'+(active?' La notifica può arrivare più tardi.':online?' Puoi anche riceverne una da un amico.':'');
    if(!document.hidden)timer=setTimeout(refresh,1000);
  }
  document.addEventListener('visibilitychange',resume);
  if(online)window.addEventListener('online',resume);
  panel.addEventListener('close',onClose);
  refresh();
}
async function withAvailableLife(start,expectedOwner=null){
  const retry=()=>withAvailableLife(start,expectedOwner);
  const token=sessionStorage.getItem('mochi-player-session');
  if(previewMode!=='real'){start();return}
  if(expectedOwner&&!token){
    dialog('Riprendi con il tuo account');
    $('panelBody').textContent='Accedi con il profilo che ha iniziato questa partita.';
    action('Al viaggio',closePanel);
    action('Accedi',()=>{closePanel();openPlayerAccount(retry)});
    return;
  }
  if(!token){
    lifeAccount=null;
    const energy=guestEnergy();
    if(energy.lives>0){window.MochiLifeReminder?.cancel();start();return}
    showEmptyLives(energy,retry,false);
    return;
  }
  if(checkingLives)return;
  checkingLives=true;
  const currentSequence=sequence;
  try{
    await pendingLoss;
    const response=await playerFetch('/lives/mochi',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
    if(currentSequence!==sequence||sessionStorage.getItem('mochi-player-session')!==token)return;
    if(response.status===401){
      autoJourney.disable();
      sessionStorage.removeItem('mochi-player-session');
      updatePlayWardrobe(null,[]);
      lifeAccount=null;
      dialog('Accedi di nuovo');
      $('panelBody').textContent='La sessione è scaduta. Accedi per controllare le vite e continuare la partita.';
      action('Accedi',()=>{closePanel();openPlayerAccount(retry)});
      action('Chiudi',closePanel);
      return;
    }
    if(!response.ok)throw Error();
    let energy=await response.json();
    if(currentSequence!==sequence||sessionStorage.getItem('mochi-player-session')!==token)return;
    if(!/^[a-f0-9]{64}$/.test(energy.accountId))throw Error('Profilo non disponibile');
    // The session may have been renewed as another player during the life check.
    if(expectedOwner&&expectedOwner!==energy.accountId){
      dialog('Questa partita è di un altro giocatore');
      $('panelBody').textContent='Per riprenderla, esci dall’account attuale e accedi con quello di partenza.';
      action('Al viaggio',closePanel);
      action('Gestisci account',()=>{closePanel();openPlayerAccount(retry,'Sicurezza')});
      return;
    }
    lifeAccount=energy.accountId;
    const owner=lifeAccount;
    for(const requestId of pendingAccountLosses(owner)){
      const updated=await spendAccountLife(token,requestId);
      acknowledgeAccountLoss(owner,requestId);
      if(updated)energy=updated;
      else{
        const balance=await playerFetch('/lives/mochi',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
        if(!balance.ok)throw Error('Vite non disponibili');
        energy=await balance.json();
      }
    }
    if(currentSequence!==sequence||sessionStorage.getItem('mochi-player-session')!==token)return;
    if(energy.lives>0){window.MochiLifeReminder?.cancel();start();return}
    showEmptyLives(energy,retry,true);
    return;
  }catch{
    if(currentSequence!==sequence||sessionStorage.getItem('mochi-player-session')!==token)return;
    dialog('Connessione al viaggio');
    document.getElementById('panelBody').textContent='Non riesco a verificare le vite. Controlla la connessione e riprova.';
  }finally{checkingLives=false}
  action('Al viaggio',()=>{closePanel();home()});
  action('Ricontrolla',()=>{closePanel();retry()});
}
function retryLevel(){return withAvailableLife(()=>reset())}
function enter(i,resume=null,deferNotes=false){
  return withAvailableLife(()=>openLevel(i,resume,deferNotes),resume?.owner);
}
function openLevel(i,resume,deferNotes){
  if(i>complete||!Radura.levels[i])return;
  mapRegion=Archipelago.at(i);Feedback.landscape(mapRegion,'level');index=i;Radura.select(i);document.body.dataset.look=look;$('stage').dataset.biome=['forest','snow','stars','maple','ember','lagoon'][mapRegion];$('stage').dataset.region=Archipelago.at(i);$('stage').classList.toggle('irregular',level().initial.includes(-1));$('home').hidden=true;$('stage').hidden=false;buildPieces();reset(resume);loadScene();if(!deferNotes)explainNewBlocks();
}
function home(){
  if(replayTutorial && phase && phase!=='home'){discardAttempt();location.reload();return}
  Feedback.landscape(mapRegion);
  mapBookmark=null;
  if(phase&&phase!=='home')discardAttempt();
  loadSerial++;$('travelLoad').hidden=true;
  sequence++;phase='home';endDrag();$('stage').hidden=true;$('home').hidden=false;tab('home');
}
let seenGift=null;
function clearUnusedReminder(energy){
  const alarm=window.MochiLifeReminder;
  if(energy.lives>0&&alarm?.scheduled()>0)alarm.cancel();
}
function unreadGift(session,energy){
  if(!energy.lastGiftFrom){seenGift=null;return false}
  return seenGift?.session!==session||seenGift.sender!==energy.lastGiftFrom||Date.now()>=seenGift.until;
}
const lifeBadge=document.createElement('span');
lifeBadge.id='homeLives';
lifeBadge.innerHTML='<img src="story111/4.webp" alt=""><b></b>';
$('profileButton').after(lifeBadge);
function homeLives(energy){
  const count=energy?energy.lives+'/'+(energy.capacity||5):'–';
  lifeBadge.lastChild.textContent=count;
  lifeBadge.setAttribute('aria-label',energy?'Vite '+count:'Vite non disponibili');
}
let socialNoticeRevision=0;
let socialNoticeTimer;
async function refreshSocialNotice(){
  const revision=++socialNoticeRevision;
  clearTimeout(socialNoticeTimer);
  const home=$('home'),button=$('profileButton');
  const session=sessionStorage.getItem('mochi-player-session');
  const visible=()=>!document.hidden&&!home.hidden&&home.dataset.tab==='home'&&previewMode==='real';
  const reset=()=>{
    delete button.dataset.socialNotice;
    button.setAttribute('aria-label',session?'Apri il profilo':'Apri il profilo locale');
  };
  if(!session){seenGift=null;lifeBadge.ownerSession=null}
  if(!visible()){reset();return}
  if(!session){
    reset();
    const local=guestEnergy();homeLives(local);clearUnusedReminder(local);
    if(local.nextAt)socialNoticeTimer=setTimeout(refreshSocialNotice,Math.max(100,local.nextAt-Date.now()));
    return;
  }
  if(lifeBadge.ownerSession!==session)homeLives(null);
  lifeBadge.ownerSession=session;
  let delay=60000;
  try{
    const options={headers:{Authorization:'Bearer '+session},cache:'no-store'};
    const [friendsResponse,lifeResponse]=await Promise.all([
      playerFetch('/friends/mochi',options).catch(()=>null),playerFetch('/lives/mochi',options)
    ]);
    if(!lifeResponse.ok)throw Error();
    const [list,energy]=await Promise.all([friendsResponse?.ok?friendsResponse.json():{players:[]},lifeResponse.json()]);
    if(revision!==socialNoticeRevision||session!==sessionStorage.getItem('mochi-player-session')||!visible())return;
    homeLives(energy);
    if(energy.nextAt)delay=Math.min(delay,Math.max(5000,energy.nextAt-Date.now()));
    const invites=list.players.filter(peer=>peer.status==='incoming').length;
    const messages=[];
    if(invites)messages.push(invites===1?'Un invito di amicizia':invites+' inviti di amicizia');
    clearUnusedReminder(energy);
    const gift=unreadGift(session,energy);
    if(gift)messages.push('Vita ricevuta da '+energy.lastGiftFrom);
    if(messages.length){
      button.dataset.socialNotice=String(invites+Number(gift));
      button.setAttribute('aria-label','Apri il profilo. '+messages.join('. '));
    }else reset();
  }catch{if(revision===socialNoticeRevision){reset();homeLives(null)}}
  finally{
    if(revision===socialNoticeRevision&&visible()&&session===sessionStorage.getItem('mochi-player-session'))
      socialNoticeTimer=setTimeout(refreshSocialNotice,delay);
  }
}
document.addEventListener('visibilitychange',refreshSocialNotice);
window.addEventListener('online',refreshSocialNotice);
document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const eye of document.querySelectorAll('.reveal-secret[aria-pressed=true]'))eye.click()});
let profileLifeTimer,refreshProfileLives;
function resumeProfileLives(){refreshProfileLives?.()}
document.addEventListener('visibilitychange',resumeProfileLives);
window.addEventListener('online',resumeProfileLives);
$('panel').addEventListener('close',resumeProfileLives);
let parkVisited=false;
function tab(name){
  let shortcut=$('parkShortcut');
  if(!shortcut){
    shortcut=document.createElement('button');shortcut.id='parkShortcut';shortcut.className='wood';
    shortcut.innerHTML='<img src="story111/nut.webp" alt="">Parco dell’amicizia';
    shortcut.onclick=openPark;$('home').append(shortcut);
  }
  shortcut.hidden=name!=='home'||(complete<75&&!parkVisited);
  refreshTailorInventory=null;
  clearTimeout(profileLifeTimer);refreshProfileLives=null;
  Feedback.landscape(mapRegion,name==='home'?'home':'room');
  if($('home').dataset.tab==='home'&&name!=='home')mapBookmark={region:mapRegion,top:$('scrollMap').scrollTop};
  $('home').dataset.tab=name;$('scrollMap').hidden=name!=='home';$('room').hidden=name==='home';
  if(name==='home')$('profileButton').firstChild.src=outfitFrame(1,0);
  refreshSocialNotice();
  const title=name==='account'?'Il tuo profilo':name==='home'?'Mochi Escape':name==='mochi'?'Gli amici di Lea':name==='shop'?'Il Bazar di Lea':'La sartoria di Lea';
  $('home').querySelector('h1').textContent=title;
  for(const [id,t] of [['album','mochi'],['shopTab','shop'],['tailorTab','tailor'],['homeTab','home']])$(id).setAttribute('aria-current',t===name?'page':'false');
  $('roomContent').replaceChildren();
  if(name==='account'){showProfile();return}
  if(name==='tailor'){tailor();refreshPlayOnEntry();return}
  if(name==='shop'){emporium();refreshPlayOnEntry();return}
  if(name==='mochi'){
    $('roomTitle').textContent=Object.values(friends).filter(isSaved).length+' di '+Object.keys(friends).length+' amici salvati';
    friendCards($('roomContent'),false,()=>tab('mochi'));return;
  }
  $('trail').replaceChildren();const current=Math.min(Radura.levels.length-1,complete);
  const region=Archipelago.regions[mapRegion],focus=arrivalFocus??Math.max(region.first,Math.min(current,region.last));arrivalFocus=null;$('trail').dataset.region=mapRegion;
  Radura.levels.forEach((l,i)=>{if(i<region.first||i>region.last)return;
    const btn=document.createElement('button');btn.className='stop';btn.textContent=i+1;if(i<complete)btn.append(starBadge(bestStars(i)));btn.disabled=i>complete;
    btn.setAttribute('aria-label','Livello '+(i+1)+(btn.disabled?' · Isola da scoprire':' · '+l.title)
      +(i<complete?' · '+starLabel(bestStars(i)):''));
    if(i<complete)btn.classList.add('cleared');if(Radura.levels[i+1]?.region!==l.region)btn.classList.add('crossing');
    if(i===focus){btn.classList.add('current');const pip=new Image();pip.src=outfitFrame(1,0);pip.alt='Lea';btn.append(pip)}
    btn.onclick=()=>enter(i);$('trail').append(btn);
  });
  Archipelago.map();
  if(journeyFrom==null&&mapBookmark?.region===mapRegion){$('scrollMap').scrollTop=mapBookmark.top;mapBookmark=null;return}
  {
    if($('scrollMap').hidden||Number($('trail').dataset.region)!==mapRegion)return;
    const sc=$('scrollMap'),pins=$('trail').querySelectorAll('.stop'),dest=focus;
    const pin=i=>pins[i-region.first],offset=i=>pin(i).offsetTop-sc.clientHeight*.74;
    if(!pin(dest))return;
    const from=journeyFrom;journeyFrom=null;
    if(from!=null&&from>=region.first&&from<=region.last&&dest!==from){
      sc.scrollTop=offset(from);Archipelago.advance(pin(from),pin(dest),outfitFrame);
      sc.scrollTo({top:offset(dest),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
    }else sc.scrollTop=offset(dest);
  }
}
function readableJourney(data){
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  if(!record(data)||!count(data.complete)||data.complete>Radura.levels.length)return false;
  if(['gems','freeHints'].some(k=>k in data&&!count(data[k])))return false;
  if(['owned','trinkets','legacyFriends','bookReveals'].some(k=>k in data&&
    !(Array.isArray(data[k])&&data[k].every(v=>typeof v==='string'))))return false;
  if('knownBlocks' in data&&!(Array.isArray(data.knownBlocks)&&data.knownBlocks.every(
    value=>typeof value==='string'||count(value))))return false;
  if('paidHints' in data&&(!Array.isArray(data.paidHints)||!data.paidHints.every(validPaidHint)))return false;
  if('hintsByRoom' in data&&(!record(data.hintsByRoom)||!Object.entries(data.hintsByRoom).every(
    ([key,n])=>Radura.levels.some(room=>String(room.originalIndex)===key)&&count(n)&&n<=3)))return false;
  if('levelStars' in data&&(!record(data.levelStars)||!Object.entries(data.levelStars).every(
    ([id,n])=>/^(0|[1-9][0-9]*)$/.test(id)&&Number(id)<Radura.levels.length&&count(n)&&n<=3)))return false;
  if('baseAccessories' in data&&(!record(data.baseAccessories)||
    ['neck','hat'].some(k=>k in data.baseAccessories&&typeof data.baseAccessories[k]!=='string')))return false;
  return ['look','hat','neck'].every(k=>!(k in data)||typeof data[k]==='string')&&
    (data.friend==null||typeof data.friend==='string');
}
function playerDataGuide(){
  const guide=document.createElement('details'),label=document.createElement('summary');
  guide.className='data-guide';
  label.textContent='Privacy e dati di gioco';
  guide.append(label);
  for(const [title,copy] of [
    ['Sul telefono','Puoi giocare senza account. Livelli, stelle, bottoni e guardaroba restano sul telefono.'],
    ['Il tuo soprannome','Gli altri giocatori possono cercarlo e invitarti. Per giocare insieme basta il soprannome. Tieni per te password e codice di recupero.'],
    ['Con un account','Il servizio conserva il profilo, gli inviti, le amicizie e le vite scambiate. Per trasferire il viaggio scegli Salvataggi e salva una copia online.'],
    ['Se perdi la password','Conserva il codice monouso della registrazione fuori dal telefono. In Sicurezza puoi sostituirlo. Non arriva via email.'],
    ['Se vuoi cancellare i dati','In Sicurezza puoi eliminare l’account e il viaggio online. I progressi sul telefono restano. Per ripartire da zero apri Gestisci dati locali nel profilo.']
  ]){
    const row=document.createElement('p'),heading=document.createElement('strong');
    heading.textContent=title;
    row.append(heading,copy);guide.append(row);
  }
  return guide;
}
function openPlayerAccount(afterLogin,section='Viaggio',signup=false){
  dialog('Account e amici');
  const box=document.createElement('section');
  box.className='player-desk';
  $('panelBody').append(box);
  const title=$('panelTitle');
  let clearRecovery,hideRecovery;
  const hideSecrets=()=>{
    hideRecovery?.();
    for(const eye of box.querySelectorAll('.reveal-secret[aria-pressed="true"]'))eye.click();
  };
  const onVisibility=()=>{if(document.hidden)hideSecrets()};
  document.addEventListener('visibilitychange',onVisibility);
  function clearFields(){
    if($('panel').open&&box.isConnected)return;
    $('panel').removeEventListener('close',clearFields);
    document.removeEventListener('visibilitychange',onVisibility);
    hideSecrets();
    clearRecovery?.();
    for(const field of box.querySelectorAll('input'))field.value='';
  }
  $('panel').addEventListener('close',clearFields);
  function explain(copy){
    const p=document.createElement('p');p.textContent=copy;box.append(p);
  }
  function tabs(labels,selected,onPick){
    const menu=document.createElement('nav');
    for(const label of labels){
      const item=document.createElement('button');item.textContent=label;
      item.setAttribute('aria-pressed',String(selected===label));item.onclick=()=>onPick(label);
      menu.append(item)
    }
    box.append(menu)
  }

  const sessionKey='mochi-player-session';
  let token=sessionStorage.getItem(sessionKey);
  const notice=document.createElement('p');notice.setAttribute('role','status');
  function renewSession(){
    if(!token||sessionStorage.getItem(sessionKey)!==token)return;
    autoJourney.disable();
    sessionStorage.removeItem(sessionKey);
    updatePlayWardrobe(null,[]);
    token=null;
    login();
    notice.textContent='Sessione scaduta. Il viaggio è sul telefono. Accedi e riattiva il salvataggio automatico.';
  }
  function input(label,type='text'){
    const el=document.createElement('input');el.type=type;el.placeholder=label;
    const field=document.createElement('label');field.textContent=label;
    el.setAttribute('aria-label',label);el.placeholder=label==='Nome giocatore'?'Es. volpe_27':'';
    el.autocapitalize='none';el.spellcheck=false;field.append(el);box.append(field);
    if(type==='password'){
      const wrap=document.createElement('div'),eye=document.createElement('button');
      wrap.className='secret-field';field.replaceWith(wrap);wrap.append(field,eye);
      eye.type='button';eye.className='reveal-secret';
      eye.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M3 3L21 21"/></svg>';
      function reveal(show){
        el.type=show?'text':'password';
        eye.setAttribute('aria-label',(show?'Nascondi ':'Mostra ')+label.toLowerCase());
        eye.setAttribute('aria-pressed',String(show));
      }
      eye.onclick=()=>reveal(el.type==='password');reveal(false);
    }
    return el;
  }
  function button(label,fn){
    const el=document.createElement('button');el.className='wood';el.textContent=label;
    el.onclick=async()=>{el.disabled=true;notice.textContent='';
      try{await fn()}catch(err){notice.textContent=err.message}finally{el.disabled=false}
    };
    if(/^(Dona una vita|Cerca giocatori|Attiva salvataggio|Codice di recupero|Accetta )/.test(label))el.classList.add('primary');
    if(/^(Rimuovi dagli amici|Elimina account|Password dimenticata)/.test(label))el.classList.add('quiet');
    box.append(el);return el;
  }
  async function request(path,data,method=data?'POST':'GET'){
    const issuedFor=token;
    function checkSession(){
      if(token!==issuedFor||sessionStorage.getItem(sessionKey)!==issuedFor)
        throw Error('Account cambiato. Riapri il passaporto.');
    }
    const headers={};if(issuedFor)headers.Authorization='Bearer '+issuedFor;
    if(data)headers['Content-Type']='application/json';
    const response=await playerFetch(path,{method,headers,body:data?JSON.stringify(data):undefined});
    checkSession();
    if(!response.ok){
      const messages={400:'Controlla i dati inseriti.',401:'Accesso scaduto o credenziali errate.',403:'Operazione riservata agli amici.',404:'Giocatore o invito non trovato.',409:'Operazione già eseguita o non disponibile.',429:'Riprova tra poco.'};
      if(response.status===401&&token){autoJourney.disable();sessionStorage.removeItem(sessionKey);updatePlayWardrobe(null,[]);token=null;login();notice.textContent=messages[401]}
      if(path==='/lives/mochi/give'&&(response.status===409||response.status===429)){
        const reasons={
          full:data.name+' ha già cinque vite.',
          empty:'Hai esaurito le vite da donare.',
          dailyLimit:'Hai già donato tre vite nelle ultime 24 ore.',
          alreadyGiven:'Hai già donato una vita a '+data.name+' nelle ultime 24 ore.'
        };
        const detail=await response.json().catch(()=>({}));
        checkSession();
        if(Object.prototype.hasOwnProperty.call(reasons,detail?.giftReason))throw Object.assign(Error(reasons[detail.giftReason]),{status:response.status});
      }
      if(path==='/register'&&response.status===409)throw Error('Nome già scelto. Provane un altro.');
      if(path==='/recover'&&response.status===403)throw Error('Nome giocatore o codice di recupero errato.');
      if(path.startsWith('/account/') && response.status===403)throw Error('Password errata.');
      throw Object.assign(Error(messages[response.status]||'Servizio account non disponibile.'),{status:response.status});
    }
    const result=await response.json();
    checkSession();
    return result;
  }
  function showRecovery(value,done,player=''){
    box.replaceChildren();notice.textContent='';
    $('panel').scrollTop=0;
    title.textContent='Codice di recupero';
    if(player)explain('Account creato per '+player+'.');
    explain('Se dimentichi la password, ti serviranno il nome giocatore e questo codice monouso. Conservali in un posto sicuro.');
    const display=document.createElement('div');
    display.className='recovery-slip';
    let seen=false;
    const toggle=button('Mostra codice',()=>reveal(toggle.getAttribute('aria-pressed')!=='true'));
    toggle.classList.add('reveal-secret-code','primary');
    box.insertBefore(display,toggle);
    function reveal(visible){
      if(visible&&!seen){
        seen=true;
        toggle.classList.remove('primary');
        proceed.classList.add('primary');
      }
      toggle.textContent=visible?'Nascondi codice':'Mostra codice';
      toggle.setAttribute('aria-pressed',String(visible));
      display.textContent=visible?value:'••••-••••-••••-••••-••••-••••-••••-••••';
      display.classList.toggle('readable',visible);
    }
    hideRecovery=()=>reveal(false);
    hideRecovery();
    clearRecovery=()=>{value='';display.textContent='';clearRecovery=hideRecovery=null};
    const proceed=button('Continua',async()=>{
      hideRecovery?.();
      await done();
      if(!display.isConnected)clearRecovery?.();
    });
    box.append(notice);
  }
  function login(create=false){
    title.textContent=section==='Amici'?'Gioca con gli amici':'Il tuo account';
    box.replaceChildren();notice.textContent='';
    tabs(['Accedi','Crea account'],create?'Crea account':'Accedi',label=>login(label==='Crea account'));
    if(create)explain('Scegli un soprannome pubblico, senza il tuo nome completo.');
    const name=input('Nome giocatore'),password=input('Password','password');
    name.autocomplete='username';name.maxLength=32;
    password.autocomplete=create?'new-password':'current-password';password.maxLength=128;
    if(create){name.placeholder='3–32 lettere, numeri o _';password.placeholder='Almeno 12 caratteri'}
    const path=create?'/register':'/login';
    const submit=button(create?'Crea il mio account':'Entra',async()=>{
        if(!/^[a-z0-9_]{3,32}$/i.test(name.value.trim()))throw Error('Usa 3–32 caratteri tra lettere A–Z, numeri e _.');
        if(password.value.length<12)throw Error('Usa almeno 12 caratteri per la password.');
        const credentials={name:name.value.trim(),password:password.value};
        const result=await request(path,credentials);
        if(!create)credentials.password='';
        token=result.token;sessionStorage.setItem(sessionKey,token);password.value='';
        if(!box.isConnected||!$('panel').open)return;
        const finish=async()=>{
          if(typeof afterLogin==='function'){closePanel();await afterLogin();return}
          await openConnected();
        };
        if(!create)return finish();
        box.replaceChildren(notice);
        notice.textContent='Account creato. Preparo il codice di recupero…';
        let code;
        try{
          ({code}=await request('/account/code',{password:credentials.password}));
        }catch{
          if(!box.isConnected||!$('panel').open||token!==result.token)return;
          notice.textContent='Account creato. Per ottenere il codice, apri Sicurezza e scegli Codice di recupero.';
          button('Continua',finish);
          return;
        }finally{credentials.password=''}
        if(box.isConnected&&$('panel').open&&token===result.token)showRecovery(code,finish,credentials.name);
      });
    submit.classList.add('primary');
    name.enterKeyHint='next';name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();password.focus()}};
    password.enterKeyHint='go';password.onkeydown=e=>{if(e.key==='Enter')submit.click()};
    if(create)explain('Riceverai il codice di recupero qui, senza email.');
    else button('Password dimenticata?',()=>{
      title.textContent='Recupera l’accesso';
      box.replaceChildren();
      const player=input('Nome giocatore'),code=input('Codice di recupero','password'),next=input('Nuova password (12–128 caratteri)','password');
      player.value=name.value.trim();next.maxLength=128;
      player.autocomplete='username';next.autocomplete='new-password';code.autocomplete='off';
      notice.textContent='Usa il codice ricevuto alla registrazione o in Sicurezza.';
      const reset=button('Reimposta password',async()=>{
        const clean=code.value.replace(/[\s-]/g,'');
        if(!/^[a-z0-9_]{3,32}$/i.test(player.value.trim()))throw Error('Controlla il nome giocatore.');
        if(!/^[a-f0-9]{32}$/i.test(clean))throw Error('Inserisci tutti gli otto gruppi del codice.');
        if(next.value.length<12)throw Error('Usa almeno 12 caratteri per la nuova password.');
        await request('/recover',{name:player.value.trim(),code:clean,password:next.value});
        if(!next.isConnected||!$('panel').open)return;
        code.value='';next.value='';
        login();box.querySelector('input').value=player.value.trim();
        notice.textContent='Password aggiornata. Accedi con la nuova password e crea un nuovo codice.';
      });
      reset.classList.add('primary');
      button('Indietro',login).classList.add('quiet');
      box.append(notice);
    });
    box.append(notice,playerDataGuide());
    $('panel').scrollTop=0;
  }
  async function account(){
    const syncId=autoJourney.state()?.id;
    let [list,energy,cloud]=await Promise.all([request('/friends/mochi'),request('/lives/mochi'),previewMode==='real'?request('/progress/mochi'):null]);
    if(!box.isConnected||sessionStorage.getItem(sessionKey)!==token)return;
    clearUnusedReminder(energy);
    if(syncId&&cloud)autoJourney.observeCloud(syncId,cloud,journeySnapshot());
    const accountLabel=energy.playerName?'Account · '+energy.playerName:'Account collegato';
    function showAccountName(){const heading=document.createElement('h3');heading.textContent=accountLabel;box.append(heading)}
    title.textContent=energy.playerName||'Il tuo account';
    box.replaceChildren();
    tabs(['Viaggio','Amici','Sicurezza'],section,label=>{
      if(label===section)return;
      section=label;
      if(label==='Viaggio')openConnected();else draw();
    });
    function draw(){
    box.replaceChildren(box.firstElementChild);
    for(const b of box.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.textContent===section));
    notice.textContent='';
    $('panel').scrollTop=0;
    if(section==='Amici'){
    if(!list.players.length)explain('Invita un amico per scambiarvi vite.');
    const incoming=list.players.filter(peer=>peer.status==='incoming');
    if(incoming.length){
      const heading=document.createElement('h4');heading.textContent='Inviti ricevuti';box.append(heading);
      for(const peer of incoming){
        const sender=document.createElement('p');sender.textContent=peer.name+' ti invita a diventare amici.';box.append(sender);
        button('Accetta '+peer.name,async()=>{
          await request('/friends/mochi/accept',{name:peer.name});await account();
          notice.textContent='Ora tu e '+peer.name+' siete amici.';
        });
        button('Rifiuta invito di '+peer.name,async()=>{
          await request('/friends/mochi/remove',{name:peer.name,expectedStatus:'incoming'});await account();
          notice.textContent='Invito rifiutato.';
        });
      }
    }
    const balance=document.createElement('p');balance.className='life-total';balance.textContent='Le tue vite · '+energy.lives+' / '+energy.capacity;box.append(balance);
    if(energy.lastGiftFrom){
      const gift=document.createElement('p');
      gift.textContent=energy.lastGiftFrom+' ti ha donato una vita nelle ultime 24 ore.';
      box.append(gift);
      if($('panel').open&&!document.hidden&&token===sessionStorage.getItem(sessionKey)&&unreadGift(token,energy))
        seenGift={session:token,sender:energy.lastGiftFrom,until:Date.now()+86400000};
    }
    }
    if(section==='Viaggio'){
    if(!autoJourney.state())explain('I progressi restano sul telefono. Salva una copia online per ritrovarli su un altro dispositivo.');
    if(cloud){
      const backup=document.createElement('p');
      const readable=readableJourney(cloud.progress);
      backup.textContent=cloud.progress&&!readable?'Copia online incompatibile. Puoi sostituirla con il viaggio su questo telefono.':cloud.progress?'Copia online · livelli completati: '+cloud.progress.complete:'Nessuna copia online del viaggio.';
      function compareJourneys(){
        const grid=document.createElement('div');grid.className='journey-pair';
        for(const [name,data] of [['Telefono',journeySnapshot()],['Online',cloud.progress]]){
          const card=document.createElement('section'),heading=document.createElement('strong');
          heading.textContent=name;card.append(heading);
          const stars=Object.values(data.levelStars||{}).reduce((a,b)=>a+b,0);
          for(const [label,value] of [['Livelli',data.complete],['Stelle',stars],['Bottoni',data.gems??0],['Costumi',data.owned?.length??0],['Accessori',data.trinkets?.length??0]]){
            const row=document.createElement('div'),number=document.createElement('b');
            number.textContent=value;row.append(label,number);card.append(row);
          }
          grid.append(card);
        }
        box.append(grid);
      }
      if(readable)compareJourneys();else box.append(backup);
      function reviewCopy(label, description, apply){
        box.replaceChildren();
        showAccountName();
        if(readable){explain(description);compareJourneys()}
        else for(const text of [description,
          'Su questo telefono · '+complete+' livelli completati · '+amberButtons(gems),
          readable?'Copia online · '+cloud.progress.complete+' livelli completati · '+amberButtons(cloud.progress.gems??0):cloud.progress?'Copia online incompatibile':'Prima copia online']){
          const line=document.createElement('p');line.textContent=text;box.append(line);
        }
        button('Annulla',account);button(label,apply);box.append(notice);
      }
      async function upload(automatic=false){
        const owner=token;
        const progress=journeySnapshot();
        const sent=journeyContent(progress);
        try {
          await request('/progress/mochi',{version:cloud.version,progress},'PUT');
        } catch(error) {
          if(error.status===409){
            await account();notice.textContent='La copia online è cambiata. Confronta di nuovo i progressi.';
            return;
          }
          if(error.status>0 && error.status<500)throw error;
          let latest;
          try {
            latest=await request('/progress/mochi');
          } catch(checkError) {
            if(checkError.status===401)throw checkError;
            throw Error('Salvataggio online da verificare. Riapri il profilo quando torna la connessione.');
          }
          if(latest.version!==cloud.version+1 || journeyContent(latest.progress)!==sent){
            await account();notice.textContent='Confronta di nuovo i progressi prima di salvare.';
            return;
          }
        }
        if(sessionStorage.getItem(sessionKey)!==owner)return;
        if(automatic===true||autoJourney.state()){
          autoJourney.enable(cloud.version+1);
          const current=journeySnapshot();
          if(journeyContent(current)!==sent)autoJourney.changed(current);
        }
        await account();
        if(automatic!==true)notice.textContent='Viaggio salvato online.';
      }
      const sync=autoJourney.state();
      if(sync){
        const label=document.createElement('p');
        label.id='journeySyncStatus';label.dataset.syncId=sync.id;label.setAttribute('role','status');
        label.textContent=autoJourney.statusText(sync);
        label.refreshConflict=remote=>{if(remote.version>cloud.version){cloud=remote;draw()}};
        label.refreshExpired=renewSession;
        if(sync.conflict)label.className='sync-warning';
        box.append(label);
      }else button('Attiva salvataggio automatico',()=>reviewCopy('Attiva e salva',
        'Usare il viaggio di questo telefono come copia online e aggiornarlo dopo i prossimi progressi?',()=>upload(true)));
      button(sync?.conflict?'Conserva la copia del telefono':'Salva viaggio online',()=>cloud.progress
        ? reviewCopy('Sostituisci copia online','Il viaggio su questo telefono sostituirà la copia online.',upload)
        : reviewCopy('Crea copia online','Salvare il viaggio di questo telefono in questo account?',upload));
      if(readable)button(sync?.conflict?'Conserva la copia online':'Ripristina viaggio online',()=>reviewCopy('Usa il viaggio online',
        'La copia online sostituirà il viaggio e il tentativo in corso su questo telefono.',async()=>{
          const confirmation=box.querySelector('button:last-of-type');
          const local=JSON.stringify(journeySnapshot());
          const latest=await request('/progress/mochi');
          if(!confirmation?.isConnected||!$('panel').open)return;
          if(local!==JSON.stringify(journeySnapshot())){
            await account();notice.textContent='Il viaggio sul telefono è cambiato. Confronta di nuovo i progressi.';return;
          }
          if(latest.version!==cloud.version){
            await account();notice.textContent='La copia online è cambiata. Confronta di nuovo i progressi.';return;
          }
          writeJourneyItem(realSave,JSON.stringify({bookReveals:[],knownBlocks:[],...cloud.progress}));
          if(autoJourney.state())autoJourney.enable(latest.version);
          discardAttempt();location.reload();
        }));
      if(sync)button('Disattiva salvataggio automatico',async()=>{autoJourney.disable();await account()}).classList.add('quiet');
    }
    }
    if(section==='Amici'){
    const name=input('Nome dell’amico');name.placeholder='Almeno 3 caratteri';

    const results=document.createElement('div');
    button('Cerca giocatori',async()=>{
      results.replaceChildren();
      const prefix=name.value.trim();
      if(prefix.length<3){notice.textContent='Scrivi almeno tre caratteri del nome.';return}
      const found=await request('/friends/mochi/search',{prefix});
      if(!found.players.length){notice.textContent='Nessun giocatore trovato.';return}
      for(const player of found.players){
        if(player.status==='available'){
          const invite=document.createElement('button');invite.className='wood';
          invite.textContent='Invita '+player.name;
          invite.onclick=async()=>{invite.disabled=true;try{await request('/friends/mochi/invite',{name:player.name});await account()}catch(error){notice.textContent=error.message;invite.disabled=false}};
          results.append(invite);
        }else{
          const info=document.createElement('p');
          info.textContent=player.name+' · '+({incoming:'Ti ha invitato',outgoing:'Invito inviato',friend:'Amico'}[player.status]);
          results.append(info);
        }
      }
    });
    results.className='found-players';box.append(results);
    if(list.players.some(peer=>peer.status==='friend')){
      const limits=document.createElement('p');
      limits.textContent='Puoi donare tre vite in 24 ore, una per amico.';
      if(Number.isInteger(energy.giftsRemaining))limits.textContent+=' Donazioni disponibili: '+energy.giftsRemaining+' su 3.';
      box.append(limits);
    }
    for(const peer of list.players){
      if(peer.status==='incoming')continue;
      const row=document.createElement('p');row.className='peer';row.textContent=peer.name+' · '+({incoming:'Ti ha invitato',outgoing:'Invito inviato',friend:'Amico'}[peer.status]);box.append(row);
      const alreadyGiven=energy.giftsSentTo?.includes(peer.name);
      if(peer.status==='friend' && alreadyGiven)row.textContent+=' · Vita donata nelle ultime 24 ore';
      if(peer.status==='friend' && !alreadyGiven && energy.giftsRemaining!==0 && energy.lives>0){
        const requestId=newJourneyId();
        button('Dona una vita a '+peer.name,async()=>{
          const sender=token, gift={name:peer.name,requestId};
          const uncertain=error=>!error.status||error.status>=500;
          try{
            await request('/lives/mochi/give',gift);
          }catch(error){
            if(!uncertain(error)||sessionStorage.getItem(sessionKey)!==sender)throw error;
            try{
              await request('/lives/mochi/give',gift);
            }catch(retryError){
              if(!uncertain(retryError)||sessionStorage.getItem(sessionKey)!==sender)throw retryError;
              throw Error('Conferma del dono in attesa. Quando torna la connessione, riprova per verificare.');
            }
          }
          try{
            await account();
          }catch(error){
            if(!uncertain(error)||sessionStorage.getItem(sessionKey)!==sender)throw error;
            notice.textContent='Vita donata a '+peer.name+'. Riapri il passaporto per aggiornare il saldo.';
            return;
          }
          notice.textContent='Vita donata a '+peer.name+'.';
        });
      }
      const removeLabel={outgoing:'Ritira invito a ',friend:'Rimuovi dagli amici: '}[peer.status];
      async function removePeer(){
        await request('/friends/mochi/remove',{name:peer.name,expectedStatus:peer.status});
        await account();
        notice.textContent=peer.status==='friend'?'Amicizia rimossa.':'Invito ritirato.';
      }
      button(removeLabel+peer.name,()=>{
        if(peer.status!=='friend')return removePeer();
        box.replaceChildren();
        const prompt=document.createElement('p');
        prompt.textContent='Rimuovere '+peer.name+' dagli amici di Mochi Escape? Per scambiarvi altre vite dovrete accettare un nuovo invito.';
        box.append(prompt);button('Annulla',account);button('Rimuovi amicizia',removePeer);box.append(notice);
      });
    }
    button('Aggiorna',account);
    }
    if(section==='Sicurezza'){
    explain('Crea e conserva il codice di recupero. È l’unico modo per reimpostare la password senza email.');
    button('Codice di recupero',()=>{
      box.replaceChildren();
      const password=input('Conferma la password','password');password.autocomplete='current-password';
      notice.textContent='Conserva il codice fuori dal telefono. Crearne uno nuovo sostituisce il precedente.';
      button('Indietro',account);
      button('Genera codice',async()=>{
        const result=await request('/account/code',{password:password.value});
        password.value='';
        if(!password.isConnected||!$('panel').open)return;
        showRecovery(result.code,account);
      });
      box.append(notice);
    });
    button('Cambia password',()=>{
      box.replaceChildren();
      const old=input('Password attuale','password'),next=input('Nuova password (12–128 caratteri)','password');
      old.autocomplete='current-password';next.autocomplete='new-password';
      notice.textContent='Gli altri dispositivi dovranno accedere di nuovo. Dopo il cambio potrai generare un nuovo codice di recupero.';
      button('Annulla',account);
      button('Salva password',async()=>{
        await request('/account/password',{password:old.value,newPassword:next.value});
        await account();notice.textContent='Password aggiornata.';
      });
      box.append(notice);
    });
    button('Elimina account',()=>{
      box.replaceChildren();
      const explanation=document.createElement('p');
      explanation.textContent='Eliminerai definitivamente il profilo di Mochi Escape, i progressi online, le vite, le amicizie e gli inviti. Un nuovo account con lo stesso nome avrà un inventario vuoto. I dati del viaggio su questo telefono si gestiscono separatamente.';
      box.append(explanation);
      const password=input('Conferma la password','password');
      button('Annulla',account);
      button('Elimina definitivamente',async()=>{
        await request('/account/delete',{password:password.value});
        autoJourney.disable();sessionStorage.removeItem(sessionKey);updatePlayWardrobe(null,[]);token=null;login();notice.textContent='Account eliminato.';
      });
      box.append(notice);
    });
    button('Esci dall’account',async()=>{await request('/logout',{});token=null;autoJourney.disable();sessionStorage.removeItem(sessionKey);updatePlayWardrobe(null,[]);login()});
    }
    box.append(notice);
    }
    draw();
  }
  async function openConnected(){
    const owner=token;
    box.replaceChildren(notice);
    notice.textContent='Apertura del passaporto…';
    try{
      await account();
      if(token===owner)notice.textContent='';
    }catch(error){
      if(!box.isConnected||sessionStorage.getItem(sessionKey)!==owner||token!==owner)return;
      const sync=autoJourney.state();
      notice.textContent=sync?.conflict?'Confronta le due copie del viaggio quando torna la connessione.':
        sync?.pending?'Il viaggio è salvato sul telefono. La copia online è in attesa.':
        'Il servizio account è irraggiungibile. Puoi continuare a giocare su questo telefono.';
      box.replaceChildren(notice);
      button('Riprova la connessione',()=>{autoJourney.retry();return openConnected()});
    }
  }
  action('Chiudi',closePanel);
  if(autoJourney.state()?.expired)renewSession();
  else if(token)openConnected();else login(signup);
}
function showProfile(){
  const current=Math.min(complete+1,Radura.levels.length);
  $('roomTitle').textContent='Il passaporto di Lea';
  const card=document.createElement('article');card.className='passport';
  const portrait=new Image();portrait.src=outfitFrame(1,0);portrait.alt='Lea';
  const name=document.createElement('h3');name.textContent=Archipelago.regions[Archipelago.at(current-1)].name;
  const stats=document.createElement('p');stats.textContent='Livello '+current+' · '+Object.values(friends).filter(isSaved).length+' di '+Object.keys(friends).length+' Mochi salvati';
  const note=document.createElement('small');
  const accountAvailable=Boolean(window.MochiPlayers)||location.protocol==='https:'||(['localhost','127.0.0.1'].includes(location.hostname)&&location.protocol==='http:');
  if(previewMode!=='real')note.textContent='Profilo di prova · Salvataggio personale separato';
  else note.textContent=accountAvailable?'Viaggio salvato su questo telefono':'Gioco offline · I progressi sono salvati su questo telefono.';
  const reset=document.createElement('button');reset.className='wood';reset.textContent='Ricomincia dal livello 1';
  reset.onclick=()=>{
    dialog('Un nuovo viaggio?');
    $('panelBody').textContent='Ripartirai dal Bosco con Lea. Sul telefono perderai livelli, stelle, bottoni d’ambra, Mochi salvati e capi comprati con i bottoni.';
    if(accountAvailable && sessionStorage.getItem('mochi-player-session')){
      const online=document.createElement('p');
      online.textContent='Se hai già salvato una copia online, potrai ritrovarla in Salvataggi. Il salvataggio automatico verrà disattivato.';
      $('panelBody').append(online);
    }
    action('Conserva i progressi',closePanel);action('Riparti dal livello 1',()=>{
      try{
        autoJourney.disable();
        discardAttempt();
        for(const key of ['mochi-scene-win','mochi-scene-lost','mochi-gate-scene'])localStorage.removeItem(key);
        writeJourneyItem(saveKey,JSON.stringify({knownBlocks:[],bookReveals:[],complete:0,friend:null,owned:['classic'],look:'classic',hat:'none',neck:'none'}));
      }catch{dialog('Salvataggio non disponibile');$('panelBody').textContent='Riapri il profilo e riprova.';action('Chiudi',closePanel);return}
      location.reload();
    });
  };
  const companion=document.createElement('button');companion.className='passport-friend';
  const mate=friends[equipped];companion.textContent=mate?'In squadra · '+mate.name:'Libro dei Mochi';
  if(mate){const img=new Image();img.src='assets/'+equipped+'.webp';img.alt='';companion.prepend(img)}
  companion.onclick=()=>{const cast=Object.keys(friends).sort((a,b)=>friends[a].at-friends[b].at);albumPage=Math.max(0,Math.floor(cast.indexOf(equipped)/4));tab('mochi')};
  const lifeStrip=document.createElement("div");lifeStrip.className="profile-lives";lifeStrip.hidden=true;
  let requestId=0;
  async function updateLives(){
    if(refreshProfileLives!==updateLives)return;
    const id=++requestId;
    clearTimeout(profileLifeTimer);
    if(document.hidden||$('home').hidden||$('panel').open||previewMode!=='real'||!card.isConnected)return;
    const session=sessionStorage.getItem('mochi-player-session');
    const active=()=>refreshProfileLives===updateLives&&id===requestId&&card.isConnected&&!document.hidden&&!$('panel').open&&session===sessionStorage.getItem('mochi-player-session');
    let energy;
    if(session){
      try{
        const res=await playerFetch('/lives/mochi',{headers:{Authorization:'Bearer '+session},cache:'no-store'});
        if(!res.ok)throw Error();
        energy=await res.json();
        if(!Number.isInteger(energy.lives))throw Error();
      }catch{
        if(active()){
          lifeStrip.hidden=false;lifeStrip.textContent='Saldo vite non disponibile';
          profileLifeTimer=setTimeout(updateLives,60000);
        }
        return;
      }
    }else energy=guestEnergy();
    if(!active())return;
    clearUnusedReminder(energy);
    const total=document.createElement('strong');
    total.textContent='Vite '+energy.lives+'/'+(energy.capacity||5);
    lifeStrip.hidden=false;lifeStrip.replaceChildren(total);
    if(!energy.nextAt){
      if(session)profileLifeTimer=setTimeout(updateLives,60000);
      return;
    }
    const timer=document.createElement('span'),pollAt=Date.now()+60000;
    timer.setAttribute('role','timer');
    lifeStrip.append(timer);
    function tick(){
      if(!active())return;
      const now=Date.now(),left=energy.nextAt-now;
      if(left<=0){
        timer.textContent='Verifica in corso';
        profileLifeTimer=setTimeout(updateLives,session?5000:1000);
        return;
      }
      const seconds=Math.ceil(left/1000);
      timer.textContent='Prossima vita tra '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
      const refreshAt=session?Math.min(pollAt,energy.nextAt):energy.nextAt;
      if(now>=refreshAt){updateLives();return}
      const delay=(left-1)%1000+1;
      profileLifeTimer=setTimeout(now+delay>=refreshAt?updateLives:tick,Math.min(delay,refreshAt-now));
    }
    tick();
  }
  card.className='travel-pass';
  $('roomTitle').textContent='';
  const cover=document.createElement('header');
  const label=document.createElement('div');label.append(name,stats,lifeStrip,companion);
  cover.append(portrait,label);card.append(cover);
  const linked=!!sessionStorage.getItem('mochi-player-session');
  function entry(icon,title,detail,fn){
    const item=document.createElement('button'),art=new Image(),copy=document.createElement('span');
    const heading=document.createElement('strong'),caption=document.createElement('small');
    art.src='islands/charm-'+icon+'.webp';art.alt='';
    heading.textContent=title;caption.textContent=detail;copy.append(heading,caption);
    item.append(art,copy);item.onclick=fn;card.append(item);
    return item;
  }
  function visit(section,create=false){
    openPlayerAccount(null,section,create);
    $('panel').addEventListener('close',()=>{if(card.isConnected)tab('account')},{once:true});
  }
  if(accountAvailable){
    const tile=entry('homeTab',linked?'Salvataggi':'Crea account',linked?'Salva o recupera il viaggio online':'Salva online senza email',()=>visit('Viaggio',!linked));
    const sync=autoJourney.state();
    if(sync){tile.id='profileSync';autoJourney.describeTile(tile,sync)}
    entry('friends','Amici e vite',linked?'Invita giocatori e dona vite':'Con un account puoi donare vite',()=>visit('Amici'));
    const access=entry('hint',linked?'Sicurezza':'Accedi',linked?'Password e recupero':'Ho già un account Mochi',()=>visit(linked?'Sicurezza':'Viaggio'));
    if(!linked)tile.after(access);
  }else card.append(note);
  const extras=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent='Storia e tutorial';extras.append(summary);
  const replay=document.createElement('button');replay.className='wood';replay.textContent='Rivedi l’inizio';replay.onclick=()=>openComic();
  extras.append(replay);
  const end=replay.cloneNode();end.textContent=complete>=75?'Rivedi la festa':'Anteprima del finale';
  end.onclick=()=>celebrateHome(complete>=75?bestStars(74):0,0,complete<75);extras.append(end);
  if(complete>=75){const park=replay.cloneNode();park.textContent='Parco dell’amicizia';park.onclick=openPark;extras.append(park)}
  const tutorial=document.createElement('button');
  tutorial.className='wood';tutorial.textContent='Rivedi il tutorial';
  tutorial.onclick=()=>{sessionStorage.setItem('mochi-replay-tutorial','1');location.reload()};
  extras.append(tutorial);card.append(extras);
  if(previewMode==='real'){
    const manage=document.createElement('details'),caption=document.createElement('summary');
    caption.textContent='Gestisci dati locali';manage.append(caption,reset);card.append(playerDataGuide(),manage)
  }$('roomContent').append(card);
  refreshProfileLives=updateLives;queueMicrotask(updateLives);
}
$('profileButton').onclick=()=>{
  const hasSocialNotice=Boolean($('profileButton').dataset.socialNotice);
  tab('account');
  if(hasSocialNotice)openPlayerAccount(null,'Amici');
};

function emporium(){
  $('roomTitle').textContent='Il bazar del viaggio';
  const scene=document.createElement('article');scene.className='emporium';
  const wallet=document.createElement('p');wallet.className='amber-wallet';wallet.textContent=amberButtons(gems);scene.append(wallet);
  if(previewMode==='real' && sessionStorage.getItem('mochi-player-session')){
    const recover=document.createElement('button');recover.className='wood';recover.textContent='Recupera costumi Google Play';
    recover.id='playRestore';recover.hidden=!MochiPlayShop.canRestore();
    const message=document.createElement('p');message.setAttribute('role','status');
    window.MochiPlay && MochiPlayShop.refresh();
    recover.onclick=async()=>{
      window.MochiPlay && MochiPlayShop.refresh(true);
      recover.disabled=true;
      try{
        const current=playRecovery;
        const sameSession=current && current.session===sessionStorage.getItem('mochi-player-session');
        if(sameSession)current.manual=true;
        const count=await (sameSession?current.result:recoverPlayWardrobe());
        if(scene.isConnected){
          tab('shop');
          message.textContent=count?'I costumi acquistati sono disponibili in Sartoria.':'Nessun costume acquistato con questo account.';
          $('playShopStatus').textContent=message.textContent;
        }
      }catch(error){message.textContent=error.message}finally{recover.disabled=false}
    };
    message.id='playShopStatus';scene.append(recover,message);
    if(window.MochiPlay){
      const pending=document.createElement('p');pending.id='playPendingStatus';
      pending.setAttribute('role','status');MochiPlayShop.showPending(pending);scene.append(pending);
    }
  }
  const items=[...coats.filter(c=>c.price).map(c=>({...c,group:'look'})),...Wardrobe.accessories];
  for(const [group,heading] of [['look','Costumi'],['hat','Copricapi'],['neck','Sciarpe e spille']]){

    const available=items.filter(item=>item.group===group&&!ownsItem(item.id));
    if(!available.length)continue;
    const shelf=document.createElement('div');shelf.className='amber-shelf';shelf.dataset.group=group;scene.append(shelf);
    const title=document.createElement('h3');title.textContent=heading;shelf.append(title);
    const grid=document.createElement('div');grid.className='amber-grid';shelf.append(grid);
    for(const item of available){
      const price=item.price||trinketPrices[item.id];
      const card=document.createElement('button');card.className='wood';
      const portrait=new Image();portrait.alt='';portrait.src=item.image||Wardrobe.frame({look:item.id,hat:'none',neck:'none'},1,0,640);
      const label=document.createElement('strong');label.textContent=item.name;
      const cost=document.createElement('span');cost.className='amber-price';cost.textContent=String(price);cost.setAttribute('aria-label',amberButtons(price));
      card.setAttribute('aria-label',item.name+', '+amberButtons(price));card.append(label,portrait,cost);grid.append(card);
      card.onclick=()=>{
        dialog(item.name,'marketScene');const preview=portrait.cloneNode();preview.className='amber-preview';
        const enough=gems>=price;
        const details=document.createElement('p');
        if(enough)details.append('Costo: ',amberAmount(price),document.createElement('br'),'Dopo l’acquisto: ',amberAmount(gems-price));
        else details.append('Costo: ',amberAmount(price),document.createElement('br'),
          'Ti mancano ',amberAmount(price-gems),'. Ogni nuova stella in un livello vale un bottone.');
        $('panelBody').append(preview,details);
        action('Indietro',closePanel);
        if(!enough)action('Vai alla mappa',()=>{closePanel();tab('home')});
        window.MochiPlay && MochiPlayShop.offer(item,$('panelActions'));
        if(enough)action('Acquista',()=>{
          if(!$('panel').open||!details.isConnected||ownsItem(item.id)||gems<price)return;
          const inventory=group==='look'?owned:trinkets;
          inventory.push(item.id);gems-=price;
          if(!save()){
            inventory.pop();gems+=price;
            details.setAttribute('role','status');
            details.replaceChildren('Acquisto non salvato. Hai ancora ',amberAmount(gems),'. Puoi riprovare per ',amberAmount(price),'.');
            return;
          }
          closePanel();tab('shop');
        });
      };
    }
  }
  if(items.every(item=>ownsItem(item.id)))scene.append('Hai già tutto nel Bazar. Trovi i tuoi acquisti in sartoria.');
  $('roomContent').append(scene);
}
function tailor(){
  refreshTailorInventory=Wardrobe.show($('roomContent'),$('roomTitle'),{look,hat,neck},outfit=>{
    const previous={look,hat,neck},accessories={...baseAccessories};
    ({look,hat,neck}=outfit);
    if(look==='classic')Object.assign(baseAccessories,{hat,neck});
    if(!save()){
      ({look,hat,neck}=previous);
      Object.assign(baseAccessories,accessories);
      dialog('Cambio non salvato');
      $('panelBody').textContent='Lea ha tenuto il completo di prima. Controlla lo spazio sul telefono e riprova.';
      action('Torna in sartoria',closePanel);
      return false;
    }
    document.body.dataset.look=look;
    return true;
  },baseAccessories,ownsItem);
}
const outcomeTurn={win:0,lost:0};
for(const kind of Object.keys(outcomeTurn)){
  try{const n=Number(localStorage.getItem('mochi-scene-'+kind));if(Number.isInteger(n)&&n>=0&&n<3)outcomeTurn[kind]=n}catch{}
}
function dialog(title,kind='plain',scene=null){

  $('panel').querySelector('.rescue-pair')?.remove();
  delete $('panel').dataset.rescue;
  if((kind==='win'||kind==='lost')&&level().friend){
    const id=level().friend,pair=document.createElement('div');pair.className='rescue-pair';
    const lea=new Image(),pal=new Image();lea.src=outfitFrame(1,0);lea.alt='Lea';
    pal.src=kind==='lost'?'islands/waiting-'+id+'.webp':'assets/'+id+'.webp';pal.alt=friends[id].name;
    pair.append(lea,pal);$('panelArt').append(pair);$('panel').dataset.rescue=id;
  }
  delete $('panel').dataset.crossing;
  const region=String(scene?.region??$('stage').dataset.region??0);
  $('panel').dataset.region=region;
  if(Object.hasOwn(outcomeTurn,kind)){
    const n=scene?.variant??outcomeTurn[kind];$('panel').dataset.variant=n;
    $('panel').style.setProperty('--diorama','url("islands/outcome-'+(region==='0'?'':region+'-')+kind+'-'+n+'.webp")');
    if($('panel').dataset.rescue){
      const variant=kind==='lost'?(n===1?2:n):n;
      const art='islands/outcome-'+(region==='0'?'':region+'-')+kind+'-'+variant+'.webp';
      const first=$('panelArt').querySelector('.rescue-pair img');
      if(kind==='win'&&level().friend==='luma'){
        first.src='islands/oria-freed.webp';first.alt='Lea libera Oria dalla gabbia innevata';first.nextElementSibling.remove();first.parentElement.classList.add('painted-rescue')
      }else first.src=art;
    }
    if(!scene){
      outcomeTurn[kind]=(n+1)%3;
      try{localStorage.setItem('mochi-scene-'+kind,String(outcomeTurn[kind]))}catch{}
    }
  }else{delete $('panel').dataset.variant;$('panel').style.removeProperty('--diorama')}
  $('panel').dataset.kind=kind;
  $('panel').style.setProperty('--vista',$('stage').style.getPropertyValue('--vista')||'url("islands/horizon-0.webp")');
  delete $('panel').dataset.outcome;
  $('panel').classList.remove('friendFolio');
  $('panelTitle').textContent=title;$('panelBody').replaceChildren();$('panelActions').replaceChildren();if(!$('panel').open)$('panel').showModal();
}
function action(label,fn){const btn=document.createElement('button');btn.className='wood';btn.textContent=label;btn.onclick=fn;$('panelActions').append(btn)}
function closePanel(){$('panel').close()}
function collection(inLevel){
  dialog(inLevel?'Chi aiuta Lea?':'Gli amici di Lea',inLevel?'team':'plain');
  if(inLevel){
    const summary=document.createElement('p');summary.textContent=Object.values(friends).some(isSaved)?'Scegli un compagno. Puoi usare un potere per tentativo.':'Gli amici salvati ti aiuteranno qui. Trovi Timo al livello '+friends.mochi.at+'.';$('panelBody').append(summary)
  }
  friendCards($('panelBody'),inLevel,()=>collection(inLevel));
  action('Chiudi',closePanel);
}
function friendCards(container,inLevel,refresh){
  const cast=Object.entries(friends).sort((a,b)=>a[1].at-b[1].at);
  const perPage=4,count=Math.ceil(cast.length/perPage);
  const list=document.createElement('div');list.className=inLevel?'supportList':'bookSpread';container.append(list);
  const visible=inLevel?cast.filter(([,f])=>isSaved(f)):cast.slice(albumPage*perPage,(albumPage+1)*perPage);
  function makeCard([id,f],preview=false){
    const locked=!isSaved(f),card=document.createElement('button');
    card.className=inLevel?'friendCard':'friendCard portraitCard';
    card.disabled=inLevel&&locked;
    card.setAttribute('aria-pressed',String(id===equipped));card.dataset.locked=String(locked);
    card.innerHTML='<img src="'+(locked?'islands/waiting-':'assets/')+id+'.webp" alt=""><span><strong>'+f.name+'</strong><small>'+(locked?'Livello '+f.at:id===equipped?'In squadra':f.ability)+'</small></span>';
    card.setAttribute('aria-label',f.name+' · '+(locked?'Da salvare al livello '+f.at:f.ability));
    if(!inLevel){
      if(locked||rescued.has(id)){
        const seal=document.createElement('i');seal.className='friend-seal';seal.ariaHidden='true';
        seal.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M7 11V8a5 5 0 0110 0v3"/><rect x="4" y="10" width="16" height="12" rx="4"/><path d="M12 15v3"/></svg>';card.append(seal);
        if(!locked&&!preview){card.classList.add('opening-seal');requestAnimationFrame(()=>{if(card.isConnected){rescued.delete(id);save()}})}
      }
      if(locked)card.querySelector('small').textContent='Da liberare · Liv. '+f.at;
    }
    card.onclick=()=>{
      if(inLevel){
        if(!powerUsed){equipped=id;save();render()}
        showCompanion(id);return
      }
      dialog(f.name);
      $('panel').classList.add('friendFolio');
      const portrait=new Image();portrait.src=(locked?'islands/waiting-':'assets/')+id+'.webp';portrait.alt='';
      const plate=document.createElement('div');plate.className='folioPortrait';plate.append(portrait);
      const ability=document.createElement('section');ability.className='folioAbility';
      const abilityName=document.createElement('strong');abilityName.textContent=f.ability;
      const abilityText=document.createElement('p');abilityText.textContent=f.description;
      const state=document.createElement('p');state.className='folioStatus';
      state.textContent=locked?'Da salvare al livello '+f.at:id===equipped?'In squadra con Lea':'Amico salvato';
      ability.append(abilityName,abilityText,state);
      $('panelBody').append(plate,ability);
      if(!locked)Wardrobe.albumPortrait(plate,portrait,id,f.name);
      if(!locked&&id!==equipped)action('In squadra con Lea',()=>{equipped=id;save();closePanel();refresh()});
      action('Chiudi',closePanel);
    };
    return card;
  }
  list.append(...visible.map(entry=>makeCard(entry)));
  if(inLevel)return;
  let start=null,drag=false,turn=null,busy=false;
  const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  let bookFrame=0,pendingFold=0,prepared=null;
  function clearTurn(){cancelAnimationFrame(bookFrame);bookFrame=0;
    if(turn){turn.stack.remove();turn=null}
  }
  function prepare(next){
    if(turn?.next===next)return;
    clearTurn();
    if(next<0||next>=count||next===albumPage)return;
    if(prepared?.next===next&&prepared.w===list.clientWidth&&prepared.h===list.clientHeight){
      turn=prepared;prepared=null;list.append(turn.stack);paint(0);return;
    }
    prepared=null;
    turn=buildTurn(next);list.append(turn.stack);paint(0);
  }
  function buildTurn(next){
    const direction=Math.sign(next-albumPage),stack=document.createElement('div');
    stack.className='turn-stack';stack.inert=true;stack.setAttribute('aria-hidden','true');
    const nextPage=document.createElement('div');nextPage.className='bookSpread paper-destination';
    nextPage.append(...cast.slice(next*perPage,(next+1)*perPage).map(entry=>makeCard(entry,true)));
    // Both faces use the same measured spread as the stationary portraits.
    const style=getComputedStyle(list),w=list.clientWidth,h=list.clientHeight;
    function sizeSpread(spread){Object.assign(spread.style,{width:w+'px',height:h+'px',padding:style.padding,boxSizing:'border-box',aspectRatio:'auto'})}
    sizeSpread(nextPage);
    const front=list.cloneNode(true),back=nextPage.cloneNode(true);
    function surface(page){
      const layer=document.createElement('div'),light=document.createElement('i');
      layer.className='folio-surface';page.className='bookSpread folio-print';
      sizeSpread(page);light.className='folio-light';layer.append(page,light);return layer;
    }
    // A printed half-sheet only needs the portraits on that side. Keep grid slots stable.
    for(const [spread,column] of [[front,direction>0?1:0],[back,direction>0?0:1]]){
      Array.from(spread.children).forEach((card,i)=>{
        if(i%2!==column)card.replaceWith(document.createElement('span'))
      })
    }
    nextPage.style.clipPath=direction>0?'inset(0 0 0 50%)':'inset(0 50% 0 0)';
    stack.append(nextPage);
    // Trace the sheet in image coordinates, including the curved corners and gutter.
    const wide=style.backgroundImage.includes('folio-007');
    const ratio=wide?790/617:866/1299,iw=Math.min(w,h*ratio),ih=iw/ratio;
    const oy=(h-ih)/2,spine=w*.5,edge=iw*(wide ? .445 : .409);
    const top=wide ? .052 : .026,bottom=wide ? .865 : .900;
    function paperEdge(side){
      const xy=(u,v)=>(spine+side*u*edge)+' '+(oy+ih*v);
      return 'path("M '+xy(0,top+.018)+' Q '+xy(.045,top)+' '+xy(.23,top)+' L '+xy(.85,top+.003)+' Q '+xy(1,top+.004)+' '+xy(1,top+.052)+' L '+xy(1,bottom-.044)+' Q '+xy(1,bottom)+' '+xy(.88,bottom)+' Q '+xy(.44,bottom-.013)+' '+xy(.10,bottom)+' Q '+xy(.035,bottom)+' '+xy(0,bottom+.01)+' Z")';
    }
    const bands=[],bandCount=16;
    for(let i=0;i<bandCount;i++){
      const rect=document.createElement('div'),page=surface(front.cloneNode(true)),reverse=surface(back.cloneNode(true));
      rect.style.zIndex=String(2+i);rect.className='turn-ribbon';rect.append(page,reverse);stack.append(rect);
      const u=i/bandCount,v=(i+1)/bandCount,source=spine+direction*edge*(direction>0?u:v);
      for(const [layer,x] of [[page,source],[reverse,w-source-edge/bandCount]]){
        Object.assign(layer.style,{left:-x+'px',width:w+'px',height:h+'px',clipPath:paperEdge(layer===page?direction:-direction)});
      }
      Object.assign(rect.style,{top:'0px',height:h+'px',width:(edge/bandCount+.5)+'px'});
      page.style.top=reverse.style.top='0px';bands.push({rect,page,reverse,u,v});
    }
    return {stack,next,direction,w,h,spine,edge,bands,amount:0};
  }
  function paint(amount){
    if(!turn)return;const {direction,spine,edge,h,bands}=turn;turn.amount=amount;
    const theta=Math.PI*amount,bend=-2.18*Math.sin(theta);
    function coordinate(u){
      const x=bend?(Math.sin(theta+bend*(u-.5))-Math.sin(theta-bend*.5))/bend:u*Math.cos(theta);
      return spine+direction*edge*x;
    }
    for(const {rect,page,reverse,u,v} of bands){
      const x=coordinate(u),y=coordinate(v),angle=theta+bend*((u+v)/2-.5),front=Math.cos(angle)>=0;
      if(page.hidden===front)page.hidden=!front;
      if(reverse.hidden!==front)reverse.hidden=front;
      
      const depth=s=>bend?(Math.cos(theta-bend*.5)-Math.cos(theta+bend*(s-.5)))/bend:s*Math.sin(theta);
      const near=Math.min(x,y)===x?u:v,far=near===u?v:u;
      const lift=.085*depth(near),rise=.22*h*.085*(depth(far)-depth(near));
      const scaleX=Math.max(.001,Math.abs(y-x)/(edge*(v-u)));
      rect.style.transform='matrix('+scaleX+','+rise/(edge*(v-u))+',0,'+(1-lift*.44)+','+Math.min(x,y)+','+(lift*h*.22)+')';
      (front?page:reverse).lastElementChild.style.opacity=String(.20*Math.sin(angle)**2);
    }
  }
  function settle(commit){
    if(!turn||busy)return;
    busy=true;const original=turn,from=turn.amount,to=commit?1:0,t0=performance.now();
    const duration=reduced()?0:Math.max(100,300*Math.abs(to-from));
    function tick(now){
      if(!list.isConnected||turn!==original)return;
      const t=duration?Math.min(1,(now-t0)/duration):1;
      paint(from+(to-from)*(1-(1-t)**3));
      if(t<1){requestAnimationFrame(tick);return}
      if(commit){albumPage=original.next;refresh()}else clearTurn();
      busy=false;
    }
    tick(t0);
  }
  // A WebView can interrupt a captured drag when the app loses focus.
  let gestureEvents=null;
  function detachGestureEvents(){gestureEvents?.abort();gestureEvents=null}
  function abandonGesture(){detachGestureEvents();if(!busy){start=null;drag=false;clearTurn()}}
  list.onpointerdown=e=>{
    if(!busy&&e.isPrimary&&e.button===0){abandonGesture();gestureEvents=new AbortController();
      window.addEventListener('pointermove',movePage,{signal:gestureEvents.signal});window.addEventListener('pointerup',releasePage,{signal:gestureEvents.signal});window.addEventListener('pointercancel',abandonGesture,{signal:gestureEvents.signal});window.addEventListener('blur',abandonGesture,{once:true,signal:gestureEvents.signal});
      document.addEventListener('visibilitychange',()=>{if(document.hidden)abandonGesture()},{signal:gestureEvents.signal});start={id:e.pointerId,x:e.clientX,y:e.clientY,card:e.target.closest('.portraitCard')};drag=false}
  };
  function movePage(e){
    if(!start||e.pointerId!==start.id)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(!drag&&Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){abandonGesture();return}
    if(!drag&&Math.abs(dx)>9){drag=true}
    if(!drag)return;
    prepare(albumPage-Math.sign(dx));
    if(turn){
      pendingFold=reduced()?0:Math.min(.99,Math.abs(dx)/(turn.w*.68));
      if(!bookFrame)bookFrame=requestAnimationFrame(()=>{bookFrame=0;if(turn)paint(pendingFold)})
    }
  };
  function releasePage(e){
    if(start?.id!==e.pointerId)return;
    detachGestureEvents();const dx=e.clientX-start.x,card=start.card;start=null;
    if(!drag&&e.pointerType==='touch'&&card&&card.contains(document.elementFromPoint(e.clientX,e.clientY))){
      e.preventDefault();card.click();drag=true;return;
    }
    if(bookFrame){cancelAnimationFrame(bookFrame);bookFrame=0;if(turn)paint(pendingFold)}
    if(drag)settle(Math.abs(dx)>Math.max(36,list.clientWidth*.16)&&turn?.direction===-Math.sign(dx));
  };
  list.onpointercancel=list.onlostpointercapture=e=>{
    if(e.type==='lostpointercapture'&&e.target!==list)return;
    if(start?.id!==e.pointerId)return;abandonGesture();
  };
  list.addEventListener('click',e=>{if(busy||(drag&&e.detail>0)){e.stopImmediatePropagation();e.preventDefault()}},true);
  const nav=document.createElement('nav');nav.className='bookTabs';nav.setAttribute('aria-label','Capitoli degli amici');
  for(let i=0;i<count;i++){
    const btn=document.createElement('button');btn.textContent=['Il primo viaggio','Lumi e gli amici'][i]||'Capitolo '+(i+1);
    btn.setAttribute('aria-pressed',String(albumPage===i));btn.onclick=()=>{if(!busy&&i!==albumPage){prepare(i);settle(true)}};nav.append(btn);
  }
  container.prepend(nav);
  const warm=()=>{
    if(count===2&&list.isConnected&&list.clientWidth&&!turn&&!start)
      prepared=buildTurn(1-albumPage);
  };
  if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:600});
  else setTimeout(warm,100);

}
function powerTargets(id,state,cell){
  const row=Math.floor(cell/6)*6;
  if(id==='riccio')return Array.from({length:6},(_,j)=>row+j).filter(i=>state[i]===9);
  if(state[cell]<=0)return [];
  if(id==='talpa'&&cell%6<5&&state[cell+1]>0)return [cell,cell+1];
  return [cell];
}
function showCompanion(id){
  const f=friends[id];
  dialog(f.name,'team');
  const profile=document.createElement('div');profile.className='power-profile';
  const face=new Image();face.src='assets/'+id+'.webp';face.alt=f.name;
  const copy=document.createElement('div'),name=document.createElement('strong'),description=document.createElement('p');
  name.textContent=f.ability;description.textContent=f.description;copy.append(name,description);
  profile.append(face,copy);$('panelBody').append(profile);
  abilityActions(true);action('Altri amici',()=>collection(true));action('Chiudi',closePanel)
}
function abilityActions(inLevel){
  if(!inLevel||!equipped)return;
  if(powerUsed){const note=document.createElement('p');note.textContent='Aiuto già usato in questo tentativo.';$('panelBody').append(note);return}
  const usable=equipped==='neve'?!!lastMove:equipped==='luma'?spent.size>0:equipped==='riccio'?board.includes(9):true;
  const f=friends[equipped];
  if(!usable){
    const detail=document.createElement('p');detail.className='power-condition';
    detail.textContent=equipped==='riccio'?'Qui non ci sono radici.':equipped==='luma'?'Posa prima un pezzo: Oria potrà rendertelo disponibile di nuovo.':'Posa prima un pezzo per poter annullare la mossa.';
    $('panelBody').append(detail);return
  }
  action('Usa '+f.ability,async()=>{
    if(phase!=='ready'||powerUsed)return;
    if(['bruma','talpa','riccio'].includes(equipped)){
      breaking=true;closePanel();$('message').textContent=equipped==='riccio'?'Tocca una riga con radici.':equipped==='talpa'?'Tocca il primo blocco della galleria.':'Tocca il blocco da spezzare.';return;
    }
    powerUsed=true;const serial=sequence;const id=equipped;phase='moving';closePanel();render();
    const target=id==='neve'?cells[level().start]:['luma','lontra'].includes(id)?buttons[0]:id==='lumi'?cells[position]:$('counter');
    await CompanionMagic.cast(id,['luma','lontra'].includes(id)?buttons:[target]);if(serial!==sequence)return;phase='ready';
    if(['mochi','lumi','lontra'].includes(equipped))bonus++;
    if(['luma','lontra'].includes(equipped))spent.clear();
    if(equipped==='neve'){board=lastMove.board;spent=lastMove.spent;moves=lastMove.moves;chosen=lastMove.chosen;lastMove=null}
    render();closePanel();$('message').textContent=f.name+' · '+f.ability;
    if(id==='lumi'){const move=findHint();if(move)showHintMove(move)}
  });
}
$('album').onclick=()=>tab('mochi');$('homeTab').onclick=()=>tab('home');$('tailorTab').onclick=()=>tab('tailor');$('shopTab').onclick=()=>tab('shop');$('support').onclick=()=>{if(phase==='ready'){breaking=false;collection(true)}};
$('leave').onclick=()=>{if(phase==='ended'||phase==='lost'){home();return}if(phase!=='ready')return;dialog('Lasci il sentiero?', 'leave');$('panelBody').textContent='I progressi del viaggio sono al sicuro.';action('Continua a giocare',closePanel);action('Torna alle isole',async()=>{
    closePanel();phase='leaving';const scene=$('stage');scene.inert=true;
    try{if(!matchMedia('(prefers-reduced-motion:reduce)').matches)await scene.animate([{opacity:1},{opacity:.12}],{duration:280,easing:'ease-in'}).finished}
    finally{scene.inert=false;home()}
  })};
$('again').onclick=()=>phase==='ended'?home():retryLevel();$('restart').onclick=()=>{if(phase!=='ready')return;dialog('Riparti dalla prima mossa?', 'restart');$('panelBody').textContent=level().title+' · Livello '+(index+1);action('Continua',closePanel);action('Riprova',()=>{closePanel();retryLevel()})};
new ResizeObserver(()=>{if(!$('scrollMap').hidden&&!$('home').hidden)Archipelago.map()}).observe($('trail'));
new ResizeObserver(()=>{if(!$('stage').hidden)Voyage.stage()}).observe($('stage'));
new ResizeObserver(()=>{if(!$('stage').hidden&&Number.isInteger(position)){stand(position);if(guestPosition!=null)placeGuest(guestPosition)}}).observe($('board'));
function exitCrossing(){
  const target=$('panel').dataset.crossing;if(target==null)return false;
  closePanel();travelRegion(Number(target));return true;
}
$('panel').addEventListener('cancel',e=>{if(phase==='saving'){e.preventDefault();return}if($('panel').dataset.crossing!=null){e.preventDefault();exitCrossing()}});
function handleBack(){
  if($('mochiPark')){$('mochiPark').closePark();return true}
  if($('leaComic')){$('leaComic').removeComic();return true}
  if(travelling||phase==='saving')return true;
  if($('panel').open){if(!exitCrossing())closePanel();return true}
  if(phase==='home'){if($('home').dataset.tab==='home')return false;tab('home');return true}
  if(phase==='ready')$('leave').click();
  else if(phase==='ended'||phase==='lost')home();
  return true;
}
$('chapter').onclick=Archipelago.guide;
$('preferences').onclick=Feedback.options;
let loadSerial=0;
function loadScene(){
  const ticket=++loadSerial,stage=$('stage'),overlay=$('travelLoad');
  overlay.hidden=true;
  const show=setTimeout(()=>{if(ticket===loadSerial)overlay.hidden=false},180);
  const urls=['--vista','--door'].map(key=>stage.style.getPropertyValue(key).slice(5,-2));
  Promise.all(urls.map(src=>{const img=new Image();img.src=src;return waitForSceneImage(img)})).finally(()=>{
    clearTimeout(show);if(ticket===loadSerial)overlay.hidden=true;
  });
}
document.body.dataset.look=look;
const interrupted=readAttempt();if(!interrupted)discardAttempt();home();
if(interrupted){
  dialog('Riprendiamo il sentiero?');
  $('panelBody').textContent='Livello '+(interrupted.index+1)+' · '+Radura.levels[interrupted.index].title+' · '+(6+interrupted.bonus-interrupted.moves)+(6+interrupted.bonus-interrupted.moves===1?' mossa rimasta':' mosse rimaste');
  const discardOnDismiss=()=>discardAttempt();
  $('panel').addEventListener('close',discardOnDismiss,{once:true});
  action('Al viaggio',closePanel);
  action('Riprendi',()=>{
    $('panel').removeEventListener('close',discardOnDismiss);
    closePanel();
    enter(interrupted.index,interrupted);
  });
}

if(replayTutorial){closePanel();learned.delete('first-piece');enter(0)}

function firstChapter(){
  if(interrupted||replayTutorial||complete||learned.has('first-piece')||$('panel').open)return;
  try{if(localStorage.getItem('lea-prologue'))return}catch{return}
  openComic();
}
if($('mochiEntrance'))window.addEventListener('beforeForestFade',firstChapter,{once:true});
else firstChapter();

function openComic(ending=false,score=null){
  if($('leaComic'))return;
  const scenes=ending?[
    ['Al di là dell’ultimo portale c’era la vecchia quercia. Lea contò le voci dietro di sé.','«Sei, sette… otto! Siamo tutti a casa!»'],
    ['Timo vide le zampe stanche di Lea. «Hai fatto tutta quella strada per noi?»','«Il primo giorno, sotto questa quercia, tu mi hai fatto posto. Come potevo lasciarti solo?»'],
    ['Sotto la quercia Timo portò a Lea una tortina con una foglia d’oro.','«Stavolta la Festa del Benvenuto è per te!»'],
    ['Quella sera decisero di tenere la radura aperta a tutti. La chiamarono Parco dell’amicizia.','«Timo, tieni pronta una foglia. Magari domani arriva qualcuno con una valigia.»']
  ]:[
    ['Quando arrivò nel Bosco dei Mochi, Lea aveva una valigia e nessuno a cui chiedere la strada.','Timo le porse una foglia dorata. «Vieni, sotto la quercia c’è posto anche per te.»'],
    ['Un anno dopo, Lea volle festeggiare il giorno in cui aveva trovato casa. Nacque così la Festa del Benvenuto.','«Facciamo una ghirlanda, Timo! Così chi arriva saprà dove trovarci.»'],
    ['Gli otto amici di Lea si divisero i compiti. Ago raccolse i fiori, Timo portò le more. Mancavano le ghiande per fermare il filo.','«Ne bastano due. Una per ogni capo!»'],
    ['Appena Lea aprì il cestino, le ghiande saltarono fuori. Una dopo l’altra, presero il sentiero della collina.','Oria spalancò le ali. «Da quando le ghiande rotolano in salita?»'],
    ['In cima al sentiero, le ghiande si fermarono sotto un arco di pietra. Tra le pietre brillava una foglia uguale a quella di Lea.','«Sentite anche voi? Sembra che il bosco stia prendendo fiato…»'],
    ['Una raffica trascinò gli amici oltre l’arco. Lea puntò i piedi e tese la zampa a Timo.','«Lea! Non riesco a raggiungerti!»'],
    ['L’arco si spense. Lea cadde in ginocchio. Dall’altra parte, otto voci sempre più lontane. A terra, la sua foglia brillava ancora.','«La festa può aspettare. Non torno a casa senza di voi.»'],
    ['Lea posò la foglia sulla pietra. L’arco si riaprì su un mare di isole. La strada di casa era alle sue spalle.','Lea fece il primo passo. Aiutala ad aprire i sentieri e a ritrovare tutti e otto i Mochi.']
  ];
  const comic=document.createElement('section'),origin=document.activeElement;
  comic.id='leaComic';comic.tabIndex=-1;
  comic.setAttribute('aria-label',ending?'Di nuovo insieme':'Il viaggio di Lea');
  const short=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let page=0,press=null;
  let turning=false;
  const artwork=new Map();
  function prepare(n){
    if(n<0||n>=scenes.length)return;
    if(!artwork.has(n)){
      const image=new Image();
      image.src='story111/leaf-'+(n+(ending?8:0))+'.webp';
      artwork.set(n,{image,ready:image.decode?.().catch(()=>{})});
    }
    return artwork.get(n);
  }
  function warmNeighbours(direction=1){
    for(const n of artwork.keys())if(Math.abs(n-page)>1)artwork.delete(n);
    prepare(page-direction);
    const n=page+direction,art=prepare(n);
    if(!art||short)return;
    // Stage just one page below the opaque current illustration. It is
    // excluded from navigation and accessibility until the reader asks.
    const current=comic.firstElementChild;
    const speech=current.querySelector('blockquote').getAnimations?.()[0];
    Promise.all([art.ready,speech?.finished.catch(()=>{})]).then(()=>{
      if(!comic.isConnected||turning||comic.firstElementChild!==current||comic.querySelector('.waiting-page'))return;
      const next=makeLeaf(n,art);
      next.dataset.waitingFor=n;
      next.classList.add('waiting-page');
      next.inert=true;
      next.setAttribute('aria-hidden','true');
      comic.firstElementChild.after(next);
    });
  }
  const transformAt=(direction,travel,angle,scale=1)=>
    'translate3d('+(-direction*travel)+'px,0,0) rotate('+(direction*angle)+'rad) scaleX('+scale+')';
  function paperEdge(direction){
    const edge=document.createElement('div');
    edge.className='page-roll';
    edge.setAttribute('aria-hidden','true');
    edge.dataset.edge=direction;
    edge.style.left=direction>0?'100%':'0';
    edge.style.transform=transformAt(direction,0,Math.PI/4,direction);
    return edge;
  }
  function curl(front,direction,roll,other){
    const width=comic.clientWidth,duration=1280;
    const outgoing=artwork.get(page-direction);
    const mask=[],print=[],edge=[];
    // The mask and artwork move by inverse transforms around the same
    // corner. The scene stays registered even between sampled keyframes.
    for(let i=0;i<=64;i++){
      const t=i/64,k=t*t*(3-2*t),lift=Math.sin(Math.PI*t);
      const travel=width*1.17*k,angle=Math.atan((1-t)**3+.06*lift);
      mask.push({transform:transformAt(direction,travel,angle)});
      print.push({transform:'rotate('+(-direction*angle)+'rad) translate3d('+(direction*travel)+'px,0,0)'});
      edge.push({transform:transformAt(direction,travel,angle,direction*(1+lift*width/225))});
    }
    front.setAttribute('aria-hidden','true');
    front.dataset.turn=direction;
    const motion={duration,fill:'both'};
    const fold=roll.animate(edge,motion);
    front.animate(mask,motion);
    front.firstElementChild.animate(print,motion);
    other?.animate([{opacity:1},{opacity:0}],{duration:260,fill:'both'});
    fold.finished.then(()=>{
      front.remove();roll.remove();other?.remove();
      // Reuse only the painted surfaces. Captions, score and particles get
      // a fresh timeline on re-entry, never a stale transform or animation.
      const backdrop=front.querySelector('.leaf-backdrop');
      const picture=front.querySelector('.leaf-art canvas');
      if(outgoing&&backdrop&&picture){
        backdrop.remove();picture.remove();
        outgoing.surfaces={backdrop,picture};
      }
      comic.classList.remove('turning');
      turning=false;
      warmNeighbours(direction);
    },()=>{});
  }
  function makeLeaf(n,art){
    const leaf=document.createElement('div');
    leaf.className='paper-leaf';
    const sheet=document.createElement('article');
    sheet.className='leaf-page';
    sheet.dataset.scene=n+(ending?8:0);
    if(ending&&!n)sheet.classList.add('homecoming');
    leaf.append(sheet);
    const url=art.image.src;
    sheet.style.setProperty('--illustration','url("'+url+'")');
    sheet.innerHTML='<div class="leaf-art"></div><div class="leaf-light" aria-hidden="true"></div><p></p><blockquote></blockquote>';
    // Sample the blurred extension once at thumbnail size. A live CSS blur
    // forces the WebView to rebuild a filter surface as the sheet rotates.
    const paintBackdrop=()=>{
      if(art.surfaces){
        sheet.prepend(art.surfaces.backdrop);
        sheet.querySelector('.leaf-art').append(art.surfaces.picture);
        delete art.surfaces;
        return;
      }
      if(!art.image.naturalWidth)return;
      const backdrop=document.createElement('canvas');
      backdrop.className='leaf-backdrop';
      backdrop.width=100;backdrop.height=150;
      const ctx=backdrop.getContext('2d',{alpha:false});
      if(!ctx)return;
      ctx.filter='blur(1.7px)';
      ctx.drawImage(art.image,-6,-9,112,168);
      sheet.prepend(backdrop);
      // Feather only the two margins at source resolution. The animated
      // layer then needs a transform alone, with no live full-screen mask.
      const picture=document.createElement('canvas');
      picture.width=art.image.naturalWidth;
      picture.height=art.image.naturalHeight;
      const ink=picture.getContext('2d',{willReadFrequently:true});
      if(!ink)return;
      ink.drawImage(art.image,0,0);
      const fade=ink.createLinearGradient(0,0,0,picture.height);
      fade.addColorStop(0,'transparent');
      fade.addColorStop(1/15,'black');
      fade.addColorStop(14/15,'black');
      fade.addColorStop(1,'transparent');
      ink.globalCompositeOperation='destination-in';
      ink.fillStyle=fade;
      ink.fillRect(0,0,picture.width,picture.height);
      sheet.querySelector('.leaf-art').append(picture);
    };
    if(art.image.complete)paintBackdrop();
    else art.image.addEventListener('load',paintBackdrop,{once:true});
    sheet.querySelector('p').textContent=scenes[n][0];
    sheet.querySelector('blockquote').textContent=scenes[n][1];
    if(n===0&&score){
      const recap=document.createElement('div');recap.className='leaf-score';
      recap.append(starBadge(score.stars));
      if(score.reward)recap.append(amberAmount(score.reward,true));
      sheet.append(recap);
    }
    if(!short)for(let i=0;i<8;i++){
      const mote=document.createElement('i');
      mote.style.cssText='left:'+(5+i*47%90)+'%;top:'+(23+i*29%58)+'%;animation-delay:-'+i*.73+'s';
      sheet.querySelector('.leaf-light').append(mote);
    }
    return leaf;
  }
  async function draw(delta){
    const art=prepare(page);
    const animate=delta&&!short;
    if(animate){
      turning=true;
      await art.ready;
      if(!comic.isConnected)return;
    }
    const staged=comic.querySelector('.waiting-page');
    if(staged&&Number(staged.dataset.waitingFor)!==page)staged.remove();
    const leaf=staged?.isConnected?staged:makeLeaf(page,art);
    if(animate){
      delete leaf.dataset.waitingFor;
      leaf.classList.remove('waiting-page');
      leaf.inert=false;
      leaf.removeAttribute('aria-hidden');
      leaf.classList.add('arriving-page');
    }
    const last=page===scenes.length-1;
    const turn=document.createElement('button');
    turn.className='fold';turn.type='button';
    turn.setAttribute('aria-label',last?(ending?'Entra nel Parco dell’amicizia':'Inizia il viaggio'):'Volta pagina');
    turn.onclick=next;
    const prev=document.createElement('button');
    prev.className='fold prev';prev.type='button';prev.hidden=!page;
    prev.setAttribute('aria-label','Pagina precedente');prev.onclick=back;
    const front=comic.firstElementChild;
    const roll=comic.querySelector('[data-edge="'+delta+'"]');
    const other=comic.querySelector('[data-edge="'+(-delta)+'"]');
    const corners=prev.hidden?[paperEdge(1)]:[paperEdge(-1),paperEdge(1)];
    if(animate){
      // Never detach the outgoing page. Reparenting restarts CSS animations.
      comic.classList.add('turning');
      comic.querySelectorAll('.fold').forEach(button=>button.remove());
      if(!leaf.isConnected)front.after(leaf);
      leaf.after(prev,turn,...corners);
      curl(front,delta,roll,other);
    }else{
      comic.replaceChildren(leaf,prev,turn,...corners);
      warmNeighbours();
    }
    comic.focus({preventScroll:true});
  }
  function next(){if(turning)return;if(page===scenes.length-1)return comic.removeComic();page++;draw(1)}
  function back(){if(!turning&&page){page--;draw(-1)}}
  comic.onpointerdown=e=>{if(!turning&&e.isPrimary&&!e.target.closest('button'))press=[e.clientX,e.clientY]};
  comic.onpointercancel=()=>{press=null};
  comic.onpointerup=e=>{
    if(!e.isPrimary||!press)return;
    const [x,y]=press;press=null;
    if(Math.hypot(e.clientX-x,e.clientY-y)<16)(e.clientX<comic.clientWidth/2?back:next)();
  };
  comic.onkeydown=e=>{
    if(e.key==='ArrowLeft')back();
    else if(e.key==='ArrowRight'||(e.target===comic&&['Enter',' '].includes(e.key)))next();
    else return;
    e.preventDefault();
  };
  comic.removeComic=()=>{
    if(!comic.isConnected)return;
    comic.remove();$('home').inert=false;
    for(const animation of suspended)if(animation.playState==='paused')animation.play();
    if(ending){openPark();return}
    if(origin?.isConnected)origin.focus({preventScroll:true});
    try{localStorage.setItem('lea-prologue','seen')}catch{}
  };
  // Inert blocks input but the map keeps animating behind the opaque book.
  // Only resume loops that were running when the reader opened it.
  const suspended=($('home').getAnimations?.({subtree:true})||[]).filter(animation=>
    animation.playState==='running'&&animation.effect.getTiming().iterations===Infinity);
  for(const animation of suspended)animation.pause();
  $('home').inert=true;document.body.append(comic);
  draw(0);
}

function openPark(){
  if($('mochiPark'))return;
  const park=document.createElement('section'),homeView=$('home');
  park.id='mochiPark';
  park.setAttribute('aria-label','Parco dell’amicizia');
  park.innerHTML='<div class="park-field"></div><button class="wood" aria-label="Torna alle isole"><img src="islands/charm-homeTab.webp" alt="">Isole</button>';
  const meadow=park.querySelector('.park-field');
  const short=matchMedia('(prefers-reduced-motion: reduce)').matches;
  homeView.inert=true;document.body.append(park);
  let raf,last=0;
  const spots=[];
  function position(){
    let best,distance=-1;
    for(let n=0;n<65;n++){
      const x=12+Math.random()*76,y=15+Math.random()*76;
      const d=Math.min(...spots.map(q=>Math.hypot(x-q.x,y-q.y)));
      if(d>distance){distance=d;best={x,y}}
      if(d>24)break;
    }
    spots.push(best);
    return best;
  }
  if(!short)for(let i=0;i<16;i++){
    const leaf=document.createElement('i');leaf.className='park-leaf';
    leaf.style.cssText='left:'+Math.random()*97+'%;animation-delay:-'+Math.random()*17+'s;animation-duration:'+(11+Math.random()*9)+'s';
    meadow.append(leaf);
  }
  const nuts=Array.from({length:4},(_,i)=>{
    const el=new Image();el.alt='';el.src='story111/nut.webp';el.className='park-nut';
    const shadow=document.createElement('span');shadow.className='nut-shadow';
    meadow.append(shadow,el);
    const nut={el,shadow,x:15+i*22,y:22+Math.random()*60,due:0};
    drop(nut,performance.now()+i*640);
    return nut;
  });
  const pets=['lea',...Object.keys(friends)].map((id,i)=>{
    const el=document.createElement('button'),art=new Image(),label=i?friends[id].name:'Lea';
    el.setAttribute('aria-label',label);art.alt='';el.append(art);meadow.append(el);
    const p={el,art,id,...position(),angle:-1,rest:Math.random()*1900,steps:0};
    p.face=angle=>{
      if(angle===p.angle)return;
      p.angle=angle;
      art.src=i?Wardrobe.companionFrame(id,angle):outfitFrame(Math.min(angle,8-angle),0,angle>4);
      if(!i)art.style.scale=angle>4?'-1 1':'1 1';
    };
    p.face(0);
    if(i)Wardrobe.loadCompanion(id).then(()=>{if(park.isConnected){const a=p.angle;p.angle=-1;p.face(a)}});
    el.onclick=()=>{
      el.setAttribute('aria-label','Ciao, '+label+'!');
      p.rest=2400;p.face(0);
      if(!short)art.animate([{translate:'0 0'},{translate:'0 -22%'},{translate:'0 0'}],{duration:500,easing:'ease-in-out'});
    };
    return p;
  });
  // Height and acceleration in viewport heights and seconds.
  function drop(n,now){
    n.el.hidden=n.shadow.hidden=false;
    for(const node of [n.el,n.shadow]){
      node.style.left=n.x+'%';node.style.top=n.y+'%';
    }
    n.el.style.zIndex=Math.round(n.y*10);
    const scale=.77+n.y*.003;
    n.el.style.width="min("+(7.6*scale)+"vw,"+(3.8*scale)+"dvh)";
    n.height=.35+n.y*.0056;
    n.start=now;n.drift=(Math.random()-.5)*16;n.flying=!short;
    if(!short)fly(n,now);
  }
  function fly(n,now){
    const t=Math.max(0,now-n.start)/1000,g=2.3;
    const fall=Math.sqrt(2*n.height/g),first=fall*.34,second=first*.37;
    const a=t-fall,b=a-2*first;
    const h=a<0?n.height-g*t*t/2:b<0?g*a*(2*first-a)/2:Math.max(0,g*b*(2*second-b)/2);
    const remaining=Math.max(0,1-t/(fall+2*(first+second)));
    n.el.style.translate=(n.drift*remaining)+'vw '+(-100*h)+'vh';
    n.el.style.rotate=(n.drift*21*remaining)+'deg';
    n.shadow.style.opacity=.6*Math.max(0,1-h*5);
    n.shadow.style.scale=1+Math.min(.6,h*4);
    n.flying=remaining>0;
  }
  function animate(now){
    const dt=Math.min(60,now-last);last=now;
    for(const nut of nuts){
      if(nut.due>now)continue;
      if(nut.due){
        nut.due=0;
        // Look for open grass outside the animals' footprints.
        for(let attempt=0;attempt<24;attempt++){
          nut.x=13+Math.random()*74;nut.y=18+Math.random()*68;
          if(pets.every(p=>Math.hypot(nut.x-p.x,nut.y-p.y+5)>12)&&
             nuts.every(other=>other===nut||other.due||Math.hypot(other.x-nut.x,other.y-nut.y)>12))break;
        }
        drop(nut,now);
      }
      if(nut.flying)fly(nut,now);
    }
    for(const p of pets){
      p.rest-=dt;
      let bounce=0;
      if(!short&&p.rest<=0){
        if(!p.goal){
          const snack=nuts.filter(n=>!n.due&&!n.flying&&!pets.some(q=>q.goal===n)&&Math.hypot(n.x-p.x,n.y-p.y)<44)
            .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))
            .find(n=>pets.every(q=>{
              if(q===p)return true;
              const dx=n.x-p.x,dy=n.y-p.y;
              const t=Math.max(0,Math.min(1,((q.x-p.x)*dx+(q.y-p.y)*dy)/(dx*dx+dy*dy||1)));
              return Math.hypot(p.x+dx*t-q.x,p.y+dy*t-q.y)>16;
            }));
          if(snack)p.goal=snack;
          for(let t=0;!p.goal&&t<12;t++){
            const x=12+Math.random()*76,y=15+Math.random()*74;
            if(Math.hypot(x-p.x,y-p.y)>13&&pets.every(q=>q===p||Math.hypot(x-(q.goal?.x??q.x),y-(q.goal?.y??q.y))>20)){
              p.goal={x,y};break;
            }
          }
        }
        if(p.goal){
          const dx=p.goal.x-p.x,dy=p.goal.y-p.y,d=Math.hypot(dx,dy);
          const step=dt*.009/Math.max(1,d);
          const x=p.x+dx*step,y=p.y+dy*step;
          const blocked=pets.some(q=>q!==p&&Math.hypot(x-q.x,y-q.y)<17&&Math.hypot(x-q.x,y-q.y)<Math.hypot(p.x-q.x,p.y-q.y));
          const reached=d<(p.goal.el?5:1);
          if(reached||blocked){
            if(reached&&p.goal.el){
              p.goal.due=now+3500+Math.random()*3200;p.goal.el.hidden=p.goal.shadow.hidden=true;
              const acorn=p.goal.el.cloneNode();acorn.hidden=false;acorn.style.cssText='left:50%;top:65%';p.el.append(acorn);
              acorn.animate([{opacity:1,translate:'0 0'},{opacity:1,translate:'0 -20%'},{opacity:0,translate:'0 -120%'}],{duration:1450}).onfinish=()=>acorn.remove();
              p.art.animate([{rotate:'0deg'},{rotate:'14deg'},{rotate:'0deg'}],{duration:660});
            }
            p.goal=null;p.rest=800+Math.random()*2400;p.face(0);
          }else{
            p.x=x;p.y=y;p.steps+=dt;
            p.face((Math.round(Math.atan2(dx,dy)*4/Math.PI)+8)%8);
            bounce=Math.abs(Math.sin(p.steps/155))*7;
          }
        }
      }
      p.el.style.left=p.x+'%';p.el.style.top=p.y+'%';p.el.style.zIndex=Math.round(p.y*10);
      p.el.style.setProperty('--size',.76+p.y*.0035);
      p.art.style.transform='translateY(-'+bounce+'%)';
    }
    if(!short)raf=requestAnimationFrame(animate);
  }
  animate(performance.now());
  park.closePark=()=>{parkVisited=true;cancelAnimationFrame(raf);park.remove();homeView.inert=false;home()};
  park.lastElementChild.onclick=park.closePark;
}

function celebrateHome(stars,reward,preview=false){
  mapRegion=0;arrivalFocus=0;home();
  openComic(true,preview?null:{stars,reward});
}
