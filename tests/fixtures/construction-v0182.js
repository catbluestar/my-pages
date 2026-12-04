// Historical exhaustive v0.18.2 planner from66c48b02, retained only as an independent regression oracle.
function referenceConstructionSite(type,occupied,houseSize=2,allowWoodland=false) {
  const commercial=isShop(type), existing=Object.values(shops),city=cities[activeCity];
  const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  const homes=commercial?homeList():[], reachable=reachableTiles();
  let best=null;const pastureSites=[];constructionSearchStats.lastCells=0;
  for(const {x,y}of constructionCells()){constructionSearchStats.lastCells++;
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
  if(type==='house'&&best){best.works=referenceStreetWorks(best.street,best,houseSize,true);if(!best.works)return null;}
  return ['pasture','warehouse'].includes(type)?pastureSites.sort((a,b)=>a.score-b.score).find(p=>pastureAccess(p.x,p.y,type==='pasture'?4:2))||null:best;
}

function referenceStreetWorks(street,site,size=1,house=false){
 const occupied=occupiedCells(),moves=[];
 for(const p of [...street,...buildingCells(site.x,site.y,size)])occupied.add(p.y*W+p.x);
 if(house)for(const p of buildingCells(site.x,site.y,size))for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(inside(p.x+dx,p.y+dy))occupied.add((p.y+dy)*W+p.x+dx);
 for(const from of street)if(at(from.x,from.y).type==='farm'){
  const tile=at(from.x,from.y);if(tile.pastureAccess||tile.logisticsAccess)return null;
  const to=referenceConstructionSite('farm',occupied)||referenceConstructionSite('farm',occupied,2,true);if(!to)return null;
  occupied.add(to.y*W+to.x);moves.push({from,to,tile:{...tile}});
 }
 return {moves,cost:streetConstructionCost(street)};
}
