const assert=require('node:assert/strict');
const crypto=require('node:crypto');
require('../js/worldgen.js');
const water=t=>['water','bridge'].includes(t.type);
const digest=version=>crypto.createHash('sha256').update(JSON.stringify(
  [1,2,3,100,999].map(seed=>Array.from({length:128*96},(_,i)=>
    GenesisWorld.tile(seed,i%128,Math.floor(i/128),version))))).digest('hex');
// Historical maps must retain the exact generator when they expand after load.
assert.equal(digest(2),'7d47d3051f0ad780532b4b8d0d03cb9e1eabac3492b3831c0b785fb275225621');
assert.equal(digest(3),'a8eb861ab5be807f82b518164c0c59f8f69ff82289a3bc9aeac6d95efd5b0106');
const signatures=new Set();
for(let seed=1;seed<=30;seed++){
  const map=Array.from({length:128*128},(_,i)=>GenesisWorld.tile(seed,i%128,Math.floor(i/128)));
  signatures.add(map.map(t=>t.type).join(','));
  const first=GenesisWorld.riverPlan(seed,0,0);
  assert.equal(first.channels.filter(c=>c.side!=='junction').length,4);
  assert.equal(first.hubs.length,2);
  // A junction's entire sampled course must exist as water, not a detached pond.
  for(let ry=0;ry<2;ry++)for(let rx=0;rx<2;rx++){
    const plan=GenesisWorld.riverPlan(seed,rx,ry);
    for(const channel of plan.channels){
      for(const p of channel.points){
        const x=Math.round(p.x),y=Math.round(p.y);
        assert(water(GenesisWorld.tile(seed,x,y)),`dry channel seed ${seed} at ${x},${y}`);
      }
      const end=channel.points.at(-1);
      if(channel.side==='east'||channel.side==='south'){
        const other=GenesisWorld.riverPlan(seed,rx+(channel.side==='east'),ry+(channel.side==='south'));
        const mate=other.channels.find(c=>c.side===(channel.side==='east'?'west':'north'));
        assert(mate);assert.deepEqual(mate.points.at(-1),end);assert.equal(mate.width,channel.width);
      }
    }
  }
  // All four starting branches are one connected water network, even at roads.
  const start=first.hubs[0],queue=[[Math.round(start.x),Math.round(start.y)]],seen=new Set();
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i],key=y*128+x;if(seen.has(key))continue;seen.add(key);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const a=x+dx,b=y+dy;
      if(a>=0&&b>=0&&a<128&&b<128&&water(map[b*128+a])&&!seen.has(b*128+a))queue.push([a,b]);
    }
  }
  for(const c of first.channels){const p=c.points.at(-1);assert(seen.has(Math.round(p.y)*128+Math.round(p.x)))}
  for(let y=6;y<=18;y++)for(let x=15;x<=30;x++)assert(!water(map[y*128+x]));
  // Revisit after cache eviction: order/extent must not alter the same tile.
  const before=GenesisWorld.tile(seed,63,64);
  for(let x=0;x<36;x++)GenesisWorld.tile(seed,x*64,256);
  assert.deepEqual(GenesisWorld.tile(seed,63,64),before);
}
assert.equal(signatures.size,30);
console.log('branching river continuity, distinct mouths, 30 seeds, shared seams, cache order and v2/v3 compatibility: passed');
