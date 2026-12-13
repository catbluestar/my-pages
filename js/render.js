'use strict';
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
const mapSurface={scale:1,width:960,height:576,cssWidth:960,dpr:1,dirty:true,measure:true};
const villageLabels={pending:[],visible:[],blockers:[],entryBlockers:[],centerBlockers:[],hidden:0,view:null,widthCache:new Map()};
function villageLabelOverlap(a,b,gap=3){return a.x<b.x+b.width+gap&&a.x+a.width+gap>b.x&&a.y<b.y+b.height+gap&&a.y+a.height+gap>b.y}
function layoutVillageLabels(candidates,blockers=[],width=960,height=576,limit=24,entryBlockers=[],centerBlockers=[]){
 const placed=[];
 for(const c of [...candidates].sort((a,b)=>b.priority-a.priority||a.distance-b.distance||a.id.localeCompare(b.id))){
  if(placed.length>=limit)break;
  const roofs=c.kind==='entry'?entryBlockers:c.kind==='center'?centerBlockers:[],nearbyRoofs=roofs.filter(b=>b.x<c.anchorX+c.width*2&&b.x+b.width>c.anchorX-c.width*2&&b.y<c.anchorY+(c.height+6)*5&&b.y+b.height>c.anchorY-(c.height+6)*5);
  const offsets=c.kind==='street'?[[0,0],[0,1],[0,-1]]:['entry','center'].includes(c.kind)?[[0,0],[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2],[2,0],[-2,0],[0,3],[0,-3],[3,0],[-3,0],[0,4],[0,-4]]:[[0,0],[0,1],[0,-1],[1,0],[-1,0],[0,2],[0,-2]];
  const variants=[c];
  if(c.kind==='center'&&c.id.startsWith('hub:')){const font=c.font||13,scale=(c.height-font)/9;for(const text of[c.priority>=85?'城鎮核心':'街坊廣場',c.priority>=85?'核心':'廣場'])variants.push({...c,text,fullText:c.text,compact:true,width:text.length*font+14*scale})}
  let fitted=false;
  for(const v of variants){
   for(const [dx,dy]of offsets){
    const r={...v,x:clamp(v.anchorX-v.width/2+dx*v.width*.35,5,width-v.width-5),y:clamp(v.anchorY-v.height+dy*(v.height+6),5,height-v.height-5)};
    if(v.width>width-10||placed.some(p=>villageLabelOverlap(r,p))||blockers.some(p=>villageLabelOverlap(r,p))||nearbyRoofs.some(p=>villageLabelOverlap(r,p)))continue;
    placed.push(r);fitted=true;break;
   }
   if(fitted)break;
  }
 }
 return placed;
}
function beginVillageLabels(view){villageLabels.pending=[];villageLabels.visible=[];villageLabels.blockers=[];villageLabels.entryBlockers=[];villageLabels.centerBlockers=[];villageLabels.hidden=0;villageLabels.view=view}
function queueVillageLabel(id,text,x,y,priority=40,kind='shop',color='#fff0cf'){
 const view=villageLabels.view;if(!view||!text)return;
 const anchorX=(x-view.x*S)*cam.z,anchorY=(y-view.y*S)*cam.z;
 if(anchorX<0||anchorY<0||anchorX>960||anchorY>576)return;
 const scale=clamp(960/(mapSurface.cssWidth||960),.85,2.75),font=Math.round((kind==='center'?13:kind==='entry'?13:11)*scale*10)/10,key=font+'|'+text;
 let measured=villageLabels.widthCache.get(key);
 if(measured==null){ctx.save();ctx.font='600 '+font+'px system-ui, sans-serif';const estimate=[...text].reduce((n,c)=>n+font*(c.charCodeAt(0)>127?1:.62),0);measured=Math.max(ctx.measureText(text).width,estimate);ctx.restore();if(villageLabels.widthCache.size>=256)villageLabels.widthCache.delete(villageLabels.widthCache.keys().next().value);villageLabels.widthCache.set(key,measured)}
 const width=measured+14*scale;
 const focus=mode==='player'?player:(cities[selectedCity]||{x:cam.x,y:cam.y});
 villageLabels.pending.push({id,text,kind,priority,color,font,width,height:font+9*scale,anchorX,anchorY,distance:Math.abs(x/S-focus.x)+Math.abs(y/S-focus.y)});
}
function drawVillageLabels(){
 const limit=mapSurface.cssWidth<500?6:mapSurface.cssWidth<850?12:18;
 const visible=layoutVillageLabels(villageLabels.pending,villageLabels.blockers,960,576,limit,villageLabels.entryBlockers,villageLabels.centerBlockers);villageLabels.visible=visible;villageLabels.hidden=villageLabels.pending.length-visible.length;
 const fullNames=visible.filter(r=>r.compact).map(r=>r.fullText).join('；');if(canvas.title!==fullNames)canvas.title=fullNames;
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 for(const r of visible){
  rect(r.x,r.y,r.width,r.height,r.kind==='center'?'#263d32ed':r.kind==='entry'?'#263b2ff2':'#33291fe8');
  ctx.strokeStyle=r.kind==='center'?'#d7c997':r.kind==='entry'?'#c5d392':'#a98a5d';ctx.lineWidth=1;ctx.strokeRect(r.x+.5,r.y+.5,r.width-1,r.height-1);
  ctx.font='600 '+r.font+'px system-ui, sans-serif';ctx.fillStyle=r.color;ctx.fillText(r.text,r.x+r.width/2,r.y+r.height/2);
 }
 ctx.restore();
}
function drawVillageRoute(view){
 const target=resolveVillageDestination(villageGuide.target);if(!target)return;
 const route=villageRoute(),point=p=>({x:(p.x+.5-view.x)*S*cam.z,y:(p.y+.5-view.y)*S*cam.z});
 ctx.save();
 if(route?.status==='ready'&&route.path.length>1){
  const points=route.path.slice(0,256).map(point);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.lineWidth=5;ctx.strokeStyle='#263d32c0';ctx.stroke();ctx.setLineDash([7,6]);ctx.lineWidth=2;ctx.strokeStyle='#fff0a9';ctx.stroke();ctx.setLineDash([]);
 }
 const p=point(target);
 if(p.x>=0&&p.x<=960&&p.y>=0&&p.y<=576){ctx.strokeStyle='#ffdf8b';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,8+Math.sin(performance.now()/240)*2,0,Math.PI*2);ctx.stroke();if(!(mode==='player'&&target.kind==='shop'&&playerShopTarget()===target.shopId))queueVillageLabel('destination:'+target.id,'目的地 · '+target.name,(target.x+.5)*S,(target.y-1)*S,95,'destination')}
 ctx.restore();
}
function setupMapSurface(){
 if(typeof window.ResizeObserver==='function'){
  const observer=new window.ResizeObserver(entries=>{const width=entries[0]?.contentRect.width;if(width>0){mapSurface.cssWidth=width;mapSurface.measure=false;mapSurface.dirty=true}});
  observer.observe(canvas);
 }
 window.addEventListener('resize',()=>{mapSurface.measure=true;mapSurface.dirty=true});
}
function prepareMapSurface(){
 const dpr=Math.max(1,Math.min(2,Number(window.devicePixelRatio)||1));
 if(mapSurface.dirty||mapSurface.dpr!==dpr){
  if(mapSurface.measure){const width=canvas.getBoundingClientRect?.().width;if(width>0)mapSurface.cssWidth=width;mapSurface.measure=false}
  // Retain the 960x576 logical view and exact5:3 aspect ratio. Bound only the
  // backing pixels, so higher density cannot multiply simulation or cache size.
  const width=Math.max(960,Math.min(2400,Math.ceil(mapSurface.cssWidth*dpr/5)*5)),height=width*3/5;
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  Object.assign(mapSurface,{width,height,scale:width/960,dpr,dirty:false});
 }
 ctx.setTransform(mapSurface.scale,0,0,mapSurface.scale,0,0);ctx.imageSmoothingEnabled=false;
}
// Static ground and scene records share a54MiB pixel budget across close and
// overview zooms. Water, crops, residents, animal poses and effects stay live.
const overviewGroundCache=new Map(),overviewGroundStats={builds:0,hits:0,pixels:0,tilesVisited:0};
const groundPixelBudget=96*384*384;
let overviewGroundSignature='',overviewGroundWorld=null;
// Rendering-only state. It never enters a world snapshot or consumes world RNG.
const canopyFades=new WeakMap(),buildingFades=new WeakMap(),buildingMasks=new WeakMap(),roadSurfaces=new WeakMap(),worldPixelGrid={scale:1,x:0,y:0};
const visualPreferences={ground:'meadow',revealCanopy:true};
const sceneDetailStats={shadows:0,fadedTrees:0,fadedBuildings:0,windowLights:0,alignedTiles:0};
function nightShade(){const h=minutes()%1440/60;return h<5||h>=20?.52:h<7?.52*(7-h)/2:h>=17?.52*(h-17)/3:0}
function drawWorldImage(image,sx,sy,sw,sh,x,y,width,height){
 const {scale,x:offsetX,y:offsetY}=worldPixelGrid;
 const left=Math.round(x*scale+offsetX),top=Math.round(y*scale+offsetY);
 const right=Math.round((x+width)*scale+offsetX),bottom=Math.round((y+height)*scale+offsetY);
 ctx.drawImage(image,sx,sy,sw,sh,(left-offsetX)/scale,(top-offsetY)/scale,(right-left)/scale,(bottom-top)/scale);
 sceneDetailStats.alignedTiles++;
}
function drawContactShadow(x,y,width,height,strength=.16){
 ctx.save();ctx.fillStyle='rgba(30,43,29,'+strength+')';ctx.beginPath();
 ctx.ellipse(x,y,width/2,height/2,0,0,Math.PI*2);ctx.fill();ctx.restore();sceneDetailStats.shadows++;
}
function canopyOpacity(tile,x,y,focus,now){
 const covered=visualPreferences.revealCanopy&&focus&&focus.foot<=y+S&&Math.abs(focus.x-(x+S/2))<S*.65&&focus.head>y+S-S*2.1&&focus.head<y+S*.4;
 const target=covered ? .3 : 1;let state=canopyFades.get(tile);
 if(!state){state={alpha:1,last:now};canopyFades.set(tile,state)}
 state.alpha+=(target-state.alpha)*Math.min(1,Math.max(0,now-state.last)/90);state.last=now;
 if(Math.abs(state.alpha-target)<.005)state.alpha=target;
 return state.alpha;
}
const weatherEffects=(typeof window==='undefined'?globalThis:window).GenesisArt.createWeather();
const weatherView={width:960,height:576,x:0,y:0,zoom:1,seed:1,worldKey:null,surfaceAt:weatherSurface};
let weatherVeil=null;
function invalidateRenderTerrain(){for(const c of overviewGroundCache.values())c.width=c.height=0;overviewGroundCache.clear();overviewGroundStats.pixels=0;overviewGroundSignature='';overviewGroundWorld=null}
function invalidateRenderTile(x,y){
 // A natural edge samples the eight adjacent cells. Editing a cell on a chunk
 // boundary must also expire the neighboring chunk's composed border.
 const keys=new Set();for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)keys.add(Math.floor((x+dx)/32)+','+Math.floor((y+dy)/32)+':');
 const prefixes=[...keys];for(const [key,c]of overviewGroundCache)if(prefixes.some(prefix=>key.startsWith(prefix))){overviewGroundStats.pixels-=c.width*c.height;c.width=c.height=0;overviewGroundCache.delete(key)}
}
function groundColor(t){
 const shade=Number.isFinite(t.shade)?Math.max(0,Math.min(.99999,t.shade)):.5;
 const grass=!['water','bridge','sand','road','farm'].includes(t.type);
 return grass?(weather==='snow'?['#e4edf0','#d6e2e3','#c2d5d6'][Math.floor(shade*3)]:weather==='drought'?'#bea369':['#83a667','#8eaf70','#789b60'][Math.floor(shade*3)]):({water:'#619ab2',bridge:'#619ab2',sand:'#c8bb83',road:'#b49a70',farm:'#876447'})[t.type];
}
function overviewGround(chunk,resolution=12){
 const ids=['grass-original','grass-refined','soil-original','road-original','rock-original','sand-original','grass-drought-original','grass-snow-original','road-connections','urban-main-road','urban-plaza'];
 const ready=ids.map(id=>!!assets.get('terrain',id)).join(',');
 const signature=(GenesisStream.is(world)?W+'x'+H:worldRevision)+'|'+(['snow','drought'].includes(weather)?weather:'normal')+'|'+visualPreferences.ground+'|'+ready;
 if(overviewGroundWorld!==world||overviewGroundSignature!==signature){invalidateRenderTerrain();overviewGroundWorld=world;overviewGroundSignature=signature}
 const key=chunk.x+','+chunk.y+':'+resolution,version=GenesisStream.store(world)?.visualRevision(chunk.x,chunk.y)||0;
 let canvas=overviewGroundCache.get(key);
 if(canvas&&canvas.visualVersion===version){overviewGroundCache.delete(key);overviewGroundCache.set(key,canvas);overviewGroundStats.hits++;return canvas}
 if(canvas){overviewGroundStats.pixels-=canvas.width*canvas.height;canvas.width=canvas.height=0;overviewGroundCache.delete(key)}
 const pixels=(32*resolution)**2;
 while(overviewGroundCache.size&&(overviewGroundCache.size>=96||overviewGroundStats.pixels+pixels>groundPixelBudget)){const first=overviewGroundCache.keys().next().value,c=overviewGroundCache.get(first);overviewGroundStats.pixels-=c.width*c.height;c.width=c.height=0;overviewGroundCache.delete(first)}
 canvas=document.createElement('canvas');canvas.width=canvas.height=32*resolution;canvas.visualVersion=version;
 const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
 const records=canvas.scene={water:[],farms:[],props:[],lamps:[],windows:[],bridges:[]};
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const t=chunk.tiles[y*32+x];if(!t)continue;overviewGroundStats.tilesVisited++;
  const tx=chunk.x*32+x,ty=chunk.y*32+y;
  g.fillStyle=groundColor(t)||'#83a667';g.fillRect(x*resolution,y*resolution,resolution,resolution);
  if(!['water','bridge'].includes(t.type)){
   const ready=drawStaticGround(g,t,tx,ty,x*resolution,y*resolution,resolution);
   if(!ready&&resolution>=S){g.save();g.translate(x*resolution,y*resolution);g.scale(resolution/S,resolution/S);terrainDetail(t,tx,ty,0,0,g);g.restore()}
   drawNaturalGroundEdge(g,t,tx,ty,x*resolution,y*resolution,resolution);
   if(t.type==='rock')drawRockAsset(t,x*resolution,y*resolution,g,resolution);
  }
  const prop=!!t.urbanFeature||['house','hall','pasture','warehouse','tree','fence','wall'].includes(t.type)||isShop(t.type)||t.type==='grass'&&!!t.forestPlot;
  if(prop||t.streetLamp||['water','bridge','farm'].includes(t.type)){
   const p={x:tx*S,y:ty*S,t,depth:(ty+1)*S};
   if(t.type==='water'||t.type==='bridge')records.water.push(p);
   if(t.type==='bridge')records.bridges.push(p);
   if(t.type==='farm')records.farms.push(p);
   if(prop)records.props.push(p);
   if(t.streetLamp)records.lamps.push({x:p.x,y:p.y,lamp:true,depth:p.depth});
   if(t.type==='house'||isShop(t.type))records.windows.push(p);
  }
 }
 overviewGroundCache.set(key,canvas);overviewGroundStats.pixels+=pixels;overviewGroundStats.builds++;return canvas;
}
function drawRockAsset(t,x,y,g=ctx,size=S){
 if(assets.frame(g,'terrain','rock-original',Math.floor((Number.isFinite(t.shade)?t.shade:.5)*2)%2,0,x,y,size,size))return;
 g.save();g.translate(x,y);g.scale(size/S,size/S);
 for(const [a,b,w,h,color] of [[4,7,17,14,'#7a8587'],[8,3,10,6,'#a5ada7'],[13,12,5,4,'#b48b66']]){g.fillStyle=color;g.fillRect(a,b,w,h)}g.restore();
}
function draw(){
 prepareMapSurface();
 sceneDetailStats.shadows=sceneDetailStats.fadedTrees=sceneDetailStats.fadedBuildings=sceneDetailStats.windowLights=sceneDetailStats.alignedTiles=0;
 art.tick(performance.now(),paused||jumping||document.hidden||transitioning);
 if(room){villageLabels.visible=[];villageLabels.pending=[];weatherEffects.hold(art.now);drawInterior();return}
 rect(0,0,960,576,'#26382c');
 if(mode==='player'&&!worldTransition){const follow=motion.sample(player,animalClock(),playerMoveDuration(),false);cam.x=follow.x+.5;cam.y=follow.y+.5}
 const view=getView(),objects=[],lamps=[],overview=cam.z<.5,darkness=nightShade();
 beginVillageLabels(view);
 const left=Math.max(0,Math.floor(view.x)-2),top=Math.max(0,Math.floor(view.y)-3);
 ctx.save();ctx.translate(-view.x*S*cam.z,-view.y*S*cam.z);ctx.scale(cam.z,cam.z);
 const right=view.x+40/cam.z+2,bottom=view.y+24/cam.z+3;
 worldPixelGrid.scale=cam.z*mapSurface.scale;worldPixelGrid.x=-view.x*S*worldPixelGrid.scale;worldPixelGrid.y=-view.y*S*worldPixelGrid.scale;
 const visible=p=>p.x/S>=left&&p.x/S<right&&p.y/S>=top&&p.y/S<bottom;
 for(const chunk of chunkWorld.visible(left,top,view.x-left+40/cam.z+2,view.y-top+24/cam.z+3)){
  const ground=overviewGround(chunk,overview?12:cam.z*mapSurface.scale>=1.25?32:S),records=ground.scene;
  drawWorldImage(ground,0,0,ground.width,ground.height,chunk.x*32*S,chunk.y*32*S,32*S,32*S);
  for(const p of records.water)if(visible(p)){
   if(!drawGroundAsset(p.t,p.x,p.y))terrainDetail(p.t,p.x/S,p.y/S,p.x,p.y);
   else if(p.t.type==='water')drawWaterBank(p.x/S,p.y/S,p.x,p.y);
  }
  for(const p of records.props)if(visible(p)){
   objects.push(p);
   if(p.t&&buildingBaseId(p.t)){const rear=buildingRearLayer(p.t,p.x,p.y,(p.t.footprint||1)*S);if(rear)objects.push({x:rear.anchorX,y:rear.anchorY-S,depth:rear.depth,rearLayer:rear})}
  }
  for(const p of records.lamps)if(visible(p)){objects.push(p);lamps.push(p)}
  for(const p of records.bridges)if(visible(p))drawStreetTile(p.x/S,p.y/S,p.t);
  if(!overview)for(const {x,y,t}of records.farms)if(visible({x,y})){
   const stage=t.growth>=100?3:Math.min(2,Math.floor(t.growth/34));
   if(!assets.frame(ctx,'crops',t.cropId||'wheat',stage,0,x,y,S,S)&&!assets.frame(ctx,'terrain','crops-original',stage,0,x,y,S,S))for(let j=4;j<22;j+=7){
    rect(x+j,y+3,2,18,'#5e4733');if(t.growth>0)rect(x+j-1,y+18-Math.floor(t.growth/7),4,Math.floor(t.growth/7)+2,t.growth>=100?'#edc969':'#91af59');
   }
  }
  if(zoneOverlay)for(let ty=Math.max(top,chunk.y*32);ty<Math.min(H,chunk.y*32+32,Math.ceil(bottom));ty++)for(let tx=Math.max(left,chunk.x*32);tx<Math.min(W,chunk.x*32+32,Math.ceil(right));tx++){
   const t=at(tx,ty),z=t.zone&&t.zone!=='auto'?t.zone:preferredZone(tx,ty);ctx.globalAlpha=.3;rect(tx*S,ty*S,S,S,GenesisCity.zones[z]?.color||'#fff');ctx.globalAlpha=1;
  }
 }
 for(const city of Object.values(cities))if(visible({x:city.x*S,y:city.y*S})&&inside(city.x,city.y)&&['grass','road'].includes(at(city.x,city.y).type))objects.push({x:city.x*S,y:city.y*S,city,depth:(city.y+1)*S});
 for(const shipment of caravans){
  const p=shipment.path[shipment.index];if(!p||!visible({x:p.x*S,y:p.y*S}))continue;
  let entity=caravanArtStates.get(shipment);if(!entity){entity={...p};caravanArtStates.set(shipment,entity)}
  entity.x=p.x;entity.y=p.y;const sample=caravanArtMotion.sample(entity,art.now,900/speed,jumping);
  objects.push({x:sample.x*S,y:sample.y*S,shipment,depth:(sample.y+1)*S});
 }
 for(const n of npcs)if(n.x>=view.x-2&&n.x<=view.x+40/cam.z+1&&n.y>=view.y-2&&n.y<=view.y+24/cam.z+2){
  const sample=motion.sample(n,art.now,900/speed,jumping);
  if(indoorNPC(n,sample))continue;
  objects.push({x:n.x*S,y:n.y*S,resident:n,depth:(sample.y+1)*S,color:n.shop?def(n.shop).color:({'農夫':'#b69a57','伐木工':'#796348','礦工':'#757d96','採集者':'#a4778c','孩童':'#d7aa70'})[n.job]||'#a4775d'});
 }
 if(mode==='player'||worldTransition?.kind==='descent'){const sample=motion.sample(player,animalClock(),playerMoveDuration(),false);objects.push({x:player.x*S,y:player.y*S,resident:player,depth:(sample.y+1)*S,color:'#426e9a'})}
 objects.sort((a,b)=>a.depth-b.depth||a.x-b.x||Number(!!a.resident)-Number(!!b.resident));
 const focus=mode==='player'?player:selected,now=performance.now();let focusPosition=null;
 if(!overview&&focus&&Number.isFinite(focus.x)&&Number.isFinite(focus.y)){
  const sample=motion.sample(focus,focus===player?animalClock():art.now,focus===player?playerMoveDuration():900/speed,jumping);
  if(focus===player||!indoorNPC(focus,sample))focusPosition={x:(sample.x+.5)*S,head:(sample.y+.3)*S,foot:(sample.y+1)*S};
 }
 if(focusPosition){const p=focusPosition;villageLabels.blockers.push({x:(p.x-S*.65-view.x*S)*cam.z,y:(p.head-S*.7-view.y*S)*cam.z,width:S*1.3*cam.z,height:(p.foot-p.head+S*.8)*cam.z})}
 if(!overview)for(const {x,y,t}of objects)if(t){
  if(t.type==='tree')drawContactShadow(x+S*.62,y+S*.93,S*1.15,S*.3,.13);
  else if(t.type==='house'||t.type==='hall'||t.type==='warehouse'||isShop(t.type)){
   const width=isShop(t.type)?S*1.7:(t.footprint||1)*S;
   drawContactShadow(x+(t.footprint||1)*S/2+S*.08,y+S*.96,width,S*.24,.18);
   const nearEntry=mode==='player'&&Math.abs(x/S-player.x)<=4&&Math.abs(y/S-player.y)<=4;
   if(nearEntry||villageLabels.centerBlockers.length<128){const v=buildingVisual(t,x,y,(t.footprint||1)*S);if(v){const box={x:(v.x-view.x*S)*cam.z,y:(v.y-view.y*S)*cam.z,width:v.width*cam.z,height:v.height*cam.z};if(nearEntry)villageLabels.entryBlockers.push(box);if(villageLabels.centerBlockers.length<128)villageLabels.centerBlockers.push(box)}}
  }
 }
 for(const item of animalState()?.items||[])if(item.status==='ground'&&animalGroundVisible(item)&&visible({x:item.x*S,y:item.y*S}))objects.push({x:item.x*S,y:item.y*S,looseBread:item,depth:(item.y+1)*S-.01});
 if(animalActive()&&mode==='god'&&!worldTransition)objects.push({x:player.x*S,y:player.y*S,parkedDuck:true,depth:(player.y+1)*S});
 objects.sort((a,b)=>a.depth-b.depth||a.x-b.x||Number(!!a.resident)-Number(!!b.resident));
 for(const object of objects){
  const {x,y,t,resident,color}=object;let objectOpacity=1;
  if(object.looseBread)drawAnimalBread(object.looseBread,x+S/2,y+S*.86);else if(object.parkedDuck)drawDuck(player,x,y,S,false,animalState().direction);
  else if(object.rearLayer){const rear=object.rearLayer;assets.frame(ctx,'buildings',rear.id,0,0,rear.anchorX,rear.anchorY,rear.width,rear.height)}
  else if(resident){if(cam.z<.4&&resident!==selected&&resident!==player)rect(x+8,y+8,5,5,'#f0d8a0');else person(resident,color)}
  else if(object.lamp)drawStreetLamp(x,y);
  else if(object.city){
   assets.frame(ctx,'props','notice-board',0,0,x+S*.92,y+S,S*.5,S*.75);
  }
  else if(object.shipment)drawCaravan(object.shipment,x,y);
  else if(t.urbanFeature)drawUrbanFeature(t,x,y);
  else if(t.type==='tree'){
   const alpha=overview?1:canopyOpacity(t,x,y,focusPosition,now);ctx.save();ctx.globalAlpha=alpha;
   drawTree(x,y,t);ctx.restore();if(alpha<.99)sceneDetailStats.fadedTrees++;
  }
  else if(t.type==='grass'&&t.forestPlot)drawSapling(x,y,t);
  else if(t.type==='hall'){
   const alpha=objectOpacity=overview?1:buildingOpacity(t,x,y,(t.footprint||1)*S,focusPosition,now);ctx.save();ctx.globalAlpha=alpha;drawTownHall(x,y);ctx.restore();if(alpha<.99)sceneDetailStats.fadedBuildings++;
  }
  else if(t.type==='pasture')drawPasture(x,y,t.ranch,t.footprint||2);
  else if(t.type==='fence'||t.type==='wall')drawStreetTile(x/S,y/S,t);
  else{
   const alpha=objectOpacity=overview?1:buildingOpacity(t,x,y,(t.footprint||1)*S,focusPosition,now);ctx.save();ctx.globalAlpha=alpha;drawBuilding(x,y,t,(t.footprint||1)*S);ctx.restore();if(alpha<.99)sceneDetailStats.fadedBuildings++;
   if(isShop(t.type))drawShopNameSign(x,y,shopDefs[t.type].name,t.type);
  }
  if(t&&darkness>0&&!overview)drawBuildingWindowLights(t,x,y,(t.footprint||1)*S,darkness,objectOpacity);
  if(t&&(t.type==='bakery'||t.type==='smith'||t.type==='house'&&(t.level||1)>=2)&&cam.z>=.5){
   drawBuildingSmoke(t,x,y,(t.footprint||1)*S,objectOpacity);
  }
 }
 if(mode==='god'&&moveSelection){
  const {x,y}=moveSelection,size=at(x,y).footprint||1;ctx.strokeStyle='#ffda73';ctx.lineWidth=2;ctx.strokeRect(x*S+1,(y-size+1)*S+1,size*S-2,size*S-2);
 }
 for(const city of Object.values(cities))if(cam.z<.85&&visible({x:city.x*S,y:city.y*S}))queueVillageLabel('city:'+city.id,city.name,city.x*S+12,city.y*S-8,80,'center');
 drawUrbanLandmarks(view);
 ctx.restore();
 if(darkness>0){
  rect(0,0,960,576,'rgba(20,27,66,'+darkness+')');if(phase()==='黃昏')rect(0,0,960,576,'rgba(224,116,58,.17)');
  for(const {x,y} of lamps)lightStreetLamp((x-view.x*S)*cam.z,(y-view.y*S)*cam.z,cam.z);
 }
 drawWeather(view);
 drawTerrainBrushPreview(view);
 if(!transitioning)drawVillageRoute(view);
 drawAnimalPickupCue(view);
 if(mode==='player'&&!transitioning)drawShopEntryHint(view);
 drawVillageLabels();
}
function drawShopEntryHint(view){
 const entry=shopEntryInfo();if(!entry)return;const sh=shops[entry.id];
 const target=resolveVillageDestination(villageGuide.target),label=target?.kind==='shop'&&target.shopId!==entry.id?'附近 · '+entry.label:entry.label;
 queueVillageLabel('entry:'+entry.id,label,(sh.x+.5)*S,(sh.y-1)*S,110,'entry');
}

function weatherSurface(x,y){
 const tx=Math.floor(weatherView.x+x/(S*weatherView.zoom)),ty=Math.floor(weatherView.y+y/(S*weatherView.zoom));
 if(!inside(tx,ty))return null;
 const type=at(tx,ty).type;
 return type==='water'?'water':['grass','sand','soil','road','bridge','farm'].includes(type)?'ground':null;
}
function drawWeather(view){
 weatherView.x=view.x;weatherView.y=view.y;weatherView.zoom=cam.z;weatherView.seed=seed;weatherView.worldKey=world;
 weatherView.frozen=paused||jumping||document.hidden||transitioning;
 const state=weatherEffects.update(art.now,weather,weatherView),levels=state.levels;
 if(levels.cloud<.001&&state.rainCount===0&&state.snowCount===0)return;
 const rain=assets.get('effects','rain'),snow=assets.get('effects','snow');
 ctx.save();
 try{
  if(!weatherVeil){
   const gradient=ctx.createLinearGradient?.(0,0,0,576);
   if(gradient&&typeof gradient.addColorStop==='function'){
    gradient.addColorStop(0,'#3b4f68');gradient.addColorStop(1,'#748e9c');weatherVeil=gradient;
   }else weatherVeil='#607b91';
  }
  ctx.globalAlpha=levels.cloud*.055+levels.rain*.08+levels.storm*.1+levels.snow*.01;
  ctx.fillStyle=weatherVeil;ctx.fillRect(0,0,960,576);
  const crop=GenesisArt.weatherSprites.rain;
  if(rain)for(const p of state.splashes){
   if(p.age>=p.life)continue;
   const progress=p.age/p.life;ctx.globalAlpha=(1-progress)*levels.rain*.42;
   if(p.kind==='water')ctx.drawImage(rain.image,...crop,p.x-2-progress*4,p.y,4+progress*8,1.6);
   else for(const side of [-1,1])ctx.drawImage(rain.image,...crop,p.x+side*progress*7,p.y-Math.sin(progress*Math.PI)*3,1.8,2.8*(1-progress)+.5);
  }
  for(let layer=0;layer<3;layer++)for(const [particles,count,isSnow] of [[state.rain,state.rainCount,false],[state.snow,state.snowCount,true]]){
   const asset=isSnow?snow:rain;
   for(let i=0;i<count;i++){
    const p=particles[i];if(p.layer!==layer||p.alpha<.001)continue;
    const source=isSnow?GenesisArt.weatherSprites.snow[p.variant]:crop;
    const h=p.height,w=h*source[2]/source[3];ctx.save();
    ctx.globalAlpha=p.alpha;ctx.translate(p.x,p.y);ctx.rotate(p.angle);
    if(asset)ctx.drawImage(asset.image,...source,-w/2,-h/2,w,h);
    else{ctx.fillStyle=isSnow?'#e5f2ff':'#accde5';ctx.fillRect(-.5,-h/2,isSnow?2:1,isSnow?2:h)}
    ctx.restore();
   }
  }
 }finally{ctx.restore()}
}
function residentArtAction(n){
 if(n.action==='種植樹苗')for(const [dx,dy]of [[0,0],...moves]){const x=n.x+dx,y=n.y+dy;if(inside(x,y)&&forestry.plots[at(x,y).forestPlot]?.plantedAt===time)return {kind:'farm',target:{x,y}}}

 const kind=n.action==='耕作'||n.action==='採收糧食'||n.action==='採收牧草'?'farm':n.action==='採集木材'?'chop':n.action==='開採礦石'?'mine':null;
 if(kind){
  const type={farm:'farm',chop:'tree',mine:'rock'}[kind];
  for(const [dx,dy] of [[0,0],...moves])if(inside(n.x+dx,n.y+dy)&&at(n.x+dx,n.y+dy).type===type&&!(kind==='chop'&&protectedWoodlandTree(at(n.x+dx,n.y+dy))))return {kind,target:{x:n.x+dx,y:n.y+dy}};
 }
 if(n.action==='用餐'||n.action==='購買並食用麵包'||n.action==='午餐與小憩'||n.action?.includes('購買並享用午餐'))return {kind:'eat'};
 if(n.urbanVisit?.arrived&&n.action?.includes('休憩交流'))return {kind:'talk'};
 if(n.action==='在家準備出門'||n.action==='清晨在家休息'||n.action==='回家休息'||n.action==='休息')return {kind:'rest'};
 if(n.action==='前往圖書館自學'&&Object.values(shops).some(s=>s.type==='library'&&adjacent(n,s)))return {kind:'read'};
 if(n.action?.startsWith('與 ')&&n.lastSocialDay===Math.floor(minutes()/1440))return {kind:'talk'};
 return null;
}
// Visual-only roaming uses the animation clock, never world RNG or herd state.
function animalPose(animal,now=art.now,size=2,penId=''){
 let salt=animal.id;for(let i=0;i<penId.length;i++)salt=(Math.imul(salt,31)+penId.charCodeAt(i))>>>0;
 const clock=(now/1000+salt%101*.73)/(5.5+animal.id%3*.6),index=Math.floor(clock),phase=clock-index;
 const margin=size>=4?.95:.65,minY=size>=4?1.35:1.2;
 const waypoint=i=>({x:margin+(Math.sin(i*2.41+salt*3.7)*.5+.5)*(size-margin*2),y:minY+(Math.cos(i*1.73+salt*2.1)*.5+.5)*(size-.65-minY)});
 const a=waypoint(index),b=waypoint(index+1),moving=phase>.18,progress=moving?(phase-.18)/.82:0,f=progress*progress*(3-2*progress);
 const dx=b.x-a.x,dy=b.y-a.y,direction=Math.abs(dx)>Math.abs(dy)?dx>0?2:1:dy>0?0:3;
 return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,direction,frame:moving?Math.floor(now*6/1000+animal.id)%4:0};
}
function drawPasture(x,y,pen,size=2){
 if(!pen)return;
 // Reuse complete ChatGPT fence tiles; pens introduce no painted formal art.
 const top=y-(size-1)*S,fence=(col,row,mask)=>drawConnectedProp('fence',mask,x+col*S,top+row*S);
 for(let col=0;col<size;col++)fence(col,0,col===0?6:col===size-1?12:10);
 for(let row=1;row<size-1;row++){fence(0,row,5);fence(size-1,row,5)}
 const animals=pen.animals.map(animal=>({animal,pose:animalPose(animal,art.now,size,pen.id)})).sort((a,b)=>a.pose.y-b.pose.y);
 for(const {animal,pose} of animals){
  const spriteSize=S*(animal.age<GenesisAgriculture.livestock[pen.species].mature?.72:1),footX=x+pose.x*S,footY=top+pose.y*S;
  if(!assets.frame(ctx,'animals',pen.species,pose.frame,pose.direction,footX,footY,spriteSize,spriteSize))textAt(GenesisAgriculture.livestock[pen.species].name,footX,footY,9,'#fff');
 }
 for(let col=0;col<size;col++)fence(col,size-1,col===0?1:col===size-1?9:col===1?2:10);
}
function drawActionArt(action,bodyDrawn,direction,x,y,size){
 const tools={farm:0,chop:4,mine:8},row=tools[action.kind];
 if(row!==undefined&&!bodyDrawn){
  const d=GENESIS_ASSETS.characters['work-tools'],scale=size/(d.referenceHeight||d.frameHeight);
  assets.frame(ctx,'characters','work-tools',art.frame(),row+GenesisArt.directions[direction],x+size/2,y+size,d.frameWidth*scale,d.frameHeight*scale);
 }
 const life={eat:0,read:1,rest:2}[action.kind];
 if(life!==undefined)assets.frame(ctx,'effects','life',art.frame(6),life,x+size*.25,y-size*.45,size*.7,size*.7);
 if(action.kind==='talk')assets.frame(ctx,'effects','talk',art.frame(6),0,x+size*.25,y-size*.45,size*.7,size*.7);
}
function drawGroundAsset(t,x,y){
 if(['water','bridge'].includes(t.type)){
  const water=assets.get('terrain','water-original');if(!water)return false;
  const {image,def}=water;drawWorldImage(image,(def.sourceX||0)+art.frame(2.5)*def.frameWidth,def.sourceY||0,def.frameWidth,def.frameHeight,x,y,S,S);return true;
 }
 return drawStaticGround(ctx,t,x/S,y/S,x,y,S);
}
function drawStaticGround(g,t,tx,ty,x,y,size){
 if(t.type==='road'&&['square','main','promenade'].includes(t.urbanRole)){const id=t.urbanRole==='square'?'urban-plaza':'urban-main-road';if(assets.frame(g,'terrain',id,Math.floor(GenesisWorld.noise(seed+6101,tx,ty)*4),0,x,y,size,size))return true}

 const variant=Math.min(3,Math.max(0,Math.floor((Number.isFinite(t.shade)?t.shade:.5)*4)));
 if(t.type==='road'){
  const mask=GenesisArt.connections(tx,ty,(xx,yy)=>inside(xx,yy)&&isRoad(at(xx,yy).type));
  const road=assets.get('terrain','road-connections');
  if(road){
   // The accepted road sheet includes its original green grass. A rendering
   // mask keeps every road pixel and lets the current surface show behind it,
   // including snow/drought and a sandy neighborhood. Original PNGs stay exact.
   let sand=0,grass=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&inside(tx+dx,ty+dy)){
    const type=at(tx+dx,ty+dy).type;if(type==='sand')sand++;else if(!['water','bridge','farm','road'].includes(type))grass++;
   }
   drawStaticGround(g,{type:sand>grass?'sand':'grass',shade:t.shade},tx,ty,x,y,size);
   const image=roadSurface(road),d=road.def;
   g.drawImage(image,(d.sourceX||0)+mask*d.frameWidth,d.sourceY||0,d.frameWidth,d.frameHeight,x,y,size,size);return true;
  }
 }
 const id=t.type==='road'?'road':t.type==='sand'?'sand':t.type==='farm'?'soil':weather==='snow'?'grass-snow':weather==='drought'?'grass-drought':'grass';
 if(id==='grass'&&visualPreferences.ground==='meadow'){
  const meadow=assets.get('terrain','grass-refined');
  if(meadow){
   // A complete 64px source tile spans 2x2 world cells. Its four 32px
   // quadrants retain native near-view detail and avoid a tuft every cell.
   const {image,def}=meadow,mx=Math.floor(tx/2),my=Math.floor(ty/2);
   const column=Math.floor(GenesisWorld.noise(seed+3101,mx,my)*def.columns),fw=def.frameWidth/2,fh=def.frameHeight/2;
   g.drawImage(image,(def.sourceX||0)+column*def.frameWidth+(tx-mx*2)*fw,(def.sourceY||0)+(ty-my*2)*fh,fw,fh,x,y,size,size);return true;
  }
 }
 if(assets.frame(g,'terrain',id+'-original',variant,0,x,y,size,size))return true;
 if(id==='sand')return assets.frame(g,'terrain','soil-original',variant,0,x,y,size,size);
 return false;
}
function roadSurface(asset){
 let surface=roadSurfaces.get(asset.image);if(surface)return surface;
 surface=document.createElement('canvas');surface.width=asset.image.naturalWidth;surface.height=asset.image.naturalHeight;
 const g=surface.getContext('2d',{willReadFrequently:true});g.drawImage(asset.image,0,0);let pixels;
 try{pixels=g.getImageData(0,0,surface.width,surface.height)}catch(error){
  // file:// images may render normally while canvas readback is disallowed.
  // Preserve the complete original road and the live game loop in that case.
  if(error.name!=='SecurityError')throw error;surface.width=surface.height=0;roadSurfaces.set(asset.image,asset.image);return asset.image;
 }
 for(let p=0;p<pixels.data.length;p+=4){const r=pixels.data[p],green=pixels.data[p+1],b=pixels.data[p+2];if(green>r*1.07&&green>b*1.06)pixels.data[p+3]=0}
 g.putImageData(pixels,0,0);roadSurfaces.set(asset.image,surface);return surface;
}
function drawNaturalGroundEdge(g,t,tx,ty,x,y,size){
 // Composite the existing grass surface over the sand rim; no new texture,
 // collision, biome or random state is created. Keep farms and built streets
 // intact. The mask is made once per cached chunk, on a 32px source grid.
 if(t.type!=='sand')return false;
 const grassAt=(dx,dy)=>inside(tx+dx,ty+dy)&&!['water','bridge','sand','road','farm'].includes(at(tx+dx,ty+dy).type);
 const edges=[grassAt(0,-1),grassAt(1,0),grassAt(0,1),grassAt(-1,0)],corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
 if(!edges.some(Boolean)&&!corners.some(([dx,dy])=>grassAt(dx,dy)))return false;
 const unit=size/32;g.save();g.beginPath();
 for(let edge=0;edge<4;edge++)if(edges[edge])for(let p=0;p<32;p+=4){
  const depth=3+Math.floor(GenesisWorld.noise(seed+7417,tx*32+(edge===1?32:edge===3?0:p),ty*32+(edge===0?0:edge===2?32:p))*4);
  if(edge===0)g.rect(x+p*unit,y,4*unit,depth*unit);
  else if(edge===1)g.rect(x+(32-depth)*unit,y+p*unit,depth*unit,4*unit);
  else if(edge===2)g.rect(x+p*unit,y+(32-depth)*unit,4*unit,depth*unit);
  else g.rect(x,y+p*unit,depth*unit,4*unit);
 }
 for(const [dx,dy]of corners)if(grassAt(dx,dy))for(let p=0;p<3;p++){
  const length=6-p*2;g.rect(x+(dx<0?p*2:32-p*2-2)*unit,y+(dy<0?0:32-length)*unit,2*unit,length*unit);
 }
 g.clip();const drawn=drawStaticGround(g,{type:'grass',shade:t.shade},tx,ty,x,y,size);g.restore();return drawn;
}
function buildingVisual(t,x,y,width=S){
 const original=(buildingBaseId(t)||t.type)+'-original',point={x:x/S,y:y/S},access=inside(point.x,point.y)&&at(point.x,point.y)===t?buildingAccess(point):null;let id=access?.assetId||original,asset=assets.get('buildings',id);
 if(asset?.def.rearLayer&&!assets.get('buildings',asset.def.rearLayer.id))asset=null;
 if(!asset&&id!==original){id=original;asset=assets.get('buildings',id)}
 const size=isShop(t.type)||t.type==='hall'?S*2:t.type==='house'&&width===S?width*1.4:width;
 if(!asset)return null;
 return {id,asset,x:x+(t.type==='hall'?S:width/2)-size/2,y:y+S-size,width:size,height:size};
}
function buildingChimneyPoint(tile,x,y,width=S){
 const visual=buildingVisual(tile,x,y,width),point=visual?.asset.def.chimneyPoint;
 if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||point[0]<0||point[1]<0||point[0]>=visual.asset.def.frameWidth||point[1]>=visual.asset.def.frameHeight)return null;
 return {x:visual.x+point[0]/visual.asset.def.frameWidth*visual.width,y:visual.y+point[1]/visual.asset.def.frameHeight*visual.height,id:visual.id,sourcePoint:point};
}
function drawBuildingSmoke(tile,x,y,width=S,opacity=1){
 const point=buildingChimneyPoint(tile,x,y,width),smoke=point&&assets.get('effects','smoke');if(!smoke)return false;
 const frame=art.frame(5,4,Math.floor(x+y)*17),def=smoke.def,tail=def.emissionPoints?.[frame];if(!Array.isArray(tail)||tail.length!==2||!tail.every(Number.isFinite))return false;
 const size=S*.65;ctx.save();ctx.globalAlpha=opacity;
 try{return assets.frame(ctx,'effects','smoke',frame,0,point.x+(def.anchorX-tail[0])/def.frameWidth*size,point.y+(def.anchorY-tail[1])/def.frameHeight*size,size,size)}finally{ctx.restore()}
}
function buildingRearLayer(tile,x,y,width=S){
 const visual=buildingVisual(tile,x,y,width),definition=visual?.asset.def.rearLayer;if(!definition||!assets.get('buildings',definition.id))return null;
 // Sprite placement is a projection, independent of the real navigation tile.
 // The rear door stays under the roof rather than protruding as a roof tower.
 const [dx,dy]=definition.offset,entry=buildingAccess({x:x/S,y:y/S})?.entry;if(!entry)return null;
 return {id:definition.id,anchorX:visual.x+visual.width/2+dx*S,anchorY:y+S+dy*S,depth:(entry.y+1)*S-.01,width:visual.width,height:visual.height};
}
// A real doorway can project away from its navigation square in the artwork.
// Only the final presentation step uses this point: the resident's real tile,
// routes, indoor intent, production and save data stay unchanged.
function residentEntranceIntent(n){return n?.id&&npcIndex.get(n.id)===n?npcIndoorTarget(n):null}
function residentEntranceProjection(n){
 const target=residentEntranceIntent(n);if(!target)return null;
 const tile=at(target.x,target.y),width=(tile.footprint||1)*S,visual=buildingVisual(tile,target.x*S,target.y*S,width);if(!visual)return null;
 const rear=visual.asset.def.rearLayer?buildingRearLayer(tile,target.x*S,target.y*S,width):null,definition=rear?assets.get('buildings',rear.id)?.def:visual.asset.def,point=definition?.doorPoint;
 if(!point)return null;
 const left=rear?rear.anchorX-rear.width/2:visual.x,top=rear?rear.anchorY-rear.height:visual.y;
 const project=([px,py])=>({x:(left+px/definition.frameWidth*visual.width)/S-.5,y:(top+py/definition.frameHeight*visual.height)/S-1}),result=project(point);
 if(definition.doorStepPoint)result.via=project(definition.doorStepPoint);
 return result;
}
function buildingOpacity(tile,x,y,width,focus,now){
 const visual=visualPreferences.revealCanopy&&focus&&focus.foot<y+S-.5?buildingVisual(tile,x,y,width):null;
 let covered=false;
 if(visual?.asset.def.rearLayer){
  const entry=buildingAccess({x:x/S,y:y/S})?.entry;
  // A north door is genuinely behind its roof. Reveal the full accepted door
  // component when the player/selected resident reaches that real threshold.
  if(entry&&Math.abs(focus.x-(entry.x+.5)*S)<S*.7&&Math.abs(focus.foot-(entry.y+1)*S)<S*.65)covered=true;
 }
 if(visual&&focus.x+S*.3>visual.x&&focus.x-S*.3<visual.x+visual.width&&focus.head<visual.y+visual.height&&focus.foot>visual.y){
  const {image,def}=visual.asset;let mask=buildingMasks.get(image);
  if(!mask){
   const surface=document.createElement('canvas');surface.width=def.frameWidth;surface.height=def.frameHeight;const g=surface.getContext('2d',{willReadFrequently:true});
   g.drawImage(image,def.sourceX||0,def.sourceY||0,def.frameWidth,def.frameHeight,0,0,surface.width,surface.height);
   try{mask={data:g.getImageData(0,0,surface.width,surface.height).data,width:surface.width,height:surface.height}}catch(error){if(error.name!=='SecurityError')throw error;mask={unreadable:true}}
   buildingMasks.set(image,mask);surface.width=surface.height=0;
  }
  if(mask.unreadable)covered=true;
  else for(const [dx,dy]of [[0,0],[-.2,.1],[.2,.1],[0,.35],[0,.6]]){
   const px=Math.floor((focus.x+S*dx-visual.x)/visual.width*mask.width),py=Math.floor((focus.head+S*dy-visual.y)/visual.height*mask.height);
   if(px>=0&&py>=0&&px<mask.width&&py<mask.height&&mask.data[(py*mask.width+px)*4+3]>32){covered=true;break}
  }
 }
 const target=covered?.35:1;let state=buildingFades.get(tile);
 if(!state){state={alpha:1,last:now};buildingFades.set(tile,state)}
 state.alpha+=(target-state.alpha)*Math.min(1,Math.max(0,now-state.last)/120);state.last=now;
 if(Math.abs(state.alpha-target)<.005)state.alpha=target;
 return state.alpha;
}
// Coordinates refer to windows/lanterns in the full accepted source PNG, never
// the24px collision tile. Light is drawn at building depth so later residents,
// roofs and trees can occlude it; no floating yellow rectangle covers the scene.
const buildingWindowPoints={
 'house-1-original':[[54,71]],'house-2-original':[[20,72],[61,74]],'house-3-original':[[24,80],[71,79]],
 'hall-original':[[33,94],[94,94]],'bakery-original':[[50,65],[99,95]],'smith-original':[[99,110]],
 'tailor-original':[[88,100]],'inn-original':[[88,62]],
 'library-original':[[37,101],[96,101]],'school-original':[[25,98],[94,98],[63,43]],'clinic-original':[[30,101],[99,101]]
};
function drawBuildingWindowLights(tile,x,y,width,darkness,opacity=1){
 if(!['house','hall'].includes(tile.type)&&!isShop(tile.type))return;
 const visual=buildingVisual(tile,x,y,width),points=visual&&(visual.asset.def.windowPoints||buildingWindowPoints[visual.id]);if(!points)return;
 ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=darkness*opacity*1.3;
 for(const [sx,sy]of points)if(assets.frame(ctx,'effects','light',art.frame(4),0,visual.x+sx/visual.asset.def.frameWidth*visual.width,visual.y+sy/visual.asset.def.frameHeight*visual.height,visual.width*.38,visual.height*.38))sceneDetailStats.windowLights++;
 ctx.restore();
}
function drawWaterBank(tx,ty,x,y){
 const mask=GenesisArt.connections(tx,ty,(xx,yy)=>inside(xx,yy)&&!['water','bridge'].includes(at(xx,yy).type));
 if(assets.frame(ctx,'terrain','shore',mask,0,x,y,S,S))return;
 for(const [dx,dy] of moves)if(inside(tx+dx,ty+dy)&&!['water','bridge'].includes(at(tx+dx,ty+dy).type)){
  if(dx)rect(x+(dx>0?22:0),y,2,24,'#a1c5bd');else rect(x,y+(dy>0?22:0),24,2,'#a1c5bd');
 }
}
function terrainDetail(t,tx,ty,x,y,g=ctx){const paintRect=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(a,b,w,h)};let v=Math.floor(t.shade*1000);if(t.type==='grass'||t.type==='tree'){let dry=weather==='drought',snow=weather==='snow',dark=snow?'#bacdcb':dry?'#a98b55':'#6c9255',light=snow?'#f6faf8':dry?'#d6ba7d':'#a8bc7d';for(let i=0;i<5;i++){let a=2+(v*7+i*11)%20,b=2+(v*3+i*7)%20;paintRect(x+a,y+b,2,2,dark);if(i%2===0)paintRect(x+a+2,y+b-2,1,3,light)}if(t.type==='grass'&&v%13===0&&!snow&&!dry){let a=7+v%9;paintRect(x+a,y+11,1,5,'#557d46');paintRect(x+a-1,y+10,3,2,v%2?'#f1da88':'#d7b5bd')}}if(t.type==='road'||t.type==='sand'){for(let i=0;i<5;i++){let a=2+(v+i*11)%20,b=2+(v*3+i*7)%20;paintRect(x+a,y+b,3,1,t.type==='road'?'#9e865f':'#b4a36f')}}if(t.type==='water'){let frame=Math.floor(performance.now()/450)%4;paintRect(x+(v+frame*2)%13,y+5,8,1,'#94c3cc');paintRect(x+(v*3+frame)%15,y+16,6,1,'#76b0bd');for(const [dx,dy] of moves){if(inside(tx+dx,ty+dy)&&!['water','bridge'].includes(at(tx+dx,ty+dy).type)){if(dx)paintRect(x+(dx>0?22:0),y,2,24,'#a1c5bd');else paintRect(x,y+(dy>0?22:0),24,2,'#a1c5bd')}}}}
function drawShopNameSign(x,y,name,type) {
 const frame=Object.keys(shopDefs).indexOf(type),size=cam.z>=.65?24:14;
 if(frame>=0)assets.frame(ctx,'props','shop-sign',frame,0,x+S/2-size/2,y+S,size,size);
 const marked=resolveVillageDestination(villageGuide.target),near=mode==='player'?shops[playerShopTarget()]:null;
 if(cam.z>=.65&&!(marked?.kind==='shop'&&marked.x*S===x&&marked.y*S===y)&&!(near&&near.x*S===x&&near.y*S===y))queueVillageLabel('shop:'+x+','+y,name,x+S/2,y+S+size+8,45,'shop');
}

function drawSapling(x,y,t){
 const plot=forestry.plots[t.forestPlot];if(!plot||plot.plantedAt==null)return;
 const scale=.2+.6*GenesisForestry.progress(plot,time),id=(t.shade<.12?'pine':'tree')+(weather==='snow'?'-snow':'');
 assets.frame(ctx,'terrain',id+'-original',0,0,x+S/2,y+S,S*1.5*scale,S*2.25*scale);
}
function drawUrbanFeature(t,x,y){
 const id='urban-'+t.urbanFeature,asset=assets.get('props',id);
 if(asset){const d=asset.def,scale=S/32;assets.whole(ctx,'props',id,x+S/2-d.anchorX*scale,y+S-d.anchorY*scale,d.frameWidth*scale,d.frameHeight*scale);return}
 // Development fallback is the complete accepted public-space marker. Formal
 // town PNGs are enabled only after independent source and in-world review.
 const fallback=t.urbanFeature==='well'?'city-center':'notice-board';
 assets.frame(ctx,'props',fallback,0,0,x+S/2,y+S,t.urbanFeature==='well'?S*1.3:S*.65,t.urbanFeature==='well'?S*1.3:S);
}
function drawUrbanLandmarks(view){
 if(cam.z<.65)return;
 const visible=p=>p.x>=view.x&&p.x<=view.x+40/cam.z&&p.y>=view.y&&p.y<=view.y+24/cam.z;
 for(const city of Object.values(cities)){
  const plan=city.urbanPlan;if(!plan)continue;
  for(const h of plan.hubs)if(urbanHubOpen(h)&&visible(h)&&villageGuide.target?.id!=='hub:'+h.id){
   const name=(h.primary?city.name+' · ':'')+h.name+(h.historicAt!=null?'（老街）':'');
   queueVillageLabel('hub:'+h.id,name,(h.x+.5)*S,(h.y-(h.size-1)/2)*S-3,h.primary?90:70,'center');
  }
  if(cam.z<1.35)continue;
  const names=new Set();for(const street of plan.streets){const mid=street.path[Math.floor(street.path.length/2)];if(names.has(street.name)||street.path.length<8||!visible(mid))continue;
   queueVillageLabel('street:'+city.id+':'+street.id,street.name,(mid.x+.5)*S,mid.y*S+S*.6,15,'street','#e5dec4');names.add(street.name);
  }
 }
}

function drawTree(x,y,t) {
  const id = (t.shade < .12 ? 'pine' : 'tree') + (weather === 'snow' ? '-snow' : '');
  if(assets.frame(ctx,'terrain',id+'-original',0,0,x+S/2,y+S,S*1.5,S*2.25))return;
  if (!assets.frame(ctx, 'terrain', id, 0, 0, x, y, S, S)) treeArt(x,y,t);
}
function drawBuilding(x,y,t,width=S) {
  const visual=buildingVisual(t,x,y,width);
  if(t.type==='warehouse'){if(!visual||!assets.frame(ctx,'buildings',visual.id,0,0,x+width/2,y+S,width,width))assets.frame(ctx,'buildings','hall-original',0,0,x+width/2,y+S,width,width);if(cam.z>=.65)queueVillageLabel('warehouse:'+x+','+y,'倉庫',x+width/2,y+S+14,40,'shop');return}
  const id = t.type === 'house' ? 'house-' + (t.level || 1) : t.type;
  if((isShop(t.type)||t.type==='house')&&visual&&assets.frame(ctx,'buildings',visual.id,0,0,visual.x+visual.width/2,y+S,visual.width,visual.height))return;
  if (assets.frame(ctx, 'buildings', id, 0, 0, x, y+S-width, width, width)) return;
  ctx.save();
  ctx.translate(x,y+S-width);
  ctx.scale(width/S,width/S);
  buildingArt(0,0,t);
  ctx.restore();
}
function drawStreetTile(tx,ty,{type,bridgeAxis}) {
  const x=tx*S,y=ty*S;
  if(type==='fence'||type==='wall'){
    const mask=GenesisArt.connections(tx,ty,(a,b)=>inside(a,b)&&at(a,b).type===type);
    if(drawConnectedProp(type,mask,x,y))return;
  }else if(type==='bridge'){
    const vertical=(bridgeAxis||crossingAxis(tx,ty))==='vertical';
    const ends=vertical?[0,-1,0,1]:[-1,0,1,0];
    const before=inside(tx+ends[0],ty+ends[1])&&at(tx+ends[0],ty+ends[1]).type==='bridge';
    const after=inside(tx+ends[2],ty+ends[3])&&at(tx+ends[2],ty+ends[3]).type==='bridge';
    const frame=(!before||!after?2:0)+(vertical?1:0),flip=before&&!after;
    if(flip&&assets.get('props','bridge')){
      ctx.save();ctx.translate(x+(vertical?0:S),y+(vertical?S:0));ctx.scale(vertical?1:-1,vertical?-1:1);
      const drawn=assets.frame(ctx,'props','bridge',frame,0,0,0,S,S);ctx.restore();if(drawn)return;
    }else if(assets.frame(ctx,'props','bridge',frame,0,x,y,S,S))return;
  }
  if (type==='wall') {
    const joins=(dx,dy)=>inside(tx+dx,ty+dy)&&at(tx+dx,ty+dy).type==='wall';
    const left=joins(-1,0),right=joins(1,0),top=joins(0,-1),bottom=joins(0,1);
    if(top||bottom)rect(x+7,y+(top?0:4),10,(bottom?24:20)-(top?0:4),'#777569');
    if(left||right||!top&&!bottom){
      rect(x+(left?0:2),y+8,right?24-(left?0:2):20,12,'#80796b');
      rect(x+(left?0:2),y+8,right?24-(left?0:2):20,3,'#b5a58b');
    }
    rect(x+8,y+5,8,16,'#918879');
    rect(x+8,y+5,8,3,'#c2b39a');
    rect(x+9,y+13,6,1,'#655e54');
    return;
  }
  if (type==='fence') {
    const joins=(dx,dy)=>inside(tx+dx,ty+dy)&&at(tx+dx,ty+dy).type==='fence';
    const left=joins(-1,0),right=joins(1,0),top=joins(0,-1),bottom=joins(0,1);
    for(const height of [8,14]) {
      if(left||right||!top&&!bottom)rect(x+(left?0:3),y+height,(right?24:21)-(left?0:3),3,'#a47948');
    }
    if(top||bottom)rect(x+10,y+(top?0:7),4,(bottom?24:19)-(top?0:7),'#8a5e39');
    rect(x+9,y+6,6,14,'#67462f');
    rect(x+9,y+6,6,2,'#c09560');
    return;
  }
  const vertical=(bridgeAxis||crossingAxis(tx,ty))==='vertical';
  const plank=(a,b,w,h,color)=>vertical?rect(x+b,y+a,h,w,color):rect(x+a,y+b,w,h,color);
  plank(0,3,24,18,'#ae8055');
  for(let i=0;i<24;i+=4)plank(i,4,1,16,'#7a543a');
  for(const edge of [3,18]) {
    plank(0,edge,24,3,'#694b37');
    plank(2,edge,3,4,'#c49a68');
    plank(19,edge,3,4,'#c49a68');
  }
}
const connectedPropCache=new Map();
function drawConnectedProp(type,mask,x,y,size=S,target=ctx){
 const asset=assets.get('props',type);if(!asset||!Number.isInteger(mask)||mask<0||mask>15)return false;
 const key=type+':'+mask;let entry=connectedPropCache.get(key);
 if(!entry||entry.image!==asset.image){
  const canvas=document.createElement('canvas');canvas.width=32;canvas.height=64;
  const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
  for(let direction=0;direction<4;direction++)if(mask&(1<<direction))assets.frame(g,'props',type,direction+1,0,16,64,32,64);
  assets.frame(g,'props',type,0,0,16,64,32,64);
  entry={image:asset.image,canvas};connectedPropCache.set(key,entry);
 }
 target.drawImage(entry.canvas,x,y-size,size,size*2);return true;
}

function drawTownHall(x,y) {
 const tile=at(x/S,y/S),visual=tile?.type==='hall'?buildingVisual(tile,x,y,S*2):null;
 if(assets.frame(ctx,'buildings',visual?.id||'hall-original',0,0,x+S,y+S,S*2,S*2))return;
  const top=y-S;
  rect(x+2,top+39,44,9,'#4c5747');
  rect(x+6,top+15,36,27,'#c6b490');
  for(let i=0;i<4;i++)rect(x+11-i*2,top+3+i*4,26+i*4,5,'#626d8b');
  rect(x+4,top+17,40,3,'#39465e');
  for(const a of [10,34]) {
    rect(x+a,top+23,5,13,'#756b58');
    rect(x+a+1,top+24,3,6,'#d8bd7d');
  }
  rect(x+19,top+25,10,17,'#6e503a');
  rect(x+15,top+42,18,3,'#a2957f');
  rect(x+22,top+1,2,12,'#6f513c');
  rect(x+24,top+1,9,5,'#ad644c');
}

function drawStreetLamp(x,y) {
  if(assets.frame(ctx,'props','lamp',phase()==='夜晚'||phase()==='黃昏'?1:0,0,x+S*.75,y+S,S,S*2))return;
  rect(x+17,y+12,2,9,'#493b31');
  rect(x+15,y+20,6,2,'#574637');
  rect(x+14,y+6,8,7,'#523f2f');
  rect(x+16,y+7,4,4,'#e8bc72');
}

function lightStreetLamp(x,y,z) {
  const a=x+18*z,b=y+9*z,r=19*z;
  if(assets.frame(ctx,'effects','light',art.frame(4),0,a,b,48*z,48*z))return;
  const light=ctx.createRadialGradient(a,b,0,a,b,r);
  light.addColorStop(0,'#ffd37999');
  light.addColorStop(1,'#ffd37900');
  rect(a-r,b-r,2*r,2*r,light);
  rect(a-2*z,b-2*z,4*z,4*z,'#ffeab0');
}
const caravanArtStates=new WeakMap(),caravanArtMotion=window.GenesisMotion.create();
function drawCaravan(shipment,x,y){
 const direction=GenesisArt.pathFacing(shipment.path,shipment.index),row=GenesisArt.directions[direction];
 if(!assets.frame(ctx,'props','caravan',shipment.blocked?0:art.frame(),row,x+S/2,y+S,S*1.5,S*1.5))rect(x+7,y+7,10,10,shipment.blocked?'#d77b61':'#e6cb7d');
 if(shipment.blocked){ctx.strokeStyle='#e88865';ctx.lineWidth=1;ctx.strokeRect(x+3,y+2,S-6,S-3)}
}

function treeArt(x,y,t){rect(x+4,y+19,18,4,'#46683b55');rect(x+10,y+12,5,10,'#715037');rect(x+11,y+13,2,8,'#9c7650');if(t.shade<.12){for(let i=0;i<3;i++){let w=8+i*6;rect(x+12-w/2,y+2+i*5,w,7,['#4d7951','#406a49','#365b40'][i])}rect(x+10,y+3,3,8,'#6a995e')}else{rect(x+3,y+7,18,11,'#3f6944');rect(x+6,y+3,14,13,'#518051');rect(x+9,y+1,9,6,'#67945d');rect(x+4,y+8,4,5,'#729d61');rect(x+15,y+10,5,5,'#365b40')}if(weather==='snow'){rect(x+7,y+3,10,3,'#e1ece6');rect(x+4,y+8,6,2,'#d6e2e3')}}
function buildingArt(x,y,t){let commercial=isShop(t.type),level=t.level||1,roof=commercial?shopDefs[t.type].color:['#a35d46','#8e5949','#607987'][level-1],wall=commercial?'#d3b289':['#dbc39d','#e3c7a0','#c6c4ad'][level-1];rect(x+1,y+20,23,4,'#354b3955');rect(x+3,y+9,18,14,wall);rect(x+3,y+10,2,12,'#8e6e50');rect(x+19,y+10,2,12,'#907454');for(let i=0;i<3;i++){let inset=1+(2-i)*3;rect(x+inset,y+1+i*3,24-inset*2,4,roof);rect(x+inset,y+1+i*3,24-inset*2,1,'#f2d9ad44');for(let j=inset+3;j<24-inset;j+=4)rect(x+j,y+2+i*3,1,2,'#30271f44')}rect(x+1,y+10,22,2,'#5a4538');rect(x+9,y+15,6,8,'#76543a');rect(x+10,y+16,1,6,'#a98257');rect(x+13,y+19,1,1,'#eac879');for(const xx of [5,16]){rect(x+xx,y+14,4,5,'#6c5946');rect(x+xx+1,y+15,2,3,'#d7e4c8')}if(commercial){rect(x+4,y+11,16,4,'#e4c79a');ctx.font='bold 5px sans-serif';ctx.fillStyle='#5a4437';ctx.textAlign='center';buildingSign(t.type,x,y);ctx.textAlign='start'}else if(level>1){rect(x+16,y+1,4,5,'#745749');rect(x+15,y,6,2,'#92735c');if(level===3){rect(x+3,y+11,18,2,'#c4c5ad');rect(x+1,y+21,6,2,'#9d9d87')}}}
function buildingSign(type,x,y){let X=x+10,Y=y+11;const p=(a,b,w,h,c)=>rect(X+a,Y+b,w,h,c);if(type==='bakery'){p(-2,1,8,3,'#a4723d');p(-1,0,6,2,'#e7bc72');p(0,1,1,2,'#f7d99d');p(3,1,1,2,'#f7d99d')}else if(type==='smith'){p(-1,0,7,2,'#555e63');p(1,2,3,1,'#72777a');p(0,3,5,1,'#555e63')}else if(type==='market'){for(let i=0;i<4;i++)p(-5+i*4,0,4,3,i%2?'#f2dfb8':'#728b51');p(-5,3,16,1,'#5b6744')}else if(type==='tailor'){p(-1,0,6,3,'#935f84');p(0,1,4,3,'#b4879e');p(2,0,1,4,'#e8cbae')}else if(type==='inn'){p(-2,1,8,3,'#755337');p(-1,0,3,2,'#f3e2b9');p(2,1,4,2,'#b88c52')}else if(type==='library'){p(-2,0,4,4,'#5d768c');p(2,0,4,4,'#964f42');p(1,0,1,4,'#e8d3a4')}else if(type==='school'){p(0,0,4,3,'#a67e39');p(-1,2,6,1,'#d9ba77');p(1,3,2,1,'#76572e')}else if(type==='clinic'){p(1,0,2,4,'#4c816d');p(-1,1,6,2,'#4c816d')}}
function getView(){return {x:clamp(cam.x-20/cam.z,0,Math.max(0,W-40/cam.z)),y:clamp(cam.y-12/cam.z,0,Math.max(0,H-24/cam.z))}}
function person(n,c){let m=motion.sample(n,n===player?animalClock():art.now,n===player?playerMoveDuration():900/speed,jumping),x=m.x*S,y=m.y*S;ctx.save();ctx.globalAlpha*=m.opacity??1;try{drawContactShadow(x+S/2,y+S*.94,n.age!=null&&n.age<18?9:12,3,.2);drawAnimalReaction(n,x,y);if(sprite(n,x,y,S,m.moving,m.direction)){drawCarriedCargo(n,x,y);if(n===selected||n===player){ctx.strokeStyle='#ffe39b';ctx.strokeRect(x+1,y+1,22,22)}return}let id=n.id||0,child=n.age!=null&&n.age<18,old=n.age>=65,hair=old?'#c7c4b9':['#694d38','#453b31','#9d6b45','#b2975d'][id%4],skin=['#e9c19b','#d8a980','#b98562','#f0d0ae'][id%4],offset=child?4:0;rect(x+5,y+21,14,2,'#40553b');rect(x+8,y+3+offset,8,8-offset/2,skin);rect(x+7,y+2+offset,10,4,hair);rect(x+8,y+6+offset,1,3,hair);rect(x+10,y+7+offset,1,1,'#443b32');rect(x+14,y+7+offset,1,1,'#443b32');rect(x+6,y+11+offset,12,8-offset,c);rect(x+5,y+12+offset,2,5,skin);rect(x+17,y+12+offset,2,5,skin);rect(x+7,y+15,10,1,'#ead1a544');rect(x+7,y+19,4,3,'#493f37');rect(x+13,y+19,4,3,'#493f37');if(n.coat)rect(x+7,y+12,10,5,'#77694f');if(n.health!=null&&n.health<65)rect(x+10,y,4,2,'#e5c275');if(n===selected||n===player){ctx.strokeStyle='#ffe39b';ctx.strokeRect(x+1,y+1,22,22)}}finally{ctx.restore()}}

function drawCarriedCargo(n,x,y){
 const cargo=localCargoVisual.get(n);if(!cargo||cargo.status!=='carrying')return;
 if(!assets.frame(ctx,'props','cargo-crate',0,0,x+S*.8,y+S*.9,S*.45,S*.45))assets.frame(ctx,'ui','logistics',0,0,x+S*.65,y+S*.6,S*.35,S*.35);
}

// Runtime adapter: extracted without changing function bodies or shared state.
function sprite(entity, x, y, size, moving, direction) {
  if(!entity)return false;
  const person=entity===room?player:entity;
  if(person===player&&animalActive())return drawDuck(person,x,y,size,moving,direction);
  const portrait=GenesisArt.portrait(person,coldWeather(),person===player);
  const action=art.action(person,moving)||(!moving&&person!==player?residentArtAction(person):null);
  direction=room&&action?(person===player?'up':'down'):GenesisArt.facing(person,action?.target,direction);
  const body=action&&GenesisArt.workBody(portrait,action.kind);
  const candidates=[body,portrait,...GenesisVillage.appearance(person,person===player,person.coat&&coldWeather())].filter(Boolean);
  for(const id of candidates){
    const d=GENESIS_ASSETS.characters[id];if(!d?.enabled)continue;
    const frame=person===player&&moving?Math.floor(performance.now()*d.fps/1000)%d.walkFrames.length:art.frame(d.fps,d.walkFrames.length,(person.id||0)*47);
    const column=moving||id===body?d.walkFrames[frame]:d.idleFrame;
    const pixelScale=size/(d.referenceHeight||d.frameHeight);
    if(assets.frame(ctx,'characters',id,column,d.directions[direction]??0,x+size/2,y+size,d.frameWidth*pixelScale,d.frameHeight*pixelScale)){
      if(action)drawActionArt(action,id===body,direction,x,y,size);
      return true;
    }
  }
  return false;
}
