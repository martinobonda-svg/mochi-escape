const path=require('node:path');
const puzzle=require(path.resolve(process.argv[2]||__dirname,'puzzle.js'));
const paths=require('./percorsi-stelle.json');
const assert=require('node:assert/strict');
assert.equal(puzzle.levels.length,75);
assert.equal(paths.length,puzzle.levels.length);
for(const [index,examples] of paths.entries()){
  puzzle.select(index);
  const level=puzzle.level,ratings=new Set();
  let guidedBoard=level.initial.slice(),guidedMoves=0;
  const guidedSlots=new Set();
  while(!puzzle.path(guidedBoard).length){
    assert.ok(guidedMoves<level.starLimits[0],'Gli indizi fanno perdere stelle nel livello '+(index+1));
    assert.equal(puzzle.authoredHint(guidedBoard,guidedSlots,0),null);
    const hint=puzzle.authoredHint(guidedBoard,guidedSlots,level.starLimits[0]-guidedMoves);
    assert.ok(hint,'Indizio mancante nel livello '+(index+1));
    const [slot,cell]=hint;
    assert.ok(!guidedSlots.has(slot));
    guidedBoard=puzzle.move(guidedBoard,slot,cell).next;
    guidedSlots.add(slot);if(guidedSlots.size===3)guidedSlots.clear();
    guidedMoves++;
  }
  for(const trail of examples){
    let board=level.initial.slice();const used=new Set();
    for(const [slot,cell] of trail){
      assert.equal(puzzle.path(board).length,0);
      assert.ok(!used.has(slot));board=puzzle.move(board,slot,cell).next;
      used.add(slot);if(used.size===3)used.clear();
    }
    assert.ok(trail.length<=6&&puzzle.path(board).length);
    ratings.add(puzzle.starsForMoves(trail.length));
  }
  assert.equal(ratings.size,3,'Livello '+(index+1));
}
console.log('75 percorsi guidati da tre stelle. 225 percorsi risolti: 1, 2 e 3 stelle in tutti i 75 livelli.');
