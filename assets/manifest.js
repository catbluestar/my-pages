// These PNGs are exports of the existing Canvas artwork.
const placeholder = (name, frameWidth = 24, frameHeight = 24) => ({
  enabled: true, fallback:true, src: 'assets/placeholder/' + name + '.png', frameWidth, frameHeight,
  columns: 1, rows: 1, anchorX: 0, anchorY: 0
});
const buildingTypes = ['house-1', 'house-2', 'house-3', 'bakery', 'smith', 'market',
  'tailor', 'inn', 'library', 'school', 'clinic'];
const furnishingSlots = { left: [192, 96], right: [192, 96], extra: [144, 96], counter: [288, 48] };

window.GENESIS_ASSETS = {
  characters: {
    ...Object.fromEntries(['farmer','woodcutter','miner','merchant','child','elder','adult-coat'].map(id=>[id,{
      enabled:true,src:'assets/characters/'+id+'.png',frameWidth:32,frameHeight:48,columns:4,rows:4,anchorX:16,anchorY:48,fps:8,
      directions:{down:0,left:1,right:2,up:3},idleFrame:0,walkFrames:[0,1,2,3]
    }])),
    'adult-npc': {enabled:true,src:'assets/characters/adult.png',frameWidth:32,frameHeight:48,columns:4,rows:4,anchorX:16,anchorY:48,fps:8,directions:{down:0,left:1,right:2,up:3},idleFrame:0,walkFrames:[0,1,2,3]},
    adult: { enabled: true, src: 'assets/characters/adult.png', frameWidth: 32, frameHeight: 48, columns: 4, rows: 4, anchorX: 16, anchorY: 48, fps: 8,
      directions: { down: 0, left: 1, right: 2, up: 3 }, idleFrame: 0, walkFrames: [0, 1, 2, 3] }
  },
  terrain: {
    ...Object.fromEntries(['tree','pine','tree-snow','pine-snow'].map(id=>[id+'-original',{enabled:true,src:'assets/terrain/'+id+'-original.png',frameWidth:64,frameHeight:96,columns:1,rows:1,anchorX:32,anchorY:96}])),
    ...Object.fromEntries([['rock',2],['crops',4],['water',4]].map(([id,columns])=>[id+'-original',{enabled:true,src:'assets/terrain/'+id+'-original.png',frameWidth:32,frameHeight:32,columns,rows:1,anchorX:0,anchorY:0}])) ,
    ...Object.fromEntries(['tree','pine','tree-snow','pine-snow'].map(id=>[id,placeholder('terrain-'+id)])),
    ...Object.fromEntries(['grass','soil','road'].map(id=>[id+'-original',{enabled:true,src:'assets/terrain/'+id+'.png',frameWidth:32,frameHeight:32,columns:4,rows:1,anchorX:0,anchorY:0}]))
  },
  buildings: {
    'hall-original':{enabled:true,src:'assets/buildings/hall-original.png',frameWidth:128,frameHeight:128,columns:1,rows:1,anchorX:64,anchorY:128},
    ...Object.fromEntries(buildingTypes.slice(3).map(id=>[id+'-original',{
      enabled:true,src:'assets/buildings/'+id+'.png',frameWidth:128,frameHeight:128,columns:1,rows:1,anchorX:64,anchorY:128
    }])),
    ...Object.fromEntries(buildingTypes.map(id => [id, placeholder('building-' + id)])),
    ...Object.fromEntries([1, 2, 3].map(level=>['house-'+level+'-original', {
      enabled: true, src: 'assets/buildings/house-'+level+'.png',
      frameWidth: 96, frameHeight: 96, columns: 1, rows: 1, anchorX: 48, anchorY: 96
    }]))
  },
  interiors: Object.fromEntries(buildingTypes.slice(3).flatMap(shop =>
    Object.entries(furnishingSlots).map(([slot, size]) => {
      const id = shop + '-' + slot;
      return [id, placeholder('interior-' + id, ...size)];
    }))),
  items: {}, effects: {}, ui: {}
};

const artManifest=window.GENESIS_ASSETS;
// Only files received from ChatGPT and explicitly accepted by engineering enter
// this list. Registering a requirement never claims that artwork exists.
const receivedArtFiles=new Set(["assets/props/lamp-atlas.png", "assets/props/shop-sign.png", "assets/characters/gatherer.png", "assets/characters/baker.png", "assets/characters/blacksmith.png", "assets/characters/tailor.png", "assets/characters/innkeeper.png", "assets/characters/librarian.png", "assets/characters/teacher.png", "assets/characters/healer.png", "assets/props/fence-atlas.png", "assets/props/wall-atlas.png", "assets/props/caravan.png", "assets/effects/rain.png", "assets/effects/snow.png", "assets/effects/smoke.png", "assets/effects/flame.png", "assets/effects/talk.png", "assets/effects/light.png", "assets/effects/life.png", "assets/items/icons.png", "assets/ui/icons.png", "assets/props/bridge-atlas.png", "assets/terrain/sand.png", "assets/terrain/grass-drought.png", "assets/terrain/grass-snow.png", "assets/terrain/road-connections.png", "assets/terrain/shore.png", "assets/interiors/bakery-atlas.png", "assets/interiors/smith-atlas.png", "assets/interiors/market-atlas.png", "assets/interiors/tailor-atlas.png", "assets/interiors/library-atlas.png", "assets/interiors/school-atlas.png", "assets/props/city-center.png", "assets/props/notice-board.png", "assets/characters/farmer-work.png", "assets/characters/miner-work.png", "assets/characters/woodcutter-work.png", "assets/interiors/library/rug.png", "assets/interiors/library/left.png", "assets/interiors/library/right.png", "assets/interiors/inn-atlas.png", "assets/interiors/clinic-atlas.png", "assets/interiors/library/extra.png", "assets/interiors/library/window.png", "assets/interiors/library/decor.png", "assets/interiors/library/door.png", "assets/interiors/library/counter.png", "assets/interiors/bakery/left.png", "assets/interiors/bakery/right.png", "assets/interiors/bakery/extra.png", "assets/interiors/bakery/counter.png", "assets/interiors/bakery/rug.png", "assets/interiors/bakery/window.png", "assets/interiors/bakery/decor.png", "assets/interiors/bakery/door.png", "assets/interiors/smith/left.png", "assets/interiors/smith/right.png", "assets/interiors/smith/extra.png", "assets/interiors/smith/counter.png", "assets/interiors/smith/rug.png", "assets/interiors/smith/window.png", "assets/interiors/smith/decor.png", "assets/interiors/smith/door.png", "assets/interiors/market/left.png", "assets/interiors/market/right.png", "assets/interiors/market/extra.png", "assets/interiors/market/counter.png", "assets/interiors/market/rug.png", "assets/interiors/market/window.png", "assets/interiors/market/decor.png", "assets/interiors/market/door.png", "assets/interiors/tailor/left.png", "assets/interiors/tailor/right.png", "assets/interiors/tailor/extra.png", "assets/interiors/tailor/counter.png", "assets/interiors/tailor/rug.png", "assets/interiors/tailor/window.png", "assets/interiors/tailor/decor.png", "assets/interiors/tailor/door.png", "assets/interiors/inn/left.png", "assets/interiors/inn/right.png", "assets/interiors/inn/extra.png", "assets/interiors/inn/counter.png", "assets/interiors/inn/rug.png", "assets/interiors/inn/window.png", "assets/interiors/inn/decor.png", "assets/interiors/inn/door.png", "assets/interiors/school/left.png", "assets/interiors/school/right.png", "assets/interiors/school/extra.png", "assets/interiors/school/counter.png", "assets/interiors/school/rug.png", "assets/interiors/school/window.png", "assets/interiors/school/decor.png", "assets/interiors/school/door.png", "assets/interiors/clinic/left.png", "assets/interiors/clinic/right.png", "assets/interiors/clinic/extra.png", "assets/interiors/clinic/counter.png", "assets/interiors/clinic/rug.png", "assets/interiors/clinic/window.png", "assets/interiors/clinic/decor.png", "assets/interiors/clinic/door.png", "assets/characters/adult-chop.png", "assets/characters/adult-farm.png", "assets/characters/adult-mine.png", "assets/characters/work-tools.png"]);
const artFile=(batch,src,frameWidth,frameHeight,columns=1,rows=1,extra={})=>({
  enabled:receivedArtFiles.has(src),batch,src,frameWidth,frameHeight,columns,rows,
  anchorX:0,anchorY:0,needsAlpha:true,...extra
});
// Atlas regions remain for repeatable surfaces. Every foreground object has its
// own complete PNG, so a neighbouring object can never enter its source crop.
const roomRegions={floor:[288,96,32,32],wall:[320,96,32,64],trim:[352,96,32,32]};
for(const shop of buildingTypes.slice(3))for(const [slot,[sourceX,sourceY,w,h]] of Object.entries(roomRegions)){
  artManifest.interiors[shop+'-'+slot]=artFile('A','assets/interiors/'+shop+'-atlas.png',w,h,1,1,{imageWidth:384,imageHeight:240,sourceX,sourceY,
    approvedUsage:'surface-only'});
}
const interiorObjects={left:[192,128],right:[192,128],extra:[144,96],counter:[288,48],rug:[160,96],window:[64,48],decor:[48,48],door:[64,48]};
for(const shop of buildingTypes.slice(3))for(const [slot,[width,height]] of Object.entries(interiorObjects)){
  artManifest.interiors[shop+'-'+slot]=artFile('A','assets/interiors/'+shop+'/'+slot+'.png',width,height,1,1,
    {standalone:true,safeInset:4,reviewStructure:slot==='rug'?'four-corners-and-continuous-woven-border':['left','right'].includes(slot)?'complete-sides-top-base-and-shelves':'complete-object'});
}
artManifest.props={
  fence:artFile('B','assets/props/fence-atlas.png',32,64,5,1,{anchorX:16,anchorY:64,composition:'cardinal-segments'}),
  wall:artFile('B','assets/props/wall-atlas.png',32,64,5,1,{anchorX:16,anchorY:64,composition:'cardinal-segments'}),
  bridge:artFile('B','assets/props/bridge-atlas.png',32,32,4),
  lamp:artFile('B','assets/props/lamp-atlas.png',32,64,2,1,{anchorX:16,anchorY:64}),
  caravan:artFile('B','assets/props/caravan.png',48,48,4,4,{anchorX:24,anchorY:48,fps:8,directions:{down:0,left:1,right:2,up:3}}),
  'city-center':artFile('B','assets/props/city-center.png',64,64,1,1,{anchorX:32,anchorY:64,safeInset:2}),
  'notice-board':artFile('B','assets/props/notice-board.png',32,48,1,1,{anchorX:16,anchorY:48,safeInset:2}),
  'shop-sign':artFile('B','assets/props/shop-sign.png',32,32,8)
};
for(const id of ['gatherer','baker','blacksmith','tailor','innkeeper','librarian','teacher','healer',
  'farmer-work','woodcutter-work','miner-work','adult-farm','adult-chop','adult-mine']){
  const working=id.endsWith('-work')||id.startsWith('adult-');
  artManifest.characters[id]=artFile('C','assets/characters/'+id+'.png',working?48:32,working?64:48,4,4,
    {anchorX:working?24:16,anchorY:working?64:48,...(working?{referenceHeight:48}:{}),fps:8,
      directions:{down:0,left:1,right:2,up:3},idleFrame:0,walkFrames:[0,1,2,3]});
}
artManifest.characters['work-tools']=artFile('C','assets/characters/work-tools.png',48,64,4,12,{anchorX:24,anchorY:64,referenceHeight:48,safeInset:2,fps:8});
const itemIcons=['food','wood','ore','fiber','bread','hoe','axe','coat','gold','rest','study','lesson','care','water','culture','home'];
const uiIcons=['commission','deliver','mine','talk','reputation','irrigation','housing','logistics','academy','festival','save','load','export','import','gift','donate',
  'inspect','relocate','plant','harvest','gather','trade','eat','rest','pause','play','city','research','policy','people','economy','weather'];
for(const [group,icons,height] of [['items',itemIcons,64],['ui',uiIcons,128]])for(const [i,id] of icons.entries()){
  artManifest[group][id]=artFile('D','assets/'+group+'/icons.png',32,32,1,1,{imageWidth:256,imageHeight:height,sourceX:i%8*32,sourceY:Math.floor(i/8)*32});
}
for(const id of ['rain','snow','smoke','flame','talk'])artManifest.effects[id]=artFile('D','assets/effects/'+id+'.png',32,32,4,1,{fps:8});
// Technical source coordinates only; all PNG bytes and complete frames stay
// unchanged. Each smoke frame's visible tail meets the actual chimney top.
artManifest.effects.smoke.emissionPoints=[[6,28],[5,27],[7,28],[5,26]];
for(const[id,point]of Object.entries({'house-2-original':[71,15],'house-3-original':[72,17],'bakery-original':[89,36],'smith-original':[94,27]}))artManifest.buildings[id].chimneyPoint=point;
artManifest.effects.light=artFile('D','assets/effects/light.png',64,64,4,1,{fps:4,anchorX:32,anchorY:32});
artManifest.effects.life=artFile('D','assets/effects/life.png',32,32,4,3,{fps:6});
for(const id of ['sand','grass-drought','grass-snow'])artManifest.terrain[id+'-original']=artFile('D','assets/terrain/'+id+'.png',32,32,4,1,{needsAlpha:false});
artManifest.terrain['road-connections']=artFile('D','assets/terrain/road-connections.png',32,32,16,1,{needsAlpha:false});
artManifest.terrain.shore=artFile('D','assets/terrain/shore.png',32,32,16);

// v0.10: original ChatGPT PNGs; 120 full 32px cells independently verified.
const cropIds=['wheat','rice','corn','potato','carrot','tomato','cabbage','pumpkin','soybean','fodder'];
const animalIds=['chicken','duck','sheep','cow','pig'];
for(const id of cropIds)receivedArtFiles.add('assets/crops/'+id+'.png');
for(const id of animalIds)receivedArtFiles.add('assets/animals/'+id+'.png');
artManifest.crops=Object.fromEntries(cropIds.map(id=>[id,artFile('E','assets/crops/'+id+'.png',32,32,4,1,{safeInset:2})]));
artManifest.animals=Object.fromEntries(animalIds.map(id=>[id,artFile('E','assets/animals/'+id+'.png',32,32,4,4,{
 safeInset:2,anchorX:16,anchorY:30,fps:6,directions:{down:0,left:1,right:2,up:3},idleFrame:0,walkFrames:[0,1,2,3]
})]));

// v0.11 original ChatGPT PNGs: bytes/CRC/native cells verified locally.
for(const path of ['assets/buildings/warehouse.png','assets/characters/porter.png','assets/props/cargo-crate.png'])receivedArtFiles.add(path);
artManifest.buildings['warehouse-original']=artFile('F','assets/buildings/warehouse.png',128,128,1,1,{anchorX:64,anchorY:128,safeInset:4});
artManifest.characters.porter=artFile('F','assets/characters/porter.png',32,48,4,4,{anchorX:16,anchorY:48,safeInset:2,fps:8,directions:{down:0,left:1,right:2,up:3},idleFrame:0,walkFrames:[0,1,2,3]});
artManifest.props['cargo-crate']=artFile('F','assets/props/cargo-crate.png',32,32,1,1,{anchorX:16,anchorY:30,safeInset:2});

// v0.15 accepted ChatGPT grass: native original bytes, sampled as a 2x2 surface.
receivedArtFiles.add('assets/terrain/grass-refined.png');
artManifest.terrain['grass-refined']=artFile('G','assets/terrain/grass-refined.png',64,64,4,1,{needsAlpha:false,approvedUsage:'2x2-world-surface'});

// v0.18 accepted ChatGPT town originals: exact GitHub bytes, native/source
// comparison and actual four-town Chrome review; standalone props stay whole.
for(const id of ['urban-main-road','urban-plaza']){
 receivedArtFiles.add('assets/terrain/'+id+'.png');artManifest.terrain[id]=artFile('H','assets/terrain/'+id+'.png',32,32,4,1,{needsAlpha:false,approvedUsage:'interchangeable-town-surface'});
}
for(const [id,height]of [['urban-bench',48],['urban-well',80],['urban-log-stack',48],['urban-ore-cart',48],['urban-grain-sacks',48]]){
 receivedArtFiles.add('assets/props/'+id+'.png');artManifest.props[id]=artFile('H','assets/props/'+id+'.png',64,height,1,1,{standalone:true,safeInset:4,anchorX:32,anchorY:height-4,reviewStructure:'complete-town-object'});
}

// v0.22 accepted ChatGPT imagegen east facade: exact highres/native sources,
// real doorway/last-step/E/night/season/occlusion rehearsal passed locally.
receivedArtFiles.add('assets/buildings/house-1-east.png');
artManifest.buildings['house-1-east-original']=artFile('I','assets/buildings/house-1-east.png',96,96,1,1,{
 enabled:true,qualityAccepted:true,facade:'east',entryOffset:[1,0],doorPoint:[68,74],windowPoints:[[32,66]],chimneyPoint:[27,10],
 anchorX:48,anchorY:96,standalone:true,safeInset:4,reviewStructure:'complete-house-and-east-door'
});
// West/north and the complete rear door passed independent source and in-game
// review. Rear sprite projection is separate from the physical north doorway.
for(const path of ['assets/buildings/house-1-west.png','assets/buildings/house-1-north.png','assets/buildings/house-1-north-porch.png'])receivedArtFiles.add(path);
artManifest.buildings['house-1-west-original']=artFile('I','assets/buildings/house-1-west.png',96,96,1,1,{
 enabled:true,qualityAccepted:true,facade:'west',entryOffset:[-1,0],doorPoint:[24,70],windowPoints:[[64,67]],chimneyPoint:[66,10],
 anchorX:48,anchorY:96,standalone:true,safeInset:4,reviewStructure:'complete-house-and-west-door'
});
artManifest.buildings['house-1-north-original']=artFile('I','assets/buildings/house-1-north.png',96,96,1,1,{
 enabled:true,qualityAccepted:true,facade:'north',entryOffset:[0,-1],doorPoint:null,windowPoints:[[32,69],[64,70]],chimneyPoint:[64,10],
 rearLayer:{id:'house-1-north-porch',offset:[0,-.35]},anchorX:48,anchorY:96,standalone:true,safeInset:4,reviewStructure:'complete-back-house-with-separate-north-porch'
});
artManifest.buildings['house-1-north-porch']=artFile('I','assets/buildings/house-1-north-porch.png',96,96,1,1,{
 enabled:true,qualityAccepted:true,doorPoint:[48,69],windowPoints:[],anchorX:48,anchorY:96,standalone:true,safeInset:4,reviewStructure:'complete-independent-rear-door-and-stairs'
});

// v0.23 designated ChatGPT action cels: source/native/edges reviewed.
for(const id of ['duck-call','duck-swim']){
 const src='assets/animals/'+id+'.png';receivedArtFiles.add(src);artManifest.animals[id]=artFile('J',src,32,32,4,4,{safeInset:2,anchorX:16,anchorY:30,fps:7,directions:{down:0,left:1,right:2,up:3},idleFrame:0,walkFrames:[0,1,2,3],qualityAccepted:true});
}
receivedArtFiles.add('assets/items/bread-loose.png');artManifest.items['bread-loose']=artFile('J','assets/items/bread-loose.png',32,32,1,1,{safeInset:2,anchorX:16,anchorY:30,qualityAccepted:true});

// These whole cels are rear-item layers for the up direction. The complete
// existing ChatGPT duck/swim body is drawn in front, preserving natural mouth
// occlusion. No source PNG or pixel is painted/rewritten by engineering.
for(const id of ['duck-carry-walk','duck-carry-swim','duck-pick-drop']){
 const src='assets/animals/'+id+'.png';receivedArtFiles.add(src);artManifest.animals[id]=artFile('J',src,32,32,4,4,{safeInset:2,anchorX:16,anchorY:30,fps:7,directions:{down:0,left:1,right:2,up:3},idleFrame:0,walkFrames:[0,1,2,3],qualityAccepted:true,upBodyOcclusion:true,approvedUsage:'whole-cell-rear-item-plus-original-body-front'});
}


// v0.27 house facades: complete formal sources and controlled doorway,
// threshold/fade, depth, lighting and visual reviews accepted locally.
// Full regression/natural/public release gates remain required.
receivedArtFiles.add('assets/buildings/house-2-east.png');
artManifest.buildings['house-2-east-original']=artFile('K','assets/buildings/house-2-east.png',96,96,1,1,{"enabled":true,"qualityAccepted":true,"facade":"east","entryOffset":[1,0],"doorPoint":[66,70],"doorStepPoint":[74,83],"windowPoints":[[30,49],[30,68],[60,40],[72,44]],"chimneyPoint":[25,10],"anchorX":48,"anchorY":96,"standalone":true,"safeInset":4,"reviewStructure":"complete-house-directional-candidate"});
receivedArtFiles.add('assets/buildings/house-3-east.png');
artManifest.buildings['house-3-east-original']=artFile('K','assets/buildings/house-3-east.png',96,96,1,1,{"enabled":true,"qualityAccepted":true,"facade":"east","entryOffset":[1,0],"doorPoint":[68,72],"doorStepPoint":[73,83],"windowPoints":[[23,40],[50,43],[78,52],[24,67],[47,69]],"chimneyPoint":[33,11],"anchorX":48,"anchorY":96,"standalone":true,"safeInset":4,"reviewStructure":"complete-house-directional-candidate"});
receivedArtFiles.add('assets/buildings/house-2-west.png');
artManifest.buildings['house-2-west-original']=artFile('K','assets/buildings/house-2-west.png',96,96,1,1,{"enabled":true,"qualityAccepted":true,"facade":"west","entryOffset":[-1,0],"doorPoint":[26,71],"doorStepPoint":[24,84],"windowPoints":[[35,35],[38,48],[45,69],[68,46],[70,66]],"chimneyPoint":[69,8],"anchorX":48,"anchorY":96,"standalone":true,"safeInset":4,"reviewStructure":"complete-house-directional-candidate"});
receivedArtFiles.add('assets/buildings/house-3-west.png');
artManifest.buildings['house-3-west-original']=artFile('K','assets/buildings/house-3-west.png',96,96,1,1,{"enabled":true,"qualityAccepted":true,"facade":"west","entryOffset":[-1,0],"doorPoint":[22,72],"doorStepPoint":[21,85],"windowPoints":[[39,40],[66,39],[74,51],[44,69],[73,67]],"chimneyPoint":[62,8],"anchorX":48,"anchorY":96,"standalone":true,"safeInset":4,"reviewStructure":"complete-house-directional-candidate"});
receivedArtFiles.add('assets/buildings/house-2-north.png');
artManifest.buildings['house-2-north-original']=artFile('K','assets/buildings/house-2-north.png',96,96,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":null,"doorStepPoint":null,"windowPoints":[[40,51],[28,73],[50,73],[73,36],[74,53],[74,71]],"chimneyPoint":[51,8],"anchorX":48,"anchorY":96,"standalone":true,"safeInset":4,"reviewStructure":"complete-back-house-and-rear-porch-candidate","facade":"north","entryOffset":[0,-1],"rearLayer":{"id":"house-2-north-porch","offset":[0,-0.35]}});
receivedArtFiles.add('assets/buildings/house-2-north-rear-porch.png');
artManifest.buildings['house-2-north-porch']=artFile('K','assets/buildings/house-2-north-rear-porch.png',96,96,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[48,75],"doorStepPoint":[43,86],"windowPoints":[],"chimneyPoint":null,"anchorX":48,"anchorY":96,"standalone":true,"safeInset":4,"reviewStructure":"complete-back-house-and-rear-porch-candidate"});
receivedArtFiles.add('assets/buildings/house-3-north.png');
artManifest.buildings['house-3-north-original']=artFile('K','assets/buildings/house-3-north.png',96,96,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":null,"doorStepPoint":null,"windowPoints":[[29,49],[54,52],[76,43],[80,56],[28,75],[55,75],[77,72]],"chimneyPoint":[39,11],"anchorX":48,"anchorY":96,"standalone":true,"safeInset":4,"reviewStructure":"complete-back-house-and-rear-porch-candidate","facade":"north","entryOffset":[0,-1],"rearLayer":{"id":"house-3-north-porch","offset":[0,-0.35]}});
receivedArtFiles.add('assets/buildings/house-3-north-rear-porch.png');
artManifest.buildings['house-3-north-porch']=artFile('K','assets/buildings/house-3-north-rear-porch.png',96,96,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[47,75],"doorStepPoint":[45,87],"windowPoints":[],"chimneyPoint":null,"anchorX":48,"anchorY":96,"standalone":true,"safeInset":4,"reviewStructure":"complete-back-house-and-rear-porch-candidate"});

// Art revision12: nativeRGB glass points, independently verified; PNG unchanged.
artManifest.buildings['house-3-east-original'].windowPoints=[[22,41],[50,43],[78,52],[23,68],[47,70]];

// Market east: complete source/native and16scale views accepted; real NPC
// owner walk, east E/counter transaction and full-page named save reload passed.
receivedArtFiles.add('assets/buildings/market-east.png');
artManifest.buildings['market-east-original']=artFile('L','assets/buildings/market-east.png',128,128,1,1,{enabled:true,qualityAccepted:true,facade:'east',entryOffset:[1,0],doorPoint:[106,103],doorThresholdPoint:[106,113],doorStepPoint:[110,121],windowPoints:[],chimneyPoint:null,anchorX:64,anchorY:128,standalone:true,safeInset:3,reviewStructure:'complete-market-with-east-entry'});

// West market source and eight actual-scale scenes accepted; real owner route,
// rear-wall rejection, E, paid counter and same-page save rehearsed.
receivedArtFiles.add('assets/buildings/market-west.png');
artManifest.buildings['market-west-original']=artFile('L','assets/buildings/market-west.png',128,128,1,1,{enabled:true,qualityAccepted:true,facade:'west',entryOffset:[-1,0],doorPoint:[24,104],doorThresholdPoint:[23,113],doorStepPoint:[20,121],windowPoints:[],chimneyPoint:null,anchorX:64,anchorY:128,standalone:true,safeInset:4,reviewStructure:'complete-market-with-west-entry'});

// Complete north market body and independent porch, source/family/actual-depth
// and real owner/E/payment rehearsal accepted. Offset is presentation only.
receivedArtFiles.add('assets/buildings/market-north.png');
artManifest.buildings['market-north-original']=artFile('L','assets/buildings/market-north.png',128,128,1,1,{enabled:true,qualityAccepted:true,facade:'north',entryOffset:[0,-1],doorPoint:null,windowPoints:[],chimneyPoint:null,rearLayer:{id:'market-north-porch',offset:[-.046875,-.5]},anchorX:64,anchorY:128,standalone:true,safeInset:4,reviewStructure:'complete-market-back-body'});
receivedArtFiles.add('assets/buildings/market-north-rear-porch.png');
artManifest.buildings['market-north-porch']=artFile('L','assets/buildings/market-north-rear-porch.png',128,128,1,1,{enabled:true,qualityAccepted:true,doorPoint:[64,106],doorThresholdPoint:[64,113],doorStepPoint:[67,121],windowPoints:[],chimneyPoint:null,anchorX:64,anchorY:128,standalone:true,safeInset:4,reviewStructure:'complete-market-rear-entrance'});

// Complete bakery family: source/native, actual game scale and directional
// owner/entry/payment rehearsals accepted. PNGs are copied without alteration.
receivedArtFiles.add('assets/buildings/bakery-east.png');
artManifest.buildings['bakery-east-original']=artFile('M','assets/buildings/bakery-east.png',128,128,1,1,{enabled:true,qualityAccepted:true,facade:'east',entryOffset:[1,0],doorPoint:[101,102],doorThresholdPoint:[101,111],doorStepPoint:[105,118],windowPoints:[[40,70],[78,96]],chimneyPoint:[84,45],anchorX:64,anchorY:128,standalone:true,safeInset:4,reviewStructure:'complete-bakery-east-entry'});
receivedArtFiles.add('assets/buildings/bakery-west.png');
artManifest.buildings['bakery-west-original']=artFile('M','assets/buildings/bakery-west.png',128,128,1,1,{enabled:true,qualityAccepted:true,facade:'west',entryOffset:[-1,0],doorPoint:[24,103],doorThresholdPoint:[24,112],doorStepPoint:[20,119],windowPoints:[[49,97],[93,67]],chimneyPoint:[45,43],anchorX:64,anchorY:128,standalone:true,safeInset:4,reviewStructure:'complete-bakery-west-entry'});
receivedArtFiles.add('assets/buildings/bakery-north.png');
artManifest.buildings['bakery-north-original']=artFile('M','assets/buildings/bakery-north.png',128,128,1,1,{enabled:true,qualityAccepted:true,facade:'north',entryOffset:[0,-1],doorPoint:null,windowPoints:[[40,100],[97,78]],chimneyPoint:[79,50],rearLayer:{id:'bakery-north-porch',offset:[-.03125,-.5]},anchorX:64,anchorY:128,standalone:true,safeInset:4,reviewStructure:'complete-bakery-back-body'});
receivedArtFiles.add('assets/buildings/bakery-north-rear-porch.png');
artManifest.buildings['bakery-north-porch']=artFile('M','assets/buildings/bakery-north-rear-porch.png',128,128,1,1,{enabled:true,qualityAccepted:true,doorPoint:[65,104],doorThresholdPoint:[65,114],doorStepPoint:[66,121],windowPoints:[],chimneyPoint:null,anchorX:64,anchorY:128,standalone:true,safeInset:4,reviewStructure:'complete-bakery-rear-entry'});


// Clinic and school: whole original/native and actual entrance rehearsal accepted.
// Source bytes stay unchanged; final formal reload/release gates remain required.
receivedArtFiles.add('assets/buildings/clinic-east.png');
artManifest.buildings['clinic-east-original']=artFile('N','assets/buildings/clinic-east.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[99,103],"doorThresholdPoint":[99,112],"doorStepPoint":[101,119],"windowPoints":[[42,59],[22,98],[42,98],[65,98]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-clinic-east-body","facade":"east","entryOffset":[1,0]});
receivedArtFiles.add('assets/buildings/clinic-west.png');
artManifest.buildings['clinic-west-original']=artFile('N','assets/buildings/clinic-west.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[30,102],"doorThresholdPoint":[30,112],"doorStepPoint":[26,120],"windowPoints":[[86,57],[63,96],[86,97],[103,96]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-clinic-west-body","facade":"west","entryOffset":[-1,0]});
receivedArtFiles.add('assets/buildings/clinic-north.png');
artManifest.buildings['clinic-north-original']=artFile('N','assets/buildings/clinic-north.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":null,"doorThresholdPoint":null,"doorStepPoint":null,"windowPoints":[[21,92],[60,97],[100,96]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-clinic-north-body","facade":"north","entryOffset":[0,-1],"rearLayer":{"id":"clinic-north-porch","offset":[0.0625,-0.5]}});
receivedArtFiles.add('assets/buildings/clinic-north-rear-porch.png');
artManifest.buildings['clinic-north-porch']=artFile('N','assets/buildings/clinic-north-rear-porch.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[62,107],"doorThresholdPoint":[61,113],"doorStepPoint":[60,121],"windowPoints":[],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-clinic-rear-entry"});
receivedArtFiles.add('assets/buildings/school-east.png');
artManifest.buildings['school-east-original']=artFile('O','assets/buildings/school-east.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[99,106],"doorThresholdPoint":[99,114],"doorStepPoint":[101,121],"windowPoints":[[32,102],[57,97],[80,102]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-school-east-body","facade":"east","entryOffset":[1,0]});
receivedArtFiles.add('assets/buildings/school-west.png');
artManifest.buildings['school-west-original']=artFile('O','assets/buildings/school-west.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[23,106],"doorThresholdPoint":[23,114],"doorStepPoint":[20,120],"windowPoints":[[47,98],[70,98],[100,99]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-school-west-body","facade":"west","entryOffset":[-1,0]});


// Clinic and school: whole original/native and actual entrance rehearsal accepted.
// Source bytes stay unchanged; final formal reload/release gates remain required.
receivedArtFiles.add('assets/buildings/school-north.png');
artManifest.buildings['school-north-original']=artFile('O','assets/buildings/school-north.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":null,"doorThresholdPoint":null,"doorStepPoint":null,"windowPoints":[[21,99],[27,101],[49,99],[72,99],[97,99]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-school-north-body","facade":"north","entryOffset":[0,-1],"rearLayer":{"id":"school-north-porch","offset":[0.046875,-0.5]}});
receivedArtFiles.add('assets/buildings/school-north-rear-porch.png');
artManifest.buildings['school-north-porch']=artFile('O','assets/buildings/school-north-rear-porch.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[63,104],"doorThresholdPoint":[63,113],"doorStepPoint":[61,121],"windowPoints":[],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-school-rear-entry"});


// Smith: whole original/native and actual entrance rehearsal accepted.
// Source bytes stay unchanged; final formal reload/release gates remain required.
receivedArtFiles.add('assets/buildings/smith-east.png');
artManifest.buildings['smith-east-original']=artFile('P','assets/buildings/smith-east.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[104,100],"doorThresholdPoint":[104,108],"doorStepPoint":[105,117],"windowPoints":[[73,86]],"chimneyPoint":[27,29],"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-smith-east-body","facade":"east","entryOffset":[1,0]});
receivedArtFiles.add('assets/buildings/smith-west.png');
artManifest.buildings['smith-west-original']=artFile('P','assets/buildings/smith-west.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[26,100],"doorThresholdPoint":[26,109],"doorStepPoint":[22,117],"windowPoints":[[83,86]],"chimneyPoint":[39,28],"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-smith-west-body","facade":"west","entryOffset":[-1,0]});
receivedArtFiles.add('assets/buildings/smith-north.png');
artManifest.buildings['smith-north-original']=artFile('P','assets/buildings/smith-north.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":null,"doorThresholdPoint":null,"doorStepPoint":null,"windowPoints":[[31,95],[60,95]],"chimneyPoint":[86,30],"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-smith-north-body","facade":"north","entryOffset":[0,-1],"rearLayer":{"id":"smith-north-porch","offset":[0.03125,-0.5]}});
receivedArtFiles.add('assets/buildings/smith-north-rear-porch.png');
artManifest.buildings['smith-north-porch']=artFile('P','assets/buildings/smith-north-rear-porch.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[62,107],"doorThresholdPoint":[61,116],"doorStepPoint":[60,122],"windowPoints":[],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-smith-rear-entry"});


// Tailor: whole original/native and actual entrance rehearsal accepted.
// Source bytes stay unchanged; final formal reload/release gates remain required.
receivedArtFiles.add('assets/buildings/tailor-east.png');
artManifest.buildings['tailor-east-original']=artFile('Q','assets/buildings/tailor-east.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[87,104],"doorThresholdPoint":[85,113],"doorStepPoint":[81,121],"windowPoints":[[42,64],[92,64]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-tailor-east-body","facade":"east","entryOffset":[1,0]});
receivedArtFiles.add('assets/buildings/tailor-west.png');
artManifest.buildings['tailor-west-original']=artFile('Q','assets/buildings/tailor-west.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[39,105],"doorThresholdPoint":[39,112],"doorStepPoint":[39,121],"windowPoints":[[18,95],[41,62],[93,61]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-tailor-west-body","facade":"west","entryOffset":[-1,0]});
receivedArtFiles.add('assets/buildings/tailor-north.png');
artManifest.buildings['tailor-north-original']=artFile('Q','assets/buildings/tailor-north.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":null,"doorThresholdPoint":null,"doorStepPoint":null,"windowPoints":[[41,64],[90,65],[32,93],[43,93],[71,91],[96,92],[109,86]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-tailor-north-body","facade":"north","entryOffset":[0,-1],"rearLayer":{"id":"tailor-north-porch","offset":[-0.078125,-0.5]}});
receivedArtFiles.add('assets/buildings/tailor-north-rear-porch.png');
artManifest.buildings['tailor-north-porch']=artFile('Q','assets/buildings/tailor-north-rear-porch.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[69,105],"doorThresholdPoint":[69,113],"doorStepPoint":[65,121],"windowPoints":[],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-tailor-rear-entry"});


// Inn: whole original/native and actual entrance rehearsal accepted.
// Source bytes stay unchanged; final formal reload/release gates remain required.
receivedArtFiles.add('assets/buildings/inn-east.png');
artManifest.buildings['inn-east-original']=artFile('R','assets/buildings/inn-east.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[102,100],"doorThresholdPoint":[102,111],"doorStepPoint":[106,119],"windowPoints":[[60,65],[104,64],[43,98],[67,99]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-inn-east-body","facade":"east","entryOffset":[1,0]});
receivedArtFiles.add('assets/buildings/inn-west.png');
artManifest.buildings['inn-west-original']=artFile('R','assets/buildings/inn-west.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[25,103],"doorThresholdPoint":[25,111],"doorStepPoint":[22,117],"windowPoints":[[24,66],[80,68],[68,97],[91,95]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-inn-west-body","facade":"west","entryOffset":[-1,0]});
receivedArtFiles.add('assets/buildings/inn-north.png');
artManifest.buildings['inn-north-original']=artFile('R','assets/buildings/inn-north.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":null,"doorThresholdPoint":null,"doorStepPoint":null,"windowPoints":[[41,67],[102,66],[30,94],[53,96],[84,95],[104,92]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-inn-north-body","facade":"north","entryOffset":[0,-1],"rearLayer":{"id":"inn-north-porch","offset":[0,-0.5]}});
receivedArtFiles.add('assets/buildings/inn-north-rear-porch.png');
artManifest.buildings['inn-north-porch']=artFile('R','assets/buildings/inn-north-rear-porch.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[64,106],"doorThresholdPoint":[65,115],"doorStepPoint":[67,121],"windowPoints":[],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-inn-rear-entry"});


// Library: whole original/native and actual entrance rehearsal accepted.
// Source bytes stay unchanged; final formal reload/release gates remain required.
receivedArtFiles.add('assets/buildings/library-east.png');
artManifest.buildings['library-east-original']=artFile('S','assets/buildings/library-east.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[103,102],"doorThresholdPoint":[103,114],"doorStepPoint":[107,120],"windowPoints":[[52,50],[31,85],[71,85]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-library-east-body","facade":"east","entryOffset":[1,0]});
receivedArtFiles.add('assets/buildings/library-west.png');
artManifest.buildings['library-west-original']=artFile('S','assets/buildings/library-west.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[24,101],"doorThresholdPoint":[24,112],"doorStepPoint":[22,119],"windowPoints":[[84,51],[54,90],[94,90]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-library-west-body","facade":"west","entryOffset":[-1,0]});
receivedArtFiles.add('assets/buildings/library-north.png');
artManifest.buildings['library-north-original']=artFile('S','assets/buildings/library-north.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":null,"doorThresholdPoint":null,"doorStepPoint":null,"windowPoints":[[85,49],[16,87],[29,86],[56,84],[92,84]],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-library-north-body","facade":"north","entryOffset":[0,-1],"rearLayer":{"id":"library-north-porch","offset":[0.03125,-0.5]}});
receivedArtFiles.add('assets/buildings/library-north-rear-porch.png');
artManifest.buildings['library-north-porch']=artFile('S','assets/buildings/library-north-rear-porch.png',128,128,1,1,{"enabled":true,"qualityAccepted":true,"doorPoint":[62,107],"doorThresholdPoint":[62,114],"doorStepPoint":[61,122],"windowPoints":[],"chimneyPoint":null,"anchorX":64,"anchorY":128,"standalone":true,"safeInset":4,"reviewStructure":"complete-library-rear-entry"});

const artSpecs=[];window.GENESIS_ART_FILES=artSpecs;
for(const [group,entries] of Object.entries(artManifest))for(const [id,d] of Object.entries(entries))if(d.batch){
  let file=artSpecs.find(f=>f.path===d.src);
  if(!file){file={path:d.src,batch:d.batch,width:d.imageWidth??d.frameWidth*d.columns,height:d.imageHeight??d.frameHeight*d.rows,alpha:d.needsAlpha,regions:[]};artSpecs.push(file)}
  file.regions.push({group,id,x:d.sourceX??0,y:d.sourceY??0,width:d.frameWidth,height:d.frameHeight,columns:d.columns,rows:d.rows,
    ...(d.safeInset?{safeInset:d.safeInset}:{}),...(d.referenceHeight?{referenceHeight:d.referenceHeight}:{}),...(d.opaquePoints?{opaquePoints:d.opaquePoints}:{}),
    ...(d.standalone?{standalone:true,reviewStructure:d.reviewStructure}:{}),...(d.approvedUsage?{approvedUsage:d.approvedUsage}:{})});
}

