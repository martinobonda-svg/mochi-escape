import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../radura/stage.js',import.meta.url),'utf8');
const start=source.indexOf('function showEmptyLives(');
const end=source.indexOf('async function withAvailableLife(',start);
assert(start>0&&end>start);

function harness(online){
  const handlers=new Map(),buttons=[];
  const events={
    addEventListener(name,fn){handlers.set(name,fn)},
    removeEventListener(name){handlers.delete(name)}
  };
  let now=0,timer,session=online?'one':null,cancelled=0,balance=0,resolve;
  const panel={...events,open:true},panelTitle={},panelBody={replaceChildren(){}},panelActions={};
  const message={isConnected:true};
  const ctx={
    $:id=>({panel,panelTitle,panelBody,panelActions})[id],
    Date:{now:()=>now},document:{...events,hidden:false,createElement:()=>message},
    window:{...events,MochiLifeReminder:{scheduled:()=>5000,cancel(){cancelled++}}},
    sessionStorage:{getItem:()=>session},
    setTimeout:fn=>timer=fn,clearTimeout:()=>timer=null,
    action(textContent){buttons.push(panelActions.lastElementChild={textContent})},
    dialog(title){panelTitle.textContent=title},
    guestEnergy:()=>({lives:1}),homeLives:energy=>balance=energy.lives,
    playerFetch:()=>new Promise(done=>resolve=done)
  };
  vm.runInNewContext(source.slice(start,end),ctx);
  ctx.showEmptyLives({lives:0,nextAt:5000},()=>{},online);
  return {
    expire(){now=5000;timer()},
    switchPlayer(){session='two'},
    async gift(){
      resolve({ok:true,json:async()=>({lives:1,capacity:5})});
      await new Promise(done=>setImmediate(done));
    },
    check(ready){
      assert.equal(panelTitle.textContent,ready?'Si riparte!':'Vite esaurite');
      assert.equal(balance,ready?1:0);
      assert.equal(buttons[1].textContent,ready?'Gioca':'Ricontrolla');
      assert.equal(cancelled,ready?1:0);
      if(ready){
        assert(buttons[2].hidden);
        assert.equal(timer,null);
        assert.equal(handlers.size,0);
      }
    }
  };
}
const guest=harness(false);
guest.check(false);guest.expire();guest.check(true);
const account=harness(true);
account.expire();account.check(false);
await account.gift();account.check(true);
const changed=harness(true);
changed.expire();changed.switchPlayer();await changed.gift();changed.check(false);
console.log('PASS guest refill, online confirmation, reminder cancellation and stale account response');
