const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const path=require('node:path'),http=require('node:http'),fs=require('node:fs');
(async()=>{
 const root=path.resolve('.'),server=http.createServer((req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'};res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)}catch{res.writeHead(404).end()}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.waitForFunction(()=>assets.audit().loading===0);
  const report=await page.evaluate(()=>{
   paused=true;
   const result={audit:assets.audit(),characters:[],materials:[]};
   for(const id of ['adult','adult-npc','farmer','woodcutter','miner','merchant','child','elder','adult-coat']){
    const definition=GENESIS_ASSETS.characters[id];if(!definition?.enabled)continue;
    const asset=assets.get('characters',id);if(!asset)throw Error(id+' 無法載入');
    const canvas=document.createElement('canvas');canvas.width=32;canvas.height=48;const g=canvas.getContext('2d'),rows=[];
    for(let row=0;row<4;row++){
     const hashes=[],bottoms=[];
     for(let column=0;column<4;column++){
      g.clearRect(0,0,32,48);g.drawImage(asset.image,column*32,row*48,32,48,0,0,32,48);
      const pixels=g.getImageData(0,0,32,48).data;let opaque=0,bottom=-1,hash=2166136261;
      for(let i=0;i<pixels.length;i++){hash=Math.imul(hash^pixels[i],16777619)>>>0;if(i%4===3&&pixels[i]>0){opaque++;bottom=Math.max(bottom,Math.floor(i/4/32))}}
      if(opaque===0||opaque>=32*48*.9)throw Error(id+' 缺少人物或透明背景');
      hashes.push(hash);bottoms.push(bottom);
     }
     if(new Set(hashes).size<2)throw Error(id+' 方向 '+row+' 沒有動畫變化');
     if(Math.max(...bottoms)-Math.min(...bottoms)>3)throw Error(id+' 腳底影格不穩定');
     rows.push({uniqueFrames:new Set(hashes).size,bottoms,signature:hashes.join(',')});
    }
    if(new Set(rows.map(r=>r.signature)).size!==4)throw Error(id+' 四方向重複');
    result.characters.push({id,rows});
   }
   for(const [group,ids] of Object.entries({terrain:['grass-original','soil-original','road-original','rock-original','crops-original','water-original','tree-original','pine-original','tree-snow-original','pine-snow-original'],buildings:['bakery-original','smith-original','market-original','tailor-original','inn-original','library-original','school-original','clinic-original','hall-original']})){
    for(const id of ids){
     const asset=assets.get(group,id);if(!asset)throw Error(id+' 尚未正式接收／啟用');
     const d=asset.def,canvas=document.createElement('canvas');canvas.width=d.frameWidth;canvas.height=d.frameHeight;const g=canvas.getContext('2d'),hashes=[],seams=[];
     for(let frame=0;frame<d.columns;frame++){
      g.clearRect(0,0,canvas.width,canvas.height);g.drawImage(asset.image,frame*d.frameWidth,0,d.frameWidth,d.frameHeight,0,0,canvas.width,canvas.height);
      const data=g.getImageData(0,0,canvas.width,canvas.height).data;let opaque=0,hash=2166136261;
      for(let i=0;i<data.length;i++){hash=Math.imul(hash^data[i],16777619)>>>0;if(i%4===3&&data[i]>0)opaque++}
      if(!opaque)throw Error(id+' 是空圖');
      if(group==='buildings'||id.startsWith('tree')||id.startsWith('pine')){if(opaque>=canvas.width*canvas.height*.95)throw Error(id+' 未正確去背')}
      if(['grass-original','soil-original','road-original','water-original'].includes(id)&&opaque!==canvas.width*canvas.height)throw Error(id+' 地面有透明缺口');
      let seam=0;
      for(let k=0;k<canvas.height;k++)for(let c=0;c<3;c++)seam+=Math.abs(data[(k*canvas.width)*4+c]-data[(k*canvas.width+canvas.width-1)*4+c]);
      seams.push(seam/(canvas.height*3));hashes.push(hash);
     }
     if(d.columns>1&&new Set(hashes).size!==d.columns)throw Error(id+' 圖集缺少不同影格／階段');
     if(['grass-original','soil-original','road-original','water-original'].includes(id)&&Math.max(...seams)>45)throw Error(id+' 平鋪接縫過於明顯');
     result.materials.push({group,id,frames:d.columns,seamMean:seams.map(n=>Math.round(n*100)/100)});
    }
   }
   // Check actual engine order: a resident north of a tree is behind it; one
   // south of that tree is in front. The same renderer is used during gameplay.
   init();paused=true;cam={x:24,y:12,z:1};selected=null;for(const tile of world)tile.type='grass';
   const actor=npcs[0];actor.age=25;actor.shop=null;actor.coat=false;actor.job='農夫';npcs=[actor];
   at(24,12).type='tree';at(24,12).shade=.5;invalidate();
   const image=assets.get('terrain','tree-original').image,portrait=assets.get('characters','farmer').image,original=ctx.drawImage,order=[];
   ctx.drawImage=function(source,...args){if(source===image)order.push('tree');if(source===portrait)order.push('resident');return original.call(this,source,...args)};
   try{
    actor.x=24;actor.y=11;motion.reset();draw();if(order.indexOf('resident')>=order.lastIndexOf('tree'))throw Error('北側人物遮擋次序錯誤');
    order.length=0;actor.y=13;motion.reset();draw();if(order.indexOf('resident')<=order.indexOf('tree'))throw Error('南側人物遮擋次序錯誤');
   }finally{ctx.drawImage=original}
   result.depthOrder='passed';
   const selectedImages=[],drawImage=ctx.drawImage;
   ctx.drawImage=function(image,...args){selectedImages.push(image);return drawImage.call(this,image,...args)};
   try{
    actor.coat=true;weather='snow';person(actor,'#fff');if(!selectedImages.includes(assets.get('characters','adult-coat').image))throw Error('寒冷時未顯示冬裝動畫');
    selectedImages.length=0;weather='clear';person(actor,'#fff');if(!selectedImages.includes(assets.get('characters','farmer').image))throw Error('暖季未恢復職業服裝');
   }finally{ctx.drawImage=drawImage}
   result.seasonalOutfit='passed';

   cam={x:W/2,y:H/2,z:.3};const stateBeforeDraw=JSON.stringify(snapshot());draw();const builds=overviewGroundStats.builds;draw();if(JSON.stringify(snapshot())!==stateBeforeDraw)throw Error('繪圖改動世界存檔');if(overviewGroundStats.builds!==builds)throw Error('總覽快取重複重建');at(30,10).type='road';invalidate(false);draw();if(overviewGroundStats.builds<=builds)throw Error('總覽快取未隨地形更新');result.groundCache='passed';
   return result;
  });
  assert.equal(report.audit.error,0);assert.equal(report.audit.waiting,0);assert(report.characters.some(c=>c.id==='adult-npc'));
  assert.deepEqual(errors,[]);if(process.env.ART_AUDIT_PATH)fs.writeFileSync(process.env.ART_AUDIT_PATH,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
