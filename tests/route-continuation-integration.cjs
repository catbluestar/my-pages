const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');
for(const streamed of [false,true]){
 const {run}=create(1);
 run(`paused=true;for(const t of world){Object.assign(t,{type:'grass',zone:'auto'});delete t.urbanObstacle}for(let y=0;y<H;y++)if(y!==15)at(20,y).type='wall';npcs[0].x=10;npcs[0].y=16;invalidate();`);
 if(streamed)run('enableStreamWorld()');
 run('globalThis.actor=npcs[0];globalThis.goals=[{x:40,y:16}];path(actor,goals)');
 assert.equal(run('Math.abs(actor.x-10)+Math.abs(actor.y-16)'),1,'planning moves exactly one legal step');
 run('for(let i=0;i<5;i++)travel();flows.clear();globalThis.hits=simulationStats.routeHits||0;globalThis.previous={x:actor.x,y:actor.y};path(actor,[{x:40,y:16}])');
 assert.equal(run('Math.abs(actor.x-previous.x)+Math.abs(actor.y-previous.y)'),1);assert.equal(run('simulationStats.routeHits'),run('hits+1'),'reuse a valid coordinate route after distance field eviction');
 for(let i=0;i<50&&run('actor.x!==40||actor.y!==16');i++){
  run('globalThis.previous={x:actor.x,y:actor.y};path(actor,[{x:40,y:16}])');assert(run('walk(actor.x,actor.y)'));assert.equal(run('Math.abs(actor.x-previous.x)+Math.abs(actor.y-previous.y)'),1);
 }
 assert(run('actor.x===40&&actor.y===16'));
 run('path(actor,[{x:42,y:16}]);const obstruct=travelIntents.get(actor).route[travelIntents.get(actor).index];at(obstruct.x,obstruct.y).urbanObstacle=true;invalidate();globalThis.previous={x:actor.x,y:actor.y};travel()');assert(run('walk(actor.x,actor.y)'));assert(run('Math.abs(actor.x-previous.x)+Math.abs(actor.y-previous.y)<=1'),'changed terrain replans without teleportation');
 run('globalThis.previous={x:actor.x,y:actor.y};path(actor,[{x:35,y:16}])');assert(run('Math.abs(actor.x-previous.x)+Math.abs(actor.y-previous.y)<=1'));assert(run('travelIntents.get(actor).goals[0].x===35'),'a new destination replaces the old route');
 run('path(actor,[])');assert(run('!travelIntents.has(actor)'),'empty intent cancels minute travel');
}
console.log('Route continuation: dense/stream, exact steps, eviction reuse, terrain/obstacle invalidation, goal replacement and cancel passed');
