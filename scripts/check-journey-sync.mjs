import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Exercise the real autosave queue with a deterministic clock and two writers.
const script=readFileSync(new URL('../radura/stage.js',import.meta.url),'utf8');
const start=script.indexOf('function journeySnapshot()');
const end=script.indexOf('function save(){',start);
assert.ok(start>0&&end>start);
const source=script.slice(start,end)+'\nglobalThis.sync=autoJourney;';
const sessionStorage=new Map([['mochi-player-session','device.'+'A'.repeat(43)]]);
sessionStorage.getItem=k=>sessionStorage.get(k);
const local=new Map();
let serial=0,job,remote,version=0,offline=false,drop=false,requests=0,expiredMethod;
const context={
  previewMode:'real',sessionStorage,
  window:{addEventListener(){}},document:{addEventListener(){},getElementById(){}},
  readJourneyItem:key=>local.get(key),writeJourneyItem:(key,v)=>local.set(key,v),
  newJourneyId:()=>++serial,clearTimeout:()=>{job=null},setTimeout:f=>{job=f},
  async playerFetch(path,options){
    assert.equal(path,'/progress/mochi');
    requests++;
    if(offline)throw Error('offline');
    const reply=(status,data)=>({ok:status===200,status,json:async()=>data});
    if(expiredMethod===(options.method||'GET'))return reply(401);
    if(options.method!=='PUT')return reply(200,{progress:remote,version});
    const input=JSON.parse(options.body);
    if(input.version!==version)return reply(409);
    const p=input.progress;
    // jsonb reads need not preserve insertion order, including nested objects.
    remote={owned:p.owned,complete:p.complete,baseAccessories:{neck:p.baseAccessories.neck,hat:p.baseAccessories.hat}};
    version++;
    if(drop){drop=false;throw Error('reply lost')}
    return reply(200,{version});
  }
};
const boot=()=>vm.runInNewContext(source,{...context});
const flush=async()=>{assert.ok(job,'retry not scheduled');const f=job;job=null;await f()};
const progress=n=>({complete:n,baseAccessories:{hat:'flower',neck:'rose'},owned:['classic','honey']});
let sync=boot();
sync.enable(0);
offline=true;
sync.changed(progress(1));
await flush();
assert.equal(sync.state().pending.complete,1);
offline=false;
drop=true;
sync=boot();
sync.retry();
await flush();
assert.equal(version,1);
assert.equal(sync.state().sending.complete,1);
sync.changed(progress(2));
await flush();
assert.equal(sync.state().conflict,false,'lost acknowledgement mistaken for a second writer');
assert.equal(sync.state().pending.complete,2);
await flush();
assert.equal(version,2);
assert.deepEqual(remote,progress(2));
assert.equal(sync.state().pending,null);
const id=sync.state().id;
sync.observeCloud(id,{version:++version,progress:remote},progress(2));
assert.equal(sync.state().version,version);
assert.equal(sync.state().conflict,false);
sync.observeCloud(id,{version:version-1,progress:progress(0)},progress(2));
assert.equal(sync.state().conflict,false);
sync.observeCloud(id,{version:version+1,progress:progress(4)},progress(2));
assert.equal(sync.state().conflict,true);
assert.equal(sync.state().version,version);
sync.enable(version);
sync.observeCloud(id,{version:version+1,progress:progress(4)},progress(2));
assert.equal(sync.state().conflict,false);
// A genuinely different journey from the other phone must never be overwritten.
remote=progress(3);remote.baseAccessories.hat='none';version++;
sync.changed(progress(3));
sync.observeCloud(sync.state().id,{version,progress:remote},progress(3));
assert.equal(sync.state().conflict,false);
await flush();
assert.equal(sync.state().conflict,true);
assert.equal(remote.baseAccessories.hat,'none');
assert.equal(job,null);
const before=requests;
sync.changed(progress(4));
assert.equal(job,null);
assert.equal(requests,before);
sync.enable(version);
sync.changed(progress(5));
sessionStorage.set('mochi-player-session','device.'+'B'.repeat(43));
await flush();
assert.equal(sync.state(),null);
assert.equal(requests,before);
for(const method of ['PUT','GET']){
  sync.enable(method==='GET'?version-1:version);
  const tile={dataset:{syncId:sync.state().id},classList:{toggle(){}},querySelector:()=>caption};
  const caption={};
  let renewals=0;
  const label={dataset:tile.dataset,classList:tile.classList,refreshExpired(){renewals++}};
  const panel={open:method==='GET'};
  context.document.getElementById=id=>({profileSync:tile,journeySyncStatus:label,panel})[id];
  expiredMethod=method;
  sync.changed(progress(6));
  await flush();
  assert.equal(sync.state()?.expired,true,method+' session must be flagged');
  assert.match(caption.textContent,/telefono/);
  assert.match(label.textContent,/Accedi/);
  assert.equal(renewals,panel.open?1:0,'only the visible account window may handle expiry');
  panel.open=false;
  assert.equal(job,null);
  const count=requests;
  sync.changed(progress(7));
  sync.retry();
  await flush();
  assert.equal(requests,count);
  assert.equal(sync.state().pending.complete,7);
  assert.equal(remote.complete,3);
}
console.log('PASS offline restart, lost reply, nested key order, queued progress, two-device conflict, account switch, expired PUT and GET');
