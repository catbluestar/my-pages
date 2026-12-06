'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),journey=require('./helpers/player-journey.cjs');
(async()=>{
 const out=process.env.INTERIOR_SCREENSHOTS||path.resolve('../scene-finish-review-v0211/browser');fs.mkdirSync(out,{recursive:true});const report={rooms:[],scope:'exact accepted material composition and genuine input; room choice isolates rendering, not an entry simulation'};
 const s=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=s;
 try{
  await journey.pause(page);await page.locator('#jumpSettings > summary').click();await page.locator('#jumpDays').fill('10');await page.locator('#jump').click();await page.waitForFunction(()=>!jumping&&$('jumpNotice').textContent.startsWith('完成'));await journey.pause(page);report.normalResidents=await page.evaluate(()=>npcs.length);assert(report.normalResidents>=20&&report.normalResidents<=50);
  for(const type of ['bakery','smith','market','tailor','inn','library','school','clinic']){
   const row=await page.evaluate(type=>{
    const a=assets.get('interiors',type+'-trim'),d=a.def,horizontal=interiorTrimSurface(a,false),vertical=interiorTrimSurface(a,true),original=document.createElement('canvas');original.width=d.frameWidth;original.height=Math.min(16,d.frameHeight);const g=original.getContext('2d');g.drawImage(a.image,d.sourceX||0,d.sourceY||0,original.width,original.height,0,0,original.width,original.height);
    const src=g.getImageData(0,0,original.width,original.height).data,h=horizontal.getContext('2d').getImageData(0,0,horizontal.width,horizontal.height).data,v=vertical.getContext('2d').getImageData(0,0,vertical.width,vertical.height).data;
    for(let y=0;y<original.height;y++)for(let x=0;x<original.width;x++)for(let k=0;k<4;k++){
     const p=(y*original.width+x)*4+k,q=(x*vertical.width+original.height-y-1)*4+k;if(h[p]!==src[p]||v[q]!==src[p])throw Error('trim texture recolored/resampled '+type);
    }
    if(interiorTrimSurface(a,false)!==horizontal||interiorTrimSurface(a,true)!==vertical||interiorTrimSurfaces.get(a.image).size>4)throw Error('trim cache not stable/bounded');
    prepareMapSurface();worldPixelGrid.scale=mapSurface.scale;worldPixelGrid.x=worldPixelGrid.y=0;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#ff00ff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();tileInterior(type,'trim',0,0,20,576);
    const colors=new Set();for(let i=0;i<src.length;i+=4)colors.add([...src.slice(i,i+4)].join(','));const p=ctx.getImageData(1,1,Math.floor(20*mapSurface.scale)-2,canvas.height-2).data;let foreign=0;for(let i=0;i<p.length;i+=4)if(!colors.has([...p.slice(i,i+4)].join(',')))foreign++;if(foreign)throw Error('backing color/gap inside vertical trim '+type+' '+foreign);
    const id=Object.keys(shops).find(id=>kind(id)===type);if(!id)throw Error('missing naturally built shop '+type);mode='player';room={id,x:9,y:6};indoorMotion.reset();const before=JSON.stringify(snapshot());const rng=Math.random;Math.random=()=>{throw Error('interior consumed world RNG')};try{draw()}finally{Math.random=rng}if(JSON.stringify(snapshot())!==before)throw Error('trim rendering changed world');
    return {type,sourceStrip:[horizontal.width,horizontal.height],vertical:[vertical.width,vertical.height],exactRGBA:true,cached:true,foreignBorderPixels:foreign,worldUnchanged:true};
   },type);report.rooms.push(row);await page.locator('#map').screenshot({path:path.join(out,'room-'+type+'.png')});
  }
  assert.deepEqual(s.errors,[]);assert.deepEqual(s.httpErrors,[]);report.url=s.url;report.errors=s.errors;report.httpErrors=s.httpErrors;
 }finally{await s.close()}
 const mobile=await require('./helpers/browser-session.cjs').open({seed:7,viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=mobile.page;
 try{
  await journey.pause(p);const god=await p.evaluate(()=>({...cam})),start=await journey.point(p);await p.locator('#mode').click();await p.waitForFunction(()=>mode==='player'&&!transitioning);assert.equal(await p.evaluate(()=>cam.z),3);
  const scale=await p.evaluate(()=>({cssWidth:canvas.getBoundingClientRect().width,zoom:cam.z,tileCSS:S*cam.z*canvas.getBoundingClientRect().width/960}));assert(scale.tileCSS>=25);await p.locator('#map').screenshot({path:path.join(out,'mobile-arrival-3.png')});
  await p.locator('#zoomOut').click();assert((await p.evaluate(()=>cam.z))<3);await p.locator('#zoomIn').click();assert(Math.abs((await p.evaluate(()=>cam.z))-3)<1e-9,'plus increases zoom instead of reducing an over-limit default');await p.locator('#map').focus();await journey.step(p,'d');assert.notDeepEqual(await journey.point(p),start);
  const saved=await p.evaluate(()=>({x:player.x,y:player.y,gold:player.gold,food:player.food}));await p.locator('#openSaves').click();await p.locator('#saveSlot').selectOption('slot2');await p.locator('#saveName').fill('窄版近景');await p.locator('#save').click();await p.waitForFunction(()=>$('saveStatus').textContent.includes('儲存成功'));await p.getByRole('button',{name:'關閉存檔管理'}).click();await p.locator('#zoomOut').click();
  await p.locator('#openSaves').click();await p.locator('#load').click();await p.waitForFunction(()=>$('saveStatus').textContent==='讀取成功');await p.getByRole('button',{name:'關閉存檔管理'}).click();assert.equal(await p.evaluate(()=>cam.z),3);assert.deepEqual(await p.evaluate(()=>({x:player.x,y:player.y,gold:player.gold,food:player.food})),saved);
  await p.locator('#mode').click();await p.waitForFunction(()=>mode==='god'&&!transitioning);assert.deepEqual(await p.evaluate(()=>({...cam})),god);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(mobile.errors,[]);assert.deepEqual(mobile.httpErrors,[]);report.mobile={...scale,actualWASD:true,zoomButtons:true,saveLoad:true,exactGodCameraRestore:true,source:'390px Chromium touch emulation, not physical device'};
 }finally{await mobile.close()}
 report.status='passed';fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
