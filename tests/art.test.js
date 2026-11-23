const assert=require('node:assert/strict');
require('../js/art.js');require('../js/assets.js');
const v=GenesisArt.create(),person={x:2,y:2};
v.tick(0,false);v.tick(125,false);assert.equal(v.now,125);
v.trigger(person,'mine',{x:3,y:2},500);assert.equal(v.action(person,false).kind,'mine');
v.tick(5000,true);assert.equal(v.now,125);v.tick(9000,false);assert.equal(v.now,125);
v.tick(9125,false);assert.equal(v.now,250);assert.equal(v.action(person,true),null);
v.trigger(person,'chop');v.tick(20000,false);assert.equal(v.now,500);v.reset();assert.equal(v.action(person,false),null);
assert.equal(GenesisArt.facing(person,{x:1,y:2}),'left');
const corner=[{x:0,y:0},{x:0,y:1},{x:1,y:1}];
assert.equal(GenesisArt.pathFacing(corner,0),'down');assert.equal(GenesisArt.pathFacing(corner,1),'right');assert.equal(GenesisArt.pathFacing(corner,2),'right');
assert.equal(GenesisArt.connections(2,2,(x,y)=>y===1||x===3),3);
assert.equal(GenesisArt.portrait({age:40,job:'醫師'},false),'healer');
assert.equal(GenesisArt.portrait({age:8,job:'孩童',coat:true},true),'child');
assert.equal(GenesisArt.portrait({age:30,job:'醫師',coat:true},true),'adult-coat');
assert.equal(GenesisArt.workBody('adult-coat','mine'),null);

// Regions share one decoded PNG, with exact per-region crop and bounds. A bad
// region must not poison valid regions of the same image.
const images=[];class Image{constructor(){images.push(this)}set src(value){this.url=value}}
const definition={enabled:true,src:'room.png',imageWidth:384,imageHeight:240,frameWidth:192,frameHeight:96,columns:1,rows:1,anchorX:0,anchorY:0};
const a=GenesisAssets.create({rooms:{left:definition,right:{...definition,sourceX:192},bad:{...definition,sourceX:250}}},Image);
a.preload();assert.equal(images.length,1);images[0].naturalWidth=384;images[0].naturalHeight=240;images[0].onload();
const calls=[],ctx={drawImage(...args){calls.push(args)}};
assert(a.frame(ctx,'rooms','right',0,0,0,0,192,96));assert.deepEqual(calls[0].slice(1,5),[192,0,192,96]);
assert.equal(a.get('rooms','bad'),null);assert(a.get('rooms','left'));assert.equal(a.audit().error,1);
// Static objects draw the complete PNG, with contain sizing and a fixed foot.
// A tall shelf and a wide rug must never become source-rectangle crops.
const wholeImages=[];class WholeImage{constructor(){wholeImages.push(this)}set src(value){this.url=value}}
const objectDef={enabled:true,standalone:true,src:'shelf.png',frameWidth:192,frameHeight:128,columns:1,rows:1,anchorX:0,anchorY:0};
const whole=GenesisAssets.create({interiors:{shelf:objectDef,rug:{...objectDef,src:'rug.png',frameWidth:160,frameHeight:96}}},WholeImage);
whole.preload();wholeImages[0].naturalWidth=192;wholeImages[0].naturalHeight=128;wholeImages[0].onload();
wholeImages[1].naturalWidth=160;wholeImages[1].naturalHeight=96;wholeImages[1].onload();
const objectCalls=[],objectContext={drawImage(...args){objectCalls.push(args)}};
assert(whole.whole(objectContext,'interiors','shelf',48,96,192,96));
assert.equal(objectCalls[0].length,5);assert.deepEqual(objectCalls[0].slice(1),[72,96,144,96]);
assert(whole.whole(objectContext,'interiors','rug',288,240,384,240,.5));
assert.equal(objectCalls[1].length,5);assert.equal(objectCalls[1][1],288);assert.equal(objectCalls[1][3]/objectCalls[1][4],160/96);
assert(Math.abs(objectCalls[1][2]-244.8)<.001);assert(!a.whole(objectContext,'rooms','left',0,0,100,100));
console.log('atlas regions share images, bounds errors stay local, visual pause/resume, transient work and portraits: passed');
