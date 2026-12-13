'use strict';
// Town plans record as-built public spaces, named streets and real houses.
// All mutations happen in construction/daily simulation, never in rendering.
function ensureUrbanPlan(city,legacy=false){
 if(!city.urbanPlan){
  const p=city.urbanPlan=GenesisUrban.create(city,time,settlementProfile(city),legacy),kind=p.form==='mining'?'rock':p.form==='woodland'?'tree':null;
  if(kind){p.workAnchor=targets(kind).reduce((best,q)=>!best||urbanDistance(city,q)<urbanDistance(city,best)?{x:q.x,y:q.y}:best,null);if(p.workAnchor){const dx=p.workAnchor.x-city.x,dy=p.workAnchor.y-city.y;let best=-Infinity;for(let r=0;r<4;r++){let a=dx,b=dy;for(let i=0;i<r;i++){const old=a;a=-b;b=old}const value=p.form==='woodland'?-a:a;if(value>best){best=value;p.rotation=r}}}}
  const farms=targets('farm');if(farms.length)p.farmAnchor={x:farms[0].x,y:farms[0].y};
  if(p.form==='river'){let bank=null;for(let y=Math.max(0,city.y-14);y<Math.min(H,city.y+15);y++)for(let x=Math.max(0,city.x-14);x<Math.min(W,city.x+15);x++)if(at(x,y).type==='water'&&(!bank||urbanDistance(city,{x,y})<urbanDistance(city,bank)))bank={x,y};if(bank)p.bank=bank}
 }
 ensureWoodlandReserve(city);
 return city.urbanPlan;
}
function protectedWoodlandTree(tile){return tile?.type==='tree'&&tile.urbanForestReserve===true&&tile.zone==='green'}
function ensureWoodlandReserve(city){
 const plan=city.urbanPlan;if(!plan||plan.form!=='woodland'||!plan.workAnchor||plan.forestReserve||plan.forestReserveReviewAt!=null&&time-plan.forestReserveReviewAt<144)return false;
 plan.forestReserveReviewAt=time;const candidates=[];
 for(let y=Math.max(0,plan.workAnchor.y-9);y<=Math.min(H-1,plan.workAnchor.y+9);y++)for(let x=Math.max(0,plan.workAnchor.x-9);x<=Math.min(W-1,plan.workAnchor.x+9);x++){
  const t=at(x,y);if(t.type==='tree'&&(t.stock??24)>=1&&(!t.zone||['auto','green'].includes(t.zone))&&cityAt(x,y)===city.id&&urbanDistance(city,{x,y})>=4&&!housingReservation(x,y)&&!pastureReservation(x,y))candidates.push({x,y});
 }
 const points=GenesisUrban.forestBand(plan,candidates);if(!points.length)return false;
 plan.forestReserve={version:1,designatedAt:time,points};
 for(const p of points)Object.assign(at(p.x,p.y),{zone:'green',urbanForestReserve:true});
 GenesisUrban.record(plan,time,'forest-reserve',points[0],'保留'+points.length+'格現存成熟林帶；居民改採其他林地，手動改地仍由玩家決定');invalidate(false);return true;
}
function initializeUrbanTowns(legacy=false){for(const c of Object.values(cities))withCity(c.id,()=>ensureUrbanPlan(c,legacy))}
function urbanDistance(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)}
function urbanHubOpen(hub){return hub.active&&inside(hub.x,hub.y)&&at(hub.x,hub.y).type==='road'&&at(hub.x,hub.y).urbanHub===hub.id}
function urbanActiveHub(city,p){const plan=city.urbanPlan;if(!plan)return null;let best=null;for(const h of plan.hubs)if(urbanHubOpen(h)&&(!best||urbanDistance(h,p)<urbanDistance(best,p)))best=h;return best}
function urbanRoadAllowed(x,y,blockedCells){
 if(!inside(x,y)||blockedCells?.has(y*W+x)||cityAt(x,y)!==activeCity)return false;
 const t=at(x,y);return !t.urbanObstacle&&(isRoad(t.type)||['grass','sand'].includes(t.type)&&!t.forestPlot&&!housingReservation(x,y)&&!pastureReservation(x,y)&&!t.logisticsAccess&&(!t.zone||['auto','public'].includes(t.zone)));
}
function urbanRoute(from,to,blockedCells=null,existingOnly=false){
 if(!inside(from.x,from.y)||!inside(to.x,to.y))return null;
 const key=p=>p.y*W+p.x,start=key(from),end=key(to),parents=new Map([[start,start]]),queue=[start];
 for(let i=0;i<queue.length&&i<8192;i++){
  const k=queue[i];if(k===end)break;
  for(const [dx,dy]of moves){const x=k%W+dx,y=Math.floor(k/W)+dy,j=y*W+x;
   if(parents.has(j)||!urbanRoadAllowed(x,y,blockedCells)||existingOnly&&!isRoad(at(x,y).type))continue;
   parents.set(j,k);queue.push(j);
  }
 }
 if(!parents.has(end))return null;const route=[];for(let k=end;;k=parents.get(k)){route.push({x:k%W,y:Math.floor(k/W)});if(k===start)break}return route.reverse();
}
function urbanFieldRelocation(from,used,hub){
 const reachable=reachableTiles();let best=null;
 for(const p of constructionCells()){
  if(used.has(p.y*W+p.x)||urbanDistance(p,hub)<8||cityAt(p.x,p.y)!==activeCity)continue;
  const t=at(p.x,p.y);if(t.type!=='grass'||t.forestPlot||t.urbanRole||t.streetLamp||housingReservation(p.x,p.y)||pastureReservation(p.x,p.y)||!GenesisCity.accepts(t,'farm')||!around(p).some(q=>reachable[q.y*W+q.x]))continue;
  const score=urbanDistance(from,p)+Math.max(0,12-urbanDistance(p,hub))*2;
  if(!best||score<best.score)best={...p,score};
 }
 return best;
}
function urbanHubPlan(target,primary){
 const plan=cities[activeCity].urbanPlan,occupied=occupiedCells(),roads=targets('road'),layout=constructionLayout();let examined=0;
 for(let r=0;r<=16;r++)for(const size of [5,3])for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
  if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;if(++examined>2400)return null;
  const center={x:target.x+dx,y:target.y+dy},half=(size-1)/2;
  if(!inside(center.x-half,center.y-half)||!inside(center.x+half,center.y+half)||!layout.contains(center.x,center.y)||occupied.has(center.y*W+center.x)||plan.hubs.some(h=>h.active&&urbanDistance(h,center)<14))continue;
  const cells=[],farms=[];let valid=true;
  for(let y=center.y-half;y<=center.y+half&&valid;y++)for(let x=center.x-half;x<=center.x+half;x++){
   const t=at(x,y);if(cityAt(x,y)!==activeCity||!['grass','sand','road','farm'].includes(t.type)||t.forestPlot||t.urbanRole||housingReservation(x,y)||pastureReservation(x,y)||t.logisticsAccess||t.cropLocked||t.zone&&!['auto','public'].includes(t.zone)){valid=false;break}
   cells.push({x,y});if(t.type==='farm')farms.push({x,y});
  }
  if(!valid||farms.length>4)continue;
  const city=cities[activeCity],well=[center,{x:center.x-1,y:center.y},{x:center.x+1,y:center.y},{x:center.x,y:center.y-1}].find(p=>!sameHome(p,city)&&!occupied.has(p.y*W+p.x)&&!at(p.x,p.y).streetLamp);
  if(!well)continue;
  const edge={x:center.x,y:center.y+half},root=[...roads].filter(p=>walk(p.x,p.y)).sort((a,b)=>urbanDistance(a,edge)-urbanDistance(b,edge))[0];if(!root)continue;
  const route=urbanRoute(root,edge);if(!route)continue;
  const used=new Set([...occupied,...cells.map(p=>p.y*W+p.x),...route.map(p=>p.y*W+p.x)]),relocations=[];
  for(const from of farms){const to=urbanFieldRelocation(from,used,center);if(!to){valid=false;break}used.add(to.y*W+to.x);relocations.push({from,to,tile:{...at(from.x,from.y)}})}
  if(!valid)continue;
  const paving=new Map([...cells,...route].map(p=>[p.x+','+p.y,p])),cost=[...paving.values()].filter(p=>!isRoad(at(p.x,p.y).type)).length+relocations.length*8+12;
  if(wood<cost+64)continue;
  return {center,well,size,cells,route,relocations,cost,primary};
 }
 return null;
}
function buildUrbanHub(project){
 if(!project||wood<project.cost+64)return false;
 const city=cities[activeCity],plan=city.urbanPlan,{center,size}=project,half=(size-1)/2;
 const number=plan.nextHub++,hub={id:city.id+'-hub-'+number,name:project.primary?({river:'橋頭市集',farming:'穀倉市集',woodland:'木作廣場',mining:'工坊市集'})[plan.form]:(center.x>=plan.origin.x?'東':'西')+(center.y>=plan.origin.y?'南':'北')+'第'+number+'街坊廣場',...center,well:{...project.well},size,primary:project.primary,active:true,openedAt:time,visits:0,marketVisits:0};
 wood-=project.cost;plan.woodSpent+=project.cost;
 for(const m of project.relocations){Object.assign(at(m.to.x,m.to.y),m.tile);plan.farmsMoved++}
 for(const p of project.route){const t=at(p.x,p.y);Object.assign(t,{type:'road',city:activeCity,urbanRole:t.urbanRole==='main'?'main':'lane'})}
 for(const p of project.cells){const t=at(p.x,p.y);Object.assign(t,{type:'road',growth:0,city:activeCity,urbanRole:'square',urbanHub:hub.id});delete t.cropId;delete t.cropLocked;delete t.urbanFeature;delete t.urbanObstacle}
 Object.assign(at(project.well.x,project.well.y),{urbanFeature:'well',urbanObstacle:true});
 Object.assign(at(center.x-half,center.y+half),{urbanFeature:'bench',urbanObstacle:false});
 Object.assign(at(center.x+half,center.y-half),{urbanFeature:'bench',urbanObstacle:false});
 plan.hubs.push(hub);plan.lastBuiltAt=time;plan.status='已建成'+hub.name+'，沿既有街道安排市場與公共設施';
 if(!project.primary){const old=plan.hubs.find(h=>h.primary&&urbanHubOpen(h));if(old&&old.historicAt==null){old.historicAt=time;GenesisUrban.record(plan,time,'heritage',old,old.name+'保留為老市集，新街坊另設中心而不搬遷舊商鋪')}}
 for(const h of homeList())urbanRegisterBuilding('house',h);
 GenesisUrban.record(plan,time,project.primary?'center':'subcenter',center,hub.name+'落成，實付'+project.cost+'木材'+(project.relocations.length?'，保留作物遷移'+project.relocations.length+'塊農田':''));
 invalidate();note(city.name+' 的居民建成'+hub.name);recordMajorEvent('center','center:'+hub.id,city.id,hub.name+'落成'+(hub.primary?'，成為城市公共核心。':'，形成新的街坊副中心，保留老市集。'),hub);return true;
}
function urbanFrontage(x,y,size,type,occupied,allowTrees=false){
 const city=cities[activeCity];if(!city.urbanPlan?.hubs.length)return null;
 // Every facade keeps its real south-facing entrance. Reuse the shared street
 // search with a house-style start so a shop cannot face a wall or rear alley.
 return organicStreet(x,y,size,'house',occupied,allowTrees,true);
}
function urbanKeepWaterfront(type,x,y,houseSize=2){
 const plan=cities[activeCity].urbanPlan;if(plan?.form!=='river'||!plan.hubs.length||type==='farm')return false;
 const size=type==='house'?houseSize:type==='pasture'?4:['hall','warehouse'].includes(type)?2:1;
 return buildingCells(x,y,size).some(p=>moves.some(([dx,dy])=>inside(p.x+dx,p.y+dy)&&at(p.x+dx,p.y+dy).type==='water'));
}
function urbanSiteScore(type,x,y){
 const city=cities[activeCity],plan=city.urbanPlan;if(!plan?.hubs.length)return 0;
 let score=GenesisUrban.score(plan,type,{x,y}),context=cache[activeCity+':urban-siting'];
 if(!context){const rows=new Map();for(const h of homeList()){if(!rows.has(h.y+1))rows.set(h.y+1,[]);rows.get(h.y+1).push(h.x)}context=cache[activeCity+':urban-siting']={rows}}
 if(type==='house'&&context.rows.has(y+1))score-=context.rows.get(y+1).some(a=>Math.abs(a-x)<=8)?6:1;
 if(['smith','warehouse','tailor'].includes(type)&&GenesisUrban.zone(plan,x,y)==='industry')score-=12;
 if(['farm','pasture'].includes(type)&&GenesisUrban.zone(plan,x,y)==='agriculture')score-=8;
 if(['farm','pasture'].includes(type)){
  if(plan.farmAnchor)score+=urbanDistance({x,y},plan.farmAnchor)*.35;
  for(const [dx,dy]of moves)if(inside(x+dx,y+dy)&&at(x+dx,y+dy).type==='farm')score-=3;
 }
 if(['smith','warehouse','tailor'].includes(type)&&plan.workAnchor)score+=urbanDistance({x,y},plan.workAnchor)*.6;
 if(plan.form==='river'&&plan.bank&&!['farm','pasture'].includes(type))score+=Math.abs(plan.bank.x-city.x)>=Math.abs(plan.bank.y-city.y)?Math.abs(x-plan.bank.x)*.4:Math.abs(y-plan.bank.y)*.4;
 return score;
}
function urbanRegisterBuilding(type,point,street=[]){
 const city=cities[activeCity],plan=city.urbanPlan;if(!plan)return;
 if(street.length)for(const p of street){const t=at(p.x,p.y);if(isRoad(t.type)&&!t.urbanRole)t.urbanRole='lane'}
 const hub=urbanActiveHub(city,point);
 if(type==='house'&&hub){
  const id=hub.id+':row:'+String(point.y+1)+':block:'+Math.floor((point.x-hub.x)/12);let block=plan.blocks.find(b=>b.id===id);
  for(const other of plan.blocks)if(other.id!==id)other.homes=other.homes.filter(p=>!sameHome(p,point));
  if(!block){block={id,hub:hub.id,frontY:point.y+1,homes:[],yards:[]};plan.blocks.push(block)}
  if(!block.homes.some(p=>sameHome(p,point)))block.homes.push({x:point.x,y:point.y});
 }
 if(['market','hall','school','clinic','library','warehouse'].includes(type))GenesisUrban.record(plan,time,'building',point,(shopDefs[type]?.name||{hall:'議事廳',warehouse:'倉庫'}[type])+'接入'+(hub?.name||'既有街區'));
}
function urbanHubEntrance(hub){const half=(hub.size-1)/2;for(const p of [{x:hub.x,y:hub.y+half},{x:hub.x-half,y:hub.y},{x:hub.x+half,y:hub.y},{x:hub.x,y:hub.y-half}])if(walk(p.x,p.y))return p;return null}
function releaseUrbanTile(tile){for(const key of ['urbanRole','urbanFeature','urbanObstacle','urbanHub','urbanForestReserve'])delete tile[key]}
function promoteUrbanMainStreet(){
 const city=cities[activeCity],plan=city.urbanPlan,hub=plan.hubs.find(h=>h.primary&&urbanHubOpen(h));
 if(!hub)return false;const start=urbanHubEntrance(hub);if(!start)return false;
 const endpoints=[];
 const bridges=new Map(targets('bridge').map(p=>[p.x+','+p.y,p])),seenBridges=new Set();
 for(const p of bridges.values()){
  if(seenBridges.has(p.x+','+p.y))continue;const group=[p];seenBridges.add(p.x+','+p.y);
  for(let i=0;i<group.length;i++)for(const [dx,dy]of moves){const key=(group[i].x+dx)+','+(group[i].y+dy);if(bridges.has(key)&&!seenBridges.has(key)){seenBridges.add(key);group.push(bridges.get(key))}}
  group.sort((a,b)=>a.y-b.y||a.x-b.x);const root=group[0],end=group.reduce((a,b)=>urbanDistance(a,hub)>=urbanDistance(b,hub)?a:b);endpoints.push({...end,key:'bridge:'+root.x+','+root.y,label:'橋頭大街'});
 }
 for(const h of plan.hubs)if(h!==hub&&urbanHubOpen(h))endpoints.push({...urbanHubEntrance(h),key:'hub:'+h.id,label:h.name+'大街'});
 for(const [id,sh] of Object.entries(shops))if((sh.city||'capital')===activeCity&&['market','smith','library','school'].includes(sh.type)){
  // The street and the actual door share approachGoals, including old-save
  // fallback access. Distinct branches must not share a type-only street ID.
  const goals=approachGoals(sh).filter(p=>walk(p.x,p.y)),entry=goals.find(p=>isRoad(at(p.x,p.y).type))||goals[0];
  if(entry)endpoints.push({...entry,key:'shop:'+hub.id+':'+id,label:sh.type==='smith'?'工坊街':sh.type==='market'?'市集街':'學院街'});
 }
 if(plan.workAnchor){const p=around(plan.workAnchor).sort((a,b)=>urbanDistance(a,hub)-urbanDistance(b,hub))[0];if(p)endpoints.push({...p,key:'work:'+hub.id,label:plan.form==='mining'?'礦運街':'林業街'})}
 endpoints.sort((a,b)=>(a.key.startsWith('bridge:')?-100:0)-(b.key.startsWith('bridge:')?-100:0)+urbanDistance(a,hub)-urbanDistance(b,hub));
 for(const end of endpoints){
  const current=plan.streets.find(s=>s.id===end.key),last=current?.path[current.path.length-1];
  if(last&&last.x===end.x&&last.y===end.y)continue;
  const path=urbanRoute(start,end,null,true)||urbanRoute(start,end);if(!path||path.length<2)continue;
  const cost=path.filter(p=>!isRoad(at(p.x,p.y).type)).length;if(wood<cost+64)continue;
  wood-=cost;plan.woodSpent+=cost;
  for(const p of path){const t=at(p.x,p.y);if(t.urbanRole!=='square')Object.assign(t,{type:isRoad(t.type)?t.type:'road',city:activeCity,urbanRole:'main'})}
  const street=current||{id:end.key,name:(plan.legacy&&!plan.streets.length?'舊城大街':end.label),path,knownSince:time,builtAt:plan.legacy&&cost===0?null:time};
  if(current)street.path=path;else plan.streets.push(street);
  GenesisUrban.record(plan,time,'street',end,street.name+'連通'+hub.name+(current?'的實際入口，保留既有街名與道路':'')+'，道路材料'+cost+'木材');invalidate();return true;
 }
 return false;
}
function developUrbanLandscape(){
 const city=cities[activeCity],plan=city.urbanPlan,hub=plan.hubs.find(urbanHubOpen);if(!hub)return false;
 if(ensureWoodlandReserve(city))return true;
 if(plan.form==='woodland'&&plan.workAnchor&&!plan.forestBelt){let marked=0;for(let y=Math.max(0,plan.workAnchor.y-3);y<=Math.min(H-1,plan.workAnchor.y+3);y++)for(let x=Math.max(0,plan.workAnchor.x-3);x<=Math.min(W-1,plan.workAnchor.x+3);x++){const t=at(x,y);if(t.type==='tree'&&(!t.zone||['auto','green'].includes(t.zone))&&cityAt(x,y)===activeCity){t.zone='green';marked++}}plan.forestBelt={...plan.workAnchor,trees:marked};GenesisUrban.record(plan,time,'forest',plan.workAnchor,'沿林業工作區保留'+marked+'格林地，其中'+(plan.forestReserve?.points.length||0)+'格現存成熟林帶免於自動砍伐，其餘林地輪伐後依30日補種');invalidate(false);return true}
 if(plan.form!=='river'||!plan.bank||plan.promenade)return false;
 let bank=null;for(let y=Math.max(0,plan.bank.y-6);y<=Math.min(H-1,plan.bank.y+6);y++)for(let x=Math.max(0,plan.bank.x-6);x<=Math.min(W-1,plan.bank.x+6);x++){
  if(!urbanRoadAllowed(x,y)||!moves.some(([dx,dy])=>inside(x+dx,y+dy)&&at(x+dx,y+dy).type==='water'))continue;
  if(!bank||urbanDistance(hub,{x,y})<urbanDistance(hub,bank))bank={x,y};
 }
 if(!bank)return false;const route=urbanRoute(urbanHubEntrance(hub),bank);if(!route)return false;
 const nearWater=p=>{for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(Math.abs(dx)+Math.abs(dy)<=2&&inside(p.x+dx,p.y+dy)&&at(p.x+dx,p.y+dy).type==='water')return true;return false};
 const wet=moves.map(([dx,dy])=>({x:bank.x+dx,y:bank.y+dy})).find(p=>inside(p.x,p.y)&&at(p.x,p.y).type==='water');
 const vertical=wet?wet.x!==bank.x:true,key=p=>p.x+','+p.y,queue=[bank],parents=new Map([[key(bank),null]]),depths=new Map([[key(bank),0]]);let end=bank,bestScore=0;
 for(let i=0;i<queue.length&&i<256;i++){
  const p=queue[i],depth=depths.get(key(p)),along=vertical?Math.abs(p.y-bank.y):Math.abs(p.x-bank.x),across=vertical?Math.abs(p.x-bank.x):Math.abs(p.y-bank.y),score=along*4-across;
  if(score>bestScore){end=p;bestScore=score}if(depth>=11)continue;
  for(const [dx,dy]of moves){const next={x:p.x+dx,y:p.y+dy},id=key(next);if(parents.has(id)||!urbanRoadAllowed(next.x,next.y)||!nearWater(next))continue;parents.set(id,p);depths.set(id,depth+1);queue.push(next)}
 }
 const shore=[];for(let p=end;p;p=parents.get(key(p)))shore.push(p);shore.reverse();if(shore.length<3)return false;
 const points=[...new Map([...route,...shore].map(p=>[key(p),p])).values()],cost=points.filter(p=>!isRoad(at(p.x,p.y).type)).length;if(wood<cost+64)return false;
 wood-=cost;plan.woodSpent+=cost;for(const p of points){const t=at(p.x,p.y);if(!['square','main'].includes(t.urbanRole))Object.assign(t,{type:isRoad(t.type)?t.type:'road',city:activeCity,urbanRole:'promenade'})}
 plan.promenade={...bank,length:shore.length};plan.streets.push({id:'shore:'+hub.id,name:'河岸步道',path:route.concat(shore.slice(1)),knownSince:time,builtAt:time});GenesisUrban.record(plan,time,'shore',bank,'沿真實水岸修築步道，連通'+hub.name+'，使用'+cost+'木材');invalidate();return true;
}
function buildUrbanCourtyard(){
 const plan=cities[activeCity].urbanPlan;if(wood<70)return false;
 const occupied=occupiedCells(),roads=targets('road');
 for(const b of plan.blocks){
  b.homes=b.homes.filter(p=>inside(p.x,p.y)&&at(p.x,p.y).type==='house');if(!b.homes.length||b.yards.some(p=>at(p.x,p.y)?.urbanRole==='yard'))continue;
  const homes=[...b.homes].sort((a,b)=>a.x-b.x),candidates=[],seen=new Set();
  for(const h of homes)for(const [dx,dy]of [[3,0],[-2,0],[2,2],[-2,2],[3,2],[-3,2],[0,3],[3,-2],[-3,-2]]){const p={x:h.x+dx,y:b.frontY-1+dy},key=p.x+','+p.y;if(!seen.has(key)){seen.add(key);candidates.push(p)}}
  for(const p of candidates){
   if(!inside(p.x,p.y))continue;const t=at(p.x,p.y);
   if(cityAt(p.x,p.y)!==activeCity||t.type!=='grass'||t.forestPlot||t.streetLamp||t.urbanRole||t.urbanFeature||housingReservation(p.x,p.y)||pastureReservation(p.x,p.y)||t.logisticsAccess||occupied.has(p.y*W+p.x)||t.zone&&!['auto','residential'].includes(t.zone))continue;
   const root=roads.reduce((best,q)=>!best||urbanDistance(q,p)<urbanDistance(best,p)?q:best,null);if(!root||urbanDistance(root,p)>4)continue;
   const path=urbanRoute(p,root);if(!path||path.length>5)continue;
   const lane=path.slice(1),cost=6+lane.filter(q=>!isRoad(at(q.x,q.y).type)).length;if(wood<cost+64)continue;
   wood-=cost;plan.woodSpent+=cost;for(const q of lane){const land=at(q.x,q.y);if(!isRoad(land.type))Object.assign(land,{type:'road',city:activeCity,urbanRole:'lane'})}
   Object.assign(t,{city:activeCity,urbanRole:'yard',urbanHub:b.hub,urbanFeature:'bench',urbanObstacle:false});b.yards.push(p);GenesisUrban.record(plan,time,'courtyard',p,'住宅街坊設置可步行抵達的共同前院與座椅，使用'+cost+'木材');invalidate();return true;
  }
 }
 return false;
}
function urbanRestTarget(n,hub,fallback){
 if(!n.home)return fallback;const key=activeCity+':urban-yards';let yards=cache[key];
 if(!yards){yards=cache[key]=new Map();for(const b of cities[activeCity].urbanPlan.blocks){const points=b.yards.filter(p=>at(p.x,p.y)?.urbanRole==='yard'&&at(p.x,p.y).urbanFeature==='bench');for(const h of b.homes)yards.set(h.x+','+h.y,{hub:b.hub,points})}}
 const own=yards.get(n.home.x+','+n.home.y);if(own?.hub!==hub.id)return fallback;
 return own.points.reduce((best,p)=>urbanDistance(n,p)<urbanDistance(n,best)?p:best,fallback);
}
function improveUrbanFrontage(){
 const plan=cities[activeCity].urbanPlan;if(wood<80)return false;
 for(const home of homeList()){
  if(!inside(home.x,home.y+1)||isRoad(at(home.x,home.y+1).type))continue;
  const size=at(home.x,home.y).plannedSize||at(home.x,home.y).footprint||1,street=urbanFrontage(home.x,home.y,size,'house',occupiedCells());
  if(!street?.length)continue;const works=planStreetWorks(street,home,size,true);if(!works||wood<works.cost+64)continue;
  wood-=works.cost;plan.woodSpent+=works.cost;applyStreetWorks(works);paveHousingStreet(street,activeCity);urbanRegisterBuilding('house',home,street);GenesisUrban.record(plan,time,'frontage',home,'保留原住宅，修通朝向南側入口的街巷');invalidate();return true;
 }
 return false;
}
function improveUrbanFarmland(){
 const city=cities[activeCity],plan=city.urbanPlan;if(wood<80||!plan.hubs.length)return false;
 const occupied=occupiedCells();
 for(const from of targets('farm')){
  const t=at(from.x,from.y),hub=urbanActiveHub(city,from);if(!hub||urbanDistance(from,hub)>5||t.cropLocked||t.pastureAccess||t.logisticsAccess)continue;
  const to=urbanFieldRelocation(from,occupied,hub);if(!to)continue;
  const copy={...t};wood-=8;plan.woodSpent+=8;Object.assign(at(to.x,to.y),copy);Object.assign(t,{type:'grass',growth:0});delete t.cropId;delete t.cropLocked;
  plan.farmsMoved++;GenesisUrban.record(plan,time,'field',from,'中心農田保留'+GenesisAgriculture.crop(copy).name+'與生長進度，付8木材移至('+to.x+','+to.y+')');invalidate(false);return true;
 }
 return false;
}
function addUrbanIndustryDetail(){
 const city=cities[activeCity],plan=city.urbanPlan;if(wood<70)return false;
 const key=plan.form==='mining'?'ore-cart':plan.form==='woodland'?'log-stack':'grain-sacks',resource=plan.form==='mining'?ore:plan.form==='woodland'?wood:food;
 if(resource<8)return false;
 const hubs=plan.hubs.filter(urbanHubOpen);
 for(const hub of hubs){if(hub.industryDetail)continue;
  for(const [dx,dy]of [[2,2],[-2,2],[2,-2],[-2,-2],[3,1],[-3,1]]){const x=hub.x+dx,y=hub.y+dy;if(!inside(x,y))continue;const t=at(x,y);
   if(!['grass','road'].includes(t.type)||t.urbanFeature||t.forestPlot||housingReservation(x,y)||pastureReservation(x,y)||t.logisticsAccess||occupiedCells().has(y*W+x))continue;
   wood-=4;plan.woodSpent+=4;Object.assign(t,{urbanFeature:key,urbanObstacle:false,urbanHub:hub.id});if(t.type==='grass')t.urbanRole='yard';hub.industryDetail={x,y};invalidate();return true;
  }
 }
 return false;
}
function developUrbanTown(){
 const city=cities[activeCity],plan=ensureUrbanPlan(city);if(time-plan.lastReviewAt<144)return false;plan.lastReviewAt=time;
 for(const h of plan.hubs)if(h.active&&!urbanHubOpen(h)){
  h.active=false;for(let y=Math.max(0,h.y-4);y<=Math.min(H-1,h.y+4);y++)for(let x=Math.max(0,h.x-4);x<=Math.min(W-1,h.x+4);x++){const t=at(x,y);if(t.urbanHub===h.id)releaseUrbanTile(t)}
  GenesisUrban.record(plan,time,'changed',h,h.name+'原址被重新規劃，保留歷史紀錄與既有道路');invalidate();
 }
 if(food<4*(npcs.length+1)||wood<76){plan.status='優先住房、糧食與必要建材，待有餘裕再改善街區';return false}
 if(!plan.hubs.some(urbanHubOpen)){
  const market=Object.values(shops).filter(s=>(s.city||'capital')===city.id&&s.type==='market').sort((a,b)=>urbanDistance(a,city)-urbanDistance(b,city))[0];
  const project=urbanHubPlan(market?{x:market.x,y:Math.min(H-3,market.y+3)}:{x:city.x,y:city.y},true);
  if(project)return buildUrbanHub(project);plan.status='等待保留既有建物與用途的公共空間及完整材料';return false;
 }
 const homes=homeList(),far=homes.filter(p=>!urbanActiveHub(city,p)||urbanDistance(urbanActiveHub(city,p),p)>18);
 for(let i=0;i<Math.min(4,far.length);i++){const p=far[(plan.surveyCursor+i)%far.length];if(homes.filter(h=>urbanDistance(h,p)<=8).length<4||npcs.filter(n=>n.home&&urbanDistance(n.home,p)<=10).length<8)continue;const project=urbanHubPlan(p,false);if(project){plan.surveyCursor++;return buildUrbanHub(project)}}
 plan.surveyCursor++;
 const tasks=[promoteUrbanMainStreet,developUrbanLandscape,improveUrbanFrontage,buildUrbanCourtyard,improveUrbanFarmland,addUrbanIndustryDetail],start=plan.projectCursor||0;
 for(let i=0;i<tasks.length;i++){const index=(start+i)%tasks.length;if(tasks[index]()){plan.projectCursor=(index+1)%tasks.length;plan.status=['已連通主街，接續改善住宅與公共空間','已形成在地林帶或水岸步道','已保留住宅修通面街入口','已完成一組共同前院','已保留作物整理中心農田','已完成在地產業街景'][index];return true}}
 plan.status='公共中心、主街與街坊持續按實際發展延伸';return false;
}

// Runtime integration with the existing simulation. All persistent data stays plain JSON.
function localOfType(type){return (shopDirectory().cities.get(activeCity)?.get(type)||[]).filter(id=>shops[id].commerce?.status!=='closed')}
let territoryOwner=null,territoryWidth=0,territoryHeight=0,territoryKeys=[],territoryCells;
const territoryStreamCells=new Map();let territoryList=[];
function cityAt(x,y){const owner=world?.[y*W+x]?.city;return owner&&cities[owner]?owner:territoryAt(x,y)}
function territoryAt(x,y){
 if(territoryOwner!==cities||territoryWidth!==W||territoryHeight!==H){territoryOwner=cities;territoryWidth=W;territoryHeight=H;territoryKeys=Object.keys(cities);territoryList=Object.values(cities);territoryStreamCells.clear();territoryCells=null}
 if(GenesisStream.is(world)){
  const cx=Math.floor(x/32),cy=Math.floor(y/32),key=cx+','+cy;let chunk=territoryStreamCells.get(key);
  if(!chunk){if(territoryStreamCells.size>=128)territoryStreamCells.delete(territoryStreamCells.keys().next().value);const distances=territoryList.map(c=>Math.abs(c.x-(cx*32+15.5))+Math.abs(c.y-(cy*32+15.5))),minimum=Math.min(...distances);chunk={codes:new Uint32Array(1024),candidates:distances.map((d,i)=>({d,i})).filter(p=>p.d<=minimum+62).map(p=>p.i)};territoryStreamCells.set(key,chunk)}
  const cell=(y-cy*32)*32+x-cx*32;let code=chunk.codes[cell];
  if(!code){let best=0,distance=Infinity;for(const i of chunk.candidates){const c=territoryList[i],d=Math.abs(c.x-x)+Math.abs(c.y-y);if(d<distance){best=i;distance=d}}code=chunk.codes[cell]=best+1}
  return territoryKeys[code-1]||'capital';
 }
 if(!territoryCells){territoryCells=new Uint32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let best=0,distance=Infinity;for(let i=0;i<territoryList.length;i++){const d=Math.abs(x-territoryList[i].x)+Math.abs(y-territoryList[i].y);if(d<distance){best=i;distance=d}}territoryCells[y*W+x]=best}}
 return territoryKeys[territoryCells[y*W+x]]||'capital';
}

function preferredZone(x,y){const c=cities[cityAt(x,y)];return villageZone(c,x,y)}
function cityValues(){return {food,wood,ore,fiber,treasury,price,policy,budgetReport}}
function loadCity(c){({food,wood,ore,fiber,treasury,price,policy,budgetReport}=c)}
function syncCity(){if(cities[activeCity])Object.assign(cities[activeCity],cityValues())}
function withCity(id,fn){if(id===activeCity){try{return fn()}finally{syncCity()}}const previous=activeCity,values=cityValues();syncCity();activeCity=id;loadCity(cities[id]);try{return fn()}finally{syncCity();activeCity=previous;loadCity(values)}}
function routeBetween(from,to,blocked=null){if(GenesisStream.is(world))return sparseRoute(from,to,blocked||new Set());if(!from||!to||!walk(from.x,from.y)||!walk(to.x,to.y)||blocked?.has(from.y*W+from.x)||blocked?.has(to.y*W+to.x))return null;const start={x:from.x,y:from.y},end=to.y*W+to.x,parents=new Int32Array(W*H);parents.fill(-1);const queue=[start.y*W+start.x];parents[queue[0]]=queue[0];for(let i=0;i<queue.length;i++){const k=queue[i];if(k===end)break;for(const [dx,dy] of moves){const x=k%W+dx,y=Math.floor(k/W)+dy,j=y*W+x;if(walk(x,y)&&!blocked?.has(j)&&parents[j]===-1){parents[j]=k;queue.push(j)}}}if(parents[end]===-1)return null;const path=[];for(let k=end;;k=parents[k]){path.push({x:k%W,y:Math.floor(k/W)});if(parents[k]===k)break}return path.reverse()}
function orderTrade(destination,key,quantity=10){syncCity();const to=cities[destination];if(!to)return false;const origins=Object.values(cities).filter(c=>c.id!==to.id&&(key==='feed'?(c.agriculture?.feed||0):c[key])>=quantity+(key==='food'?20:key==='feed'?feedReserve(c.id):10)).sort((a,b)=>Math.abs(a.x-to.x)+Math.abs(a.y-to.y)-Math.abs(b.x-to.x)-Math.abs(b.y-to.y));for(const from of origins){const path=routeBetween(from,to),shipment=GenesisCivilization.order(from,to,key,quantity,path);if(shipment){caravans.push(shipment);loadCity(cities[activeCity]);note(from.name+' → '+to.name+'：'+quantity+' 單位 '+({food:'糧食',wood:'木材',ore:'礦石',fiber:'纖維',feed:'飼料'})[key]);return true}}loadCity(cities[activeCity]);return false}
function advanceCaravans(){if(!caravans.length)return;syncCity();for(const s of caravans)if(s.blocked){const c=s.path[s.index],path=routeBetween(c,cities[s.to]);if(path){s.path=path;s.index=0;s.blocked=false}}caravans=GenesisCivilization.advance(caravans,cities,walk);loadCity(cities[activeCity])}
function autoTrade(){syncCity();for(const c of Object.values(cities)){const pop=npcs.filter(n=>(n.city||'capital')===c.id).length;for(const key of ['food','wood','feed']){const need=key==='food'?pop*4:key==='feed'?feedReserve(c.id):20;const available=key==='feed'?(c.agriculture?.feed||0):c[key];if(available<need&&!caravans.some(s=>s.to===c.id&&s.key===key))orderTrade(c.id,key,10)}}}
function findCitySite(origin,frontier) {
 const occupied = occupiedCells();
 let center = null, sites = [];
 for (let y=GenesisStream.is(world)?Math.max(5,origin.y-96):5;y<Math.min(H-5,GenesisStream.is(world)?origin.y+97:H)&&!center;y++) for (let x=GenesisStream.is(world)?Math.max(20,origin.x-96):20;x<Math.min(W-5,GenesisStream.is(world)?origin.x+97:W);x++) {
   if ((frontier&&(x<frontier.width&&y<frontier.height||Math.abs(origin.x-x)+Math.abs(origin.y-y)>96))||!isRoad(at(x,y).type) || Object.values(cities).some(c => Math.abs(c.x-x)+Math.abs(c.y-y)<32)) continue;
   const homes = [], farms = [], reserved = new Set();
   for (let b=y-4;b<=y+4&&homes.length<3;b++) for (let a=Math.max(1,x-8);a<=Math.min(W-3,x+8)&&homes.length<3;a++) {
     if (!isRoad(at(a,b+1).type)||!residentialLot(a,b,2,null,occupied,true)||
         homes.some(home=>Math.abs(home.x-a)<3&&Math.abs(home.y-b)<3))continue;
     const lot=buildingCells(a,b,2);
     if(lot.some(p=>!GenesisCity.accepts(at(p.x,p.y),'farm')))continue;
     homes.push({x:a,y:b});
     for(const p of lot)reserved.add(p.y*W+p.x);
   }
   if (homes.length<3) continue;
   for (let b=y+2;b<=y+4&&farms.length<3;b++) for (let a=x-4;a<=x+4&&farms.length<3;a++) {
     const key=b*W+a,tile=at(a,b);
     if(!occupied.has(key)&&!reserved.has(key)&&tile.type==='grass'&&!tile.streetLamp&&
        !nextToHousing(a,b)&&!moves.some(([dx,dy])=>reserved.has((b+dy)*W+a+dx))&&
        GenesisCity.accepts(tile,'farm'))farms.push({x:a,y:b});
   }
   if (farms.length<3 || !routeBetween(origin,{x,y})) continue;
   center = {x,y};
   sites = [...homes,...farms];
   break;
 }
 return center?{center,sites}:terrainVersion>=5?findNaturalCitySite(origin,frontier):null;
}

// New landscapes have no pre-painted infinite road grid. Founders can fund a
// real connection to a suitable clearing; existing worlds retain their rules.
function findNaturalCitySite(origin,frontier){
 const occupied=occupiedCells(),candidates=[];
 for(let y=Math.max(5,origin.y-80);y<Math.min(H-5,origin.y+81);y+=3)for(let x=Math.max(terrainVersion>=5?6:20,origin.x-80);x<Math.min(W-7,origin.x+81);x+=3){
  if(frontier&&x<frontier.width&&y<frontier.height||Object.values(cities).some(c=>Math.abs(c.x-x)+Math.abs(c.y-y)<32))continue;
  if(!['grass','sand','road'].includes(at(x,y).type))continue;
  const road=[];for(let a=x-5;a<=x+5;a++)road.push({x:a,y});
  if(road.some(p=>!inside(p.x,p.y)||!['grass','sand','road','bridge'].includes(at(p.x,p.y).type)||housingReservation(p.x,p.y)||at(p.x,p.y).zone==='green'))continue;
  const homes=[{x:x-4,y:y-1},{x,y:y-1},{x:x+4,y:y-1}],farms=[{x:x-2,y:y+2},{x,y:y+2},{x:x+2,y:y+2}];
  if(homes.some(p=>!residentialLot(p.x,p.y,2,null,occupied,true))||farms.some(p=>!inside(p.x,p.y)||occupied.has(p.y*W+p.x)||at(p.x,p.y).type!=='grass'||housingReservation(p.x,p.y)||!GenesisCity.accepts(at(p.x,p.y),'farm')))continue;
  candidates.push({center:{x,y},sites:[...homes,...farms],road,score:Math.abs(origin.x-x)+Math.abs(origin.y-y)+GenesisWorld.noise(seed+2201,x,y)*12});
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(const plan of candidates.slice(0,24)){
  const blocked=new Set([...plan.sites.slice(0,3).flatMap(p=>buildingCells(p.x,p.y,2)),...plan.sites.slice(3)].map(p=>p.y*W+p.x));
  const route=routeBetween(origin,plan.center,blocked);if(!route)continue;
  if(route.some(p=>!isRoad(at(p.x,p.y).type)&&(housingReservation(p.x,p.y)||at(p.x,p.y).zone==='green')))continue;
  const roads=new Map();for(const p of [...route,...plan.road])if(['grass','sand'].includes(at(p.x,p.y).type))roads.set(p.y*W+p.x,p);
  return {center:plan.center,sites:plan.sites,roads:[...roads.values()],roadCost:roads.size};
 }
 return null;
}

function foundCity(source=selectedCity,automatic=false,scout=false){if(!automatic&&(mode!=='god'||jumping))return false;syncCity();const origin=cities[source],adults=npcs.filter(n=>(n.city||'capital')===source&&n.age>=18&&n.age<65&&!n.shop);if(!origin||origin.food<120||origin.wood<126||origin.treasury<200||adults.length<8){if(!automatic)$('civilizationMessage').textContent='建城需要原城市糧食 120、木材 126、公庫 200 G 與至少 8 名成年非店主居民（移居 6 人）。';return false}
 let plan=findCitySite(origin);
 if(!plan&&scout&&time-lastExpansion>=28*144&&time-(origin.lastFrontier??-56*144)>=56*144){
   const directions=W<=H*1.7?['east','south']:['south','east'];
   for(const direction of directions){
     plan=expandWorld(direction,bounds=>{const candidate=findCitySite(origin,bounds);return candidate&&origin.wood>=126+(candidate.roadCost||0)?candidate:false});
     if(plan){origin.lastFrontier=time;break;}
   }
 }
 if(!plan){
   if(!automatic)$('civilizationMessage').textContent='尚無足夠連通的建城空間，請確認道路或開拓區域。';
   return false;
 }
 const {center,sites}=plan;
 if(origin.wood<126+(plan.roadCost||0)){if(!automatic)$('civilizationMessage').textContent='建城及實際連接道路需木材 '+(126+(plan.roadCost||0))+'，尚未扣款。';return false}
 const id='city-'+nextCity++,c=GenesisCivilization.city(id,'新城 '+(nextCity-1),center.x,center.y);origin.food-=120;origin.wood-=126+(plan.roadCost||0);origin.treasury-=200;c.food=120;c.wood=30;c.treasury=200;cities[id]=c;territoryOwner=null;
 for(const p of plan.roads||[])Object.assign(at(p.x,p.y),{type:'road',city:Math.abs(p.x-center.x)+Math.abs(p.y-center.y)<9?id:origin.id});
 sites.slice(0,3).forEach(({x,y})=>{
   for(const p of buildingCells(x,y,2)){
     const tile=at(p.x,p.y);
     if(tile.type==='tree')tile.type='grass';
   }
   placeBuilding(x,y,id,'house',1);
   at(x,y).plannedSize=2;
 });
 GenesisAgriculture.ensureCity(c);sites.slice(3).forEach((p,i)=>Object.assign(at(p.x,p.y),{type:'farm',city:id,level:1,growth:0,cropId:Object.keys(GenesisAgriculture.crops)[i%10]}));
 const chosen=[];for(const job of jobs){const n=adults.find(n=>n.baseJob===job&&!chosen.includes(n));if(n)chosen.push(n)}for(const n of adults)if(chosen.length<6&&!chosen.includes(n))chosen.push(n);
 chosen.forEach((n,i)=>{travelIntents.delete(n);n.city=id;n.x=center.x;n.y=center.y;n.home={...sites[i%3]};n.action='探索'});loadCity(cities[activeCity]);lastFounded=time;invalidate();note(origin.name+' 的居民建立了 '+c.name);recordMajorEvent('city-founded','city:'+id,id,origin.name+'的6名居民攜帶資源建立了'+c.name+'。',c);$('civilizationMessage').textContent=c.name+' 已建立，6 名居民攜帶資源移居。';return true}
// Extending an existing border district uses its normal house/road materials.
// It must not depend on collecting the separate 200 G new-city startup fund.
function expandHousingFrontier(city,population){
 if(terrainVersion<5||city.food<4*(population+1)||city.wood<24||time-lastExpansion<7*144||time-(city.lastHousingFrontier??-7*144)<7*144)return false;
 return withCity(city.id,()=>{
  if(housingCapacity()>population+4)return false;
  const occupied=occupiedCells();if(findConstructionSite('house',occupied,2,true))return false;
  const developed=[...homeList(),...ensureWorldIndex().claimedPositions('road',city.id)],directions=[];
  if(developed.some(p=>p.x>=W-10))directions.push('east');
  if(developed.some(p=>p.y>=H-10))directions.push('south');
  directions.sort((a,b)=>(a==='east'?W:H)-(b==='east'?W:H));
  for(const direction of directions){
   const built=expandWorld(direction,()=>{
    const site=findConstructionSite('house',occupiedCells(),2,true);
    if(!site||wood<24+streetConstructionCost(site.street))return false;
    return construct('house',24);
   });
   if(built){city.lastHousingFrontier=time;city.constructionStatus='原城住宅區向'+(direction==='east'?'東':'南')+'延伸；新增住宅及實際付費支路';return true}
  }
  return false;
 });
}
function developSettlements() {
  const occupied=occupiedCells();
  for(const city of Object.values(cities)){
    const population=npcs.filter(n=>(n.city||'capital')===city.id).length;
    if(population<50)continue;
    if(expandHousingFrontier(city,population))return;
    if(city.food<120||city.wood<126||city.treasury<200)continue;
    const pressure=withCity(city.id,()=>housingCapacity()<=population+4&&!findConstructionSite('house',occupied,2,true));
    if((population>=100||pressure)&&foundCity(city.id,true,pressure))return;
  }
}

// A bridgehead remains part of its funding city. It can open empty land before
// a second city exists, without the separate 200 G municipal startup fund.
const pioneerCosts={bridge:6,road:1,house:24,reserve:24};
function pioneering(city){return city.pioneering??={version:1,lastSurveyAt:-144,lastBuiltAt:-1008,coastCursor:0,bridgeTiles:0,roadsBuilt:0,homesBuilt:0,woodSpent:0,status:'等待拓殖需求'}}
function pioneerRoadAllowed(p){
 const t=at(p.x,p.y);return cityAt(p.x,p.y)===activeCity&&['grass','sand','road','bridge'].includes(t.type)&&
  (isRoad(t.type)||!housingReservation(p.x,p.y)&&(!t.zone||t.zone==='auto'));
}
function pioneerLanding(bank,occupied){
 const queue=[bank],seen=new Set([bank.y*W+bank.x]),lots=[];
 for(let i=0;i<queue.length&&i<256;i++){
  const p=queue[i];
  for(const x of [p.x,p.x-1]){
   const home={x,y:p.y-1},door={x,y:p.y};
   if(!inside(x,home.y-1)||!inside(x+1,home.y)||!residentialLot(x,home.y,2,activeCity,occupied,true))continue;
   const blocked=new Set(buildingCells(x,home.y,2).map(p=>p.y*W+p.x));
   if(blocked.has(bank.y*W+bank.x)||!walk(door.x,door.y))continue;
   lots.push({home,door,blocked,score:Math.abs(x-bank.x)+Math.abs(home.y-bank.y)});
  }
  for(const [dx,dy]of moves){const x=p.x+dx,y=p.y+dy,k=y*W+x;if(!inside(x,y)||seen.has(k)||!walk(x,y)||cityAt(x,y)!==activeCity)continue;seen.add(k);queue.push({x,y})}
 }
 if(seen.size<24)return null;
 lots.sort((a,b)=>a.score-b.score||a.home.y-b.home.y||a.home.x-b.home.x);
 for(const lot of lots.slice(0,12)){const route=sparseRoute(bank,lot.door,lot.blocked);if(route&&route.every(pioneerRoadAllowed))return {home:lot.home,route,landCells:Math.min(256,seen.size)}}
 return null;
}
function unfinishedBridgeCoasts(){
 const bridges=targets('bridge');if(!bridges.length)return [];
 const reachable=reachableTiles(),coasts=[];
 for(const p of bridges){
  if(cityAt(p.x,p.y)!==activeCity||!reachable[p.y*W+p.x]||!walk(p.x,p.y))continue;
  const axis=at(p.x,p.y).bridgeAxis;
  for(const [dx,dy]of moves){
   if(axis&&(axis==='horizontal')!==!!dx)continue;
   const back={x:p.x-dx,y:p.y-dy},front={x:p.x+dx,y:p.y+dy};
   if(inside(back.x,back.y)&&isRoad(at(back.x,back.y).type)&&inside(front.x,front.y)&&at(front.x,front.y).type==='water')coasts.push({...p,dx,dy});
  }
 }
 return coasts;
}
function planPioneerLink(preferredCoasts=null,completion=false){
 const city=cities[activeCity],state=pioneering(city),reachable=reachableTiles(),coasts=[],layout=constructionLayout();
 const preferred=preferredCoasts?new Set(preferredCoasts.map(p=>p.x+','+p.y+':'+p.dx+','+p.dy)):null;
 const span=Math.floor((wood-pioneerCosts.reserve-(completion?0:pioneerCosts.house))/pioneerCosts.bridge);if(span<1)return null;
 for(const p of layout.cells())if(walk(p.x,p.y)&&reachable[p.y*W+p.x]&&pioneerRoadAllowed(p))for(const [dx,dy]of moves){
  if(inside(p.x+dx,p.y+dy)&&at(p.x+dx,p.y+dy).type==='water'&&(!preferred||preferred.has(p.x+','+p.y+':'+dx+','+dy)))coasts.push({...p,dx,dy});
 }
 if(!coasts.length){state.status='附近沒有尚待跨越的水岸';return null}
 const resume=state.probe?coasts.findIndex(p=>p.x===state.probe.x&&p.y===state.probe.y&&p.dx===state.probe.dx&&p.dy===state.probe.dy):-1;
 if(resume>=0)state.coastCursor=resume;else delete state.probe;
 const roads=targets('road').filter(p=>reachable[p.y*W+p.x]),occupied=occupiedCells();
 let best=null,visits=0,checked=0;
 // Work budget rotates through coastlines; it is not a bridge-length or
 // population limit. The affordable material budget bounds each crossing.
 while(checked<Math.min(coasts.length,32)&&visits<8192){
  const coast=coasts[(state.coastCursor+checked)%coasts.length];let length=checked===0&&state.probe?state.probe.length:0,x=coast.x+coast.dx*(length+1),y=coast.y+coast.dy*(length+1);
  while(inside(x,y)&&at(x,y).type==='water'&&length<=span&&visits<8192){length++;visits++;x+=coast.dx;y+=coast.dy}
  if(length<=span&&inside(x,y)&&at(x,y).type==='water'&&visits>=8192){state.probe={...coast,length};break}
  delete state.probe;
  checked++;
  if(!length||length>span||!inside(x,y)||!walk(x,y)||reachable[y*W+x]||cityAt(x,y)!==activeCity)continue;
  // Traffic may reach a narrow bank before there is room for a complete
  // bridgehead house. Housing remains a separate, fully funded project.
  const landing=completion?(urbanRoadAllowed(x,y)?{home:null,route:[{x,y}]}:null):pioneerLanding({x,y},occupied);if(!landing)continue;
  const roots=[...roads].sort((a,b)=>Math.abs(a.x-coast.x)+Math.abs(a.y-coast.y)-Math.abs(b.x-coast.x)-Math.abs(b.y-coast.y)).slice(0,3);
  for(const root of roots){
   const access=routeBetween(root,coast);if(!access||!access.every(pioneerRoadAllowed))continue;
   const newRoads=new Map();for(const p of [...access,...landing.route])if(!isRoad(at(p.x,p.y).type))newRoads.set(p.y*W+p.x,p);
   const cost=(completion?0:pioneerCosts.house)+length*pioneerCosts.bridge+newRoads.size*pioneerCosts.road;
   const score=cost+Math.abs(coast.x-city.x)+Math.abs(coast.y-city.y);
   if(cost+pioneerCosts.reserve<=wood&&(!best||score<best.score))best={coast,water:Array.from({length},(_,i)=>({x:coast.x+coast.dx*(i+1),y:coast.y+coast.dy*(i+1)})),landing,roads:[...newRoads.values()],cost,score,completion};
   break;
  }
 }
 state.coastCursor=(state.coastCursor+checked)%coasts.length;
 state.status=best?(completion?'已找到既有橋梁的完整付費落岸通路':'已找到可定居對岸與完整付費通路'):'持續勘查對岸空間與可負擔的通路';
 return best;
}
function buildPioneerLink(plan){
 if(!plan||wood<plan.cost+pioneerCosts.reserve)return false;
 const occupied=occupiedCells(),home=plan.landing.home,houseCells=home?buildingCells(home.x,home.y,2):[];
 if((home?!residentialLot(home.x,home.y,2,activeCity,occupied,true):!plan.completion||!plan.landing.route.every(p=>walk(p.x,p.y)&&urbanRoadAllowed(p.x,p.y)))||!plan.water.every(p=>at(p.x,p.y).type==='water')||
  !plan.roads.every(p=>(plan.completion?walk(p.x,p.y)&&urbanRoadAllowed(p.x,p.y):pioneerRoadAllowed(p))&&!houseCells.some(q=>sameHome(p,q))))return false;
 wood-=plan.cost;
 for(const p of plan.roads)Object.assign(at(p.x,p.y),{type:'road',city:activeCity});
 for(const p of plan.water)Object.assign(at(p.x,p.y),{type:'bridge',bridgeAxis:plan.coast.dx?'horizontal':'vertical',city:activeCity});
 for(const p of houseCells){const t=at(p.x,p.y);if(forestry.plots[t.forestPlot])releaseForestPlot(forestry.plots[t.forestPlot]);if(t.type==='tree')t.type='grass'}
 if(home){placeBuilding(home.x,home.y,activeCity,'house',1);at(home.x,home.y).plannedSize=2}
 const state=pioneering(cities[activeCity]);delete state.probe;state.lastBuiltAt=time;state.bridgeTiles+=plan.water.length;state.roadsBuilt+=plan.roads.length;state.homesBuilt+=home?1:0;state.woodSpent+=plan.cost;
 const landing=home||plan.landing.route[plan.landing.route.length-1];
 state.lastLanding={x:landing.x,y:landing.y};state.status=home?'已建跨水橋與橋頭住宅，等待居民沿通路移居':'已補齊既有橋梁，居民可沿通路往返對岸';
 if(cities[activeCity].growth)cities[activeCity].growth.roadsBuilt+=plan.roads.length+plan.water.length;
 if(home)urbanRegisterBuilding('house',home,[...plan.roads,...plan.water]);
 const work=home?'跨水橋與橋頭住宅落成':'既有橋梁補成完整落岸通路';
 if(cities[activeCity].urbanPlan)GenesisUrban.record(cities[activeCity].urbanPlan,time,'bridge',landing,work+'，新增'+plan.water.length+'格橋梁');invalidate();note(cities[activeCity].name+' '+work+'，使用 '+plan.cost+' 木材');recordMajorEvent('bridge','bridge:'+activeCity+':'+time+':'+landing.x+','+landing.y,activeCity,work+'，連接 '+plan.water.length+' 格水面，實付 '+plan.cost+' 木材。',landing);return true;
}
function developPioneerLinks(){
 syncCity();
 for(const city of Object.values(cities)){
  const residents=npcs.filter(n=>(n.city||'capital')===city.id);if(!residents.some(n=>n.age>=18&&n.age<65))continue;
  const state=pioneering(city);if(time-state.lastSurveyAt<144||time-state.lastBuiltAt<7*144)continue;
  state.lastSurveyAt=time;
  if(city.food<4*(residents.length+1)){state.status='等待足夠糧食支援拓殖';continue}
  const completed=withCity(city.id,()=>{const unfinished=unfinishedBridgeCoasts();return unfinished.length?buildPioneerLink(planPioneerLink(unfinished,true)):false});
  if(completed)return true;
  if(city.wood<pioneerCosts.house+pioneerCosts.reserve+pioneerCosts.bridge){state.status='等待橋梁、住宅與保留建材';continue}
  const built=withCity(city.id,()=>{
   if(housingCapacity()>residents.length+Math.max(8,Math.ceil(residents.length*.15))&&wood>=residents.length){state.status='現有土地與木材供應充足';return false}
   return buildPioneerLink(planPioneerLink());
  });
  if(built)return true;
 }
 return false;
}
function validPioneeringState(data){
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 for(const city of Object.values(data.cities||{})){
  const p=city.pioneering;if(p==null)continue;
  if(!p||p.version!==1||!Number.isSafeInteger(p.lastSurveyAt)||p.lastSurveyAt< -144||!Number.isSafeInteger(p.lastBuiltAt)||p.lastBuiltAt< -1008||
   ['coastCursor','bridgeTiles','roadsBuilt','homesBuilt','woodSpent'].some(k=>!integer(p[k]))||typeof p.status!=='string'||p.status.length>160||
   p.lastLanding&&(!integer(p.lastLanding.x)||!integer(p.lastLanding.y)||p.lastLanding.x>=data.W||p.lastLanding.y>=data.H)||
   p.probe&&(!integer(p.probe.x)||!integer(p.probe.y)||p.probe.x>=data.W||p.probe.y>=data.H||!integer(p.probe.length)||!Number.isSafeInteger(p.probe.dx)||!Number.isSafeInteger(p.probe.dy)||Math.abs(p.probe.dx)+Math.abs(p.probe.dy)!==1))return false;
 }
 return true;
}

function festival(id=selectedCity){syncCity();const c=cities[id];if(!c||c.treasury<20)return false;withCity(id,()=>payConstruction(20));c.culture+=10;c.festivals++;for(const n of npcs)if((n.city||'capital')===id){n.affinity=Math.min(100,(n.affinity||0)+5);n.energy=Math.min(100,n.energy+10)}loadCity(cities[activeCity]);note(c.name+' 舉辦文化節慶');return true}
let cityMenuSignature='',researchMenuSignature='';
function renderCivilization(){syncCity();if(!cities[selectedCity])selectedCity='capital';const ids=Object.keys(cities),signature=ids.join('|');if(signature!==cityMenuSignature){cityMenuSignature=signature;$('citySelect').replaceChildren();for(const c of Object.values(cities)){const op=document.createElement('option');op.value=c.id;op.textContent=c.name;$('citySelect').append(op)}}$('citySelect').value=selectedCity;const c=cities[selectedCity],r=c.research,tech=GenesisCivilization.technologies[r.target];const researchSig=selectedCity+'|'+r.unlocked.join(',');if(researchMenuSignature!==researchSig){researchMenuSignature=researchSig;$('researchSelect').replaceChildren();for(const [key,d] of Object.entries(GenesisCivilization.technologies)){const op=document.createElement('option');op.value=key;op.textContent=d.name+' · '+d.description;op.disabled=r.unlocked.includes(key)||!d.requires.every(k=>r.unlocked.includes(k));$('researchSelect').append(op)}}$('researchSelect').value=r.target;
 $('researchReport').textContent=c.name+'\n'+(tech?tech.name+' '+Math.floor(r.points)+' / '+tech.cost:'全部完成')+'\n已研發：'+(r.unlocked.map(k=>GenesisCivilization.technologies[k]?.name||k).join('、')||'無');
 const residents=npcs.filter(n=>(n.city||'capital')===c.id);
 const sick=residents.filter(n=>n.sickUntil>time||GenesisWorldEvents.ill(n,time)).length;
 const index=ensureWorldIndex();const lampCount=index.lamps().filter(i=>cityAt(i%W,Math.floor(i/W))===c.id).length;
 const capacity=index.cells('house').reduce((total,i)=>cityAt(i%W,Math.floor(i/W))===c.id?total+homeCap({x:i%W,y:Math.floor(i/W)}):total,0);
 const hall=index.cells('hall').some(i=>world[i].city===c.id);
 $('civilizationReport').textContent='人口 '+residents.length+'｜公庫 '+Math.floor(c.treasury)+' G\n糧食 '+Math.floor(c.food)+'｜木材 '+Math.floor(c.wood)+'｜礦石 '+Math.floor(c.ore)+'｜纖維 '+Math.floor(c.fiber)+'\n文化 '+Math.floor(c.culture)+'｜節慶 '+c.festivals+' 次\n住房容量 '+capacity+' 人｜空位 '+Math.max(0,capacity-residents.length)+'\n水源 '+Math.round(c.waterSupply??100)+'%｜生病 '+sick+' 人\n議事廳 '+(hall?'已建成':'人口達 50 可興建')+'\n路燈 '+lampCount+' 盞｜'+(c.streetLightingStatus||'等待居民評估街道')+'\n跨水拓殖：'+(c.pioneering?.status||'等待居民勘查')+'\n林業：伐倒 '+forestry.felled+' 棵、補種 '+forestry.planted+' 棵；樹苗30天成熟\n商隊 '+caravans.length+'（受阻 '+caravans.filter(s=>s.blocked).length+'）\n疆域 '+W+' × '+H+' 地塊';for(const id of ['foundCity','festival','tradeOrder','researchSelect'])$(id).disabled=mode!=='god'||jumping;}

function initializeGovernance(newWorld=false){for(const c of Object.values(cities))GenesisCivic.ensure(c,!newWorld)}
function cityWellbeing(id=activeCity){
 syncCity();const city=cities[id],residents=npcs.filter(n=>(n.city||'capital')===id),stores=Object.values(shops).filter(sh=>(sh.city||'capital')===id),capacity=ensureWorldIndex().cells('house').reduce((n,i)=>(world[i].city||cityAt(i%W,Math.floor(i/W)))===id?n+homeCap({x:i%W,y:Math.floor(i/W)}):n,0);return GenesisCivic.measure(city,residents,stores,capacity);
}
function updateCityGovernance(){
 const city=cities[activeCity];syncCity();const metrics=cityWellbeing(activeCity);GenesisCivic.apply(city,metrics,Math.floor(minutes()/1440));
}
function setGovernanceMode(id,modeValue){
 if(!['auto','manual'].includes(modeValue)||!cities[id])return false;
 return withCity(id,()=>{const g=GenesisCivic.ensure(cities[id]);g.mode=modeValue;if(modeValue==='auto'){g.lastDecisionDay=-1;updateCityGovernance()}return true});
}
