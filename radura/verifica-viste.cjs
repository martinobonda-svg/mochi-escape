const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const packaged = process.argv[2];
const root = packaged ? path.resolve(packaged) : __dirname;
const dir = path.join(root, 'tailor');
const TAILOR = packaged ? vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/wardrobe-frames.js'), 'utf8') + '\nTAILOR') : Object.fromEntries(fs.readdirSync(dir).filter(name => name.endsWith('.json')).map(name => [
  path.basename(name, '.json'), JSON.parse(fs.readFileSync(path.join(dir, name)))
]));
const wardrobe = vm.runInNewContext(fs.readFileSync(path.join(root, 'wardrobe.js'), 'utf8') + '\nWardrobe', { TAILOR });
function options(group) {
  return ['none', ...wardrobe.accessories.filter(item => item.group === group).map(item => item.id)];
}
const hats = options('hat'), necks = options('neck');
let total = 0;
for (const [look] of wardrobe.costumes) {
  for (const hat of look === 'classic' ? hats : ['none']) {
    for (const neck of look === 'classic' ? necks : ['none']) {
      const poses = new Set();
      for (let step = 0; step < 8; step++) {
        const image = decodeURIComponent(wardrobe.illustratedView({ look, hat, neck }, step));
        const markup = image.replace(/base64,[A-Za-z0-9+/=]+/g, '');
        assert.match(markup, /<image /);
        assert.doesNotMatch(markup, /NaN|undefined|<feDisplacementMap/);
        const direction = Math.min(step, 8 - step, 3);
        const back = step >= 3 && step <= 5;
        if (hat !== 'none') {
          const visible = [0, 1, 6, 7].includes(step);
          assert.equal(image.includes(TAILOR[hat][direction].texture), visible, hat + '/' + step);
          if (!visible) assert.equal(image === decodeURIComponent(wardrobe.illustratedView({ look, hat: 'none', neck }, step)), true);
        }
        if (back && ['star', 'clover'].includes(neck)) {
          const bare = wardrobe.illustratedView({ look, hat, neck: 'none' }, step);
          assert.equal(image === decodeURIComponent(bare), true, neck + ' visibile sul retro a ' + step * 45);
        }
        if (['moss', 'knit', 'rose', 'lagoon'].includes(neck)) {
          const pose = TAILOR.dressedScarves[neck][step];
          assert.ok(image.includes(pose.texture), neck + '/' + step);
          assert.ok(!markup.includes('id="neckCloth"'), 'Tessuto duplicato');
        }
        if (['star', 'clover'].includes(neck) && step === 0) {
          assert.ok(image.includes(TAILOR[neck][direction].texture), neck + '/fronte');
        }
        poses.add(image);
        total++;
      }
      assert.equal(poses.size, 8, look + '/' + hat + '/' + neck);
    }
  }
}
console.log(total + ' viste illustrate verificate');
const [w,h]=TAILOR.turnSizes.classic[2];
TAILOR.classic[2.5]={w,h,texture:fs.readFileSync(path.join(root,'islands','turn-classic-2.webp')).toString('base64')};
for(const neck of ['knit','lagoon','rose','moss']){
  for(const angle of [2,2.25,2.5,2.75,3,4]){
    const image=decodeURIComponent(wardrobe.frame({look:'classic',hat:'none',neck},angle,0,384));
    const key=Math.floor(angle*2)/2;
    const pose=key===2.5?TAILOR.dressedScarves.passageHalf[neck]:TAILOR.dressedScarves[neck][key];
    assert.ok(image.includes(pose.texture),neck+' nel portale a '+angle);
    assert.ok(!image.includes('id="neckCloth"'));
  }
}
console.log('24 pose del portale verificate');
if(packaged){
  const friends=['mochi','luma','neve','bruma','lumi','talpa','riccio','lontra'];
  for(const id of friends){
    const script=fs.readFileSync(path.join(root,'assets','poses-'+id+'.js'),'utf8');
    vm.runInNewContext(script,{TAILOR});
    const poses=TAILOR.companions[id];
    assert.equal(poses.length,8,id);
    assert.equal(new Set(poses.map(p=>p.texture)).size,8,id+' ha viste duplicate');
    for(const pose of poses){
      assert.equal(pose.h,380,id);
      assert.equal(Buffer.from(pose.texture,'base64').toString('ascii',8,12),'WEBP',id);
    }
  }
  console.log('64 viste del Libro dei Mochi verificate');
}
