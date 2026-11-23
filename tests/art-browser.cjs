const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const pendingAllowed=process.env.ART_ALLOW_PENDING==='1';
(async()=>{
 const root=process.cwd(),server=http.createServer((req,res)=>{
  try{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));
   if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error();
   res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.png':'image/png','.css':'text/css'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end()}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
  const page=await browser.newPage({viewport:{width:1200,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>assets.audit().loading===0);
  const toolReference=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/tool-anchor-reference.json'),'utf8'));
  const objectReviews=JSON.parse(fs.readFileSync(path.join(root,'assets/object-reviews.json'),'utf8')).items;
  for(const review of objectReviews)if(review.status==='accepted')assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,review.file))).digest('hex'),review.sha256,'review is stale for '+review.id);
  const report=await page.evaluate(({allowPending,toolReference,objectReviews})=>{
   paused=true;const files=[],regions=[];
   function foregroundParts(data,width,height){
    const seen=new Uint8Array(width*height),parts=[];
    for(let start=0;start<seen.length;start++)if(!seen[start]&&data[start*4+3]>32){
     const queue=[start];seen[start]=1;let minX=width,minY=height,maxX=-1,maxY=-1,count=0;
     while(queue.length){const p=queue.pop(),x=p%width,y=Math.floor(p/width);count++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy,q=yy*width+xx;if(xx>=0&&yy>=0&&xx<width&&yy<height&&!seen[q]&&data[q*4+3]>32){seen[q]=1;queue.push(q)}}
     }
     parts.push({count,minX,minY,maxX,maxY});
    }
    parts.sort((a,b)=>b.count-a.count);
    return parts;
   }
   for(const spec of GENESIS_ART_FILES){
    const first=spec.regions[0],asset=assets.get(first.group,first.id);
    if(!asset){if(allowPending&&!GENESIS_ASSETS[first.group][first.id].enabled)continue;throw Error('未完成素材 '+spec.path)}
    if(asset.image.naturalWidth!==spec.width||asset.image.naturalHeight!==spec.height)throw Error('圖集尺寸 '+spec.path);
    for(const region of spec.regions){
     const d=GENESIS_ASSETS[region.group][region.id],canvas=document.createElement('canvas');canvas.width=d.frameWidth;canvas.height=d.frameHeight;
     if(!d.enabled){if(allowPending)continue;throw Error('圖格尚未通過驗收 '+region.id)}
     if(d.standalone&&!objectReviews.some(r=>r.id===region.id&&r.file===d.src&&r.status==='accepted'&&r.original&&r.engineeringReview?.length))throw Error('完整原稿／結構／遊戲顯示尚未複驗 '+region.id);
     const g=canvas.getContext('2d'),hashes=[],bounds=[];let pixelsRead=0;
     for(let row=0;row<d.rows;row++)for(let col=0;col<d.columns;col++){
      g.clearRect(0,0,canvas.width,canvas.height);
      if(!assets.frame(g,region.group,region.id,col,row,d.anchorX,d.anchorY,d.frameWidth,d.frameHeight))throw Error('無法裁切 '+region.id);
      const data=g.getImageData(0,0,canvas.width,canvas.height).data;let opaque=0,hash=2166136261,minX=canvas.width,minY=canvas.height,maxX=-1,maxY=-1;
      for(let i=0;i<data.length;i++){
       hash=Math.imul(hash^data[i],16777619)>>>0;
       if(i%4===3&&data[i])opaque++;
       if(i%4===3&&data[i]>32){const p=(i-3)/4,x=p%canvas.width,y=Math.floor(p/canvas.width);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
      }
      if(!opaque&&!(region.id==='shore'&&col===0))throw Error('空白圖格 '+region.id+' '+col+','+row);
      if(spec.alpha&&region.group!=='interiors'&&opaque>=canvas.width*canvas.height*.98)throw Error('缺少清晰透明外緣 '+region.id+' '+col+','+row);
      if(d.safeInset)for(let yy=0;yy<canvas.height;yy++)for(let xx=0;xx<canvas.width;xx++){
       if((xx<d.safeInset||yy<d.safeInset||xx>=canvas.width-d.safeInset||yy>=canvas.height-d.safeInset)&&data[(yy*canvas.width+xx)*4+3])throw Error('前景缺邊或相鄰圖格污染 '+region.id+' '+col+','+row+' 邊界 '+xx+','+yy);
      }
      if(region.group==='characters'&&/work|adult-farm|adult-chop|adult-mine/.test(region.id)){
       const parts=foregroundParts(data,canvas.width,canvas.height);
       if(parts.slice(1).some(p=>p.count>=8&&p.maxX-p.minX+1>=8&&p.maxY-p.minY+1<=2&&p.maxY<canvas.height/2))throw Error('動作圖含相鄰圖格的孤立水平碎片 '+region.id+' '+col+','+row);
       if(region.id==='work-tools'){
        const p=parts[0],actual=[p.minX,p.minY,p.maxX,p.maxY],expected=toolReference.frames[row*4+col].bounds;
        if(actual.some((n,i)=>Math.abs(n-expected[i])>toolReference.tolerance))throw Error('工具比例或握持定位改變 '+col+','+row+' '+actual+' / '+expected);
       }
      }
      for(const [xx,yy] of d.opaquePoints||[])if(data[(yy*canvas.width+xx)*4+3]!==255)throw Error('家具布料內部被去背誤刪 '+region.id+' '+xx+','+yy);
      if((!spec.alpha||region.group==='interiors'&&/-(floor|wall|trim)$/.test(region.id))&&opaque!==canvas.width*canvas.height)throw Error('平鋪材質有透明缺口 '+region.id);
      if(region.id==='bridge'){
       const ends=col%2===0?[(16*canvas.width)*4+3,(16*canvas.width+canvas.width-1)*4+3]:[16*4+3,((canvas.height-1)*canvas.width+16)*4+3];
       if(ends.some(index=>data[index]<=32))throw Error('橋面在圖格邊界中斷 '+col);
      }
      hashes.push(hash);pixelsRead+=opaque;bounds.push([minX,minY,maxX,maxY]);
     }
     const minUnique=region.group==='effects'?2:d.columns;
     if(d.columns>1&&new Set(hashes).size<minUnique)throw Error('動畫／連接圖格缺乏變化 '+region.id);
     if(region.group==='effects'&&d.rows>1)for(let row=0;row<d.rows;row++)if(new Set(hashes.slice(row*d.columns,(row+1)*d.columns)).size<2)throw Error('生活動畫缺乏變化 '+region.id+' '+row);
     if(region.id==='work-tools')for(let row=0;row<d.rows;row++)if(new Set(hashes.slice(row*d.columns,(row+1)*d.columns)).size<4)throw Error('工具方向動作不足 '+row);
     if(region.group==='characters'&&d.rows===4){
      if(bounds.some(([left,top,right])=>left<=0||top<=0||right>=canvas.width-1))throw Error('人物或工具碰到來源格上方／側邊 '+region.id);
      const rows=Array.from({length:4},(_,row)=>hashes.slice(row*d.columns,(row+1)*d.columns));
      if(rows.some(row=>new Set(row).size!==4)||new Set(rows.map(row=>row.join(','))).size!==4)throw Error('角色四方向／四幀不足 '+region.id);
      const baseId=({'farmer-work':'farmer','woodcutter-work':'woodcutter','miner-work':'miner','adult-farm':'adult','adult-chop':'adult','adult-mine':'adult'})[region.id];
      if(baseId){
       const base=assets.get('characters',baseId),source=document.createElement('canvas');source.width=32;source.height=48;const bg=source.getContext('2d');
       for(let row=0;row<4;row++){
        bg.clearRect(0,0,32,48);bg.drawImage(base.image,0,row*48,32,48,0,0,32,48);const pixels=bg.getImageData(0,0,32,48).data;let top=48,bottom=-1;
        for(let i=3;i<pixels.length;i+=4)if(pixels[i]>32){const y=Math.floor(i/4/32);top=Math.min(top,y);bottom=Math.max(bottom,y)}
        const tallest=Math.max(...bounds.slice(row*4,row*4+4).map(b=>b[3]-b[1]+1))*48/(d.referenceHeight??d.frameHeight);
        if(tallest<(bottom-top+1)*.85)throw Error('工作圖整體人物縮小 '+region.id+' '+row);
        if(baseId==='adult'){
         g.clearRect(0,0,canvas.width,canvas.height);g.drawImage(asset.image,0,row*d.frameHeight,d.frameWidth,d.frameHeight,0,0,d.frameWidth,d.frameHeight);
         const working=g.getImageData(0,0,canvas.width,canvas.height).data;let count=0,same=0;
         for(let yy=5;yy<16;yy++)for(let xx=8;xx<25;xx++){
          const a=(yy*32+xx)*4,b=((yy+16)*canvas.width+xx+8)*4;
          if(pixels[a+3]>32){count++;if([0,1,2,3].every(channel=>pixels[a+channel]===working[b+channel]))same++}
         }
         if(!count||same/count<.8)throw Error('工作時換成不同降臨者外觀 '+region.id+' '+row);
        }
       }
      }
     }
     if(region.group==='characters'&&d.rows===4||region.id==='caravan')for(let row=0;row<4;row++){
      const feet=bounds.slice(row*4,row*4+4).map(b=>b[3]);if(Math.max(...feet)-Math.min(...feet)>3)throw Error('腳底位置不穩定 '+region.id+' '+row);
      const walking=region.id==='caravan'||!/(work|adult-farm|adult-chop|adult-mine)/.test(region.id);
      if(walking){
       const boxes=bounds.slice(row*4,row*4+4),centers=boxes.map(b=>(b[0]+b[2])/2),widths=boxes.map(b=>b[2]-b[0]+1);
       if(Math.max(...centers)-Math.min(...centers)>6||Math.max(...widths)-Math.min(...widths)>8)throw Error('行走影格主體橫向抖動或比例跳動 '+region.id+' '+row);
      }
     }
     regions.push({id:region.id,frames:hashes.length,unique:new Set(hashes).size,pixelsRead,bounds});
    }
    files.push(spec.path);
   }
   const connections={};
   for(const type of ['fence','wall']){
    if(!assets.get('props',type)){if(allowPending)continue;throw Error('連接素材未完成 '+type)}
    const canvas=document.createElement('canvas');canvas.width=32;canvas.height=64;const g=canvas.getContext('2d'),hashes=[];
    for(let mask=0;mask<16;mask++){
     g.clearRect(0,0,32,64);drawConnectedProp(type,mask,0,32,32,g);
     const pixels=g.getImageData(0,0,32,64).data;let hash=2166136261;for(const value of pixels)hash=Math.imul(hash^value,16777619)>>>0;hashes.push(hash);
    }
    if(new Set(hashes).size!==16)throw Error('連接分段無法組成完整16種形狀 '+type);
    connections[type]=16;
   }
   return {files,regions,connections,audit:assets.audit(),coverage:assets.coverage()};
  },{allowPending:pendingAllowed,toolReference,objectReviews});
  if(process.env.ART_SCREENSHOTS&&await page.evaluate(()=>!!assets.get('characters','work-tools'))){
   for(let sheet=0;sheet<2;sheet++){
    await page.evaluate(sheet=>{
     const canvas=document.createElement('canvas');canvas.id='tool-overlay-review';canvas.width=640;canvas.height=936;canvas.style.cssText='position:fixed;top:0;left:0;z-index:99999;width:640px;height:936px';
     const g=canvas.getContext('2d');g.fillStyle='#304637';g.fillRect(0,0,640,936);g.imageSmoothingEnabled=false;g.fillStyle='#fff0c9';g.font='14px sans-serif';g.fillText('原人物＋工具層：相同像素密度、腳底對齊',12,22);
     const coat=assets.get('characters','adult-coat').image,tools=assets.get('characters','work-tools').image;
     for(let row=0;row<6;row++){
      const source=sheet*6+row,baseline=50+row*146+128;g.fillText('工具列 '+source,12,baseline-130);
      for(let col=0;col<4;col++){
       const x=130+col*120;g.drawImage(coat,0,source%4*48,32,48,x+16,baseline-96,64,96);
       g.drawImage(tools,col*48,source*64,48,64,x,baseline-128,96,128);
      }
     }
     document.body.append(canvas);
    },sheet);
    await page.locator('#tool-overlay-review').screenshot({path:path.join(process.env.ART_SCREENSHOTS,'tool-overlay-review-'+sheet+'.png')});
    await page.evaluate(()=>document.getElementById('tool-overlay-review').remove());
   }
  }
  await page.addScriptTag({path:path.join(root,'tests/fixtures/art-town.js')});
  const outdoor=await page.evaluate(()=>prepareArtTown());
  for(const [scene,sky,clock] of [['day','clear',24],['snow','snow',24],['drought','drought',24],['night','clear',78],['rain','rain',24],['walls','clear',24],['bridge','clear',24]]){
   await page.evaluate(({scene,sky,clock})=>{weather=sky;time=clock;weatherOverride={type:sky,until:minutes()+1440};cam=scene==='walls'?{x:47,y:7,z:1.7}:scene==='bridge'?{x:38,y:12,z:1.7}:{x:25,y:15,z:1.15};refresh();draw()},{scene,sky,clock});
   if(process.env.ART_SCREENSHOTS)await page.locator('#map').screenshot({path:path.join(process.env.ART_SCREENSHOTS,'art-town-'+scene+'.png')});
  }
  assert.equal(report.audit.error,0);if(!pendingAllowed)assert.equal(report.coverage.formalWaiting,0);
  if(process.env.ART_SCREENSHOTS){
   const shown=await page.evaluate(()=>{
    const asset=assets.get('ui','commission');if(!asset)return false;
    const canvas=document.createElement('canvas');canvas.id='art-detail-review';canvas.width=768;canvas.height=384;canvas.style.cssText='position:fixed;top:0;left:0;z-index:99999';
    const g=canvas.getContext('2d');g.fillStyle='#304537';g.fillRect(0,0,768,384);g.imageSmoothingEnabled=false;g.drawImage(asset.image,0,0,768,384);document.body.append(canvas);return true;
   });
   if(shown){await page.locator('#art-detail-review').screenshot({path:path.join(process.env.ART_SCREENSHOTS,'ui-icons-detail.png')});await page.evaluate(()=>document.getElementById('art-detail-review').remove())}
  }
  const playback=await page.evaluate(allowPending=>{
   const required=['adult-mine','woodcutter-work','work-tools'];
   if(required.some(id=>!assets.get('characters',id)))return allowPending?'pending':(()=>{throw Error('工作動作未交付')})();
   init();paused=true;mode='player';weather='clear';player.x=24;player.y=12;player.energy=10;player.coat=false;at(25,12).type='rock';invalidate();
   art.tick(0,false);art.tick(125,false);const oreBefore=player.ore;act('mine');
   if(player.ore!==oreBefore+1)throw Error('原採礦行為更動');
   const used=[],calls=[],original=ctx.drawImage;ctx.drawImage=function(image,...args){used.push(image);calls.push([image,...args]);return original.call(this,image,...args)};
   try{
    sprite(player,0,0,S,false,'down');if(!used.includes(assets.get('characters','adult-mine').image))throw Error('玩家成功工作未用專用動畫');
    const workCall=calls.find(call=>call[0]===assets.get('characters','adult-mine').image);
    if(workCall[7]!==24||workCall[8]!==32||workCall[6]+workCall[8]!==24)throw Error('擴大工作畫布改變像素密度或腳底位置');
    used.length=0;const worker=npcs[0];worker.age=30;worker.job='伐木工';worker.shop=null;worker.coat=false;worker.x=23;worker.y=12;worker.action='採集木材';at(23,13).type='tree';
    sprite(worker,0,0,S,false,'down');if(!used.includes(assets.get('characters','woodcutter-work').image))throw Error('NPC未顯示實際工作動作');
    used.length=0;worker.coat=true;weather='snow';sprite(worker,0,0,S,false,'down');
    if(!used.includes(assets.get('characters','adult-coat').image)||!used.includes(assets.get('characters','work-tools').image))throw Error('冬裝工作丟失衣服或工具');
    for(let i=0;i<5;i++)sprite(player,0,0,S,false,'down');if(player.ore!==oreBefore+1)throw Error('播放動畫重複產出資源');
   }finally{ctx.drawImage=original}
   art.reset();player.energy=0;act('mine');if(art.action(player,false))throw Error('失敗工作仍觸發動作');
   return 'passed';
  },pendingAllowed);
  if(process.env.ART_SCREENSHOTS&&playback==='passed'){
   await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.id='work-detail-review';canvas.width=640;canvas.height=936;canvas.style.cssText='position:fixed;top:0;left:0;z-index:99999';
    const g=canvas.getContext('2d');g.fillStyle='#263c31';g.fillRect(0,0,640,936);g.imageSmoothingEnabled=false;g.fillStyle='#fff0c9';g.font='14px sans-serif';
    g.fillText('行走原圖與工作四幀：相同原生像素倍率、腳底對齊',12,22);
    for(const [row,[id,base]] of [['farmer-work','farmer'],['woodcutter-work','woodcutter'],['miner-work','miner'],['adult-farm','adult'],['adult-chop','adult'],['adult-mine','adult']].entries()){
     const baseline=50+row*146+128;g.fillText(id,12,baseline-130);
     const original=assets.get('characters',base).image,work=assets.get('characters',id).image;
     g.drawImage(original,0,0,32,48,28,baseline-96,64,96);
     for(let col=0;col<4;col++)g.drawImage(work,col*48,0,48,64,130+col*120,baseline-128,96,128);
    }
    document.body.append(canvas);
   });
   await page.locator('#work-detail-review').screenshot({path:path.join(process.env.ART_SCREENSHOTS,'work-animation-review.png')});
   await page.evaluate(()=>document.getElementById('work-detail-review').remove());
  }
  const icons=await page.evaluate(allowPending=>{
   mode='god';controls();refreshArtUI();
   if(!assets.get('ui','save'))return allowPending?'pending':(()=>{throw Error('UI圖示未交付')})();
   const button=document.getElementById('openSaves');if(!getComputedStyle(button,'::before').backgroundImage.includes('/ui/icons.png'))throw Error('UI圖集未套用');
   if(!button.textContent.includes('存檔管理'))throw Error('圖示取代了可存取文字');return 'passed';
  },pendingAllowed);
  // Exercise all eight unchanged collision grids and real room rendering.
  const rooms=await page.evaluate(allowPending=>{
   const rooms=[];mode='player';
   const oldRoom=room;
   for(const type of ['bakery','smith','market','tailor','inn','library','school','clinic']){
    shops[type]={type,city:'capital',x:24,y:13,owner:null,cash:0,sales:0,stock:{}};
    room={id:type,x:9,y:10};const original=ctx.drawImage,draws=[];
    ctx.drawImage=function(...args){draws.push(args);return original.apply(this,args)};
    try{draw()}finally{ctx.drawImage=original}
    for(const slot of Object.keys(interiorObjects)){
     const item=assets.get('interiors',type+'-'+slot);
     if(!item){if(allowPending)continue;throw Error('獨立完整物件未交付 '+type+'-'+slot)}
     const calls=draws.filter(call=>call[0]===item.image);
     if(!item.def.standalone||!calls.length||calls.some(call=>call.length!==5||Math.abs(call[3]/call[4]-item.image.naturalWidth/item.image.naturalHeight)>.000001||call[1]<0||call[2]<0||call[1]+call[3]>canvas.width+.001||call[2]+call[4]>canvas.height+.001))throw Error('室內物件仍被裁切、拉伸或超出畫布 '+type+'-'+slot);
    }
    if(roomWalk(7,4)||roomWalk(2,2)||!roomWalk(9,5)||!roomWalk(9,10))throw Error('室內碰撞更動 '+type);
    rooms.push(type);
   }
   room=oldRoom;return rooms;
  },pendingAllowed);
  for(const type of rooms){await page.evaluate(type=>{room={id:type,x:9,y:6};refresh();draw()},type);if(process.env.ART_SCREENSHOTS)await page.locator('#map').screenshot({path:path.join(process.env.ART_SCREENSHOTS,'interior-'+type+'.png')})}
  assert(await page.evaluate(()=>document.getElementById('sceneBadge').getBoundingClientRect().top>=document.getElementById('map').getBoundingClientRect().bottom),'scene status must not cover artwork');
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{room=null;mode='player';controls();document.getElementById('tab-life').click();refresh()});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile art/icons must not overflow');
  assert.deepEqual(errors,[]);console.log(JSON.stringify({files:report.files.length,regions:report.regions.length,outdoor,rooms,playback,icons,audit:report.audit,coverage:report.coverage}));
  if(process.env.ART_AUDIT_PATH)fs.writeFileSync(process.env.ART_AUDIT_PATH,JSON.stringify(report,null,2)+'\n');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
