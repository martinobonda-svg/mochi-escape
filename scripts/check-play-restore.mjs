import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../radura/play-shop.js',import.meta.url),'utf8');
const events=new Map(),restore={hidden:true},pending={};
let session='first',inventory;
const context={
  sessionStorage:{getItem:key=>key==='mochi-player-session'?session:null},
  document:{
    getElementById:id=>({playRestore:restore,playPendingStatus:pending})[id],
    querySelectorAll:()=>[]
  },
  playWardrobe:{session,skins:new Set()},
  playerFetch:async()=>({ok:true,json:async()=>inventory}),
  addEventListener:(name,fn)=>events.set(name,fn),
  MochiPlay:{refreshCatalog(){}},
  previewMode:'real'
};
context.window=context;
const shop=vm.runInNewContext(source+'\nMochiPlayShop;',context);
async function load(enabled,accountId){
  inventory={accountId,playOffersEnabled:enabled,skins:[]};
  shop.refresh(true);
  await new Promise(resolve=>setImmediate(resolve));
}
await load(false,'owner1');
assert.equal(shop.canRestore(),false);
assert.equal(restore.hidden,true);
await load(true,'owner1');
assert.equal(restore.hidden,false);
await load(false,'owner1');
assert.equal(restore.hidden,true);
context.playWardrobe.skins.add('honey');
shop.refreshRestore();
assert.equal(restore.hidden,false);
context.playWardrobe.skins.clear();
shop.refreshRestore();
assert.equal(restore.hidden,true);
events.get('play-pending-list')({detail:[['moon','owner1']]});
assert.equal(restore.hidden,false);
assert.match(pending.textContent,/Falena lunare/);
session='second';
assert.equal(shop.canRestore(),false);
await load(false,'owner2');
assert.equal(restore.hidden,true);
assert.equal(pending.hidden,true);
session='first';
await load(false,'owner1');
assert.equal(restore.hidden,false);
events.get('play-pending-list')({detail:[]});
assert.equal(restore.hidden,true);
console.log('PASS recovery visibility for beta, enabled offers, existing skins, revocation, pending orders and account switch');
