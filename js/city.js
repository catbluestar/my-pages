(function(root){
'use strict';
const zones={auto:{name:'自動規劃',color:'#a8b49b'},residential:{name:'住宅',color:'#6fa876'},agriculture:{name:'農業',color:'#d7ba61'},commercial:{name:'商業',color:'#7d9ed4'},industry:{name:'工坊',color:'#ba8f68'},public:{name:'公共設施',color:'#b18bca'},green:{name:'保留綠地',color:'#42855d'}};
const zoneFor=type=>type==='house'?'residential':['farm','pasture'].includes(type)?'agriculture':type==='warehouse'||type==='smith'||type==='tailor'?'industry':['hall','library','school','clinic'].includes(type)?'public':'commercial';
function preferred(x,y){if(y<10)return 'agriculture';if(y>14)return 'residential';return x>30?'industry':'commercial'}
function accepts(tile,type){return !tile.zone||tile.zone==='auto'||tile.zone===zoneFor(type)}
const publicCareCap=120;
function creditCare(sh,amount){
 if(sh.type!=='clinic'||!Number.isFinite(amount)||amount<=0)return 0;
 const before=sh.publicCareCredit||0;sh.publicCareFunded=(sh.publicCareFunded||0)+amount;sh.publicCareCredit=Math.min(publicCareCap,before+amount);sh.publicCareSpent??=0;sh.publicCareVisits??=0;return sh.publicCareCredit-before;
}
function daily(shops,treasury,policy,priority='balanced',schoolPlan=null){
 let tax=0,spent=0;const rows=Object.values(shops),rate={low:.05,normal:.12,high:.22}[policy.tax]??.12,budget={low:0,normal:5,high:12}[policy.services]??5;
 const granted=new Map();let schoolGrants=0;
 const tradeAndTax=sh=>{const sales=sh.sales||0,delta=Math.max(0,sales-(sh.previousSales||0));sh.previousSales=sales;const stock=Object.values(sh.stock).reduce((a,b)=>a+b,0);sh.priceFactor=Math.max(.8,Math.min(1.2,(sh.priceFactor||1)+(delta>8?.03:stock>8?-.03:0)));const levy=Math.floor(Math.max(0,sh.cash-40)*rate);sh.cash-=levy;treasury+=levy;tax+=levy;if(root.GenesisCommerce)root.GenesisCommerce.record(sh,'tax',levy)};
 const fund=(sh,limit)=>{const grant=Math.min(Math.max(0,limit),treasury);treasury-=grant;sh.cash+=grant;spent+=grant;granted.set(sh,(granted.get(sh)||0)+grant);if(sh.type==='school')schoolGrants+=grant;if(root.GenesisCommerce)root.GenesisCommerce.record(sh,'grants',grant);creditCare(sh,grant)};
 const support=sh=>{if(!['school','clinic','library'].includes(sh.type))return;fund(sh,budget-(granted.get(sh)||0));const upkeep=Math.min(2,sh.cash);sh.cash-=upkeep;treasury+=upkeep;if(root.GenesisCommerce)root.GenesisCommerce.record(sh,'maintenance',upkeep)};
 if(priority==='health'||schoolPlan){
  // Automatic education uses actual receipts, preserving a school's 2G
  // upkeep plus 1G operating balance before discretionary service grants.
  // This transfers existing money; loading a save never supplies lessons.
  for(const sh of rows)tradeAndTax(sh);
  if(budget>0&&schoolPlan)for(const {id,pupils}of schoolPlan.schools){const sh=shops[id];if(!sh||sh.type!=='school'||!(pupils>0))continue;const need=Math.max(0,3-sh.cash);if(need>0&&need<=budget&&treasury>=need)fund(sh,need)}
  const ordered=priority==='health'?[...rows.filter(sh=>sh.type==='clinic'),...rows.filter(sh=>sh.type!=='clinic')]:rows;
  for(const sh of ordered)support(sh);
 }else for(const sh of rows){tradeAndTax(sh);support(sh)}
 const result={treasury,tax,spent};if(schoolPlan){result.schoolGrants=schoolGrants;result.schoolsSupported=rows.filter(sh=>sh.type==='school'&&(granted.get(sh)||0)>0).length}return result;
}
root.GenesisCity={zones,zoneFor,preferred,accepts,daily,creditCare,publicCareCap};
})(typeof window==='undefined'?globalThis:window);

// A tree is finite timber. A new planting takes ten resident-age years
// (3 game days per year), independent of season or rendering speed.
(function(root){
'use strict';
const year=3*144,maturity=10*year,timber=24;
function create(){return {version:1,nextId:1,plots:{},harvested:0,felled:0,planted:0,matured:0}}
function harvest(tile,limit){
 if(tile?.type!=='tree'||!Number.isFinite(limit)||limit<1)return {quantity:0,felled:false};
 const quantity=Math.min(Math.floor(tile.stock??timber),Math.floor(limit));
 if(quantity<=0)return {quantity:0,felled:false};
 tile.stock=(tile.stock??timber)-quantity;
 const felled=tile.stock<1;if(felled){tile.type='grass';tile.stock=0}
 return {quantity,felled};
}
function progress(plot,now){return plot?.plantedAt==null?0:Math.max(0,Math.min(1,(now-plot.plantedAt)/maturity))}
function validState(data){
 const f=data.forestry;if(f==null)return true;
 const integer=n=>Number.isSafeInteger(n)&&n>=0,point=p=>integer(p.x)&&integer(p.y)&&p.x<data.W&&p.y<data.H;
 if(!f||f.version!==1||!integer(f.nextId)||f.nextId<1||!f.plots||typeof f.plots!=='object'||Array.isArray(f.plots)||['harvested','felled','planted','matured'].some(k=>!integer(f[k])))return false;
 const seen=new Set();for(const [id,p]of Object.entries(f.plots)){
  if(!/^tree-[1-9]\d*$/.test(id)||Number(id.slice(5))>=f.nextId||!p||p.id!==id||!point(p)||typeof p.city!=='string'||!data.cities?.[p.city]||!integer(p.felledAt)||p.plantedAt!=null&&(!integer(p.plantedAt)||p.plantedAt<p.felledAt)||!integer(p.retryAt??0))return false;
  const key=p.x+','+p.y;if(seen.has(key))return false;seen.add(key);
 }
 return (data.npcs||[]).every(n=>n.replantPlot==null||typeof n.replantPlot==='string'&&/^tree-[1-9]\d*$/.test(n.replantPlot));
}
root.GenesisForestry={year,maturity,timber,create,harvest,progress,validState};
})(typeof window==='undefined'?globalThis:window);

// Agriculture is an independent data module in an already-loaded source file,
// preserving the existing static entry and its synchronous script order.
(function(root){
  'use strict';
  const crops={
    wheat:{name:'小麥',rate:1,yield:1,seasons:[1,1,1,.85]},
    rice:{name:'稻米',rate:.85,yield:1.5,seasons:[.9,1.2,1,.4],water:true},
    corn:{name:'玉米',rate:1.05,yield:1.15,seasons:[1,1.25,1,.5]},
    potato:{name:'馬鈴薯',rate:1.2,yield:1.1,seasons:[1.1,.9,1.1,.9]},
    carrot:{name:'胡蘿蔔',rate:1.1,yield:1,seasons:[1.15,.9,1.15,.8]},
    tomato:{name:'番茄',rate:.95,yield:1.35,seasons:[.9,1.3,1,.4]},
    cabbage:{name:'高麗菜',rate:1,yield:1.2,seasons:[1.1,.85,1.15,.9]},
    pumpkin:{name:'南瓜',rate:.7,yield:1.9,seasons:[.95,1.1,1.3,.4]},
    soybean:{name:'大豆',rate:1,yield:1.15,seasons:[1.05,1.2,1,.55]},
    fodder:{name:'牧草',rate:1.35,yield:0,feed:3,seasons:[1.2,1,1,.65]}
  };
  const livestock={
    chicken:{name:'雞',building:'雞舍',price:8,capacity:8,feed:.35,mature:144,gestation:216,product:'eggs',period:72,quantity:1,meat:2},
    duck:{name:'鴨',building:'鴨舍',price:10,capacity:8,feed:.45,mature:180,gestation:260,product:'eggs',period:96,quantity:1,meat:3},
    sheep:{name:'羊',building:'羊欄',price:18,capacity:5,feed:1,mature:288,gestation:576,product:'wool',period:288,quantity:2,meat:5},
    cow:{name:'牛',building:'牛欄',price:28,capacity:4,feed:1.8,mature:432,gestation:720,product:'milk',period:144,quantity:2,meat:8},
    pig:{name:'豬',building:'豬圈',price:20,capacity:5,feed:1.3,mature:216,gestation:432,product:null,period:0,quantity:0,meat:7}
  };
  const productNames={eggs:'蛋',milk:'牛奶',wool:'羊毛',meat:'肉品'};
  const isCrop=id=>typeof id==='string'&&Object.hasOwn(crops,id);
  const isSpecies=id=>typeof id==='string'&&Object.hasOwn(livestock,id);
  const emptyProducts=()=>({eggs:0,milk:0,wool:0,meat:0});
  const limit=n=>Math.max(0,Math.min(100,n));
  function crop(tile){const id=typeof tile==='string'?tile:tile?.cropId;return isCrop(id)?crops[id]:crops.wheat}
  function ensureCity(city){
    const a=city.agriculture??={feed:0,nextPenId:1,production:emptyProducts(),harvests:{},lastPastureDay:-1};
    a.feed??=0;a.nextPenId??=1;a.production??=emptyProducts();a.harvests??={};a.lastPastureDay??=-1;
    return a;
  }
  function growth(tile,season,water){
    const d=crop(tile);return d.rate*d.seasons[season%4]*(d.water?(water>=70?1.1:.65):1);
  }
  function harvest(tile,base){
    if(tile.growth<100)return null;
    const id=isCrop(tile.cropId)?tile.cropId:'wheat',d=crops[id];tile.growth=0;
    return {id,food:d.yield?Math.max(1,Math.floor(base*d.yield)):0,feed:d.feed?Math.max(1,Math.floor(base*d.feed)):0};
  }
  function choose(counts,salt,feedNeeded,season){
    if(feedNeeded&&(counts.fodder||0)<Math.max(1,Math.ceil(Object.values(counts).reduce((a,b)=>a+b,0)/8)))return 'fodder';
    let chosen='wheat',best=Infinity;
    for(const [i,[id,d]] of Object.entries(crops).entries()){
      const score=(counts[id]||0)/(id==='fodder'&&!feedNeeded?.5:Math.max(.5,d.seasons[season%4]))+(((Math.imul(salt|0,31)+i*17)>>>0)%23)*.001;
      if(score<best){best=score;chosen=id}
    }
    return chosen;
  }
  function animal(id,sex,age){return {id,sex,age,hunger:10,health:100,cycle:0}}
  function createPen(species,id){
    if(!isSpecies(species))return null;const d=livestock[species];
    return {id,species,feed:0,nextAnimalId:3,breedProgress:0,products:emptyProducts(),deaths:0,
      animals:[animal(1,'female',d.mature),animal(2,'male',d.mature)]};
  }
  function dailyFeed(pen){return pen.animals.length*livestock[pen.species].feed}
  function tickPen(pen,water){
    const d=livestock[pen.species],demand=dailyFeed(pen)/144;
    const used=Math.min(pen.feed,demand),ration=demand?used/demand:0;
    pen.feed=Math.max(0,Math.round((pen.feed-used)*1e9)/1e9);
    const result={feedUsed:used,births:0,deaths:0,produced:emptyProducts()};
    for(const n of pen.animals){
      n.age++;n.hunger=limit(n.hunger+(1-ration)*.5-ration*.4);
      n.health=limit(n.health+(n.hunger>80?-.12:.025)-(water<25?.04:0));
      if(d.product&&(d.product==='wool'||n.sex==='female')&&n.age>=d.mature&&ration>=.8&&n.hunger<55&&n.health>=40&&water>=30){
        n.cycle=Math.min(d.period,n.cycle+1);
        if(n.cycle>=d.period&&pen.products[d.product]+d.quantity<=d.capacity*d.quantity*4){
          n.cycle=0;pen.products[d.product]+=d.quantity;result.produced[d.product]+=d.quantity;
        }
      }
    }
    const alive=pen.animals.filter(n=>n.health>0);result.deaths=pen.animals.length-alive.length;
    if(result.deaths){pen.animals=alive;pen.deaths+=result.deaths}
    const mature=pen.animals.filter(n=>n.age>=d.mature&&n.health>=70&&n.hunger<30);
    if(ration>.9&&water>=35&&pen.animals.length<d.capacity&&mature.some(n=>n.sex==='female')&&mature.some(n=>n.sex==='male')){
      pen.breedProgress=Math.min(d.gestation,pen.breedProgress+1);
      if(pen.breedProgress>=d.gestation&&pen.feed>=d.feed*2){
        pen.feed-=d.feed*2;result.feedUsed+=d.feed*2;const id=pen.nextAnimalId++;pen.animals.push(animal(id,id%2?'female':'male',0));pen.breedProgress=0;result.births++;
      }
    }
    return result;
  }
  function cull(pen){
    const d=livestock[pen.species];if(pen.animals.length<=2||pen.products.meat+d.meat>d.capacity*d.meat)return false;
    const index=pen.animals.findIndex(n=>n.age>=d.mature&&['female','male'].every(sex=>pen.animals.some(o=>o!==n&&o.sex===sex&&o.age>=d.mature&&o.health>40)));
    if(index<0)return false;pen.animals.splice(index,1);pen.products.meat+=d.meat;return true;
  }
  function collect(pen,limits={food:Infinity,fiber:Infinity}){
    const products=emptyProducts(),result={products,food:0,fiber:0};
    for(const [key,resource,ratio]of [['eggs','food',1],['milk','food',2],['meat','food',3],['wool','fiber',2]]){const quantity=Math.min(pen.products[key],Math.max(0,Math.floor((limits[resource]-result[resource])/ratio)));products[key]=quantity;pen.products[key]-=quantity;result[resource]+=quantity*ratio}
    return result;
  }
  function validState(data){
    const finite=n=>Number.isFinite(n)&&n>=0,integer=n=>Number.isSafeInteger(n)&&n>=0;
    const products=p=>p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(productNames).every(k=>integer(p[k]));
    for(const city of Object.values(data.cities||{})){
      if(!city||typeof city!=='object'||Array.isArray(city))return false;
      if(city.agriculture==null)continue;
      const a=city.agriculture;
      if(!a||typeof a!=='object'||Array.isArray(a)||!finite(a.feed)||!integer(a.nextPenId)||a.nextPenId<1||!products(a.production)||!a.harvests||Array.isArray(a.harvests)||Object.entries(a.harvests).some(([id,n])=>!isCrop(id)||!finite(n))||!Number.isSafeInteger(a.lastPastureDay)||a.lastPastureDay< -1)return false;
    }
    if(data.player?.feed!=null&&!finite(data.player.feed)||data.player?.cropChoice!=null&&!isCrop(data.player.cropChoice)||data.player?.livestockChoice!=null&&!isSpecies(data.player.livestockChoice))return false;
    for(const [i,tile]of (data.world||[]).entries()){if(!tile||typeof tile!=='object'||Array.isArray(tile))return false;
      if(tile.pastureAccess!=null&&typeof tile.pastureAccess!=='boolean')return false;
      if(tile.cropId!=null&&!isCrop(tile.cropId)||tile.cropLocked!=null&&typeof tile.cropLocked!=='boolean')return false;
      if(tile.type!=='pasture')continue;
      const p=tile.ranch,d=isSpecies(p?.species)?livestock[p.species]:null;
      if(!d||![2,4].includes(tile.footprint)||typeof p.id!=='string'||!p.id||!finite(p.feed)||!finite(p.breedProgress)||p.breedProgress>d.gestation||!integer(p.nextAnimalId)||!integer(p.deaths)||!products(p.products)||!Array.isArray(p.animals)||p.animals.length>d.capacity)return false;
      if(new Set(p.animals.map(n=>n?.id)).size!==p.animals.length||p.animals.some(n=>!n||!integer(n.id)||n.id<1||n.id>=p.nextAnimalId||!['female','male'].includes(n.sex)||!integer(n.age)||!finite(n.hunger)||n.hunger>100||!finite(n.health)||n.health>100||!integer(n.cycle)||n.cycle>d.period))return false;
      const x=i%data.W,y=Math.floor(i/data.W);
      const size=tile.footprint;if(x+size>data.W||y<size-1)return false;
      for(let dy=1-size;dy<=0;dy++)for(let dx=0;dx<size;dx++){if(dx===0&&dy===0)continue;const t=data.world[(y+dy)*data.W+x+dx];if(t?.type!=='building-part'||t.anchorX!==x||t.anchorY!==y)return false}
    }
    return true;
  }
  root.GenesisAgriculture={crops,livestock,productNames,emptyProducts,crop,ensureCity,growth,harvest,choose,createPen,dailyFeed,tickPen,cull,collect,validState};
})(typeof window==='undefined'?globalThis:window);

(function(root){
 'use strict';
 const privateTypes=['bakery','smith','tailor','inn'];
 const income=['sales','grants','refunds'],expenses=['purchases','wages','tax','maintenance'];
 const empty=()=>Object.fromEntries([...income,...expenses,'foreignRevenue'].map(k=>[k,0]));
 function ensure(shop,tick=0){const defaults={status:'open',openedAt:tick,lastReviewDay:-1,badDays:0,lastSales:shop.sales||0,period:empty(),history:[],closedAt:null,closedPopulation:0,lastReopenedDay:-1},c=shop.commerce??={};for(const [key,value]of Object.entries(defaults))c[key]??=value;for(const key of Object.keys(empty()))c.period[key]??=0;return c}
 function record(shop,key,amount,tick=0){if(![...income,...expenses,'foreignRevenue'].includes(key)||!Number.isFinite(amount)||amount<0)return;ensure(shop,tick).period[key]+=amount}
 function review(shop,tick,population){
  const c=ensure(shop,tick),day=Math.floor(tick/144);if(c.lastReviewDay===day||c.status==='closed')return null;
  c.lastReviewDay=day;const revenue=income.reduce((n,k)=>n+c.period[k],0),spent=expenses.reduce((n,k)=>n+c.period[k],0),flow=revenue-spent,sales=(shop.sales||0)-c.lastSales;c.lastSales=shop.sales||0;
  c.history.push({day,income:revenue,expenses:spent,cashFlow:flow,sales,foreignRevenue:c.period.foreignRevenue,cash:shop.cash});c.history=c.history.slice(-14);c.period=empty();
  if(!privateTypes.includes(shop.type)){c.status='open';c.badDays=0;return {closed:false,flow}}
  c.badDays=sales===0||flow<0?c.badDays+1:Math.max(0,c.badDays-1);
  if(tick-c.openedAt>=3*144&&c.badDays>=5&&shop.cash<8){c.status='closed';c.closedAt=tick;c.closedPopulation=population;return {closed:true,flow}}
  c.status=shop.cash<20||c.badDays>=3?'at_risk':'open';return {closed:false,flow};
 }
 function reopen(shop,tick){const c=ensure(shop,tick),day=Math.floor(tick/144);if(c.status!=='closed'||c.lastReopenedDay===day)return false;c.status='open';c.openedAt=tick;c.badDays=0;c.lastReopenedDay=day;c.lastReviewDay=day;return true}
 function validState(data){
  for(const sh of Object.values(data.shops||{})){
   const careKeys=['publicCareCredit','publicCareFunded','publicCareSpent','publicCareVisits'];
   if(careKeys.some(k=>sh?.[k]!=null)&&(!sh||sh.type!=='clinic'||careKeys.some(k=>!Number.isFinite(sh[k])||sh[k]<0)||sh.publicCareCredit>GenesisCity.publicCareCap||!Number.isSafeInteger(sh.publicCareVisits)||sh.publicCareCredit+sh.publicCareSpent>sh.publicCareFunded+1e-6))return false;
   const c=sh?.commerce;if(c==null)continue;
   if(!['open','at_risk','closed'].includes(c.status)||!Number.isSafeInteger(c.openedAt)||c.openedAt<0||!Number.isSafeInteger(c.lastReviewDay)||!Number.isSafeInteger(c.badDays)||c.badDays<0||!Number.isFinite(c.lastSales)||c.lastSales<0||!c.period||[...income,...expenses,'foreignRevenue'].some(k=>!Number.isFinite(c.period[k])||c.period[k]<0)||!Array.isArray(c.history)||c.history.length>14||c.history.some(d=>!d||!['day','income','expenses','sales','foreignRevenue','cash'].every(k=>Number.isFinite(d[k])&&d[k]>=0)||!Number.isFinite(d.cashFlow))||c.closedAt!=null&&(!Number.isSafeInteger(c.closedAt)||c.closedAt<0)||!Number.isFinite(c.closedPopulation)||c.closedPopulation<0||!Number.isSafeInteger(c.lastReopenedDay))return false;
  }
  for(const city of Object.values(data.cities||{}))if(city.finance&&(!Number.isFinite(city.finance.externalGold)||city.finance.externalGold<0||!Number.isFinite(city.finance.exportRevenue)||city.finance.exportRevenue<0||!Number.isFinite(city.finance.constructionWages)||city.finance.constructionWages<0))return false;
  return true;
 }
 function worldCash(data){return Object.values(data.cities||{}).reduce((sum,c)=>sum+(c.treasury||0)+(c.finance?.externalGold||0)+(c.logistics?.shipments||[]).reduce((n,s)=>n+(s.escrow||0),0),0)+(data.npcs||[]).reduce((sum,n)=>sum+(n.money||0),0)+Object.values(data.shops||{}).reduce((sum,s)=>sum+(s.cash||0),0)+(data.player?.gold||0)+(data.player?.contract?.reward||0)}
 root.GenesisCommerce={privateTypes,ensure,record,review,reopen,validState,worldCash};
})(typeof window==='undefined'?globalThis:window);

(function(root){
 'use strict';
 function ensure(city,legacy=false){return city.governance??={mode:legacy?'manual':'auto',priority:'balanced',lastDecisionDay:-1,reasons:[],history:[],metrics:null}}
 function measure(city,residents,shops,capacity){
  const pop=residents.length,adults=residents.filter(n=>n.age>=18&&n.age<65),stores=shops.filter(s=>s.commerce?.status!=='closed'),availableFood=city.food+(city.logistics?.warehouses||[]).reduce((n,w)=>n+w.stock.food,0);
  return {population:pop,foodDays:pop?availableFood/(pop*2):0,health:pop?residents.reduce((n,p)=>n+p.health,0)/pop:100,careNeed:residents.filter(n=>n.health<65).length,hungry:residents.filter(n=>n.hunger>65).length,students:residents.filter(n=>n.age>=6&&n.age<18).length,unfundedSchools:stores.filter(s=>s.type==='school'&&s.owner!=null&&s.cash<3).length,capacity,homeless:residents.filter(n=>!n.home).length,working:adults.filter(n=>n.job&&n.job!=='待業').length,adults:adults.length,openShops:stores.length,riskShops:shops.filter(s=>s.commerce?.status==='at_risk').length,clinics:stores.filter(s=>s.type==='clinic'&&s.owner!=null).length,schools:stores.filter(s=>s.type==='school'&&s.owner!=null).length,treasury:city.treasury};
 }
 function decide(metrics){
  const m=metrics,reasons=[];let tax='normal',services='normal',priority='balanced';
  if(m.treasury<Math.max(40,m.population*2)){tax='high';services='low';priority='finance';reasons.push('公庫儲備偏低，先維持必要支出')}
  else if(m.riskShops>Math.max(1,m.openShops/3)){tax='low';reasons.push('部分商鋪收支吃緊，降低稅負')}
  if(m.population&&m.foodDays<3){priority='food';reasons.push('糧食不足三天，優先農業與補給')}
  if(m.health<65||(m.careNeed||0)>=Math.max(1,Math.ceil(m.population*.1))){priority='health';services=m.treasury>=12?'high':'normal';reasons.push('仍有居民需要照護，依實有公庫先撥診所補助')}
  else if(m.population>=m.capacity||m.homeless>0){if(priority==='balanced')priority='housing';reasons.push('住房吃緊，優先安排住宅')}
  if(m.students>0&&m.unfundedSchools>0){if(services==='low')services='normal';reasons.push('學齡居民仍需課程，依實有收入保留學校基本營運經費')}
  if(!reasons.length)reasons.push('民生與公庫平穩，維持目前基本政策');
  return {tax,services,priority,reasons};
 }
 function apply(city,metrics,day){
  const g=ensure(city);g.metrics=metrics;if(g.mode!=='auto'||g.lastDecisionDay===day)return false;g.lastDecisionDay=day;const decision=decide(metrics);city.policy.tax=decision.tax;city.policy.services=decision.services;g.priority=decision.priority;g.reasons=decision.reasons;g.history.push({day,tax:decision.tax,services:decision.services,priority:decision.priority,reasons:decision.reasons});g.history=g.history.slice(-14);return true;
 }
 function validState(data){for(const n of data.npcs||[])if((n.publicCareVisits!=null||n.lastPublicCare!=null)&&(!Number.isSafeInteger(n.publicCareVisits)||n.publicCareVisits<1||!Number.isSafeInteger(n.lastPublicCare)||n.lastPublicCare<0||n.lastPublicCare>data.time))return false;for(const city of Object.values(data.cities||{})){const g=city.governance;if(g==null)continue;if(!['manual','auto'].includes(g.mode)||!['balanced','food','health','housing','finance'].includes(g.priority)||!Number.isSafeInteger(g.lastDecisionDay)||g.lastDecisionDay< -1||!Array.isArray(g.reasons)||g.reasons.length>6||g.reasons.some(x=>typeof x!=='string'||x.length>300)||!Array.isArray(g.history)||g.history.length>14||g.history.some(h=>!h||!Number.isSafeInteger(h.day)||h.day<0||!['low','normal','high'].includes(h.tax)||!['low','normal','high'].includes(h.services)))return false;if(g.metrics&&Object.values(g.metrics).some(n=>!Number.isFinite(n)||n<0))return false}return true}
 // Account display reads the same existing public/private funds. It never
 // exchanges resources, pays wages, creates reserves, or serializes a new ledger.
 function accountBreakdown(data,id){
  const amount=v=>Number.isFinite(v)&&v>=0?v:0,result={cityTreasury:0,residentWallets:0,shopCash:0,tradeReserve:0,shipmentEscrow:0,contractEscrow:0,playerWallet:amount(data.player?.gold),worldTotal:amount(data.player?.gold)+amount(data.player?.contract?.reward)};
  for(const c of Object.values(data.cities||{})){
   const reserve=amount(c.finance?.externalGold),escrow=(c.logistics?.shipments||[]).reduce((sum,shipment)=>sum+amount(shipment.escrow),0);
   result.worldTotal+=amount(c.treasury)+reserve+escrow;
   if(c.id===id){result.cityTreasury=amount(c.treasury);result.tradeReserve=reserve;result.shipmentEscrow=escrow}
  }
  for(const n of data.npcs||[]){result.worldTotal+=amount(n.money);if((n.city||'capital')===id)result.residentWallets+=amount(n.money)}
  for(const s of Object.values(data.shops||{})){result.worldTotal+=amount(s.cash);if((s.city||'capital')===id)result.shopCash+=amount(s.cash)}
  if(data.player?.contract?.city===id)result.contractEscrow=amount(data.player.contract.reward);
  result.cityTotal=result.cityTreasury+result.residentWallets+result.shopCash+result.tradeReserve+result.shipmentEscrow+result.contractEscrow;
  return result;
 }
 // Once per city day, match real pupils to existing schools with a registered
 // working-age teacher. No paths, RNG, funding or persistent assignments here.
 function educationPlan(residents,shops){
  const byId=new Map(residents.map(n=>[n.id,n])),schools=Object.entries(shops).filter(([id,sh])=>{const n=byId.get(sh.owner);return sh.type==='school'&&sh.commerce?.status!=='closed'&&n&&n.shop===id&&n.age>=18&&n.age<65&&(n.city||'capital')===(sh.city||'capital')}).map(([id,sh],order)=>({id,sh,order,pupils:0}));
  for(const n of residents){if(n.age<6||n.age>=18)continue;const p=n.home||n;let best=null,distance=Infinity;for(const s of schools){const d=Math.abs(p.x-s.sh.x)+Math.abs(p.y-s.sh.y);if(d<distance){best=s;distance=d}}if(best)best.pupils++}
  return {schools:schools.filter(s=>s.pupils>0).sort((a,b)=>b.pupils-a.pupils||a.order-b.order).map(({id,pupils})=>({id,pupils}))};
 }
 root.GenesisCivic={ensure,measure,decide,apply,validState,accountBreakdown,educationPlan};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapter: extracted without changing function bodies or shared state.
const shopDefs={
bakery:{name:'麵包店',goods:[{key:'bread',name:'麵包',cost:4}],cost:20,pop:8,delay:30,job:'麵包師',color:'#af6546'},
smith:{name:'鐵匠鋪',goods:[{key:'hoe',name:'農用鋤頭',cost:18},{key:'axe',name:'採集斧',cost:22}],cost:40,pop:10,delay:90,job:'鐵匠',color:'#535c65'},
market:{name:'市集',goods:[{key:'food',name:'糧食',cost:3},{key:'wood',name:'木材',cost:3},{key:'fiber',name:'纖維',cost:4},{key:'feed',name:'飼料',cost:2}],cost:45,pop:15,delay:144,job:'商人',color:'#60805d'},
tailor:{name:'裁縫店',goods:[{key:'coat',name:'保暖外套',cost:16}],cost:50,pop:18,delay:288,job:'裁縫師',color:'#966a8a'},
inn:{name:'旅館',goods:[{key:'rest',name:'住宿休息',cost:12}],cost:65,pop:21,delay:432,job:'旅店主人',color:'#b18b4f'},
library:{name:'圖書館',goods:[{key:'study',name:'閱讀學習',cost:0}],cost:75,pop:24,delay:576,job:'管理員',color:'#697d9d'},school:{name:'學校',goods:[{key:'lesson',name:'課程學習',cost:0}],cost:55,pop:22,delay:432,job:'教師',color:'#977f52'},clinic:{name:'診所',goods:[{key:'care',name:'健康照護',cost:5}],cost:60,pop:28,delay:576,job:'醫師',color:'#638f85'}};

function homeList(){return targets('house')}

function homeCap(h){return [4,6,8][clamp((at(h.x,h.y).level||1)-1,0,2)]+(cities[cityAt(h.x,h.y)]?.research.unlocked.includes('housing')?2:0)}

function housingCapacity(){return homeList().reduce((n,h)=>n+homeCap(h),0)}

function buildingCells(x,y,size) {
  const cells=[];
  for(let b=y-size+1;b<=y;b++)for(let a=x;a<x+size;a++)cells.push({x:a,y:b});
  return cells;
}

function housingReservation(x,y,ignore) {
  for(let b=y;b<=y+1;b++)for(let a=x-1;a<=x;a++){
    if(!inside(a,b)||sameHome(ignore,{x:a,y:b}))continue;
    const tile=at(a,b);
    if(tile.type==='house'&&tile.plannedSize===2)return true;
  }
  return false;
}

function nextToHousing(x,y) {
  return housingReservation(x,y) || moves.some(([dx,dy])=> {
    const a=x+dx,b=y+dy;
    return inside(a,b) && (housingReservation(a,b)||['house','building-part'].includes(at(a,b).type));
  });
}

function housingStreet(x,y,occupied,allowWoodland=false) {
  const limit=allowWoodland?7:4;
  for(const [dx,dy] of [[0,1],[-1,0]]){
    const extension=[];
    for(let i=1;i<=limit;i++){
      const a=x+dx*i,b=y+dy*i;
      if(!inside(a,b))break;
      const tile=at(a,b);
      if(isRoad(tile.type)&&reachableTiles()[b*W+a])return extension;
      if(i===limit||cityAt(a,b)!==activeCity||tile.type!=='grass'&&!(allowWoodland&&tile.type==='tree')||tile.streetLamp||
         (tile.zone&&tile.zone!=='auto')||occupied.has(b*W+a)||housingReservation(a,b))break;
      extension.push({x:a,y:b});
    }
  }
  return terrainVersion>=5?organicStreet(x,y,2,'house',occupied,allowWoodland):null;
}

function residentialLot(x,y,size,city,occupied,clearTrees=false) {
  return canPlaceBuilding(x,y,size,'house',city,occupied,null,clearTrees)&&
    buildingCells(x,y,size).every(p=>!nextToHousing(p.x,p.y));
}

function canPlaceBuilding(x,y,size,type,city,occupied,clearedFarm,clearTrees=false,expandingPasture=false) {
  return buildingCells(x,y,size).every(({x:a,y:b}) => {
    if (!inside(a,b)||(city!=null&&cityAt(a,b)!==city)) return false;
    const t=at(a,b);
    if (a===x&&b===y&&type==='house'&&t.type==='house') return true;
    if (a===x&&b===y&&type==='pasture'&&t.type==='pasture'&&expandingPasture) return true;
    if (t.type==='building-part'&&t.anchorX===x&&t.anchorY===y) return true;
    return !t.urbanRole&&!housingReservation(a,b,{x,y})&&!pastureReservation(a,b)&&!occupied.has(b*W+a)&&(t.type==='grass'||clearTrees&&t.type==='tree'||t.type==='farm'&&sameHome(clearedFarm,{x:a,y:b}))&&!t.streetLamp&&GenesisCity.accepts(t,type);
  });
}

function placeBuilding(x,y,city,type,size) {
  for(const cell of buildingCells(x,y,size)){
    if(cell.x===x&&cell.y===y)continue;
    Object.assign(at(cell.x,cell.y),{type:'building-part',anchorX:x,anchorY:y,growth:0,city});
  }
  Object.assign(at(x,y),{type,footprint:size,growth:0,level:type==='house'?size:1,city});
}

function occupiedCells() {
  const occupied=new Set();
  for(const n of npcIndex.values())occupied.add(n.y*W+n.x);
  occupied.add(player.y*W+player.x);
  return occupied;
}

function editMapTile(x,y,type) {
  const tile = at(x,y);
  if(type==='warehouse'){withCity(cityAt(x,y),()=>buildWarehouse({x,y}));$('hint').textContent=logisticsMessage;return}
  if(tile.type==='warehouse'){$('hint').textContent='倉庫仍保管物資及訂單，請使用搬遷保留整個倉庫。';return}
  if(type==='pasture'){withCity(cityAt(x,y),()=>buildPasture(player.livestockChoice,{x,y}));$('hint').textContent=agricultureMessage;return}
  if(tile.type==='pasture'){if(!withCity(cityAt(x,y),()=>removeEmptyPasture({x,y}))){$('hint').textContent=agricultureMessage;return}}
  if(pastureReservation(x,y)&&!['grass','sand','road','bridge','farm','lamp'].includes(type)){$('hint').textContent='這一格是牧場南側入口，請保留通行。';return}
  if (type === 'lamp') {
    if (walk(x,y) && (tile.streetLamp||!housingReservation(x,y)) && ['grass','sand','road','bridge'].includes(tile.type)) {tile.streetLamp = !tile.streetLamp;invalidate(false)}
    return;
  }
  if (isShop(tile.type) || ['building-part','hall'].includes(tile.type) || occupiedAt(x,y)) return;
  if (tile.type!=='house' && housingReservation(x,y)) {
    $('hint').textContent='此空地預留給住宅升級。可先搬遷住宅，再改用這塊地。';
    return;
  }
  const size={house:1,house2:2,house3:3}[type];
  if (size) {
    const city=cityAt(x,y);
    if (tile.type!=='grass' || !canPlaceBuilding(x,y,Math.max(2,size),'house',city,occupiedCells())) {
      $('hint').textContent = '住宅需 '+Math.max(2,size)+'×'+Math.max(2,size)+' 同城空地（含升級預留），請點左下角。';
      return;
    }
    placeBuilding(x,y,city,'house',size);
    if(size===1)at(x,y).plannedSize=2;
    $('hint').textContent = '已放置 '+size+' 級住宅（'+size+'×'+size+'）。';
  } else {
    if (['fence','wall'].includes(type) && !['grass','sand','fence','wall'].includes(tile.type)) return;
    if (tile.type === 'house') {
      if (npcs.some(n => sameHome(n.home,{x,y}))) {
        $('hint').textContent = '這棟住宅仍有居民入住。';
        return;
      }
      for (const cell of buildingCells(x,y,tile.footprint||1)) {
        if (!inside(cell.x,cell.y)) continue;
        const part=at(cell.x,cell.y);
        if(part.type==='building-part'&&part.anchorX===x&&part.anchorY===y){
          part.type='grass';
          delete part.anchorX;
          delete part.anchorY;
        }
      }
      delete tile.footprint;
      delete tile.plannedSize;
    }
    const crossing = type==='road'&&tile.type==='water' || type==='water'&&isRoad(tile.type);
    const nextType = crossing || type==='road'&&tile.type==='bridge' ? 'bridge' : type;
    const streetLamp = tile.streetLamp && ['grass','sand','road','bridge'].includes(nextType);
    const bridgeAxis = nextType==='bridge' ? tile.bridgeAxis || crossingAxis(x,y) : undefined;
    Object.assign(tile,{type:nextType,growth:0,stock:24,city:cityAt(x,y),streetLamp,bridgeAxis});
    if(nextType==='farm'){tile.cropId=player.cropChoice;tile.cropLocked=true}else{delete tile.cropId;delete tile.cropLocked}
  }
  invalidate();
}


// Search developed districts and nearby streets. The windows grow with actual
// construction, so unexplored world area is irrelevant and distant inhabited
// districts remain available without a fixed city/population boundary.
function constructionLayout(){
 const key=activeCity+':constructionLayout';if(cache[key])return cache[key];
 const city=cities[activeCity],rows=new Map();
 function include(x,y,radius){
  const left=Math.max(terrainVersion>=5?1:15,x-radius),right=Math.min(W-3,x+radius),top=Math.max(terrainVersion>=5?2:3,y-radius),bottom=Math.min(H-3,y+radius);if(left>right||top>bottom)return;
  for(let b=top;b<=bottom;b++){if(!rows.has(b))rows.set(b,[]);rows.get(b).push([left,right])}
 }
 include(city.x,city.y,24);
 for(const type of ['house','farm','hall','pasture','warehouse'])for(const p of targets(type))include(p.x,p.y,8);
 for(const shop of Object.values(shops))if((shop.city||'capital')===activeCity)include(shop.x,shop.y,8);
 for(const p of ensureWorldIndex().claimedPositions('road',activeCity))include(p.x,p.y,2);
 let cellCount=0;for(const [y,intervals]of rows){const merged=[];for(const interval of intervals.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){const last=merged.at(-1);if(last&&interval[0]<=last[1]+1)last[1]=Math.max(last[1],interval[1]);else merged.push([...interval])}rows.set(y,merged);cellCount+=merged.reduce((sum,p)=>sum+p[1]-p[0]+1,0)}
 const sortedRows=[...rows.keys()].sort((a,b)=>a-b);
 return cache[key]={cellCount,contains(x,y){const intervals=rows.get(y);if(!intervals)return false;let low=0,high=intervals.length-1;while(low<=high){const middle=(low+high)>>1,interval=intervals[middle];if(x<interval[0])high=middle-1;else if(x>interval[1])low=middle+1;else return true}return false},*cells(){for(const y of sortedRows)for(const [left,right]of rows.get(y))for(let x=left;x<=right;x++)yield {x,y}}};
}
function* constructionCells(){if(GenesisStream.is(world)){yield* constructionLayout().cells();return}for(let y=terrainVersion>=5?2:3;y<H-2;y++)for(let x=terrainVersion>=5?1:15;x<W-2;x++)yield {x,y}}
const constructionSearchStats={lastCells:0};

// Dense indices already contain every real grass/tree tile in row order. Merge
// the two lists without changing ties or cutting off undeveloped distant land.
// Sparse worlds keep their existing developed-district window iterator.
function* constructionCandidates(type,allowWoodland=false){
 if(GenesisStream.is(world)){yield* constructionCells();return}
 const index=ensureWorldIndex(),grass=index.cells('grass'),trees=isShop(type)||allowWoodland?index.cells('tree'):[];
 let g=0,t=0;
 while(g<grass.length||t<trees.length){
  const k=t>=trees.length||g<grass.length&&grass[g]<trees[t]?grass[g++]:trees[t++],x=k%W,y=Math.floor(k/W);
  if(y<(terrainVersion>=5?2:3)||y>=H-2||x<(terrainVersion>=5?1:15)||x>=W-2)continue;
  yield {x,y};
 }
}

function findConstructionSite(type,occupied,houseSize=2,allowWoodland=false) {
  const commercial=isShop(type), existing=Object.values(shops),city=cities[activeCity];
  const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  const homes=commercial?homeList():[], reachable=reachableTiles();
  let best=null;const pastureSites=[];constructionSearchStats.lastCells=0;
  for(const {x,y}of constructionCandidates(type,allowWoodland)){constructionSearchStats.lastCells++;
    const p={x,y},tile=at(x,y);
    const woodland=(commercial||allowWoodland)&&tile.type==='tree'&&(!tile.zone||tile.zone==='auto');
    if(cityAt(x,y)!==activeCity||(tile.type!=='grass'&&!woodland)||tile.urbanRole||tile.urbanFeature||tile.streetLamp||occupied.has(y*W+x)||
       !GenesisCity.accepts(tile,type)||housingReservation(x,y))continue;
    if(urbanKeepWaterfront(type,x,y,houseSize))continue;
    let street=[];
    if(type==='house'){
      if(!residentialLot(x,y,houseSize,activeCity,occupied,allowWoodland))continue;
      street=cities[activeCity].urbanPlan?.hubs.length?urbanFrontage(x,y,houseSize,type,occupied,allowWoodland):housingStreet(x,y,occupied,allowWoodland);
      if(!street)continue;
    }else{
      if(type==='farm'&&nextToHousing(x,y)||['hall','pasture','warehouse'].includes(type)&&!canPlaceBuilding(x,y,type==='pasture'?4:2,type,activeCity,occupied))continue;
      if(['pasture','warehouse'].includes(type)?!walk(x,y+1)||!reachable[(y+1)*W+x]:!around(p).some(q=>reachable[q.y*W+q.x]))continue;
    }
    if(commercial&&existing.some(sh=>distance(p,sh)<(sh.type===type?10:5)))continue;
    if(commercial){street=cities[activeCity].urbanPlan?.hubs.length?urbanFrontage(x,y,1,type,occupied,woodland):serviceStreet(x,y,occupied,type);if(!street)continue;}
    if(type==='hall'&&cities[activeCity].urbanPlan?.hubs.length){street=urbanFrontage(x,y,2,type,occupied);if(!street)continue;}
    const road=around(p).some(q=>isRoad(at(q.x,q.y).type));
    const dx=Math.abs(x-city.x);
    let score=['farm','pasture'].includes(type)?Math.abs(y-(city.y-4))+dx*.4:
      type==='house'?Math.abs(y-(city.y+3))+dx*.4+street.length*3:
      (road?0:9)+Math.min(16,homes.reduce((m,h)=>Math.min(m,distance(h,p)),30))*.5+Math.abs(y-city.y)*.15+dx*.1;
    if(type==='house'&&terrainVersion>=5)score=distance(p,city)*.3+streetConstructionCost(street)*2.5+GenesisWorld.noise(seed+5401,x,y)*2;
    if(preferredZone(x,y)!==GenesisCity.zoneFor(type))score+=12;
    score+=urbanSiteScore(type,x,y);
    if(commercial)score+=street.length*3;
    if(commercial&&woodland)score+=18;
    if(type==='house'&&allowWoodland){
      score+=8*[...buildingCells(x,y,houseSize),...street].filter(p=>at(p.x,p.y).type==='tree').length;
    }
    if(['pasture','warehouse'].includes(type))pastureSites.push({x,y,score,street});
    else if(!best||score<best.score)best={x,y,score,street};
  }
  if(type==='house'&&best){best.works=planStreetWorks(best.street,best,houseSize,true);if(!best.works)return null;}
  return ['pasture','warehouse'].includes(type)?pastureSites.sort((a,b)=>a.score-b.score).find(p=>pastureAccess(p.x,p.y,type==='pasture'?4:2))||null:best;
}

function streetConstructionCost(street){return street.reduce((sum,p)=>sum+(isRoad(at(p.x,p.y).type)?0:at(p.x,p.y).type==='farm'?9:1),0)}
function planStreetWorks(street,site,size=1,house=false){
 const occupied=occupiedCells(),moves=[];
 for(const p of [...street,...buildingCells(site.x,site.y,size)])occupied.add(p.y*W+p.x);
 if(house)for(const p of buildingCells(site.x,site.y,size))for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(inside(p.x+dx,p.y+dy))occupied.add((p.y+dy)*W+p.x+dx);
 for(const from of street)if(at(from.x,from.y).type==='farm'){
  const tile=at(from.x,from.y);if(tile.pastureAccess||tile.logisticsAccess)return null;
  const to=findConstructionSite('farm',occupied)||findConstructionSite('farm',occupied,2,true);if(!to)return null;
  occupied.add(to.y*W+to.x);moves.push({from,to,tile:{...tile}});
 }
 return {moves,cost:streetConstructionCost(street)};
}
function applyStreetWorks(plan){
 for(const move of plan.moves){
  Object.assign(at(move.to.x,move.to.y),move.tile);
  const old=at(move.from.x,move.from.y);Object.assign(old,{type:'grass',growth:0});delete old.cropId;delete old.cropLocked;
 }
}
function paveHousingStreet(street,city) {
  if(cities[city]?.growth)cities[city].growth.roadsBuilt+=street.filter(p=>!isRoad(at(p.x,p.y).type)).length;
  for(const p of street)Object.assign(at(p.x,p.y),{type:'road',city});
}

function construct(type,cost) {
  if(wood<cost){cities[activeCity].constructionStatus='等待建材：需 '+cost+' 木材';return null;}
  const occupied=occupiedCells();
  const site=findConstructionSite(type,occupied)||(type==='house'?findConstructionSite(type,occupied,2,true):null);
  if(!site){cities[activeCity].constructionStatus='等待合適建地與連通街道';return null;}
  const {x,y,street}=site;
  const works=site.works||planStreetWorks(street,site,type==='house'?2:1,type==='house');
  if(!works){cities[activeCity].constructionStatus='等待可遷移農田的空地，保留原作物與街道';return null;}
  const roadCost=works.cost;
  if(wood<cost+roadCost){cities[activeCity].constructionStatus='等待建材：建築與支路共需 '+(cost+roadCost)+' 木材';return null;}
  wood-=cost+roadCost;applyStreetWorks(works);
  if(type==='house'){
    for(const p of buildingCells(x,y,2)){
      const tile=at(p.x,p.y);
      if(tile.type==='tree')tile.type='grass';
    }
    placeBuilding(x,y,activeCity,'house',1);
    at(x,y).plannedSize=2;
    paveHousingStreet(street,activeCity);
  }else if(type==='hall')placeBuilding(x,y,activeCity,'hall',2);
  else Object.assign(at(x,y),{type,growth:0,level:1,city:activeCity,...(type==='farm'?{cropId:cropForNewField(x,y)}:{})});
  if(isShop(type)||type==='hall')paveHousingStreet(street,activeCity);
  urbanRegisterBuilding(type,{x,y},street);
  cities[activeCity].constructionStatus='近期工程：'+(shopDefs[type]?.name||({'house':'住宅','farm':'農田','hall':'議事廳'})[type]||type)+(roadCost?'，延伸 '+roadCost+' 格支路':'');
  invalidate(type!=='farm');
  return site;
}

function relocateBuilding(source,x,y) {
  const original=at(source.x,source.y),type=original.type,city=cityAt(source.x,source.y);
  const shop=Object.values(shops).find(s=>s.x===source.x&&s.y===source.y);
  if(type!=='house'&&type!=='farm'&&type!=='pasture'&&type!=='warehouse'&&type!=='hall'&&!shop)return false;
  const size=original.footprint||1;
  const access=['pasture','warehouse'].includes(type)?withCity(city,()=>pastureAccess(x,y,type==='pasture'?size:2)):null;
  if(['pasture','warehouse'].includes(type)&&(!access||(city===activeCity?wood:cities[city].wood)<pastureRoadCost(access)))return false;
  const occupied=occupiedCells();
  const copy={...original};
  const plannedSize=type==='house'&&(original.level||1)===1?2:0;
  if(!canPlaceBuilding(x,y,Math.max(size,plannedSize),type,city,occupied)||
     at(x,y).type!=='grass'||type==='farm'&&nextToHousing(x,y))return false;
  if(shop&&Object.values(shops).some(other=>other!==shop&&
     Math.abs(x-other.x)+Math.abs(y-other.y)<(other.type===shop.type?10:5)))return false;
  if(!around({x,y}).some(q=>q.x<x||q.y>y)&&size>1)return false;
  for(const p of buildingCells(source.x,source.y,size)){
    const tile=at(p.x,p.y);
    tile.type='grass';
    for(const k of ['anchorX','anchorY','footprint','plannedSize','level','growth','cropId','cropLocked','ranch','warehouseId'])delete tile[k];
  }
  if(['house','hall','pasture','warehouse'].includes(type))placeBuilding(x,y,city,type,size);
  const destination=at(x,y);
  Object.assign(destination,{type,city,growth:copy.growth??0,level:copy.level||1});
  if(type==='farm'){destination.cropId=copy.cropId||'wheat';destination.cropLocked=!!copy.cropLocked}if(type==='pasture'){destination.ranch=copy.ranch;withCity(city,()=>connectPastureAccess(access))}
  if(type==='warehouse'){destination.warehouseId=copy.warehouseId;const wh=GenesisLogistics.ensure(cities[city]).warehouses.find(w=>w.id===copy.warehouseId);wh.x=x;wh.y=y;withCity(city,()=>connectWarehouseAccess(access))}
  if(plannedSize)destination.plannedSize=plannedSize;
  if(shop){shop.x=x;shop.y=y;branchListSignature='';}
  if(type==='house')for(const resident of npcIndex.values()){
    if(sameHome(resident.home,source))resident.home={x,y};
  }
  travelIntents=new WeakMap();
  invalidate();
  return true;
}

function improveHousing() {
  if (housingCapacity()>=npcs.length+10) return;
  if (wood>=30&&Math.floor(time/24)%2===0) {
    const occupancy=new Map(),occupied=occupiedCells(),relocationSites=new Map();
    for(const n of npcs)if(n.home){
      const k=n.home.y*W+n.home.x;
      occupancy.set(k,(occupancy.get(k)||0)+1);
    }
    for(const home of homeList()){
      const {x,y}=home,level=at(x,y).level||1;
      if(level>=3||(occupancy.get(y*W+x)||0)<homeCap(home)-1)continue;
      let target=home;
      if(!canPlaceBuilding(x,y,level+1,'house',activeCity,occupied)){
        const lot=buildingCells(x,y,level+1).filter(p=>inside(p.x,p.y));
        const farm=lot.find(p=>at(p.x,p.y).type==='farm');
        const farmSite=farm&&canPlaceBuilding(x,y,level+1,'house',activeCity,occupied,farm)
          ?findConstructionSite('farm',occupied):null;
        if(farmSite&&!lot.some(p=>sameHome(p,farmSite))&&relocateBuilding(farm,farmSite.x,farmSite.y)){
          note('居民搬遷農田，騰出住宅升級空間');
        }else{
          if(at(x,y).plannedSize)continue;
          if(!relocationSites.has(level))relocationSites.set(level,findConstructionSite('house',occupied,level+1));
          const site=relocationSites.get(level);
          if(!site)continue;const works=planStreetWorks(site.street,site,level+1,true);
          if(!works||wood<30+works.cost||!relocateBuilding(home,site.x,site.y))continue;
          wood-=works.cost;applyStreetWorks(works);paveHousingStreet(site.street,activeCity);
          target=site;
        }
      }
      placeBuilding(target.x,target.y,activeCity,'house',level+1);
      delete at(target.x,target.y).plannedSize;
      wood-=30;
      invalidate();
      note('住宅升級至 '+(level+1)+'×'+(level+1));
      return;
    }
  }
  if(construct('house',24))note('居民合力建成新住宅');
}

function buildStreetLamp() {
  const city=cities[activeCity],cost=8,housingReserve=24,today=Math.floor(minutes()/1440);
  const wait=reason=>{city.streetLightingStatus=reason;return false};
  if(city.lastStreetLampDay===today)return wait('今日已裝設，明日續建');
  if(wood<cost+housingReserve)return wait('需 32 木材（花費 8，保留 24）');
  if(!npcs.some(n=>(n.city||'capital')===activeCity&&n.age>=18&&n.age<65))return wait('等待成年居民');
  const roads=targets('road');
  if(!roads.length)return wait('等待城市道路');
  const reachable=reachableTiles();let best=null,connected=false,nearBuilding=false;
  for(const p of roads){
    if(!reachable[p.y*W+p.x])continue;
    connected=true;
    if(at(p.x,p.y).streetLamp)continue;
    let nearbyBuildings=0,nearbyLamp=false;
    for(let dy=-4;dy<=4;dy++)for(let dx=-4+Math.abs(dy);dx<=4-Math.abs(dy);dx++){
      const x=p.x+dx,y=p.y+dy;
      if(!inside(x,y))continue;
      const tile=at(x,y);
      if(tile.streetLamp)nearbyLamp=true;
      if(Math.abs(dx)+Math.abs(dy)<=2&&cityAt(x,y)===activeCity&&
         (tile.type==='house'||tile.type==='building-part'||isShop(tile.type)))nearbyBuildings++;
    }
    if(nearbyBuildings)nearBuilding=true;
    if(!nearbyLamp&&nearbyBuildings&&(!best||nearbyBuildings>best.nearbyBuildings))best={...p,nearbyBuildings};
  }
  if(!best)return wait(!connected?'道路尚未連通居住區':!nearBuilding?'等待住宅或商鋪旁的街道':'鄰近街道已有照明，待街區擴展');
  at(best.x,best.y).streetLamp=true;ensureWorldIndex().lamp(best.x,best.y,true);invalidateRenderTile(best.x,best.y);wood-=cost;city.lastStreetLampDay=today;city.streetLightingStatus='今日已裝設，明日續建';
  note(city.name+' 的居民在街道裝設路燈');return true;
}

function buildTownHall() {
  if(npcs.length<50||treasury<120||targets('hall').length)return;
  if(construct('hall',80)){
    payConstruction(120);
    note(cities[activeCity].name+' 建成城邦議事廳');
  }
}

function stage(){return npcs.length>=250?'區域都會':npcs.length>=100?'成熟城鎮':npcs.length>=50?'商業城鎮':shops.library?'繁榮村鎮':shops.smith?'商業村落':shops.bakery?'發展中村落':'初始聚落'}

// Each search shares a distance field from actual reachable streets. Its bounds
// follow developed districts; there is no W*H allocation or fixed city radius.
function organicStreet(x,y,size,type,occupied,allowTrees=false,moveFarms=false){
 const city=cities[activeCity],usage=GenesisCity.zoneFor(type),key=activeCity+':organic:'+usage+':'+allowTrees+':'+moveFarms;
 let field=cache[key];
 if(!field||field.tick!==time){
  const parents=new Map(),distance=new Map(),queue=[],layout=constructionLayout(),reachable=reachableTiles();
  for(const p of [...targets('road'),...targets('bridge')]){const k=p.y*W+p.x;if(reachable[k]&&!parents.has(k)){parents.set(k,k);distance.set(k,0);queue.push(k)}}
  for(let i=0;i<queue.length;i++){
   const k=queue[i],depth=distance.get(k);if(depth>=8)continue;
   for(const [dx,dy]of moves){const a=k%W+dx,b=Math.floor(k/W)+dy,n=b*W+a;if(!inside(a,b)||parents.has(n)||!layout.contains(a,b)||cityAt(a,b)!==city.id)continue;
    const t=at(a,b);if(!['grass','sand'].includes(t.type)&&!(allowTrees&&t.type==='tree')&&!(moveFarms&&t.type==='farm'&&!t.pastureAccess&&!t.logisticsAccess)||t.streetLamp||housingReservation(a,b)||occupied.has(n)||t.zone&& !['auto',usage].includes(t.zone))continue;
    parents.set(n,k);distance.set(n,depth+1);queue.push(n);
   }
  }
  field=cache[key]={tick:time,parents,distance};
 }
 const blocked=new Set(buildingCells(x,y,size).map(p=>p.y*W+p.x)),starts=type==='house'?[{x,y:y+1}]:around({x,y});let best=null;
 for(const start of starts){
  const first=start.y*W+start.x;if(!inside(start.x,start.y)||blocked.has(first))continue;
  // Alternate first steps allow routes around the future footprint without
  // running a new BFS for each prospective building.
  const options=[first,...moves.map(([dx,dy])=>(start.y+dy)*W+start.x+dx)];
  for(const entry of options){if(!field.parents.has(entry)||Math.abs(entry%W-start.x)+Math.abs(Math.floor(entry/W)-start.y)>1)continue;const route=entry===first?[]:[first];let k=entry,valid=true;
   if(!field.parents.has(first))continue;
   while(k!==field.parents.get(k)){if(blocked.has(k)||route.includes(k)){valid=false;break}route.push(k);k=field.parents.get(k)}
   if(!valid||route.length>8||route.some(k=>blocked.has(k)))continue;
   if(!best||route.length<best.length)best=route.map(k=>({x:k%W,y:Math.floor(k/W)}));
  }
 }
 return best||(!moveFarms?organicStreet(x,y,size,type,occupied,allowTrees,true):null);
}
function cityGrowthDemand(population,capacity,food,wood,ore,children,clinic,school,ill){
 const limit=v=>Math.max(0,Math.min(100,Math.round(v)));
 const housing=population?limit((1-(capacity-population)/Math.max(1,population*.25))*100):0;
 const production=population?limit((1-food/Math.max(1,population*8))*100):0;
 const industry=population?limit((1-Math.min(wood/Math.max(1,population*2),ore/Math.max(4,population*.25)))*80):0;
 const services=ill&&!clinic?100:children&&!school?80:population>=22&&!clinic?65:0;
 const values={housing,production,industry,services},priority=Object.keys(values).sort((a,b)=>values[b]-values[a])[0];
 const reasons={housing:'空房不足，優先住宅與通路',production:'糧食儲備偏低，優先生產與農地',industry:'建材供應偏低，優先採集與工坊',services:ill?'居民休養增加，需要照護服務':'學齡居民或人口增加，需要公共服務'};
 return {...values,priority:values[priority]>0?priority:'balanced',reason:values[priority]>0?reasons[priority]:'供需暫時平穩，保留土地與建材'};
}
function updateCityGrowthPlan(){
 const city=cities[activeCity],previous=city.growth;
 const demand=cityGrowthDemand(npcs.length,housingCapacity(),food,wood,ore,npcs.filter(n=>n.age>=6&&n.age<18).length,localOfType('clinic').length,localOfType('school').length,worldEvents.markets[activeCity]?.ill||0);
 city.growth={version:1,lastTick:time,roadsBuilt:previous?.roadsBuilt||0,...demand};return city.growth;
}
function initializeGrowthPlanning(missingOnly=false){
 const all=npcs,groups=new Map(Object.keys(cities).map(id=>[id,[]]));for(const n of all)groups.get(n.city||'capital')?.push(n);
 for(const city of Object.values(cities))try{if(missingOnly&&city.growth)continue;withCity(city.id,()=>{npcs=groups.get(city.id);updateCityGrowthPlan()})}finally{npcs=all}
}

// Persistent town structure. Runtime construction stays in regions.js; drawing
// and reports never create hubs, change land, or consume simulation randomness.
(function(root){
 'use strict';
 const forms={river:'河岸橋頭鎮',farming:'農業集鎮',woodland:'林業鎮',mining:'礦業工坊鎮'};
 const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
 function create(city,tick,profile,legacy=false){return {version:1,form:profile.focus,rotation:profile.rotation,adoptedAt:tick,legacy:!!legacy,origin:{x:city.x,y:city.y},nextHub:1,hubs:[],streets:[],blocks:[],history:[],lastReviewAt:-144,lastBuiltAt:-144,surveyCursor:0,woodSpent:0,farmsMoved:0,status:'等待公共中心與街區建設'}}
 // Reserve a small, connected canopy from real existing mature trees. This
 // never invents trees, shortens growth, or caps forestry/population. The two
 // tile wide, seven tile long band leaves most woodland available for work.
 function forestBand(plan,candidates){
  if(plan.form!=='woodland'||!plan.workAnchor||candidates.length<6)return [];
  const keys=new Map(candidates.map(p=>[p.x+','+p.y,p])),vertical=Math.abs(plan.workAnchor.x-plan.origin.x)>=Math.abs(plan.workAnchor.y-plan.origin.y);let best=null;
  for(const center of candidates)for(const sign of [-1,1]){
   const points=[];for(let along=-3;along<=3;along++)for(let across=0;across<2;across++){
    const x=center.x+(vertical?across*sign:along),y=center.y+(vertical?along:across*sign),p=keys.get(x+','+y);if(p)points.push(p);
   }
   const available=new Map(points.map(p=>[p.x+','+p.y,p]));let connected=[];
   while(available.size){const first=available.values().next().value,group=[first];available.delete(first.x+','+first.y);
    for(let i=0;i<group.length;i++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const key=(group[i].x+dx)+','+(group[i].y+dy),p=available.get(key);if(p){available.delete(key);group.push(p)}}
    if(group.length>connected.length)connected=group;
   }
   if(connected.length<6)continue;const score=connected.length*20-distance(center,plan.workAnchor)-distance(center,plan.origin)*.1;
   if(!best||score>best.score)best={score,points:connected};
  }
  return (best?.points||[]).map(p=>({x:p.x,y:p.y})).sort((a,b)=>a.y-b.y||a.x-b.x);
 }
 function nearest(plan,p){let found=null;for(const hub of plan.hubs)if(hub.active&&(!found||distance(hub,p)<distance(found,p)))found=hub;return found}
 function zone(plan,x,y){
  const hub=nearest(plan,{x,y})||plan.origin,dx=x-hub.x,dy=y-hub.y,d=Math.abs(dx)+Math.abs(dy);
  if(d<4)return 'public';
  let a=dx,b=dy;for(let i=0;i<plan.rotation;i++){const old=a;a=-b;b=old}
  if(plan.form==='mining'&&a>3&&Math.abs(b)<8||plan.form==='woodland'&&a< -3&&Math.abs(b)<8)return 'industry';
  if(b< -5)return 'agriculture';if(b>2)return 'residential';return 'commercial';
 }
 function score(plan,type,p){
  const hub=nearest(plan,p);if(!hub)return 0;const d=distance(hub,p);
  if(['farm','pasture'].includes(type))return Math.max(0,10-d)*9+Math.max(0,d-15)*.3;
  if(type==='house')return Math.max(0,5-d)*8+Math.max(0,d-10)*.85;
  if(['market','hall','school','clinic','library'].includes(type))return Math.max(0,d-5)*2;
  if(['smith','warehouse','tailor'].includes(type))return Math.max(0,5-d)*5;
  return Math.max(0,d-8)*.8;
 }
 function record(plan,tick,kind,p,text){
  const entry={tick,kind,x:p.x,y:p.y,text};plan.history.push(entry);
  // Keep the founding record and oldest streets as well as recent milestones.
  if(plan.history.length>128)plan.history.splice(32,plan.history.length-128);
  return entry;
 }
 function validState(data){
  const integer=v=>Number.isSafeInteger(v)&&v>=0,point=p=>p&&integer(p.x)&&integer(p.y)&&p.x<data.W&&p.y<data.H;
  const text=(v,n=120)=>typeof v==='string'&&v.length>0&&v.length<=n,limit=data.W*data.H,allHubs=new Map();
  for(const c of Object.values(data.cities||{})){
   if(!c||typeof c!=='object')return false;const p=c.urbanPlan;if(p==null)continue;
   if(p.version!==1||!Object.hasOwn(forms,p.form)||!integer(p.rotation)||p.rotation>3||!integer(p.adoptedAt)||typeof p.legacy!=='boolean'||!point(p.origin)||!integer(p.nextHub)||p.nextHub<1||!Number.isSafeInteger(p.lastReviewAt)||p.lastReviewAt< -144||!Number.isSafeInteger(p.lastBuiltAt)||p.lastBuiltAt< -144||!integer(p.surveyCursor)||!integer(p.woodSpent)||!integer(p.farmsMoved)||!text(p.status,200))return false;
   if(!Array.isArray(p.hubs)||p.hubs.length>limit||!Array.isArray(p.streets)||p.streets.length>limit||!Array.isArray(p.blocks)||p.blocks.length>limit||!Array.isArray(p.history)||p.history.length>128)return false;
   for(const key of ['workAnchor','farmAnchor','bank'])if(p[key]!=null&&!point(p[key]))return false;
   if(p.projectCursor!=null&&(!integer(p.projectCursor)||p.projectCursor>5))return false;
   if(p.forestBelt!=null&&(!point(p.forestBelt)||!integer(p.forestBelt.trees)))return false;
   if(p.forestReserveReviewAt!=null&&!integer(p.forestReserveReviewAt))return false;
   if(p.forestReserve!=null){const r=p.forestReserve;if(p.form!=='woodland'||r.version!==1||!integer(r.designatedAt)||!Array.isArray(r.points)||r.points.length<6||r.points.length>14||!r.points.every(point)||new Set(r.points.map(p=>p.x+','+p.y)).size!==r.points.length)return false}
   if(p.promenade!=null&&(!point(p.promenade)||!integer(p.promenade.length)||p.promenade.length>12))return false;
   const ids=new Set();for(const h of p.hubs){
    if(!point(h)||!text(h.id)||ids.has(h.id)||allHubs.has(h.id)||!text(h.name,60)||typeof h.active!=='boolean'||![3,5].includes(h.size)||!integer(h.openedAt)||!integer(h.visits)||!integer(h.marketVisits)||typeof h.primary!=='boolean')return false;
    for(const key of ['well','industryDetail'])if(h[key]!=null&&!point(h[key]))return false;
    if(h.historicAt!=null&&!integer(h.historicAt))return false;
    ids.add(h.id);allHubs.set(h.id,c.id);
   }
   const streets=new Set();for(const s of p.streets){if(!s||!text(s.id)||streets.has(s.id)||!text(s.name,60)||!integer(s.knownSince)||s.builtAt!==null&&!integer(s.builtAt)||!Array.isArray(s.path)||!s.path.length||s.path.length>limit||!s.path.every(point))return false;streets.add(s.id)}
   const blocks=new Set();for(const b of p.blocks){if(!b||!text(b.id)||blocks.has(b.id)||!ids.has(b.hub)||!integer(b.frontY)||b.frontY>=data.H||!Array.isArray(b.homes)||b.homes.length>limit||!b.homes.every(point)||!Array.isArray(b.yards)||b.yards.length>limit||!b.yards.every(point))return false;blocks.add(b.id)}
   if(p.history.some(h=>!h||!integer(h.tick)||!point(h)||!text(h.kind,40)||!text(h.text,300)))return false;
  }
  for(const [,t]of(data.world||[]).entries()){
   if(!t)return false;
   if(t.urbanRole!=null&&!['square','main','lane','yard','promenade'].includes(t.urbanRole))return false;
   if(t.urbanFeature!=null&&!['bench','well','log-stack','ore-cart','grain-sacks'].includes(t.urbanFeature))return false;
   if(t.urbanObstacle!=null&&typeof t.urbanObstacle!=='boolean')return false;
   if(t.urbanForestReserve!=null&&typeof t.urbanForestReserve!=='boolean')return false;
   if(t.urbanHub!=null&&(!text(t.urbanHub)||!allHubs.has(t.urbanHub)))return false;
  }
  for(const n of data.npcs||[]){
   if(n.urbanMealDay!=null&&!integer(n.urbanMealDay)||n.urbanRestDay!=null&&!integer(n.urbanRestDay))return false;
   const v=n.urbanVisit;if(v!=null&&(!v||!text(v.hub)||!allHubs.has(v.hub)||!integer(v.day)||!['rest','market'].includes(v.activity)||v.arrived!=null&&typeof v.arrived!=='boolean'||v.until!=null&&!integer(v.until)||v.shop!=null&&!text(v.shop)))return false;
  }
  return true;
 }
 root.GenesisUrban={forms,create,forestBand,nearest,zone,score,record,validState,distance};
})(typeof window==='undefined'?globalThis:window);
