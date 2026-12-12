'use strict';
/* GENESIS original pixel-art interior asset library. Screen tiles are 48px,
   independent of exterior tiles. Every branch has its own inventory and owner. */
const IW=20,IH=12,I=48;
const interiors={
bakery:{floor:['#a98258','#b58c60'],wall:'#d5aa78',trim:'#674531',rug:'#b66a49',left:'bread',right:'oven',extra:'flour',counter:'bread'},
smith:{floor:['#747978','#848b86'],wall:'#a9afab',trim:'#454c4c',rug:'#606d72',left:'tools',right:'forge',extra:'anvil',counter:'tools'},
market:{floor:['#ad966d','#bca47b'],wall:'#c5c1a0',trim:'#5b6646',rug:'#68865b',left:'produce',right:'crate',extra:'sacks',counter:'goods'},
tailor:{floor:['#b09174','#ba9d80'],wall:'#d9bec7',trim:'#694c69',rug:'#94668b',left:'fabric',right:'wardrobe',extra:'sewing',counter:'cloth'},
inn:{floor:['#a98560','#b79a73'],wall:'#d7bb85',trim:'#725337',rug:'#a27643',left:'bed',right:'bed',extra:'table',counter:'keys'},
library:{floor:['#9b8562','#ad9772'],wall:'#b2c1b3',trim:'#4c625a',rug:'#627e83',left:'books',right:'books',extra:'desk',counter:'books'},school:{floor:['#b29875','#c0a781'],wall:'#ddcf9d',trim:'#776344',rug:'#80926b',left:'classroom',right:'classroom',extra:'desk',counter:'books'},clinic:{floor:['#9bb1aa','#b0c3bb'],wall:'#d6e4d3',trim:'#58756c',rug:'#8aaca0',left:'bed',right:'medicine',extra:'desk',counter:'goods'}};
const furniture=[
{x:1,y:2,w:4,h:2,key:'left'},{x:15,y:2,w:4,h:2,key:'right'},
{x:2,y:6,w:3,h:2,key:'extra'},{x:15,y:6,w:3,h:2,key:'extra'},
{x:7,y:4,w:6,h:1,key:'counter'}];
function roomWalk(x,y){return x>=1&&x<=18&&y>=2&&y<=10&&!furniture.some(f=>x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h)&&!(x>=9&&x<=10&&y===3)}
function atCounter(){return room&&room.y===5&&room.x>=7&&room.x<=12}
function atDoor(){return room&&room.y===10&&room.x>=9&&room.x<=10}
function ownerPresent(id){let sh=shops[id],n=sh&&npcIndex.get(sh.owner);return !!(n&&atApproachTarget(n,sh)&&n.shop===id&&n.action.startsWith('經營')&&shopOpen(id))}
const homeIndoorActions=new Set(['回家休息','休息','清晨在家休息','在家準備出門','返家陪伴家人','病中居家休養','減少聚集・輪休']);
function npcIndoorTarget(n){
 const sh=n.shop&&shops[n.shop];
 if(sh&&sh.owner===n.id&&atApproachTarget(n,sh)&&n.action.startsWith('經營')&&shopOpen(n.shop))return sh;
 // Houses use an adjacent entrance tile for navigation. Hide only after the
 // last visual step reaches it; derive presence so existing saves need no flag.
 const home=n.home;
 return home&&homeIndoorActions.has(n.action)&&inside(home.x,home.y)&&at(home.x,home.y)?.type==='house'&&atApproachTarget(n,home)?home:null;
}
function indoorNPC(n,sample=null){return !!npcIndoorTarget(n)&&!sample?.moving}
function hideSceneTransition(){const fade=$('sceneFade');fade.classList.remove('visible');fade.replaceChildren();fade.setAttribute('aria-hidden','true');fade.removeAttribute?.('role');fade.style.removeProperty?.('--arrival-progress')}
function clearRoom(){resetVillageGuide();playerShopCache=null;playerInput.clear();transitionToken++;transitioning=false;worldTransition=null;room=null;roomMessage='';openShop=null;shopSignature='';if($('shop').open)$('shop').close();hideSceneTransition()}
function presentationFrame(callback){if(window.requestAnimationFrame)return window.requestAnimationFrame(callback);return setTimeout(()=>callback(performance.now()),16)}
function paintedFrame(){return new Promise(resolve=>presentationFrame(()=>presentationFrame(resolve)))}
async function sceneTransition(label,change){
 if(transitioning)return false;playerInput.clear();art.cancel(player);const token=++transitionToken,before={mode,room,cam:{...cam},godCamera};transitioning=true;
 const fade=$('sceneFade');fade.classList.remove('world-flight');fade.textContent=label;fade.setAttribute('aria-hidden','false');fade.setAttribute('role','status');fade.classList.add('visible');
 try{
  await paintedFrame();await new Promise(r=>setTimeout(r,250));if(token!==transitionToken)return false;
  change();controls();refresh();draw();fade.classList.remove('visible');await new Promise(r=>setTimeout(r,250));if(token!==transitionToken)return false;return true;
 }catch(error){if(token===transitionToken){({mode,room,cam,godCamera}=before);note('場景切換未完成，已保留原位置');playerMessage('切換未完成，請再試一次。')}return false}
 finally{if(token===transitionToken){transitioning=false;hideSceneTransition();canvas.focus({preventScroll:true});renderPlayerExperienceUI()}}
}
function playerLanding(){
 const valid=p=>inside(p.x,p.y)&&walk(p.x,p.y)&&around(p).length>0;
 if(valid(player))return {x:player.x,y:player.y,relocated:false};
 for(let r=1;r<=6;r++)for(let dx=-r;dx<=r;dx++){const dy=r-Math.abs(dx);for(const y of dy?[player.y-dy,player.y+dy]:[player.y]){const p={x:player.x+dx,y};if(valid(p))return {...p,relocated:true}}}
 let best=null,distance=Infinity;const consider=p=>{if(!valid(p))return;const d=Math.abs(p.x-player.x)+Math.abs(p.y-player.y);if(d<distance){best={x:p.x,y:p.y,relocated:true};distance=d}};
 for(const i of ensureWorldIndex().cells('road'))consider({x:i%W,y:Math.floor(i/W)});
 if(!best)for(const n of npcs)consider(n);
 if(!best)for(const c of Object.values(cities)){consider(c);for(const p of around(c))consider(p)}
 return best;
}
function skipWorldTransition(){if(!worldTransition)return false;worldTransition.skip=true;return true}
function cameraTransition(kind,label,to,change){
 if(transitioning||jumping||simulationBusy)return Promise.resolve(false);
 const token=++transitionToken,from={...cam},before={mode,room,cam:{...cam},godCamera};playerInput.clear();art.cancel(player);playerFeedback.until=0;transitioning=true;
 const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,duration=reduced?0:900;
 worldTransition={kind,from,to:{...to},progress:0,skip:false};
 const fade=$('sceneFade');fade.replaceChildren();fade.classList.add('visible','world-flight');fade.setAttribute('aria-hidden','false');
 const title=document.createElement('strong'),detail=document.createElement('span'),skip=document.createElement('button');title.textContent=label;detail.textContent=kind==='descent'?'鏡頭靠近你的角色，準備開始生活':'鏡頭拉遠，返回你原本的城市視角';skip.id='skipWorldTransition';skip.type='button';skip.textContent='略過過場 · Esc';skip.onclick=skipWorldTransition;fade.append(title,detail,skip);renderPlayerExperienceUI();
 const start=performance.now();
 return new Promise(resolve=>{
  const frame=now=>{
   if(token!==transitionToken){resolve(false);return}
   try{
    const progress=duration===0||worldTransition.skip?1:Math.min(1,(now-start)/duration),ease=progress<.5?4*progress**3:1-(-2*progress+2)**3/2;
    worldTransition.progress=progress;for(const key of ['x','y','z'])cam[key]=from[key]+(to[key]-from[key])*ease;
    fade.style.setProperty?.('--arrival-progress',String(progress));
    if(progress<1){presentationFrame(frame);return}
    change();worldTransition=null;transitioning=false;hideSceneTransition();controls();refresh();draw();canvas.focus({preventScroll:true});renderPlayerExperienceUI();resolve(true);
   }catch(error){({mode,room,cam,godCamera}=before);worldTransition=null;transitioning=false;playerInput.clear();hideSceneTransition();controls();canvas.focus({preventScroll:true});playerMessage('視角切換未完成，原世界已保留，請重試。');resolve(false)}
  };
  presentationFrame(frame);
 });
}
function restoreGodView() {
  mode='god';
  if(godCamera)cam=godCamera;
  godCamera=null;
}
function playerViewZoom(){
 const width=canvas.getBoundingClientRect?.().width||960;
 return width<600?clamp(1200/Math.max(1,width),2,3):2;
}

function toggleWorldMode() {
  if(jumping||transitioning||simulationBusy)return false;
  if(room)return leaveShop(true);
  if(mode==='player')return cameraTransition('ascent','返回上帝視角',godCamera||{x:player.x,y:player.y,z:.85},restoreGodView);
  const landing=animalLanding();if(!landing){playerMessage('目前沒有可降臨的通路，請先整理陸地或道路。');return false}
  const originalCamera={...cam};player.x=landing.x;player.y=landing.y;if(animalActive())animalSetPosition();motion.reset();
  const landingCamera={x:player.x+.5,y:player.y+.5,z:playerViewZoom()};
  return cameraTransition('descent','降臨 · '+(cities[cityAt(player.x,player.y)]?.name||'世界'),landingCamera,()=>{
    godCamera=originalCamera;
    mode='player';
    motion.reset();
    cam={...landingCamera};
    if(landing.relocated)playerMessage('原位置已被阻擋，已降臨至附近可行走的通路。');
  });
}

let playerShopCache=null;
function playerShopDistance(sh){
 const entry=buildingAccess(sh)?.entry;
 if(entry){const distance=Math.abs(player.x-entry.x)+Math.abs(player.y-entry.y);return walk(player.x,player.y)&&distance<=1?distance+1:Infinity}
 const distance=Math.abs(player.x-sh.x)+Math.abs(player.y-sh.y);
 if(distance<=1)return distance;
 if(distance>2||!walk(player.x,player.y))return Infinity;
 // A player one step from a walkable entrance can interact, including a
 // diagonal approach. The intermediate tile must exist: never reach through walls.
 return moves.some(([dx,dy])=>walk(player.x+dx,player.y+dy)&&adjacent({x:player.x+dx,y:player.y+dy},sh))?distance:Infinity;
}
function playerShopTarget(){
 if(!player)return null;
 if(!playerShopCache||playerShopCache.world!==world||playerShopCache.shops!==shops||playerShopCache.revision!==worldRevision||playerShopCache.x!==player.x||playerShopCache.y!==player.y){
  const candidates=[],nearby=[];
  for(const id in shops){const distance=playerShopDistance(shops[id]);if(Number.isFinite(distance))candidates.push({id,distance});const entry=buildingAccess(shops[id]);if(entry?.entry&&Math.abs(player.x-shops[id].x)+Math.abs(player.y-shops[id].y)<=4)nearby.push({id,entry:entry.entry,direction:entry.direction})}
  candidates.sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));
  nearby.sort((a,b)=>Math.abs(player.x-a.entry.x)+Math.abs(player.y-a.entry.y)-Math.abs(player.x-b.entry.x)-Math.abs(player.y-b.entry.y)||a.id.localeCompare(b.id));
  playerShopCache={world,shops,revision:worldRevision,x:player.x,y:player.y,candidates,nearby};
 }
 let target=null,bestDistance=Infinity;
 for(const {id,distance}of playerShopCache.candidates){
  if(!shops[id])continue;
  if(distance>bestDistance)break;
  if(!target||!shopOpen(target)&&shopOpen(id)){target=id;bestDistance=distance}
 }
 return target;
}
function shopDoorHint(){
 if(playerShopTarget())return '';
 const nearby=playerShopCache.nearby[0];if(!nearby)return '';
 const side={south:'南側（畫面下方）',east:'東側（右方）',west:'西側（左方）',north:'北側（上方）'}[nearby.direction];
 return def(nearby.id).name+'的入口在'+side+'，請沿通路走到門前再按 E。';
}
function shopEntryInfo(id=playerShopTarget()){
 if(!id||!shops[id])return null;
 const name=def(id).name,closed=shops[id].commerce?.status==='closed',ill=GenesisWorldEvents.ill(npcIndex.get(shops[id].owner),time),open=shopOpen(id);
 const hours=kind(id)==='inn'?'05:00–翌日02:00':'07:00–20:00';
 return {id,name,open,label:open?'E 進入 · '+name:name+' · '+(closed?'停業整頓':ill?'店主休養':'打烊'),message:open?'按 E 進入'+name+'，到櫃台前再按 E 交易。':closed?name+'停業整頓中，請到經濟分頁查看營運原因。':ill?name+'店主正在病中休養，暫停營業。':name+'已打烊，營業時間 '+hours+'。'};
}
async function enterShop(id){
 if(animalActive()){animalFeedback('鴨子在室外探索；可以在店門前叼起或歸還麵包。');return false}
 const sh=shops[id];if(mode!=='player'||room||!sh||!Number.isFinite(playerShopDistance(sh))||jumping||transitioning)return false;
 const entry=shopEntryInfo(id);if(!entry.open){note(entry.message);$('hint').textContent=entry.message;return false}
 return sceneTransition('進入 · '+def(id).name,()=>{room={id,x:9,y:10};roomMessage='';note('降臨者進入'+def(id).name)});
}
async function leaveShop(toGod=false){if(!room||transitioning)return false;let id=room.id;if(!toGod&&!atDoor()){roomMessage='請走到下方出口再按 E。';return false}const left=await sceneTransition('返回 · '+(cities[shops[id]?.city||'capital']?.name||'翠河城'),()=>{room=null;roomMessage='';note('離開'+def(id).name)});if(left&&toGod){await waitForSimulation();return toggleWorldMode()}return left}
function actInterior(a){let dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};if(dirs[a]){let [dx,dy]=dirs[a],x=room.x+dx,y=room.y+dy;indoorMotion.face(room,a,performance.now());if(roomWalk(x,y)){room.x=x;room.y=y;roomMessage='';playerFeedback.until=0}else{roomMessage='前方是牆面或家具，請繞行。';playerMessage(roomMessage)}renderPlayerExperienceUI();return}if(a==='leave'||a==='interact'&&atDoor()){leaveShop();return}if(a==='interact'){if(!atCounter()){roomMessage='請走到櫃台正前方與店主互動。';return}if(!shopOpen(room.id)){roomMessage=shopEntryInfo(room.id)?.message||'商鋪暫停營業，可從出口離開。';return}if(!ownerPresent(room.id)){roomMessage='店主暫時不在櫃台，請稍候。';return}showShop(room.id)}if(a==='eat'&&player.bread>0){player.bread--;player.hunger=Math.max(0,player.hunger-45);art.trigger(player,'eat')}if(a==='meal'&&player.food>0){player.food--;player.hunger=Math.max(0,player.hunger-30);art.trigger(player,'eat')}}
function textAt(t,x,y,size=16,color='#f6dfaf'){ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';ctx.textAlign='center';ctx.fillText(t,x,y);ctx.textAlign='start'}
function piece(x,y,w,h,c){rect(x,y,w,h,c)}
function furnitureArt(type,x,y,w,h,d){let b=d.trim,l='#c3a476',dark='#49382f';piece(x+3,y+5,w-6,h-5,'#302b2966');piece(x+4,y+2,w-8,h-9,b);piece(x+8,y+6,w-16,h-18,l);
if(type==='oven'||type==='forge'){piece(x+12,y+8,w-24,h-18,type==='oven'?'#9e6c50':'#606b6d');for(let i=18;i<w-18;i+=22)piece(x+i,y+17,18,5,'#bc9b7d');piece(x+w*.32,y+h*.32,w*.36,h*.49,dark);piece(x+w*.37,y+h*.55,w*.26,h*.18,'#ee873d');piece(x+w*.44,y+h*.42,w*.12,h*.28,'#ffd275')}
else if(type==='classroom'){piece(x+9,y+11,w-18,h-22,'#937b50');for(let j=0;j<3;j++){let xx=x+15+j*(w-25)/3;piece(xx,y+15,35,23,'#d0ad76');piece(xx+4,y+19,12,11,'#eae1c5');piece(xx+20,y+23,3,13,'#5f5141');piece(xx+7,y+43,20,15,'#775f43')}}else if(type==='medicine'){piece(x+8,y+8,w-16,h-16,'#d9dfcb');for(let j=0;j<5;j++){let xx=x+12+j*(w-22)/5;piece(xx,y+20,20,27,'#91b5a1');piece(xx+5,y+14,10,7,'#5f8577');piece(xx+3,y+30,14,9,'#f3e6c9')}piece(x+9,y+52,w-18,6,'#708d80')}else if(type==='bed'){piece(x+12,y+10,w-24,h-20,'#efe1ba');piece(x+18,y+32,w-36,h-44,d.rug);piece(x+18,y+12,w*.28,16,'#fff0cf');piece(x+w*.55,y+12,w*.28,16,'#fff0cf')}
else if(type==='anvil'){piece(x+20,y+14,w-40,16,'#585f65');piece(x+w*.28,y+29,w*.44,21,'#899398');piece(x+w*.39,y+50,w*.22,23,'#535d65')}
else if(type==='sewing'||type==='table'||type==='desk'){piece(x+8,y+10,w-16,h-27,'#9b714b');piece(x+14,y+16,w-28,4,'#d2ac74');piece(x+25,y+25,32,20,type==='sewing'?'#9c6d90':'#efe0ac');piece(x+65,y+30,14,18,'#625d51')}
else if(type==='wardrobe'){piece(x+10,y+8,w-20,h-22,'#866247');piece(x+w/2-2,y+10,4,h-27,'#5e4533');piece(x+w/2-13,y+36,4,4,'#dfbb68');piece(x+w/2+9,y+36,4,4,'#dfbb68')}
else{let cols=Math.max(2,Math.floor(w/28));for(let row=0;row<2;row++){let yy=y+10+row*(h-19)/2;piece(x+7,yy+(h-19)/2-5,w-14,5,dark);for(let j=0;j<cols;j++){let xx=x+12+j*(w-24)/cols,cc=type==='bread'?['#e6bd77','#c98a47']:type==='tools'?['#aeb5b8','#6c777a']:type==='books'?['#a35e50','#5c8091','#ccb16e','#789165']:type==='fabric'||type==='cloth'?['#b8749c','#82a4b0','#e6c59a']:type==='produce'||type==='goods'?['#779c4b','#d78c55','#ccb45e']:['#d9c19a','#9e7650'];piece(xx,yy+4,Math.max(6,(w-24)/cols-7),Math.max(8,(h-19)/2-10),cc[(j+row)%cc.length]);piece(xx+2,yy+6,3,8,'#ffffff33')}}}}
function roomPerson(x,y,c,highlight=false,entity=null){let m=entity===room?indoorMotion.sample(entity,performance.now(),180,false):{x,y,moving:false,direction:'down'},px=m.x*I,py=m.y*I;if(sprite(entity,px,py,I,m.moving,m.direction)){if(highlight){ctx.strokeStyle='#f7dfa2';ctx.strokeRect(px+5,py+3,I-10,I-6)}return}piece(px+12,py+39,24,5,'#493b3366');piece(px+16,py+7,16,16,'#e9c09a');piece(px+15,py+5,18,6,'#684a35');piece(px+13,py+23,22,14,c);piece(px+16,py+36,6,7,'#403c38');piece(px+26,py+36,6,7,'#403c38');piece(px+18,py+16,3,3,'#514238');piece(px+28,py+16,3,3,'#514238');if(highlight){ctx.strokeStyle='#f7dfa2';ctx.strokeRect(px+5,py+3,I-10,I-6)}}
function interiorDecor(type,d){const tile=(x,y,w,h,c)=>piece(x,y,w,h,c);for(let x=38;x<900;x+=48){tile(x,74,30,3,'#ffffff18');tile(x+7,76,20,3,'#5a463333')}if(type==='school'){tile(320,12,112,55,'#705c3f');tile(326,18,100,43,'#4e725e');for(let y=25;y<55;y+=9)tile(337,y,55+(y%3)*8,2,'#d4dfb5');tile(422,55,7,6,'#e2d3a2')}else if(type==='clinic'){tile(520,18,80,48,'#6b8b7d');tile(525,23,70,38,'#ebead8');tile(554,29,12,27,'#568d77');tile(545,37,30,12,'#568d77')}else{for(let x of [290,650]){tile(x,30,22,34,d.trim);tile(x+5,35,12,18,'#ebcb82');tile(x+8,38,6,12,'#fff0b4');tile(x+1,63,20,4,'#8a6846')}}for(let x of [49,878]){tile(x,488,26,25,'#705642');tile(x+7,476,12,14,'#5d8c53');tile(x+2,480,23,8,'#789c5f')}}
const interiorTrimSurfaces=new WeakMap();
function interiorTrimSurface(asset,vertical){
 const {image,def}=asset,strip=Math.min(16,def.frameHeight),key=[def.sourceX||0,def.sourceY||0,def.frameWidth,strip,vertical].join(',');
 let variants=interiorTrimSurfaces.get(image);if(!variants){variants=new Map();interiorTrimSurfaces.set(image,variants)}
 if(variants.has(key))return variants.get(key);
 // Trim is a repeatable material, not a foreground object. Its upper wood
 // strip forms continuous beams; the atlas's lower backing color is not a wall.
 const texture=document.createElement('canvas');texture.width=vertical?strip:def.frameWidth;texture.height=vertical?def.frameWidth:strip;
 const g=texture.getContext('2d');g.imageSmoothingEnabled=false;if(vertical){g.translate(strip,0);g.rotate(Math.PI/2)}
 g.drawImage(image,def.sourceX||0,def.sourceY||0,def.frameWidth,strip,0,0,def.frameWidth,strip);
 if(variants.size>=4)variants.clear();variants.set(key,texture);return texture;
}
function tileInterior(shop,slot,x,y,width,height,size=I){
 const image=assets.get('interiors',shop+'-'+slot);if(!image)return false;
 const {def}=image,vertical=slot==='trim'&&height>width,texture=slot==='trim'?interiorTrimSurface(image,vertical):image.image;
 const sw=slot==='trim'?texture.width:def.frameWidth,sh=slot==='trim'?texture.height:def.frameHeight;
 const w=vertical?size*sw/sh:size,h=vertical?size:size*sh/sw;
 ctx.save();ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();
 // Adjacent surfaces share backing-pixel boundaries just like outdoor chunks.
 // Unrounded48px tiles can otherwise leave pale seams on a1035px canvas.
 for(let yy=y;yy<y+height;yy+=h)for(let xx=x;xx<x+width;xx+=w)drawWorldImage(texture,slot==='trim'?0:def.sourceX||0,slot==='trim'?0:def.sourceY||0,sw,sh,xx,yy,w,h);
 ctx.restore();return true;
}
function drawInterior(){
 const id=room.id,shopType=kind(id),d=interiors[shopType],sh=shops[id];
 worldPixelGrid.scale=mapSurface.scale;worldPixelGrid.x=worldPixelGrid.y=0;
 rect(0,0,960,576,'#292e29');
 if(!tileInterior(shopType,'floor',0,96,960,480))for(let y=2;y<=11;y++)for(let x=0;x<IW;x++){
  piece(x*I,y*I,I,I,d.floor[(x+y)%2]);piece(x*I,y*I+I-2,I,2,'#59473555');
 }
 if(!tileInterior(shopType,'wall',0,0,960,96))piece(0,0,960,96,d.wall);
 for(const [x,y,w,h] of [[0,88,960,9],[0,0,20,576],[940,0,20,576],[0,528,432,48],[528,528,432,48]]){
  if(!tileInterior(shopType,'trim',x,y,w,h))piece(x,y,w,h,d.trim);
 }
 if(!assets.whole(ctx,'interiors',shopType+'-door',432,504,96,72))piece(432,528,96,48,'#66523d');
 if(!assets.whole(ctx,'interiors',shopType+'-rug',6*I,5*I,8*I,5*I,.5))piece(6*I,5*I,8*I,5*I,d.rug);
 for(const x of [120,720]){
  if(!assets.whole(ctx,'interiors',shopType+'-window',x,15,96,72)){
   piece(x,22,96,48,d.trim);piece(x+5,27,86,38,'#a6c4cd');
  }
 }
 if(!assets.whole(ctx,'interiors',shopType+'-decor',32,8,72,72))interiorDecor(shopType,d);
 const objects=furniture.map(f=>({depth:(f.y+f.h)*I,f}));
 if(ownerPresent(id))objects.push({depth:4*I,owner:npcIndex.get(sh.owner)});
 const sample=indoorMotion.sample(room,performance.now(),180,false);objects.push({depth:(sample.y+1)*I,player:true});
 objects.sort((a,b)=>a.depth-b.depth);
 for(const object of objects){
  if(object.f){const {key,x,y,w,h}=object.f;
   if(!assets.whole(ctx,'interiors',shopType+'-'+key,x*I,y*I,w*I,h*I))furnitureArt(d[key],x*I,y*I,w*I,h*I,d);
   if(key==='right'&&(shopType==='bakery'||shopType==='smith'))assets.frame(ctx,'effects','flame',art.frame(7),0,(x+1.6)*I,(y+1)*I,I*.8,I*.8);
  }else if(object.owner)roomPerson(9,3,def(id).color,false,object.owner);
  else roomPerson(room.x,room.y,'#487da6',true,room);
 }
 const ambient=nightShade()*.25;if(ambient>0)rect(0,0,960,576,'rgba(23,28,52,'+ambient+')');
 if(ownerPresent(id))textAt(npcIndex.get(sh.owner).name,9.5*I,3*I-5,15);
 else textAt(shopOpen(id)?'店主暫離':'休息中',480,163,16);
 if(atCounter())textAt('E 交易',480,5*I+I+15,16);
 textAt('出口',576,548,14);
 const title=def(id).name+(id.includes('-')?' · 分店 '+id.split('-').pop():''),titleWidth=Math.max(160,title.length*24+24);
 piece(480-titleWidth/2,24,titleWidth,40,'#38291de0');textAt(title,480,53,24);
}
let miniTerrain=null,miniTerrainRevision=-1,miniTerrainWidth=0,miniTerrainHeight=0,miniStreamRevision=-1;
let miniMapWork=null,miniWorld=null,miniNextUpdate=0;
const miniMapStats={builds:0,batches:0,maxBatchCells:0,maxWorkMs:0};
const miniPalette={grass:'#779d62',water:'#619ab2',sand:'#c8bb83',tree:'#3f6848',road:'#c6ae80',bridge:'#bb8457',fence:'#826143',wall:'#aaa190',hall:'#687da0','building-part':'#a19e7c',rock:'#8b9695',farm:'#b3a062',house:'#ad6853'};
const miniTypes=Object.keys(miniPalette),miniPriority={grass:1,sand:2,tree:3,water:4,road:5,bridge:5,farm:6,house:7,hall:9};
function updateMiniTerrain(c){
 const now=performance.now(),stream=GenesisStream.store(world),revision=stream?.revision??-1;
 if(miniWorld!==world||miniTerrainWidth!==W||miniTerrainHeight!==H){miniMapWork=null;miniTerrain=null;miniTerrainRevision=-1;miniStreamRevision=-1;miniNextUpdate=0;miniWorld=world;miniTerrainWidth=W;miniTerrainHeight=H}
 if(!miniMapWork&&(miniTerrainRevision!==worldRevision||miniStreamRevision!==revision)&&now>=miniNextUpdate){
  const next=document.createElement('canvas');next.width=c.width;next.height=c.height;const g=next.getContext('2d');g.fillStyle='#26382c';g.fillRect(0,0,c.width,c.height);
  miniMapWork={world,width:W,height:H,revision:worldRevision,streamRevision:revision,next,g,iterator:stream?stream.displayEntries():world.entries(),colors:stream?new Uint8Array(c.width*c.height):null,priorities:stream?new Uint8Array(c.width*c.height):null,phase:'scan',paint:0};miniMapStats.builds++;
 }
 const job=miniMapWork;if(!job)return;
 const started=performance.now(),sx=c.width/W,sy=c.height/H;let cells=0;
 while(cells<2048&&(cells%64!==0||performance.now()-started<2)){
  if(job.phase==='scan'){
   const item=job.iterator.next();if(item.done){job.phase='paint';if(!job.colors)break;continue}
   const [i,t]=item.value,type=typeof t==='string'?t:t?.type,x=Math.floor(i%W*sx),y=Math.floor(Math.floor(i/W)*sy);cells++;
   if(!job.colors){job.g.fillStyle=miniPalette[type]||'#e1b86e';job.g.fillRect(i%W*sx,Math.floor(i/W)*sy,Math.ceil(sx),Math.ceil(sy));continue}
   const key=y*c.width+x,priority=miniPriority[type]||8;if(priority>job.priorities[key]){job.priorities[key]=priority;job.colors[key]=miniTypes.indexOf(type)+1||255}
  }else{
   if(!job.colors||job.paint===job.colors.length)break;
   const pixel=job.paint++,code=job.colors[pixel];cells++;if(!code)continue;
   job.g.fillStyle=miniPalette[miniTypes[code-1]]||'#e1b86e';job.g.fillRect(pixel%c.width,Math.floor(pixel/c.width),Math.max(1,Math.ceil(sx)),Math.max(1,Math.ceil(sy)));
  }
 }
 miniMapStats.batches++;miniMapStats.maxBatchCells=Math.max(miniMapStats.maxBatchCells,cells);miniMapStats.maxWorkMs=Math.max(miniMapStats.maxWorkMs,performance.now()-started);
 if(job.phase==='paint'&&(!job.colors||job.paint===job.colors.length)){miniTerrain=job.next;miniTerrainRevision=job.revision;miniStreamRevision=job.streamRevision;miniMapWork=null;miniNextUpdate=now+1000}
}
function drawMini(){const c=$('mini'),g=c.getContext('2d'),sx=c.width/W,sy=c.height/H;
 updateMiniTerrain(c);
 if(miniTerrain)g.drawImage(miniTerrain,0,0);else{g.fillStyle='#26382c';g.fillRect(0,0,c.width,c.height)}
 const v=getView();g.strokeStyle='#fff0c0';g.strokeRect(v.x*sx,v.y*sy,Math.min(W,40/cam.z)*sx,Math.min(H,24/cam.z)*sy);
 for(const city of Object.values(cities)){if(!assets.frame(g,'props','city-center',0,0,city.x*sx,city.y*sy+4,12,12)){g.fillStyle=city.id===selectedCity?'#fff0b0':'#dd9b64';g.fillRect(city.x*sx-2,city.y*sy-2,5,5)}if(city.id===selectedCity){g.strokeStyle='#fff0b0';g.lineWidth=1;g.strokeRect(city.x*sx-7,city.y*sy-9,14,14)}}if(mode==='player'){g.fillStyle='#fff';g.fillRect(player.x*sx,player.y*sy,3,3)}
}
$('mini').onclick=e=>{if(mode!=='god'||transitioning)return;let b=$('mini').getBoundingClientRect();cam.x=clamp((e.clientX-b.left)/b.width*W,0,W);cam.y=clamp((e.clientY-b.top)/b.height*H,0,H)};


// Runtime adapter: extracted without changing function bodies or shared state.
function showShop(type){if(!room||room.id!==type||!atCounter()||!shopOpen(type)||!ownerPresent(type))return;openShop=type;shopSignature='';$('shopMessage').textContent='';renderShop();if(!$('shop').open)$('shop').showModal()}

function renderShop(){
 if(!openShop)return;
 const id=openShop,definition=def(id),shop=shops[id];if(!shop)return;
 const provider=workingShopOwner(id),supplyKeys=Object.keys(localMaterialTargets[shop.type]||{}),offers=supplyKeys.map(key=>shopSupplyQuote(id,key)),publicCash=cities[shop.city||'capital'].treasury;
 const signature=JSON.stringify([id,player.gold,player.hoe,player.axe,player.coat,shop.stock,shopOpen(id),provider?.id,price,definition.goods.map(item=>itemPrice(id,item.key)),shop.cash,supplyKeys.map(key=>player[key]||0),offers,publicCash]);
 if(signature===shopSignature)return;shopSignature=signature;
 $('shopName').textContent=definition.name;
 $('shopInfo').textContent='金幣 '+player.gold+' G｜'+(shopOpen(id)?'營業中':'休息中')+'｜店主 '+(npcIndex.get(shop.owner)?.name||'未分配')+'｜店鋪現金 '+shop.cash+' G';
 const list=$('shopItems');list.replaceChildren();
 for(const item of definition.goods){
  const row=document.createElement('div');row.className='shoprow';const span=document.createElement('span');setArtIcon(span,item.key,'items');span.textContent=item.name+' · '+itemPrice(id,item.key)+' G · 庫存 '+(shop.stock[item.key]||0);
  const button=document.createElement('button'),owned=['hoe','axe','coat'].includes(item.key)&&player[item.key];button.textContent=owned?'已擁有':'購買';button.disabled=owned||!provider||!shopOpen(id)||(shop.stock[item.key]||0)<=0||player.gold<itemPrice(id,item.key);
  button.onclick=()=>{if(room&&room.id===id&&atCounter()&&workingShopOwner(id)&&buy(player,id,item.key)){if(item.key==='study'||item.key==='lesson')art.trigger(player,'read',null,1400);else if(item.key==='rest')art.trigger(player,'rest',null,1400);$('shopMessage').textContent='已購買 '+item.name;note('玩家於'+definition.name+'購買'+item.name)}else $('shopMessage').textContent='店主、庫存或付款條件已改變，請重新查看。';renderShop()};row.append(span,button);list.append(row);
 }
 if(supplyKeys.length){
  const heading=document.createElement('h3');heading.textContent='供應原料給商店';list.append(heading);const hint=document.createElement('p');hint.className='muted';hint.textContent='店鋪依目前生產需要收購，每次最多3份，直接使用本店現金付款。';list.append(hint);
  for(const offer of offers){
   const row=document.createElement('div');row.className='shoprow';const label=document.createElement('span'),name=freightResourceNames[offer.key]||offer.key;setArtIcon(label,offer.key,'items');label.textContent=name+' · 收購 '+offer.unitPrice+' G／份 · '+(offer.reason||'需要 '+offer.need+' 份，背包 '+(player[offer.key]||0)+' 份');
   const button=document.createElement('button');button.dataset.supply=offer.key;button.textContent=offer.quantity?'供應 '+offer.quantity+' 份（+'+offer.quantity*offer.unitPrice+' G）':'暫無法供應';button.disabled=!offer.quantity;button.onclick=()=>{const result=supplyShopMaterial(id,offer.key,offer.quantity);$('shopMessage').textContent=result.ok?'已供應'+name+result.quantity+'份，收到 '+result.paid+' G。':result.reason;if(result.ok)note('玩家向'+definition.name+'供應'+name+result.quantity+'份，收入'+result.paid+'G');renderShop()};row.append(label,button);list.append(row);
  }
 }
 if(kind(id)==='market'){
  const button=document.createElement('button');button.textContent='出售背包資源（城市公庫）';button.disabled=!shopOpen(id)||!provider||publicCash<1;button.onclick=()=>{if(room&&room.id===id&&atCounter()&&workingShopOwner(id)&&shopOpen(id)){const before=player.gold;sellResources();$('shopMessage').textContent=player.gold>before?'城市收購完成，收入 '+(player.gold-before)+' G。':'目前沒有可出售資源或公庫資金不足。';renderShop()}};list.append(button);
  if(publicCash<1){const hint=document.createElement('p');hint.className='muted';hint.textContent='城市公庫目前沒有收購資金。店鋪收購會依本店的現金與原料需求提供。';list.append(hint)}
 }
}
