const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dir = path.join(__dirname, 'tailor');
const TAILOR = Object.fromEntries(fs.readdirSync(dir).filter(name => name.endsWith('.json')).map(name => [
  path.basename(name, '.json'), JSON.parse(fs.readFileSync(path.join(dir, name)))
]));
const wardrobe = vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'wardrobe.js'), 'utf8') + '\nWardrobe', { TAILOR });
let total = 0;
for (const [look] of wardrobe.costumes) {
  for (const hat of look === 'classic' ? ['none', 'leaf', 'flower'] : ['none']) {
    for (const neck of look === 'classic' ? ['none', 'knit', 'star', 'rose', 'lagoon', 'clover'] : ['none']) {
      const poses = new Set();
      for (let step = 0; step < 8; step++) {
        const image = decodeURIComponent(wardrobe.illustratedView({ look, hat, neck }, step));
        const markup = image.replace(/base64,[A-Za-z0-9+/=]+/g, '');
        assert.match(markup, /<image /);
        assert.doesNotMatch(markup, /NaN|undefined|<feDisplacementMap/);
        poses.add(image);
        total++;
      }
      assert.equal(poses.size, 8, look + '/' + hat + '/' + neck);
    }
  }
}
console.log(total + ' viste illustrate verificate');
