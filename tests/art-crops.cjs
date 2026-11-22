// Inspect every PNG and every registered crop with padding on all four sides.
// This renders QA boards only; it never edits or re-encodes source artwork.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=process.cwd(),output=process.env.ART_SCREENSHOTS||path.resolve('../art-crop-review');
const files=fs.readdirSync(path.join(root,'assets'),{recursive:true}).filter(p=>p.endsWith('.png')).map(p=>'assets/'+p.replaceAll(path.sep,'/')).sort();
(async()=>{
 const server=http.createServer((req,res)=>{try{
  const pathname=new URL(req.url,'http://localhost').pathname,file=path.resolve(root,'.'+(pathname==='/'?'/index.html':decodeURIComponent(pathname)));
  if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error();
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(404).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
  const page=await browser.newPage({viewport:{width:1240,height:1160}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>assets.audit().loading===0);
  const report=await page.evaluate(async({files,pendingAllowed})=>{
   paused=true;const images=new Map(),entries=[],crops=[],pending=[];
   for(const src of files){const image=new Image();image.src=src;await image.decode();images.set(src,image)}
   for(const [group,definitions] of Object.entries(GENESIS_ASSETS))for(const [id,d] of Object.entries(definitions)){
    if(!d.enabled)pending.push(group+'/'+id);
    if(!images.has(d.src)){if(pendingAllowed&&!d.enabled)continue;throw Error('來源PNG不存在 '+d.src)}
    if(images.get(d.src).naturalWidth!==(d.imageWidth??d.frameWidth*d.columns)||images.get(d.src).naturalHeight!==(d.imageHeight??d.frameHeight*d.rows)){
     if(pendingAllowed&&!d.enabled)continue;throw Error('圖集尺寸不符 '+id);
    }
    const signature=[d.src,d.sourceX||0,d.sourceY||0,d.frameWidth,d.frameHeight,d.columns,d.rows].join(':');
    if(entries.some(e=>e.signature===signature))continue;
    entries.push({signature,group,id,d});
   }
   if(pending.length&&!pendingAllowed)throw Error('尚未完成的裁切 '+pending.join(','));
   const used=new Set(entries.map(e=>e.d.src));
   for(const [src,image] of images)if(!used.has(src))entries.push({group:'standalone',id:src,d:{src,frameWidth:image.naturalWidth,frameHeight:image.naturalHeight,columns:1,rows:1}});
   let board=null,g=null,boardNo=0,x=12,y=42,rowHeight=0;
   function nextBoard(){
    board=document.createElement('canvas');board.id='crop-board-'+(++boardNo);board.width=1200;board.height=1100;board.style.cssText='width:1200px;height:1100px;display:block';
    g=board.getContext('2d');g.imageSmoothingEnabled=false;g.fillStyle='#23372c';g.fillRect(0,0,1200,1100);g.fillStyle='#fff0c9';g.font='15px sans-serif';g.fillText('GENESIS 四邊裁切檢視 '+boardNo+' · 邊框外保留留白；#編號對應報告',12,25);
    document.body.append(board);x=12;y=42;rowHeight=0;
   }
   for(const {group,id,d} of entries)for(let row=0;row<d.rows;row++)for(let col=0;col<d.columns;col++){
    const image=images.get(d.src),fw=d.frameWidth,fh=d.frameHeight,sx=(d.sourceX||0)+col*fw,sy=(d.sourceY||0)+row*fh;
    if(!image||sx<0||sy<0||sx+fw>image.naturalWidth||sy+fh>image.naturalHeight)throw Error('越界裁切 '+id);
    const canvas=document.createElement('canvas');canvas.width=fw;canvas.height=fh;const c=canvas.getContext('2d');c.drawImage(image,sx,sy,fw,fh,0,0,fw,fh);
    const data=c.getImageData(0,0,fw,fh).data,edges={left:0,right:0,top:0,bottom:0};let minX=fw,minY=fh,maxX=-1,maxY=-1;
    for(let yy=0;yy<fh;yy++)for(let xx=0;xx<fw;xx++)if(data[(yy*fw+xx)*4+3]>32){
     minX=Math.min(minX,xx);minY=Math.min(minY,yy);maxX=Math.max(maxX,xx);maxY=Math.max(maxY,yy);
     if(xx===0)edges.left++;if(xx===fw-1)edges.right++;if(yy===0)edges.top++;if(yy===fh-1)edges.bottom++;
    }
    const tile=group==='terrain'&&/grass|soil|road|water|sand|shore/.test(id)||group==='interiors'&&/-(floor|wall|trim)$/.test(id)||group==='props'&&['fence','wall','bridge'].includes(id);
    const suspect=Object.entries(edges).filter(([edge,count])=>count&&!tile&&!(edge==='bottom'&&d.anchorY===fh)).map(([edge])=>edge);
    const item={index:crops.length+1,src:d.src,group,id,col,row,source:[sx,sy,fw,fh],bounds:maxX<0?null:[minX,minY,maxX,maxY],edges,suspect,board:0};
    const scale=2,w=Math.max(100,fw*scale+20),h=fh*scale+42;
    if(!board)nextBoard();if(x+w>1188){x=12;y+=rowHeight+8;rowHeight=0}if(y+h>1088)nextBoard();
    item.board=boardNo;item.reviewRect=[x,y,w,h];crops.push(item);
    for(let yy=0;yy<fh*scale;yy+=8)for(let xx=0;xx<fw*scale;xx+=8){g.fillStyle=(xx/8+yy/8)%2?'#40574a':'#33483b';g.fillRect(x+10+xx,y+26+yy,Math.min(8,fw*scale-xx),Math.min(8,fh*scale-yy))}
    g.drawImage(canvas,x+10,y+26,fw*scale,fh*scale);g.strokeStyle=suspect.length?'#e79b72':'#89a99b';g.strokeRect(x+9.5,y+25.5,fw*scale+1,fh*scale+1);
    g.fillStyle='#fff0c9';g.font='11px sans-serif';g.fillText('#'+item.index+' '+id+' '+col+','+row,x+2,y+13,w-4);
    x+=w+8;rowHeight=Math.max(rowHeight,h);
   }
   return {pngFiles:files.length,registeredImages:used.size,standaloneFiles:files.filter(f=>!used.has(f)),boards:boardNo,pending,crops};
  },{files,pendingAllowed:process.env.ART_ALLOW_PENDING==='1'});
  fs.mkdirSync(output,{recursive:true});
  const boardStyle=await page.addStyleTag({content:'body> *:not([id^="crop-board-"]){display:none!important}body{margin:0;background:#23372c}'});
  for(let i=1;i<=report.boards;i++)await page.locator('#crop-board-'+i).screenshot({path:path.join(output,'crop-review-'+String(i).padStart(2,'0')+'.png')});
  await boardStyle.evaluate(node=>node.remove());await page.addStyleTag({content:'[id^="crop-board-"]{display:none!important}'});
  report.ui=[];
  for(const width of [1200,768,390,320]){
   await page.setViewportSize({width,height:1000});
   await page.evaluate(()=>{room=null;mode='player';controls();refresh();document.getElementById('tab-life').click()});
   const ui=await page.evaluate(()=>{
    const icons=[...document.querySelectorAll('.art-icon-label')].filter(node=>node.getClientRects().length);
    for(const node of icons)if(parseFloat(getComputedStyle(node,'::before').width)<18)throw Error('圖示寬度被布局壓縮 '+node.id);
    for(const id of ['tools','panel-life']){const node=document.getElementById(id);if(node.scrollWidth>node.clientWidth+1)throw Error('介面內部橫向裁切 '+id+' '+node.scrollWidth+'/'+node.clientWidth)}
    return {width:innerWidth,visibleIcons:icons.length};
   });report.ui.push(ui);
   for(const [label,selector] of [['controls','#tools'],['tabs','.tabs'],['life','#panel-life']])await page.locator(selector).screenshot({path:path.join(output,'ui-crop-'+width+'-'+label+'.png')});
  }
  fs.writeFileSync(path.join(output,'crop-review.json'),JSON.stringify(report,null,2)+'\n');assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pngFiles:report.pngFiles,registeredImages:report.registeredImages,crops:report.crops.length,boards:report.boards,pending:report.pending.length,ui:report.ui,edgeReview:report.crops.filter(c=>c.suspect.length&&c.group!=='standalone').map(({index,id,src,col,row,suspect,board})=>({index,id,src,col,row,suspect,board}))}));
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
