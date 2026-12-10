// Functional/visual fixture built through paid game constructors. Resources and
// demand are arranged for coverage; this is NOT a natural-population sample.
function prepareUrbanTown(form){
 init({seed:507784373});paused=true;mode='god';time=144;minutePart=0;weather='clear';weatherOverride={type:'clear',until:minutes()+10000};
 shops={};forestry=GenesisForestry.create();cities.capital.x=20;cities.capital.y=12;cities.capital.name=GenesisUrban.forms[form]+'驗收';
 for(const t of world){Object.assign(t,{type:'grass',zone:'auto',growth:0,stock:24});for(const key of ['footprint','plannedSize','anchorX','anchorY','ranch','warehouseId','urbanRole','urbanHub','urbanFeature','urbanObstacle','forestPlot','urbanForestReserve','streetLamp'])delete t[key]}
 for(let y=3;y<=11;y++)for(let x=2;x<=8;x++)at(x,y).type='tree';for(let y=3;y<=10;y++)for(let x=43;x<=48;x++)at(x,y).type='rock';
 for(let y=0;y<H;y++)for(let x=34;x<=36;x++)Object.assign(at(x,y),{type:y===16?'bridge':'water',bridgeAxis:'horizontal'});
 for(let x=7;x<=45;x++)if(x<34||x>36)Object.assign(at(x,16),{type:'road',city:'capital'});
 for(const x of [12,17,22]){placeBuilding(x,15,'capital','house',1);at(x,15).plannedSize=2}
 for(const n of npcs){n.x=12;n.y=16;n.home={x:12+Math.floor((n.id-1)/4)*5,y:15};delete n.urbanVisit;delete n.urbanRestDay;delete n.urbanMealDay}
 player.x=12;player.y=16;food=4500;wood=2400;ore=180;fiber=180;
 cities.capital.urbanPlan=GenesisUrban.create(cities.capital,time,{focus:form,rotation:form==='farming'?0:form==='river'?1:0},true);
 const plan=cities.capital.urbanPlan;if(form==='river')plan.bank={x:34,y:12};if(form==='woodland')plan.workAnchor={x:5,y:7};if(form==='mining')plan.workAnchor={x:45,y:7};plan.farmAnchor={x:23,y:4};
 invalidate();syncCity();buildUrbanHub(urbanHubPlan({x:20,y:12},true));
 for(const type of ['market','bakery','smith','school','clinic','library'])buildShop(type);
 const hall=construct('hall',80);if(hall)payConstruction(120);
 for(let i=0;i<10;i++)construct('house',16);
 for(let i=0;i<18;i++)construct('farm',8);
 while(npcs.length<36)spawn(12,16);
 buildWarehouse();buildPasture('sheep');
 for(let i=0;i<15;i++){if(!promoteUrbanMainStreet())break}
 developUrbanLandscape();if(form==='woodland'&&!plan.forestBelt)developUrbanLandscape();for(let i=0;i<12;i++)buildUrbanCourtyard();addUrbanIndustryDetail();
 for(const n of npcs){if(!n.home)n.home=chooseHome();n.hunger=20;n.health=100;n.energy=85}
 for(const id of Object.keys(shops)){assignOwner(id);const owner=npcIndex.get(shops[id].owner);if(owner){owner.x=shops[id].x;owner.y=shops[id].y+1;owner.action='經營'+shopDefs[shops[id].type].name}}
 invalidate();syncCity();cam={x:25,y:15,z:.8};selected=null;art.reset();refresh();draw();
 return {label:'人工功能／美術場景，非自然成長',form,population:npcs.length,hubs:plan.hubs.length,blocks:plan.blocks.length,yards:plan.blocks.reduce((s,b)=>s+b.yards.length,0),woodSpent:plan.woodSpent,streets:plan.streets.map(s=>s.name),cash:GenesisCommerce.worldCash(snapshot()),valid:GenesisCivilization.validState(snapshot())};
}
