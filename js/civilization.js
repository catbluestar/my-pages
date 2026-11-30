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
