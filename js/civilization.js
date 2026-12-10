(function(root){
'use strict';
const technologies={agriculture:{name:'灌溉農法',cost:40,requires:[],description:'農田生長 +25%'},housing:{name:'磚石建築',cost:70,requires:['agriculture'],description:'每棟住宅容量 +2'},roads:{name:'驛站運輸',cost:90,requires:['agriculture'],description:'商鋪原料配送時間縮短'},academy:{name:'學院制度',cost:120,requires:['housing'],description:'研究效率 +50%'}};
function city(id,name,x,y){return {id,name,x,y,waterSupply:100,food:0,wood:0,ore:0,fiber:0,treasury:0,price:5,policy:{tax:'normal',services:'normal'},budgetReport:{tax:0,spent:0},research:{target:'agriculture',points:0,unlocked:[]},culture:0,festivals:0,lastLessons:0,governance:{mode:'auto',priority:'balanced',lastDecisionDay:-1,reasons:[],history:[],metrics:null}}}
function daily(city,residents,shops){const r=city.research,education=residents.reduce((s,n)=>s+(n.learn||0),0),libraries=shops.filter(s=>s.type==='library').length,schools=shops.filter(s=>s.type==='school').length;
 const lessons=Math.max(0,education-(city.lastLessons||0));city.lastLessons=education;
 const points=(.5+lessons+libraries*2+schools+education/100)*(r.unlocked.includes('academy')?1.5:1);
 const target=technologies[r.target];let unlocked=null;
 if(target&&!r.unlocked.includes(r.target)&&target.requires.every(t=>r.unlocked.includes(t))){r.points+=points;if(r.points>=target.cost){r.points-=target.cost;unlocked=r.target;r.unlocked.push(unlocked);r.target=Object.keys(technologies).find(k=>!r.unlocked.includes(k)&&technologies[k].requires.every(t=>r.unlocked.includes(t)))||''}}
 city.culture+=libraries+lessons*.5+residents.reduce((s,n)=>s+(n.affinity||0),0)/1000;
 return unlocked;
}
function inventory(city,key,delta=0){if(key==='feed'){const a=root.GenesisAgriculture.ensureCity(city);a.feed+=delta;return a.feed}city[key]+=delta;return city[key]}
function order(from,to,key,quantity,path){if(!['food','wood','ore','fiber','feed'].includes(key)||from.id===to.id||!Number.isInteger(quantity)||quantity<1||!path||path.length<2)return null;const price=key==='food'?Math.max(1,from.price):key==='ore'?3:key==='feed'?1:2,cost=quantity*price;if(inventory(from,key)<quantity||to.treasury<cost)return null;inventory(from,key,-quantity);to.treasury-=cost;from.treasury+=cost;return {from:from.id,to:to.id,key,quantity,cost,path,index:0}}
function advance(shipments,cities,walk){const remaining=[];for(const s of shipments){const next=s.path[s.index+1];if(!next||!cities[s.to]){if(!next&&cities[s.to])inventory(cities[s.to],s.key,s.quantity);else remaining.push(s);continue}if(!walk(next.x,next.y)){s.blocked=true;remaining.push(s);continue}s.blocked=false;s.index++;if(s.index===s.path.length-1)inventory(cities[s.to],s.key,s.quantity);else remaining.push(s)}return remaining}
function validState(d){
 if(!d||typeof d!=='object')return false;
 if(d.streamWorld){try{d={...d,world:root.GenesisStream.view(d)}}catch(e){return false}}
 if(typeof validRemoteState==='function'&&!validRemoteState(d))return false;
 if(root.GenesisOffline&&!root.GenesisOffline.valid(d.offline))return false;
 if(root.GenesisCivic&&!root.GenesisCivic.validState(d))return false;
 if(root.GenesisLife&&!root.GenesisLife.validState(d))return false;
 if(root.GenesisCommerce&&!root.GenesisCommerce.validState(d))return false;
 if(root.GenesisLogistics&&!root.GenesisLogistics.validState(d))return false;
 if(root.GenesisAgriculture&&!root.GenesisAgriculture.validState(d))return false;
 if(root.GenesisVillage&&!root.GenesisVillage.validState(d))return false;
 if(root.GenesisWorldEvents&&!root.GenesisWorldEvents.validState(d))return false;
 if(root.GenesisForestry&&!root.GenesisForestry.validState(d))return false;
 if(root.GenesisUrban&&!root.GenesisUrban.validState(d))return false;
 if(root.GenesisChronicle&&!root.GenesisChronicle.validState(d))return false;
 if(root.GenesisAnimal&&!root.GenesisAnimal.validState(d))return false;
 if(typeof validPioneeringState==='function'&&!validPioneeringState(d))return false;
 if(!d.cities)return true;
 if(!d.cities.capital||typeof d.cities!=='object'||!Array.isArray(d.caravans))return false;
 const ids=Object.keys(d.cities),finite=n=>Number.isFinite(n)&&n>=0,point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<d.W&&p.y<d.H;
 for(const c of Object.values(d.cities))if(c?.origin){const o=c.origin;if(o.generation!==5||!['plains','woodland','mineral','valleys','lakes','terraces'].includes(o.landscape)||typeof o.label!=='string'||o.label.length>40||!o.initialResources||!['water','tree','rock','grass','sand'].every(k=>Number.isSafeInteger(o.initialResources[k])&&o.initialResources[k]>=0)||!Number.isSafeInteger(o.roads)||o.roads<0)return false}
 for(const [id,c] of Object.entries(d.cities)){if(!c||c.id!==id||typeof c.name!=='string'||!point(c)||(c.waterSupply!=null&&(!finite(c.waterSupply)||c.waterSupply>100))||!['food','wood','ore','fiber','treasury','price','culture','festivals'].every(k=>finite(c[k]))||!c.policy||!['low','normal','high'].includes(c.policy.tax)||!['low','normal','high'].includes(c.policy.services)||!c.budgetReport||!finite(c.budgetReport.tax)||!finite(c.budgetReport.spent)||!c.research||!Array.isArray(c.research.unlocked)||c.research.unlocked.some(t=>!technologies[t])||!finite(c.research.points)||c.research.target!==''&&!technologies[c.research.target])return false}
 if(d.player&&root.GenesisContracts&&!root.GenesisContracts.valid(d.player,d.cities))return false;
 if(d.npcs.some(n=>!ids.includes(n.city||'capital'))||Object.values(d.shops).some(s=>!ids.includes(s.city||'capital')))return false;
 return d.caravans.every(s=>s&&ids.includes(s.from)&&ids.includes(s.to)&&['food','wood','ore','fiber','feed'].includes(s.key)&&Number.isInteger(s.quantity)&&s.quantity>0&&finite(s.cost)&&Array.isArray(s.path)&&s.path.length>0&&s.path.every((p,i)=>point(p)&&(i===0||Math.abs(p.x-s.path[i-1].x)+Math.abs(p.y-s.path[i-1].y)===1))&&Number.isInteger(s.index)&&s.index>=0&&s.index<s.path.length);
}
root.GenesisCivilization={technologies,city,daily,order,advance,validState};
})(typeof window==='undefined'?globalThis:window);

// Abstract game events, not a model of real diseases. All clocks are economic
// ticks; callers provide deterministic noise and retain ownership of money.
(function(root){
'use strict';
// Abstract game illness: a short work disruption and one bounded health budget.
const kinds={
 influenza:{name:'流感潮',spread:.012,incubation:12,illness:36,maxLoss:6},
 fever:{name:'未知熱症',spread:.009,incubation:18,illness:48,maxLoss:10},
 plague:{name:'瘟疫',spread:.007,incubation:24,illness:72,maxLoss:16}
};
const responses={routine:{name:'日常應對',spread:1,loss:1},care:{name:'加強照護',spread:.72,loss:.5},distance:{name:'減少聚集',spread:.48,loss:1}};
const autoRule={minimum:50,step:50,chance:.05},immunity=14*144,cooldown=30*144;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function checks(population=0){return {next:autoRule.minimum+Math.max(0,Math.floor((population-autoRule.minimum)/autoRule.step)+1)*autoRule.step,evaluated:0,skipped:0,lastThreshold:0,lastRoll:null,lastOutcome:'idle'}}
function create(auto=false,population=0){return {version:2,auto:!!auto,nextId:1,cooldownUntil:0,active:null,markets:{},history:[],populationChecks:checks(population)}}
function ensureCity(city){return city.publicHealth??={response:'routine',fundedUntil:0,spent:0}}
function market(state,id){return state.markets[id]??={pressure:0,cases:0,recovered:0,ill:0,exposed:0,absent:0,population:0,workMissed:0,basePrice:1,lastTick:-1}}
function start(state,kind,strength,days,now,automatic=false){
 if(state.active||!kinds[kind]||!Number.isInteger(strength)||strength<1||strength>3||!Number.isInteger(days)||days<1||days>14||!Number.isSafeInteger(now)||now<0)return null;
 if(automatic&&(kind==='plague'||strength!==1||days>2))return null;
 const event={id:'event-'+state.nextId++,kind,strength,start:now,until:now+days*144,phase:'outbreak',source:automatic?'automatic':'manual',seededCities:[],cases:0};state.active=event;return event;
}
function checkAuto(state,population,now,noise){
 const c=state.populationChecks;let chosen=null;
 // Monotonic milestones are consumed even when disabled or cooling down.
 // Falling population, reloads, or a toggle cannot replay the same lottery.
 while(population>=c.next){
  const threshold=c.next;c.next+=autoRule.step;c.lastThreshold=threshold;c.lastRoll=null;
  if(!state.auto||state.active||now<state.cooldownUntil||chosen){c.skipped++;c.lastOutcome=!state.auto?'disabled':state.active||chosen?'active':'cooldown';continue}
  const roll=noise(threshold);c.evaluated++;c.lastRoll=roll;c.lastOutcome=roll<autoRule.chance?'triggered':'miss';if(roll<autoRule.chance)chosen=threshold;
 }
 return chosen;
}
function infect(state,n,now,immediate=false){
 const event=state.active;if(!event||n.epidemic)return false;const k=kinds[event.kind];
 n.epidemic={event:event.id,kind:event.kind,stage:immediate?'ill':'exposed',until:now+(immediate?k.illness:k.incubation),infectedAt:now,damage:0,damageLimit:k.maxLoss*(1+(event.strength-1)*.5)};
 // Water-stress sickness has its own marker; outbreaks must not add its damage.
 event.cases++;return true;
}
function seedCity(state,city,residents,now,noise){
 const e=state.active,m=market(state,city.id);if(!e||e.phase!=='outbreak'||e.seededCities.includes(city.id)||!residents.length)return false;
 let first=null,score=Infinity;
 for(const n of residents){const v=noise(n.id,now);if(!n.epidemic&&n.health>0&&v<score){first=n;score=v}}
 if(!first)return false;e.seededCities.push(city.id);infect(state,first,now,true);m.cases++;m.ill++;m.pressure=Math.max(m.pressure,.08);return true;
}
function ill(n,now){return n?.epidemic?.stage==='ill'&&n.epidemic.until>now}
function recover(state,n,now){
 if(!n.epidemic||n.epidemic.stage==='recovered')return false;
 if(n.sickUntil===n.epidemic.until)delete n.sickUntil;
 n.epidemic.stage='recovered';n.epidemic.until=Math.max(now+immunity,(state.active?.until||now)+immunity);market(state,n.city||'capital').recovered++;return true;
}
function migrate(state,residents,now){
 if(state.version!==1)return {state,migrated:false,patients:0};
 state.version=2;state.populationChecks=checks(residents.length);state.cooldownUntil=Math.max(state.cooldownUntil,now+cooldown);let patients=0;
 if(state.active){state.active.source='legacy';state.active.until=Math.min(state.active.until,now);state.active.phase='recovery'}
 for(const n of residents){const e=n.epidemic;if(!e)continue;e.damage=0;e.damageLimit=kinds[e.kind].maxLoss;
  if(e.stage!=='recovered'){
   recover(state,n,now);
   // One-time repair only for surviving patients of the old excessive model.
   // Removed residents, wallets, inventory, age and map cells are not recreated.
   if(!n.departed){n.health=Math.max(n.health,70);patients++}
  }else e.until=Math.max(e.until,now+immunity);
 }
 for(const m of Object.values(state.markets)){m.ill=0;m.exposed=0;m.absent=0;m.lastTick=-1}
 return {state,migrated:true,patients};
}
function effectiveResponse(city,now){const p=ensureCity(city);return p.response==='care'&&p.fundedUntil<=now?'routine':p.response}
function tickCity(state,city,residents,now,noise){
 const m=market(state,city.id);if(m.lastTick===now)return m;m.lastTick=now;ensureCity(city);
 const event=state.active,response=responses[effectiveResponse(city,now)];
 if(event&&now>=event.until)event.phase='recovery';seedCity(state,city,residents,now,noise);
 for(const n of residents){const e=n.epidemic;if(!e)continue;
  if(e.until<=now){
   if(e.stage==='exposed'){e.stage='ill';e.until=now+Math.round(kinds[e.kind].illness*(effectiveResponse(city,now)==='care'?.75:1))}
   else if(e.stage==='ill')recover(state,n,now);else delete n.epidemic;
  }
  if(ill(n,now)){
   const loss=Math.max(0,Math.min(e.damageLimit/kinds[e.kind].illness*response.loss,e.damageLimit-e.damage,n.health-40));
   n.health-=loss;e.damage+=loss;
  }
 }
 if(!event){m.ill=0;m.exposed=0;m.absent=0;m.population=residents.length;m.pressure*=.975;if(m.pressure<.005)m.pressure=0;return m}
 const buckets=new Map(),homes=new Map();let sick=0,exposed=0,absent=0;
 for(const n of residents){const key=Math.floor(n.x/4)+','+Math.floor(n.y/4),b=buckets.get(key)||{count:0,ill:0};b.count++;if(ill(n,now)){b.ill++;sick++;if(n.age>=18&&n.age<65)absent++}if(n.epidemic?.stage==='exposed')exposed++;buckets.set(key,b);if(n.home){const key=n.home.x+','+n.home.y;homes.set(key,(homes.get(key)||0)+Number(ill(n,now)))}}
 if(event.phase==='outbreak')for(const n of residents){
  if(n.epidemic)continue;let contacts=0,total=0;const x=Math.floor(n.x/4),y=Math.floor(n.y/4);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const b=buckets.get((x+dx)+','+(y+dy));if(b){contacts+=b.ill;total+=b.count}}
  const household=n.home?(homes.get(n.home.x+','+n.home.y)||0):0,risk=clamp(kinds[event.kind].spread*event.strength*response.spread*(contacts/Math.max(1,total)+(household?1:0)),0,.08);
  if(risk>0&&noise(n.id,now)<risk&&infect(state,n,now)){m.cases++;exposed++}
 }
 m.ill=sick;m.exposed=exposed;m.absent=absent;m.population=residents.length;m.workMissed+=absent;
 const shortage=event.phase==='outbreak'?clamp(1-(city.food||0)/Math.max(1,residents.length*4),0,1):0,target=event.phase==='outbreak'?clamp((sick/Math.max(1,residents.length)*1.6+exposed/Math.max(1,residents.length)*.25+shortage*.3)*event.strength,0,1):0;
 m.pressure+=(target-m.pressure)*(target>m.pressure?.12:.025);if(m.pressure<.005&&target===0)m.pressure=0;return m;
}
function finish(state,now){
 const e=state.active;if(!e||e.phase!=='recovery'||now<e.until+144||Object.values(state.markets).some(m=>m.ill||m.exposed||m.pressure>0))return false;
 state.history.unshift({id:e.id,kind:e.kind,strength:e.strength,start:e.start,ended:now,cases:e.cases,source:e.source});state.history.length=Math.min(20,state.history.length);state.cooldownUntil=now+cooldown;state.active=null;return true;
}
function stop(state,now){if(!state.active)return false;state.active.until=Math.min(state.active.until,now);state.active.phase='recovery';return true}
function factor(state,id,key){const m=state.markets[id];if(!m||!m.pressure||['care','lesson','study','rest'].includes(key))return 1;return 1+m.pressure*(['food','bread','feed'].includes(key)?1.2:.65)}
function foodPrice(state,id,base){market(state,id).basePrice=base;return clamp(Math.ceil(base*factor(state,id,'food')),1,30)}
function validState(data){
 const s=data.worldEvents,integer=n=>Number.isSafeInteger(n)&&n>=0,finite=n=>Number.isFinite(n)&&n>=0;
 if(s!=null){
  if(!s||![1,2].includes(s.version)||typeof s.auto!=='boolean'||!integer(s.nextId)||s.nextId<1||!integer(s.cooldownUntil)||!s.markets||Array.isArray(s.markets)||!Array.isArray(s.history)||s.history.length>20)return false;
  if(s.version===2){const c=s.populationChecks;if(!c||!integer(c.next)||c.next<50||(c.next-50)%50||!integer(c.evaluated)||!integer(c.skipped)||!integer(c.lastThreshold)||!['idle','miss','triggered','cooldown','active','disabled'].includes(c.lastOutcome)||(c.lastRoll!==null&&(!finite(c.lastRoll)||c.lastRoll>1)))return false}
  const e=s.active;if(e!=null&&(!e||typeof e.id!=='string'||!kinds[e.kind]||!Number.isInteger(e.strength)||e.strength<1||e.strength>3||!integer(e.start)||!integer(e.until)||e.until<e.start||!['outbreak','recovery'].includes(e.phase)||!integer(e.cases)||!Array.isArray(e.seededCities)||new Set(e.seededCities).size!==e.seededCities.length||e.seededCities.some(id=>!data.cities?.[id])||(s.version===2&&!['manual','automatic','legacy'].includes(e.source))))return false;
  for(const [id,m]of Object.entries(s.markets)){if(!data.cities?.[id]||!m||!finite(m.pressure)||m.pressure>1||!['cases','recovered','ill','exposed','absent','population','workMissed','basePrice'].every(k=>finite(m[k]))||!Number.isSafeInteger(m.lastTick)||m.lastTick< -1)return false}
  for(const h of s.history)if(!h||typeof h.id!=='string'||!kinds[h.kind]||!integer(h.start)||!integer(h.ended)||h.ended<h.start||!integer(h.cases)||!Number.isInteger(h.strength)||h.strength<1||h.strength>3)return false;
 }
 for(const city of Object.values(data.cities||{})){if(city.lastHousingFrontier!=null&&!integer(city.lastHousingFrontier))return false;const g=city.growth;if(g!=null&&(!g||g.version!==1||!integer(g.lastTick)||!integer(g.roadsBuilt)||!['housing','production','industry','services','balanced'].includes(g.priority)||typeof g.reason!=='string'||g.reason.length>300||!['housing','production','industry','services'].every(k=>finite(g[k])&&g[k]<=100)))return false;const h=city.publicHealth;if(h!=null&&(!h||!responses[h.response]||!integer(h.fundedUntil)||!finite(h.spent)))return false}
 for(const n of data.npcs||[]){const e=n.epidemic;if(e!=null&&(!s||!e||typeof e.event!=='string'||!kinds[e.kind]||!['exposed','ill','recovered'].includes(e.stage)||!integer(e.until)||!integer(e.infectedAt)||(e.stage!=='recovered'&&(!s.active||e.event!==s.active.id||e.kind!==s.active.kind))||(s.version===2&&(!finite(e.damage)||!finite(e.damageLimit)||e.damageLimit>32||e.damage>e.damageLimit+1e-6))))return false}
 return true;
}
root.GenesisWorldEvents={kinds,responses,autoRule,immunity,cooldown,create,ensureCity,market,start,checkAuto,infect,seedCity,ill,recover,migrate,effectiveResponse,tickCity,finish,stop,factor,foodPrice,validState};
})(typeof window==='undefined'?globalThis:window);

// A bounded, save-owned record of facts. It never runs simulation rules or RNG.
(function(root){
'use strict';
const limit=1000,kinds={world:'世界啟始','city-founded':'新城建立','city-known':'舊城紀錄',outbreak:'疫情爆發',recovery:'疫情復原','event-ended':'疫情結束',research:'科技突破',bridge:'跨水拓殖',center:'公共中心'};
const integer=n=>Number.isSafeInteger(n)&&n>=0,text=(s,max)=>typeof s==='string'&&s.length<=max;
function create(minute){return {version:1,startedAt:minute,nextId:1,omitted:0,entries:[]}}
function append(state,row){
 if(!state||!Object.hasOwn(kinds,row.kind)||!text(row.key,160)||!row.key||(row.minute!==null&&!integer(row.minute))||(row.cityId!=null&&(!text(row.cityId,96)||!row.cityId))||((row.x??null)===null)!==((row.y??null)===null)||(row.x!=null&&(!integer(row.x)||!integer(row.y)))||state.nextId>=Number.MAX_SAFE_INTEGER||state.entries.some(e=>e.key===row.key))return false;
 const entry={id:state.nextId++,key:row.key,minute:row.minute,kind:row.kind,cityId:row.cityId??null,cityName:String(row.cityName||'全世界').slice(0,96),summary:String(row.summary).slice(0,360),x:row.x??null,y:row.y??null};
 state.entries.unshift(entry);if(state.entries.length>limit){state.omitted+=state.entries.length-limit;state.entries.length=limit}return true;
}
function validState(data){
 const s=data.chronicle;if(s==null)return true;
 if(!s||s.version!==1||!integer(s.startedAt)||!integer(s.nextId)||s.nextId<1||!integer(s.omitted)||!Array.isArray(s.entries)||s.entries.length>limit)return false;
 const ids=new Set(),keys=new Set();
 for(const e of s.entries){
  if(!e||!integer(e.id)||e.id<1||e.id>=s.nextId||ids.has(e.id)||!text(e.key,160)||!e.key||keys.has(e.key)||!Object.hasOwn(kinds,e.kind)||(e.minute!==null&&!integer(e.minute))||(e.cityId!==null&&(!text(e.cityId,96)||!e.cityId))||!text(e.cityName,96)||!text(e.summary,360)||(e.x!==null&&!integer(e.x))||(e.y!==null&&!integer(e.y))||(e.x===null)!==(e.y===null))return false;
  ids.add(e.id);keys.add(e.key);
 }
 return true;
}
root.GenesisChronicle={limit,kinds,create,append,validState};
})(typeof window==='undefined'?globalThis:window);
