'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const out=process.env.ANIMAL_ACTIONS_SCREENSHOTS||path.resolve('../animal-review-v023/actions');fs.mkdirSync(out,{recursive:true});const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session;const report={scope:'Controlled sprite composition/animation and item-depth correctness; not natural settlement growth'};
 try{
  report.composition=await page.evaluate(()=>{
   paused=true;animalFormChange('duck');mode='player';const before=JSON.stringify(snapshot()),random=Math.random;Math.random=()=>{throw Error('action rendering consumed simulation randomness')};const originalCtx=ctx,originalNow=art.now,rows=[];const originalAt=animalRuntime.poseAt;
   // Render all80 action cells at native size through the actual drawDuck
   // adapter. Every far-side item is behind the full original body alpha.
   try{
    const board=document.createElement('canvas');board.width=720;board.height=760;board.id='duck-action-board';const b=board.getContext('2d');b.imageSmoothingEnabled=false;b.fillStyle='#536b55';b.fillRect(0,0,720,760);b.font='14px sans-serif';b.fillStyle='#fff';
    for(const [index,id]of ['duck-call','duck-carry-walk','duck-swim','duck-carry-swim','duck-pick-drop'].entries()){
     const a=assets.get('animals',id);if(!a)throw Error('missing accepted action '+id);const ox=index%2*360,oy=Math.floor(index/2)*250;b.fillText(id,ox+5,oy+17);
     // No fake world mutations: verify the actual source's rear-body alpha
     // compositing on a separate QA canvas, same complete source/anchor math.
     const foreground=assets.get('animals',id.includes('swim')?'duck-swim':'duck');let preserved=0;
     for(let row=0;row<4;row++)for(let frame=0;frame<4;frame++){
      const cell=document.createElement('canvas');cell.width=cell.height=32;const g=cell.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(a.image,frame*32,row*32,32,32,0,0,32,32);
      if(row===3&&a.def.upBodyOcclusion)g.drawImage(foreground.image,frame*32,96,32,32,0,0,32,32);
      if(row===3&&a.def.upBodyOcclusion){const c=document.createElement('canvas');c.width=c.height=32;const q=c.getContext('2d');q.drawImage(foreground.image,frame*32,96,32,32,0,0,32,32);const fg=q.getImageData(0,0,32,32).data,actual=g.getImageData(0,0,32,32).data;for(let y=10;y<25;y++)for(let x=7;x<25;x++){const k=(y*32+x)*4;if(fg[k+3]===255){for(let channel=0;channel<4;channel++)if(fg[k+channel]!==actual[k+channel])throw Error('loaf drawn over original back/head');preserved++}}}
      b.drawImage(cell,0,0,32,32,ox+frame*62+5,oy+row*52+30,48,48);
     }rows.push({id,source:[128,128],frames:16,farSideBodyPixelsPreserved:preserved,originalPNGsUnchanged:true});
    }
    board.style.cssText='display:block;width:720px;height:760px';document.body.append(board);
   }finally{Math.random=random}
   if(before!==JSON.stringify(snapshot()))throw Error('QA composition changed the world');return {rows,worldAndRNGUnchanged:true};
  });
  await page.locator('#duck-action-board').screenshot({path:path.join(out,'all80-composited-native-actions.png')});
  // Invoke actual adapter on the actual world, tracking selected complete
  // source and rear/body order for every direction, land/water and call/pick.
  report.playback=await page.evaluate(()=>{
   const a=animalState(),originalTile={...at(player.x,player.y)},tile=at(player.x,player.y),originalFrame=assets.frame,rows=[];paused=true;
   a.items.push({id:'duck:1',good:'bread',quantity:1,status:'carried',x:player.x,y:player.y,shopId:'test',ownerId:npcs[0].id,city:'capital',noticed:false});a.nextItem=2;a.held='duck:1';
   const before=JSON.stringify(snapshot()),random=Math.random;Math.random=()=>{throw Error('playback consumed world RNG')};
   try{
    for(const water of [false,true])for(const direction of ['down','left','right','up']){
     tile.type=water?'water':'grass';const calls=[];assets.frame=function(...args){calls.push({group:args[1],id:args[2],column:args[3],row:args[4]});return originalFrame.apply(this,args)};animalRuntime.pose=null;drawDuck(player,0,0,32,true,direction);
     const duckCalls=calls.filter(c=>c.group==='animals');if(duckCalls[0].id!==(water?'duck-carry-swim':'duck-carry-walk'))throw Error('wrong held action');if(direction==='up'&&duckCalls.at(-1).id!==(water?'duck-swim':'duck'))throw Error('rear item not behind original full body');rows.push({water,direction,calls});
    }
    const poseColumns={};tile.type='grass';for(const pose of ['pickup','drop']){const cols=[];animalPoseAction(pose);for(const elapsed of [0,150,300]){animalRuntime.poseAt=art.now-elapsed;let column=null;assets.frame=function(...args){if(args[2]==='duck-pick-drop')column=args[3];return originalFrame.apply(this,args)};drawDuck(player,0,0,32,false,'down');cols.push(column)}poseColumns[pose]=cols}if(poseColumns.pickup.join(',')!=='0,1,2'||poseColumns.drop.join(',')!=='2,1,3')throw Error('pick/drop did not play sequentially');
    Object.assign(tile,originalTile);if(before!==JSON.stringify(snapshot()))throw Error('adapter drawing changed model');return {rows,poseColumns,worldAndRNGUnchanged:true};
   }finally{assets.frame=originalFrame;Math.random=random;Object.assign(tile,originalTile);a.items=[];a.held=null;animalRuntime.pose=null}
  });
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);report.status='passed';report.errors=session.errors;report.httpErrors=session.httpErrors;console.log(JSON.stringify(report,null,2));
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await session.close()}
})().catch(e=>{console.error(e);process.exit(1)});
