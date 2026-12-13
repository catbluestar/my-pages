// Historical unmodified v0.30 reference from b2db930; test only.
// Keep this reference unchanged when optimizing the runtime.

function itemPrice(type,key){let d=def(type).goods.find(g=>g.key===key),retailFood=key==='food'&&kind(type)==='market',base=key==='food'?(cities[shops[type]?.city]?.price||price)+(retailFood?1:0):key==='bread'?clamp((cities[shops[type]?.city]?.price||price)+2,3,12):d.cost;return Math.max(retailFood?2:0,Math.round(base*(shops[type]?.priceFactor||1)*(['food','bread'].includes(key)?1:GenesisWorldEvents.factor(worldEvents,shops[type]?.city||activeCity,key))))}

function residentMealChoice(n){
 let best=null,score=Infinity;
 for(const meal of residentMeals){const id=nearestShop(n,meal.type,meal.key);if(!id)continue;const sh=shops[id],value=Math.abs(n.x-sh.x)+Math.abs(n.y-sh.y)+itemPrice(id,meal.key)*90/meal.relief;if(value<score){score=value;best={...meal,id}}}
 return best;
}

function nearestShop(n,type,key){
 const city=n.city||activeCity;if(city!==activeCity)return withCity(city,()=>nearestShop(n,type,key));
 const listKey=city+':'+type;let entry=nearestShopLists.get(listKey);
 if(!entry||entry.shops!==shops||entry.tick!==time){const home=cities[city],neighbours=new Set(Object.values(cities).filter(c=>Math.abs(c.x-home.x)+Math.abs(c.y-home.y)<=80).map(c=>c.id));entry={shops,tick:time,ids:ofType(type).filter(id=>neighbours.has(shops[id].city||'capital'))};nearestShopLists.set(listKey,entry)}
 let best=null,score=Infinity;
 for(const id of entry.ids){const sh=shops[id],cost=itemPrice(id,key);if(!shopOpen(id)||!(sh.stock[key]>0)||!workingShopOwner(id)&&!(key==='care'&&clinicianSelfCare(n,id))||n.money<cost&&!(key==='care'&&canUsePublicCare(n,id,cost)))continue;const distance=Math.abs(n.x-sh.x)+Math.abs(n.y-sh.y);if((sh.city||'capital')!==city&&(distance>48||!around(sh).some(p=>reachableTiles()[p.y*W+p.x])))continue;const value=distance+itemPrice(id,key)*2;if(value<score){best=id;score=value}}
 return best;
}
