import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const source=readFileSync(new URL('../radura/stage.js',import.meta.url),'utf8');
function section(a,b){
  const i=source.indexOf(a), j=source.indexOf(b,i);
  assert(i>=0&&j>i);
  return source.slice(i,j);
}
const nodes={hint:{setAttribute(){}},hintAllowance:{},panel:{open:false},panelBody:{append(){}},message:{}};
const ctx={
  Radura:{levels:Array.from({length:75},(_,originalIndex)=>({originalIndex}))},
  $:id=>nodes[id],document:{createElement:()=>({})},Feedback:{play(){}},
  dialog(){nodes.panel.open=true},closePanel(){nodes.panel.open=false},
  action(label,fn){if(label==='Usa un bottone')ctx.buy=fn},
  amberAmount:()=>'',level:()=>ctx.Radura.levels[ctx.index],rememberAttempt:()=>true,
  showHintMove(){},findHint:()=>[0,12],save:()=>ctx.writable,
  index:1,attemptId:'one',spent:new Set(),moves:0,bonus:0,board:Array(36).fill(0),
  phase:'ready',breaking:false,writable:true,gems:2,hintsByRoom:{},hintReceipt:null,paidHints:new Set()
};
vm.createContext(ctx);
vm.runInContext([
 section('function validPaidHint(', 'function amberButtons('),
 section('function readableJourney(', 'function playerDataGuide('),
 section('function updateHintAllowance(', 'function showHintMove(')
].join('\n'),ctx);
const ask=nodes.hint.onclick;
for(let i=0;i<3;i++){
  ctx.attemptId='try'+i;
  ask();ask();
  assert.equal(ctx.hintsByRoom[1],2-i);
}
ctx.attemptId='four';
ask();assert(nodes.panel.open);
ctx.writable=false;ctx.buy();
assert.equal(ctx.gems,2);assert.equal(ctx.paidHints.size,0);
ctx.writable=true;ctx.buy();ctx.buy();
assert.equal(ctx.gems,1);
ctx.board[0]=10;ctx.spent.add(2);ctx.moves++;
ask();ctx.buy();assert.equal(ctx.gems,0);
const data=JSON.parse(JSON.stringify({complete:1,paidHints:[...ctx.paidHints]}));
assert.equal(data.paidHints.length,2);
assert(ctx.readableJourney(data)&&ctx.readableJourney({complete:1}));
assert(!ctx.readableJourney({...data,paidHints:['invalid']}));
ctx.attemptId='another-phone';ctx.hintReceipt=null;ctx.paidHints=new Set(data.paidHints);
ctx.spent.clear();ctx.moves=0;ctx.board[0]=0;
ask();assert(!nodes.panel.open);assert.equal(nodes.hintAllowance.textContent,'Rivedi');
ctx.spent.add(1);ask();assert(nodes.panel.open);
ctx.closePanel();ctx.spent.clear();ctx.index=2;ask();
assert.equal(ctx.hintsByRoom[2],2);
console.log('PASS hint budget, retry, rollback, restored purchases, independent levels and pieces');
