import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const stage=readFileSync(new URL('../radura/stage.js',import.meta.url),'utf8');
const start=stage.indexOf('  let requestId=0;',stage.indexOf('function showProfile()'));
const end=stage.indexOf("  card.className='travel-pass'",start);
assert(start>0&&end>start);
let now=0,task=null,calls=0,session='first',balance={lives:4,nextAt:62500};
const strip={replaceChildren(total){this.total=total;this.timer=null},append(timer){this.timer=timer}};
const ctx={profileLifeTimer:null,
  Date:{now:()=>now},document:{hidden:false,createElement:()=>({setAttribute(){}})},
  $:()=>({}),card:{isConnected:true},lifeStrip:strip,previewMode:'real',
  sessionStorage:{getItem:()=>session},clearUnusedReminder(){},
  clearTimeout:()=>task=null,setTimeout:(fn,delay)=>task={at:now+delay,fn},
  playerFetch:async()=>{calls++;return {ok:true,json:async()=>balance}}
};
vm.runInNewContext(stage.slice(start,end)+'\nrefreshProfileLives=updateLives;',ctx);
async function advance(ms){
  const until=now+ms;
  while(task&&task.at<=until){
    const {at,fn}=task;
    assert(at>now);
    now=at;task=null;
    await fn();
  }
  now=until;
}
await ctx.refreshProfileLives();
assert.equal(strip.total.textContent,'Vite 4/5');
assert.equal(strip.timer.textContent,'Prossima vita tra 1:03');
await advance(59500);
assert.equal(strip.timer.textContent,'Prossima vita tra 0:03');
assert.equal(calls,1);
await advance(2500);
assert.equal(calls,2);
assert.equal(strip.timer.textContent,'Prossima vita tra 0:01');
balance={lives:5,nextAt:null};
await advance(500);
assert.equal(calls,3);
assert.equal(strip.total.textContent,'Vite 5/5');
assert.equal(strip.timer,null);
ctx.document.hidden=true;
await ctx.refreshProfileLives();
await advance(60001);
assert.equal(calls,3);
ctx.document.hidden=false;
let finish;
ctx.playerFetch=()=>new Promise(resolve=>finish=resolve);
const late=ctx.refreshProfileLives();
session='second';
finish({ok:true,json:async()=>({lives:2})});
await late;
assert.equal(strip.total.textContent,'Vite 5/5');
assert.equal(task,null);
session=null;
ctx.guestEnergy=()=>now<124001?{lives:0,nextAt:124001}:{lives:1,nextAt:1924001};
await ctx.refreshProfileLives();
assert.equal(strip.total.textContent,'Vite 0/5');
await advance(1500);
assert.equal(strip.total.textContent,'Vite 1/5');
assert.equal(strip.timer.textContent,'Prossima vita tra 30:00');
console.log('PASS profile countdown, request frequency, refill, hidden app, session switch and guest');
