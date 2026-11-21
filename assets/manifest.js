// These PNGs are exports of the existing Canvas artwork.
const placeholder = (name, frameWidth = 24, frameHeight = 24) => ({
  enabled: true, src: 'assets/placeholder/' + name + '.png', frameWidth, frameHeight,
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
