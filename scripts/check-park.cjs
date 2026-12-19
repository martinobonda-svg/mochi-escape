const fs=require("fs"),assert=require('node:assert/strict')
const code=fs.readFileSync('radura/stage.js','utf8').split('function openPark(){')[1]
const drop=Function("short",code.slice(code.indexOf("function drop("),code.indexOf("function animate("))+"return {drop,fly}")(false)
for(const y of [18,50,86]){
const n={el:{style:{}},shadow:{style:{}},x:50,y}
drop.drop(n,0)
const heights=[]
for(let t=0;t<3000&&n.flying;t++){drop.fly(n,t);heights.push(-parseFloat(n.el.style.translate.split(' ')[1]))}
const peaks=heights.filter((v,i)=>v>heights[i-1]&&v>=heights[i+1])
console.log({y,ms:heights.length,peaks})
assert.equal(peaks.length,2);assert.ok(peaks[0]>peaks[1]);assert.equal(heights.at(-1),-0);assert.ok(heights.every(h=>h>=0));assert.equal(n.flying,false)
}
