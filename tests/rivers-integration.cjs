const fs=require('fs'),vm=require('vm');const script=fs.readFileSync('js/game.js','utf8');
for(const seed of [7]) {let random=seed;const math=Object.create(Math);math.random=()=>((random=(random*1664525+1013904223)>>>0)/4294967296);const ctx=new Proxy({measureText:()=>({width:0})},{get:(t,p)=>t[p]||(()=>{})});const els={};function el(id){return els[id]??={id,textContent:'',value:'10',options:[],hidden:true,disabled:false,open:false,style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},getContext:()=>ctx,addEventListener(){},append(){},replaceChildren(){},setAttribute(){},focus(){},showModal(){this.open=true},close(){this.open=false},getBoundingClientRect(){return {left:0,top:0,width:960,height:576}}};}const document={getElementById:el,querySelectorAll:()=>[],createElement:()=>el(Math.random()),activeElement:null};const sandbox={document,window:{addEventListener(){}},Image:function(){},performance:{now:()=>Date.now()},setInterval(){},requestAnimationFrame(){},setTimeout,localStorage:{data:{},setItem(k,v){this.data[k]=v},getItem(k){return this.data[k]||null}},confirm:()=>true,console,Math:math,Map,Set,Int32Array,Promise};sandbox.window.window=sandbox.window;vm.createContext(sandbox);for(const f of ['assets/manifest.js','js/assets.js','js/art.js','js/motion.js','js/clock.js','js/worldgen.js','js/city.js','js/storage.js','js/world-index.js','js/simulation.js','js/input.js','js/contracts.js','js/player-life.js','js/village.js','js/chunks.js','js/civilization.js','js/regions.js','js/economy.js','js/render.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox);Object.assign(sandbox,sandbox.window);vm.runInContext(script,sandbox);vm.runInContext(fs.readFileSync('js/scenes.js','utf8'),sandbox);vm.runInContext('startGame()',sandbox);(async()=>{
const assert=require('node:assert/strict'),run=code=>vm.runInContext(code,sandbox);
assert.equal(run('terrainVersion'),5);
for(const version of [2,3,4,5]){
 run(`terrainVersion=${version};seed=27;W=64;H=32;world=Array.from({length:W*H},(_,i)=>generateTile(i%W,Math.floor(i/W)));chunkWorld.rebuild(world,W,H);at(20,10).type='farm';at(20,10).growth=71;invalidate();initializeAgriculture(false)`);
 const initial=JSON.parse(run('JSON.stringify(world)'));
 run("expandWorld('east');expandWorld('south')");const eastFirst=run('JSON.stringify(world)');
 run(`W=64;H=32;world=${JSON.stringify(initial)};chunkWorld.rebuild(world,W,H);invalidate();expandWorld('south');expandWorld('east')`);
 assert.equal(run('JSON.stringify(world)'),eastFirst);
 assert.equal(run('at(20,10).type'), 'farm');assert.equal(run('at(20,10).growth'),71);
 els.saveSlot.value='slot1';await els.save.onclick();run('init()');await els.load.onclick();
 assert.equal(run('terrainVersion'),version);assert.equal(run('JSON.stringify(world)'),eastFirst);
 const before=JSON.parse(eastFirst);run("expandWorld('east')");
 for(let y=0;y<64;y++)for(let x=0;x<96;x++)assert.deepEqual(JSON.parse(run(`JSON.stringify(at(${x},${y}))`)),before[y*96+x]);
 assert.deepEqual(JSON.parse(run('JSON.stringify(at(110,40))')),JSON.parse(run(`JSON.stringify(GenesisWorld.tile(seed,110,40,${version}))`)));
}
// Find cities on separate banks in the actual generated terrain. They connect
// through bridges; removing bridges must not let pathfinding walk on water.
run(`terrainVersion=4;seed=27;W=128;H=128;world=Array.from({length:W*H},(_,i)=>generateTile(i%W,Math.floor(i/W)));chunkWorld.rebuild(world,W,H);invalidate();`);
const divided=JSON.parse(run(`JSON.stringify((()=>{
 const start={x:24,y:12},seen=new Set([start.y*W+start.x]),queue=[start];
 for(let i=0;i<queue.length;i++)for(const [dx,dy] of moves){const x=queue[i].x+dx,y=queue[i].y+dy,k=y*W+x;if(inside(x,y)&&walk(x,y)&&at(x,y).type!=='bridge'&&!seen.has(k)){seen.add(k);queue.push({x,y})}}
 for(let y=5;y<H-5;y++)for(let x=35;x<W-5;x++)if(at(x,y).type==='road'&&!seen.has(y*W+x)){const route=routeBetween(start,{x,y});if(route&&route.some(p=>at(p.x,p.y).type==='bridge'))return {x,y};}
})())`));assert(divided,'river should divide reachable banks');
run(`cities={'capital':GenesisCivilization.city('capital','West',24,12),'city-1':GenesisCivilization.city('city-1','East',${divided.x},${divided.y})};territoryOwner=null;activeCity='capital';cities.capital.food=500;cities.capital.treasury=1000;cities['city-1'].treasury=1000;loadCity(cities.capital);caravans=[];invalidate()`);
assert(run("orderTrade('city-1','food',10)"));
const total=run("cities.capital.food+cities['city-1'].food+caravans.reduce((a,s)=>a+s.quantity,0)");
const bridges=JSON.parse(run("JSON.stringify(world.map((t,i)=>t.type==='bridge'?i:-1).filter(i=>i>=0))"));
run("for(const t of world)if(t.type==='bridge')t.type='water';invalidate()");
assert.equal(run(`routeBetween(cities.capital,cities['city-1'])`),null);
run('for(let i=0;i<300;i++)advanceCaravans()');assert(run('caravans[0].blocked'));
assert.equal(run("cities.capital.food+cities['city-1'].food+caravans.reduce((a,s)=>a+s.quantity,0)"),total);
run(`for(const i of ${JSON.stringify(bridges)})world[i].type='bridge';invalidate();for(let i=0;i<1000&&caravans.length;i++)advanceCaravans()`);
assert.equal(run('caravans.length'),0);assert.equal(run("cities.capital.food+cities['city-1'].food"),total);
console.log('river-separated cities, bridge-only trade, blocked cargo conservation, expansion order and v2/v3/v4 save/load: passed');
})().catch(e=>{console.error(e);process.exitCode=1});}
