import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const stage=readFileSync(new URL('../radura/stage.js',import.meta.url),'utf8');
const begin=stage.indexOf('async function withAvailableLife(');
const end=stage.indexOf('function openLevel(',begin);
assert(begin>=0&&end>begin);
const a='a'.repeat(64),b='b'.repeat(64),attempt={owner:a};
let token=null,login,warning,disabled=false,opens=0,checks=0;
const actions=new Map();
const ctx={
  window:{},sequence:1,previewMode:'real',checkingLives:false,pendingLoss:null,lifeAccount:null,
  sessionStorage:{getItem:()=>token,removeItem(){token=null}},
  autoJourney:{disable(){disabled=true}},updatePlayWardrobe(){},
  dialog(title){actions.clear();warning=title},action(label,fn){actions.set(label,fn)},
  closePanel(){},$:()=>({}),openPlayerAccount(after){login=after},
  pendingAccountLosses(){checks++;return []},guestEnergy:()=>({lives:5}),
  playerFetch:async()=>({ok:true,status:200,json:async()=>({accountId:token,lives:5})}),
  openLevel(){opens++}
};
vm.createContext(ctx);
vm.runInContext(stage.slice(begin,end),ctx);
await ctx.enter(0,attempt);
assert.equal(opens,0);
actions.get('Accedi')();
token=b;
await login();
assert.match(warning,/altro giocatore/);
assert.equal(opens,0);
assert.equal(checks,0);
actions.get('Gestisci account')();
token=a;
await login();
assert.equal(opens,1);
assert.equal(checks,1);
ctx.playerFetch=async()=>({ok:true,json:async()=>{token=b;return {accountId:a,lives:5}}});
await ctx.enter(0,attempt);
assert.equal(opens,1);
assert.equal(checks,1);
ctx.playerFetch=async()=>({status:401,ok:false});
await ctx.enter(0,attempt);
assert(disabled&&token===null);
assert.equal(opens,1);
await ctx.enter(0);
assert.equal(opens,2);
assert.equal(ctx.lifeAccount,null);
console.log('PASS resume ownership, re-login, account switch during fetch, expired session and guest');
