(function(root){
  'use strict';
  const personalities={diligent:'勤勉',social:'外向',family:'顧家',curious:'好學'};
  function ensure(n,seed){
    if(typeof n.personality!=='string'||!Object.hasOwn(personalities,n.personality))n.personality=Object.keys(personalities)[((Math.imul(n.id,31)^seed)>>>0)%4];
    n.socialNeed=Number.isFinite(n.socialNeed)?Math.max(0,Math.min(100,n.socialNeed)):30;
    n.skill=Number.isFinite(n.skill)?Math.max(0,Math.min(100,n.skill)):0;
    n.familyBond=Number.isFinite(n.familyBond)?Math.max(0,Math.min(100,n.familyBond)):0;
    return n;
  }
  function routine(n,minute){
    const clock=((minute%1440)+1440)%1440;
    if(clock<360||clock>=1200)return 'sleep';
    if(n.age<18)return clock>=480&&clock<840&&n.age>=6?'school':clock>=960?'family':'play';
    if(n.age>=65)return clock>=1080?'family':'leisure';
    const start=n.personality==='diligent'?360:420+(n.id%3)*10;
    if(clock<start)return 'home';
    const lunch=720+(n.id%4)*10;
    if(clock>=lunch&&clock<lunch+20)return 'lunch';
    if(clock>=(n.personality==='diligent'?1140:1080))return n.personality==='family'?'family':'leisure';
    return 'work';
  }
  function character(seed,id,counts){
    const salt=[...id].reduce((a,c)=>a+c.charCodeAt(0),0);
    const focus=counts.water>22?'river':counts.rocks>counts.trees*.18?'mining':counts.trees>80?'woodland':'farming';
    return {focus,rotation:((seed^salt)>>>0)%4};
  }
  function zone(dx,dy,profile){
    for(let i=0;i<profile.rotation;i++){const old=dx;dx=-dy;dy=old}
    if(Math.abs(dx)+Math.abs(dy)<5)return 'public';
    if(profile.focus==='mining'&&dx>4&&dy<=3&&dy>=-4)return 'industry';
    if(profile.focus==='woodland'&&dx<-5&&Math.abs(dy)<5)return 'industry';
    if(dy<-4)return 'agriculture';
    if(dy>3)return 'residential';
    return dx>5?'industry':'commercial';
  }
  function parents(residents,capacity=()=>Infinity){
    const homes=new Map(),occupants=new Map();
    for(const n of residents)if(n.home){const key=n.home.x+','+n.home.y;occupants.set(key,(occupants.get(key)||0)+1)}
    for(const n of residents)if(n.home&&n.age>=18&&n.age<=54&&n.health>60){
      const key=n.home.x+','+n.home.y,other=homes.get(key);
      if(other&&(occupants.get(key)||0)<capacity(n.home))return [other.id,n.id];homes.set(key,n);
    }
    return [];
  }
  function appearance(n,playerEntity,cold=true){
    if(playerEntity)return n.coat&&cold?['adult-coat']:['adult'];
    if(n.age<18)return ['child'];
    if(n.age>=65)return ['elder'];
    if(n.coat&&cold)return ['adult-coat'];
    return [n.shop?'merchant':({'農夫':'farmer','伐木工':'woodcutter','礦工':'miner'})[n.job]||'adult-npc','adult-npc'];
  }
  function validState(d){
    const finite=n=>Number.isFinite(n)&&n>=0;
    for(const n of d.npcs||[]){
      if(n.personality!=null&&(typeof n.personality!=='string'||!Object.hasOwn(personalities,n.personality)))return false;
      for(const key of ['socialNeed','skill','familyBond'])if(n[key]!=null&&(!finite(n[key])||n[key]>100))return false;
      for(const key of ['lastGiftDay','lastFamilyDay','lastSocialDay','lastStudyDay','lastJobChangeDay'])if(n[key]!=null&&(!Number.isSafeInteger(n[key])||n[key]<0))return false;
    }
    for(const key of ['reputation','lastDonationDay']){
      const value=d.player?.[key];if(value==null)continue;
      if(typeof value!=='object'||Array.isArray(value)||Object.values(value).some(n=>!finite(n)||key==='lastDonationDay'&&!Number.isSafeInteger(n)))return false;
    }
    return true;
  }
  root.GenesisVillage={personalities,ensure,routine,character,zone,parents,appearance,validState};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapters retain the existing minute movement, city accounts and paths.
let villageBuckets=new Map(),villageHomes=new Map(),villagePairs=new Set(),villageProfiles=new Map();
const routineNames={sleep:'夜間休息',home:'準備出門',school:'上學時段',play:'童年活動',lunch:'午餐小憩',work:'工作時段',family:'家庭時光',leisure:'鄰里時光'};
function prepareVillageResidents(residents){
  villageBuckets=new Map();villageHomes=new Map();villagePairs=new Set();
  for(const n of residents){
    GenesisVillage.ensure(n,seed);const next=GenesisVillage.routine(n,minutes());if(next!==n.routine)travelIntents.delete(n);n.routine=next;
    if(n.home){const home=n.home.x+','+n.home.y;if(!villageHomes.has(home))villageHomes.set(home,[]);villageHomes.get(home).push(n)}
    n.socialNeed=Math.min(100,n.socialNeed+(n.personality==='social'?.12:.06));
    const key=Math.floor(n.x/4)+','+Math.floor(n.y/4);
    if(!villageBuckets.has(key))villageBuckets.set(key,[]);villageBuckets.get(key).push(n);
  }
}
function nearbyResident(n){
  let best=null,score=Infinity;
  for(let y=Math.floor(n.y/4)-2;y<=Math.floor(n.y/4)+2;y++)for(let x=Math.floor(n.x/4)-2;x<=Math.floor(n.x/4)+2;x++){
    for(const other of villageBuckets.get(x+','+y)||[]){
      if(other===n||other.shop||other.routine==='sleep')continue;
      const d=Math.abs(other.x-n.x)+Math.abs(other.y-n.y);
      const value=d-(n.friend===other.id?4:0);
      if(d<=8&&value<score){best=other;score=value}
    }
  }
  return best;
}
function communityApproach(n,target){
  if(adjacent(n,target))return true;
  const intent=travelIntents.get(n);
  if(routinePlanning||!intent||intent.index>=intent.route.length)approach(n,target);
  return false;
}
function residentCommunityTime(n){
  const routine=n.routine;
  if(['work','school','play'].includes(routine))return false;
  if(n.hunger>60||n.health<65||n.energy<30)return false;
  const today=Math.floor(minutes()/1440);
  if(routine==='lunch'){
    travelIntents.delete(n);n.action='午餐與小憩';n.energy=Math.min(100,n.energy+2);
    if(n.hunger>35&&food>=1){food--;n.hunger=Math.max(0,n.hunger-25);const paid=Math.min(n.money,price);n.money-=paid;treasury+=paid}
    return true;
  }
  if(routine==='family'||routine==='home'||routine==='sleep'){
    n.action=routine==='family'?'返家陪伴家人':routine==='sleep'?'清晨在家休息':'在家準備出門';
    if(!n.home||communityApproach(n,n.home)){
      n.energy=Math.min(100,n.energy+1);
      if(routine==='family'&&n.lastFamilyDay!==today&&n.home&&(villageHomes.get(n.home.x+','+n.home.y)||[]).some(other=>other!==n&&Math.abs(other.x-n.home.x)+Math.abs(other.y-n.home.y)<=2)){
        n.familyBond=Math.min(100,n.familyBond+1);n.lastFamilyDay=today;
      }
    }
    return true;
  }
  if(n.personality==='curious'&&n.lastStudyDay!==today){
    const id=nearestShop(n,'library','study');
    if(id){n.action='前往圖書館自學';if(communityApproach(n,shops[id])&&buy(n,id,'study'))n.lastStudyDay=today;return true}
  }
  const other=n.socialNeed>10?nearbyResident(n):null;
  if(other){
    n.action='與 '+other.name+' 交流';
    if(adjacent(n,other)){
      travelIntents.delete(n);
      const pair=[n.id,other.id].sort((a,b)=>a-b).join(':');
      if(!villagePairs.has(pair)&&n.lastSocialDay!==today&&other.lastSocialDay!==today){
        villagePairs.add(pair);n.lastSocialDay=other.lastSocialDay=today;n.socialNeed=Math.max(0,n.socialNeed-20);other.socialNeed=Math.max(0,other.socialNeed-20);
        if(!n.friend||n.friend===other.id){n.friend=other.id;n.affinity=Math.min(100,(n.affinity||0)+2)}
        if(!other.friend||other.friend===n.id){other.friend=n.id;other.affinity=Math.min(100,(other.affinity||0)+2)}
      }
    }else if(routinePlanning)approach(n,other);
  }else{n.action='在住處附近休憩';if(n.home)communityApproach(n,n.home);n.energy=Math.min(100,n.energy+1)}
  return true;
}
function adaptVillageJobs(){
  if(time%144!==0)return;
  const city=cities[activeCity],today=Math.floor(minutes()/1440),pop=npcs.length;
  if(city.lastJobReviewDay===today)return;city.lastJobReviewDay=today;
  const needed=food<pop*4&&targets('farm').length?'農夫':wood<Math.max(32,pop)&&targets('tree').length?'伐木工':ore<8&&targets('rock').length?'礦工':null;
  if(!needed||npcs.filter(n=>n.job===needed).length>=Math.max(2,pop*.3))return;
  const worker=npcs.find(n=>!n.shop&&n.age>=18&&n.age<65&&n.job!==needed&&today-(n.lastJobChangeDay??-7)>=7&&n.health>=65);
  if(worker){worker.job=worker.baseJob=needed;worker.lastJobChangeDay=today;travelIntents.delete(worker);note(worker.name+' 因城鎮需求轉任'+needed)}
}
function settlementProfile(city){
  const cached=villageProfiles.get(city.id);
  if(cached&&cached.revision===worldRevision&&cached.city===city)return cached.profile;
  const counts={trees:0,rocks:0,water:0};
  for(let y=Math.max(0,city.y-12);y<Math.min(H,city.y+13);y++)for(let x=Math.max(0,city.x-12);x<Math.min(W,city.x+13);x++){
    const type=at(x,y).type;if(type==='tree')counts.trees++;else if(type==='rock')counts.rocks++;else if(type==='water'||type==='bridge')counts.water++;
  }
  const profile=GenesisVillage.character(seed,city.id,counts);
  villageProfiles.set(city.id,{revision:worldRevision,city,profile});return profile;
}
function villageZone(city,x,y){return GenesisVillage.zone(x-city.x,y-city.y,settlementProfile(city))}
function serviceStreet(x,y,occupied){
  let best=null;
  for(const [dx,dy] of moves){
    const route=[];
    for(let i=1;i<=5;i++){
      const a=x+dx*i,b=y+dy*i;if(!inside(a,b))break;
      const tile=at(a,b);
      if(isRoad(tile.type)&&reachableTiles()[b*W+a]){if(!best||route.length<best.length)best=route;break}
      if(tile.type!=='grass'||tile.streetLamp||occupied.has(b*W+a)||housingReservation(a,b)||
        cityAt(a,b)!==activeCity||tile.zone&&tile.zone!=='auto')break;
      route.push({x:a,y:b});
    }
  }
  return best;
}
function branchNeeded(type,ids){
  if(!ids.length)return true;
  const homes=homeList();
  return homes.some(h=>ids.every(id=>Math.abs(h.x-shops[id].x)+Math.abs(h.y-shops[id].y)>=12))||
    ids.some(id=>shops[id].sales-(shops[id].previousSales||0)>8);
}
function renderVillageOverview(){
  const city=cities[selectedCity],profile=settlementProfile(city);
  const labels={river:'河岸集鎮',woodland:'林業聚落',mining:'礦業聚落',farming:'農耕聚落'};
  const residents=npcs.filter(n=>(n.city||'capital')===city.id);
  const need=[],capacity=ensureWorldIndex().cells('house').reduce((sum,i)=>cityAt(i%W,Math.floor(i/W))===city.id?sum+homeCap({x:i%W,y:Math.floor(i/W)}):sum,0);
  if(capacity<=residents.length)need.push('住房');
  if(city.food<residents.length*4)need.push('糧食儲備');if(city.wood<32)need.push('建材');
  if((city.waterSupply??100)<40)need.push('水源');
  if(Object.values(shops).some(sh=>(sh.city||'capital')===city.id&&!sh.owner))need.push('店主人力');
  $('settlementReport').textContent=labels[profile.focus]+'｜'+(need.length?'優先需求：'+need.join('、'):'民生供給穩定')+'\n道路沿建築需求延伸；商鋪依人口與服務距離增建。'+(city.constructionStatus?'\n'+city.constructionStatus:'');
  const signatures=residents.map(n=>n.id+':'+n.job).join(',');
  if($('residentSelect').dataset.signature!==signatures){
    const previous=$('residentSelect').value;$('residentSelect').dataset.signature=signatures;$('residentSelect').replaceChildren();
    for(const n of residents){const op=document.createElement('option');op.value=n.id;op.textContent=n.name+' · '+n.job;$('residentSelect').append(op)}
    if(residents.some(n=>String(n.id)===previous))$('residentSelect').value=previous;
  }
  $('locateResident').disabled=mode!=='god'||!residents.length;
  if(selected){GenesisVillage.ensure(selected,seed);$('inspect').textContent+='\n個性：'+GenesisVillage.personalities[selected.personality]+'｜'+(routineNames[selected.routine]||'觀察中')+'\n社交需求 '+Math.round(selected.socialNeed)+'｜家庭連結 '+Math.round(selected.familyBond)+'｜職業熟練 '+Math.round(selected.skill)}
}
