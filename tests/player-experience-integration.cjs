'use strict';
const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');
(async()=>{
 const g=create(7),{run}=g;g.sandbox.window.matchMedia=()=>({matches:true});
 run(`paused=true;const beforeDescent=JSON.stringify(snapshot());const originalView=JSON.stringify(cam)`);
 assert(await run('toggleWorldMode()'));assert.equal(run('mode'),'player');assert.equal(run('transitioning'),false);assert.equal(run('JSON.stringify(snapshot())'),run('beforeDescent'),'view switch preserves the whole saved world');
 assert(await run('toggleWorldMode()'));assert.equal(run('mode'),'god');assert.equal(run('JSON.stringify(cam)'),run('originalView'));
 run(`playerInput.clear();playerInput.press('w',10);playerInput.next(200,false,true)`);assert.equal(run(`playerInput.next(210,true)`),'up','key held through a transition survives until gameplay resumes');
 run(`playerInput.clear();playerInput.press('w',10);playerInput.next(200,false,true);playerInput.release('w')`);assert.equal(run(`playerInput.next(210,true)`),null,'releasing during transition never creates a deferred move');
 run(`playerInput.press('pointer:1',300,'left');playerInput.press('d',310);playerInput.release('pointer:1')`);assert.equal(run('playerInput.next(500,true)'),'right','pointer release cannot cancel a separately held keyboard direction');run('playerInput.clear()');
 run(`const facingActor={x:2,y:2};motion.face(facingActor,'left',0)`);assert.equal(run(`motion.sample(facingActor,100,180,false).direction`),'left');assert.equal(run(`facingActor.x`),2);
 run(`const oldPoint={x:player.x,y:player.y};for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(inside(player.x+dx,player.y+dy))at(player.x+dx,player.y+dy).type='water';invalidate();const floodedWorld=JSON.stringify(world);const cash=GenesisCommerce.worldCash(snapshot())`);
 assert(await run('toggleWorldMode()'));assert(run('walk(player.x,player.y)&&around(player).length>0'),'old blocked location lands on a real existing path');assert.equal(run('JSON.stringify(world)'),run('floodedWorld'),'landing never creates terrain');assert.equal(run('GenesisCommerce.worldCash(snapshot())'),run('cash'));
 await run('toggleWorldMode()');
 run(`world=world.map(()=>({type:'water'}));chunkWorld.rebuild(world,W,H);invalidate();const seaBefore=JSON.stringify(snapshot())`);assert.equal(await run('toggleWorldMode()'),false);assert.equal(run('mode'),'god');assert.equal(run('JSON.stringify(snapshot())'),run('seaBefore'),'no-land world is rejected without inventing an island');
 run('init({seed:5})');assert.equal(await run(`sceneTransition('測試失敗復原',()=>{throw Error('expected fixture')})`),false);assert.equal(run('transitioning'),false);assert.equal(run('mode'),'god');
 g.sandbox.window.matchMedia=()=>({matches:false});const pending=run('toggleWorldMode()');run('init({seed:42})');assert.equal(await pending,false);assert.equal(run('seed'),42);assert.equal(run('mode'),'god');assert.equal(run('worldTransition'),null,'old animation callbacks cannot overwrite a new world');
 console.log('Player product guards: full-world-preserving descent/return, exact camera, transition-held/released input, independent pointer ownership, facing, safe legacy landing/no invented terrain, failure and epoch reset passed');
})().catch(e=>{console.error(e);process.exitCode=1});
