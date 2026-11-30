// A labelled visual acceptance scene, separate from autonomous growth tests.
function prepareArtTown(){
 init({terrainVersion:4});paused=true;mode='god';time=24;minutePart=0;weather='clear';
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)Object.assign(at(x,y),{type:'grass',growth:0,shade:((x*13+y*7)%97)/97,zone:'auto',stock:24});
 for(const tile of world){delete tile.anchorX;delete tile.anchorY;delete tile.footprint;delete tile.streetLamp;delete tile.level}
 for(let y=0;y<H;y++)for(let x=36;x<=39;x++)at(x,y).type='water';
 for(const y of [12,22])for(let x=3;x<61;x++)Object.assign(at(x,y),{type:x>=36&&x<=39?'bridge':'road',bridgeAxis:'horizontal'});
 for(const x of [8,24,44,52])for(let y=3;y<28;y++)at(x,y).type='road';
 for(let x=10;x<=18;x++){at(x,3).type='fence';at(x,9).type='fence'}
 for(let y=3;y<=9;y++){at(10,y).type='fence';at(18,y).type='fence'}
 for(let y=4;y<9;y++)for(let x=11;x<18;x++)Object.assign(at(x,y),{type:'farm',growth:[0,35,70,100][(x-11)%4]});
 for(let x=44;x<=51;x++){at(x,3).type='wall';at(x,7).type='wall'}
 for(let y=3;y<=7;y++){at(44,y).type='wall';at(51,y).type='wall'}
 at(47,7).type='road';at(47,8).type='road';
 for(const [x,y,level] of [[15,18,1],[22,18,2],[30,20,3]])placeBuilding(x,y,'capital','house',level);
 shops={};const types=['bakery','smith','market','tailor','inn','library','school','clinic'];
 const lots=[[8,11],[16,11],[24,11],[32,11],[44,11],[52,11],[8,21],[52,21]];
 for(let i=0;i<types.length;i++){
  const type=types[i],[x,y]=lots[i];at(x,y).type=type;
  shops[type]={type,city:'capital',x,y,owner:null,cash:100,sales:0,stock:Object.fromEntries(shopDefs[type].goods.map(g=>[g.key,8]))};
 }
 placeBuilding(46,21,'capital','hall',2);
 for(const x of [7,15,23,31,43,51])at(x,12).streetLamp=true;
 for(let y=24;y<29;y++)for(let x=10;x<20;x++)if((x+y)%3===0)Object.assign(at(x,y),{type:'tree',shade:x%2?.04:.5});
 for(const [x,y] of [[27,16],[28,16],[29,16]])at(x,y).type='rock';
 npcs=[];npcIndex.clear();nextId=1;treasury=10000;food=1000;wood=500;ore=300;fiber=200;
 const jobs=['農夫','伐木工','礦工','採集者',...types.map(type=>shopDefs[type].job)];
 for(let i=0;i<jobs.length;i++){
  spawn(12+i*3,12);const n=npcs.at(-1);n.job=jobs[i];n.age=30;n.coat=false;n.shop=null;n.home={x:15,y:18};n.action='在街道散步';
 }
 const farmer=npcs[0];farmer.x=12;farmer.y=9;farmer.action='耕作';at(12,9).type='road';
 const woodcutter=npcs[1];woodcutter.x=13;woodcutter.y=24;woodcutter.action='採集木材';at(13,24).type='grass';at(13,25).type='tree';
 const miner=npcs[2];miner.x=28;miner.y=15;miner.action='開採礦石';at(28,15).type='grass';
 for(const [age,x] of [[10,20],[72,22]]){spawn(x,22);const n=npcs.at(-1);n.age=age;n.job=age<18?'孩童':'退休居民';n.shop=null;n.action='在街道散步'}
 cities.capital.name='美術驗收村';cities.east=GenesisCivilization.city('east','河畔驗收區',52,22);cities.east.food=0;cities.east.treasury=200;
 territoryOwner=null;syncCity();invalidate();
 orderTrade('east','food');
 cam={x:32,y:16,z:.8};selected=null;art.reset();art.tick(0,false);art.tick(160,false);refresh();draw();
 return {label:'美術驗收場景（手動佈置）',population:npcs.length,shops:types.length,caravans:caravans.length};
}
