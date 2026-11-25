(function(root){
'use strict';
const zones={auto:{name:'自動規劃',color:'#a8b49b'},residential:{name:'住宅',color:'#6fa876'},agriculture:{name:'農業',color:'#d7ba61'},commercial:{name:'商業',color:'#7d9ed4'},industry:{name:'工坊',color:'#ba8f68'},public:{name:'公共設施',color:'#b18bca'},green:{name:'保留綠地',color:'#42855d'}};
const zoneFor=type=>type==='house'?'residential':['farm','pasture'].includes(type)?'agriculture':type==='warehouse'||type==='smith'||type==='tailor'?'industry':['hall','library','school','clinic'].includes(type)?'public':'commercial';
function preferred(x,y){if(y<10)return 'agriculture';if(y>14)return 'residential';return x>30?'industry':'commercial'}
function accepts(tile,type){return !tile.zone||tile.zone==='auto'||tile.zone===zoneFor(type)}
function daily(shops,treasury,policy){let tax=0,spent=0;const rate={low:.05,normal:.12,high:.22}[policy.tax]??.12,budget={low:0,normal:5,high:12}[policy.services]??5;
 for(const sh of Object.values(shops)){
  const sales=sh.sales||0,delta=Math.max(0,sales-(sh.previousSales||0));sh.previousSales=sales;
  const stock=Object.values(sh.stock).reduce((a,b)=>a+b,0);sh.priceFactor=Math.max(.8,Math.min(1.2,(sh.priceFactor||1)+(delta>8?.03:stock>8?-.03:0)));
  const levy=Math.floor(Math.max(0,sh.cash-40)*rate);sh.cash-=levy;treasury+=levy;tax+=levy;
  if(['school','clinic','library'].includes(sh.type)){const grant=Math.min(budget,treasury);treasury-=grant;sh.cash+=grant;spent+=grant;const upkeep=Math.min(2,sh.cash);sh.cash-=upkeep;}
 }
 return {treasury,tax,spent};
}
root.GenesisCity={zones,zoneFor,preferred,accepts,daily};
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
  function collect(pen){
    const products={...pen.products};for(const key of Object.keys(products))pen.products[key]=0;
    return {products,food:products.eggs+products.milk*2+products.meat*3,fiber:products.wool*2};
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
    for(let i=0;i<(data.world?.length||0);i++){
      const tile=data.world[i];if(!tile||typeof tile!=='object'||Array.isArray(tile))return false;
      if(tile.pastureAccess!=null&&typeof tile.pastureAccess!=='boolean')return false;
      if(tile.cropId!=null&&!isCrop(tile.cropId)||tile.cropLocked!=null&&typeof tile.cropLocked!=='boolean')return false;
      if(tile.type!=='pasture')continue;
      const p=tile.ranch,d=isSpecies(p?.species)?livestock[p.species]:null;
      if(!d||tile.footprint!==2||typeof p.id!=='string'||!p.id||!finite(p.feed)||!finite(p.breedProgress)||p.breedProgress>d.gestation||!integer(p.nextAnimalId)||!integer(p.deaths)||!products(p.products)||!Array.isArray(p.animals)||p.animals.length>d.capacity)return false;
      if(new Set(p.animals.map(n=>n?.id)).size!==p.animals.length||p.animals.some(n=>!n||!integer(n.id)||n.id<1||n.id>=p.nextAnimalId||!['female','male'].includes(n.sex)||!integer(n.age)||!finite(n.hunger)||n.hunger>100||!finite(n.health)||n.health>100||!integer(n.cycle)||n.cycle>d.period))return false;
      const x=i%data.W,y=Math.floor(i/data.W);
      if(x+1>=data.W||y<1)return false;
      for(const [dx,dy] of [[0,-1],[1,-1],[1,0]]){const t=data.world[(y+dy)*data.W+x+dx];if(t?.type!=='building-part'||t.anchorX!==x||t.anchorY!==y)return false}
    }
    return true;
  }
  root.GenesisAgriculture={crops,livestock,productNames,emptyProducts,crop,ensureCity,growth,harvest,choose,createPen,dailyFeed,tickPen,cull,collect,validState};
})(typeof window==='undefined'?globalThis:window);
