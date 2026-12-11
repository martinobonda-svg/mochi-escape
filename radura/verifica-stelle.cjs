const puzzle=require('./puzzle.js');
const paths=require('./percorsi-stelle.json');
const assert=require('node:assert/strict');
assert.equal(paths.length,puzzle.levels.length);
for(const [index,examples] of paths.entries()){
  puzzle.select(index);
  const level=puzzle.level,ratings=new Set();
  for(const trail of examples){
    let board=level.initial.slice();const used=new Set();
    for(const [slot,cell] of trail){
      assert.equal(puzzle.path(board).length,0);
      assert.ok(!used.has(slot));board=puzzle.move(board,slot,cell).next;
      used.add(slot);if(used.size===3)used.clear();
    }
    assert.ok(trail.length<=6&&puzzle.path(board).length);
    ratings.add(trail.length<=level.starLimits[0]?3:trail.length<=level.starLimits[1]?2:1);
  }
  assert.equal(ratings.size,3,'Livello '+(index+1));
}
console.log('225 percorsi risolti: 1, 2 e 3 stelle in tutti i 75 livelli.');
