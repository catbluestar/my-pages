'use strict';
const assert=require('node:assert/strict');
exports.point=page=>page.evaluate(()=>({x:player.x,y:player.y}));
exports.pause=async page=>{if(!await page.evaluate(()=>paused))await page.locator('#pause').click();await page.waitForFunction(()=>paused&&!simulationBusy)};
exports.step=async(page,key)=>{await page.keyboard.press(key);await page.waitForTimeout(190)};
exports.follow=async(page,keys)=>{for(const key of keys)await exports.step(page,key)};
exports.route=async(page,goal)=>page.evaluate(goal=>{
 const target=p=>goal.blocked?moves.some(([dx,dy])=>inside(p.x+dx,p.y+dy)&&!walk(p.x+dx,p.y+dy)):p.x===goal.x&&p.y===goal.y;
 const queue=[{x:player.x,y:player.y,keys:[]}],seen=new Set([player.x+','+player.y]);
 const dirs=[['w',0,-1],['a',-1,0],['s',0,1],['d',1,0]];
 for(let i=0;i<queue.length;i++){const p=queue[i];if(target(p))return p;
  if(goal.max!=null&&p.keys.length>=goal.max)continue;
  for(const [key,dx,dy]of dirs){const x=p.x+dx,y=p.y+dy,k=x+','+y;if(!seen.has(k)&&inside(x,y)&&walk(x,y)){seen.add(k);queue.push({x,y,keys:[...p.keys,key]})}}
 }
 return null;
},goal);
exports.restore=async(page,target)=>{const route=await exports.route(page,target);assert(route,'real walkable return route');await exports.follow(page,route.keys);assert.deepEqual(await exports.point(page),target)};
