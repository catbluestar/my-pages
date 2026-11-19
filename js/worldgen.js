(function(root){
'use strict';
function noise(seed,x,y){let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
function tile(seed,x,y,version=3){
 const r=noise(seed,0,0),horizontal=r>.5,axis=horizontal?y:x,along=horizontal?x:y;
 const center=(horizontal?2:5)+noise(seed,1,0)*(horizontal?2:7)+Math.sin(along*(.12+noise(seed,2,0)*.22)+r*12)*(1+noise(seed,3,0)*2);
 let d=Math.abs(axis-center);
 if(version>=3){
   // Gradual changes in width, a fork that rejoins the main channel, and a backwater.
   d-=.46*Math.sin(along*.18+r*18)+.18*Math.cos(along*.41);
   const forkStart=horizontal?34:13,forkLength=21+Math.floor(noise(seed,4,0)*16);
   const progress=(along-forkStart)/forkLength;
   if(progress>0&&progress<1){
     const fork=center+(horizontal?1:-1)*Math.sin(progress*Math.PI)*(5+noise(seed,5,0)*7);
     d=Math.min(d,Math.abs(axis-fork)+.22);
   }
   const poolAlong=forkStart+forkLength*.61,poolAxis=center+(horizontal?-1:1)*2;
   const pool=Math.hypot((along-poolAlong)/5,(axis-poolAxis)/3);
   d=Math.min(d,pool*1.3);
 }
 const shade=noise(seed,x,y),patch=noise(seed,Math.floor(x/5),Math.floor(y/5));
 let type=d<1.1?'water':d<2?'sand':shade<.10+patch*.27?'tree':shade>.955?'rock':'grass';
 // Keep a connected starting settlement; the surrounding geography varies by seed.
 if(x>=15&&x<=30&&y>=6&&y<=18)type='grass';
 const horizontalRoad=y===12||x>=40&&y%16===12;
 const verticalRoad=y>=24&&x%16===8;
 if(horizontalRoad||verticalRoad)type=type==='water'?'bridge':'road';
 const result={type,growth:0,shade,stock:24,zone:'auto'};
 if(type==='bridge')result.bridgeAxis=horizontalRoad?'horizontal':'vertical';
 return result;
}
root.GenesisWorld={noise,tile};
})(typeof window==='undefined'?globalThis:window);
