(function(root){
'use strict';
function noise(seed,x,y){let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
function tile(seed,x,y){
 const r=noise(seed,0,0),horizontal=r>.5,axis=horizontal?y:x,along=horizontal?x:y;
 const center=(horizontal?2:5)+noise(seed,1,0)*(horizontal?2:7)+Math.sin(along*(.12+noise(seed,2,0)*.22)+r*12)*(1+noise(seed,3,0)*2);
 const d=Math.abs(axis-center),shade=noise(seed,x,y),patch=noise(seed,Math.floor(x/5),Math.floor(y/5));
 let type=d<1.1?'water':d<2?'sand':shade<.10+patch*.27?'tree':shade>.955?'rock':'grass';
 // Keep a connected starting settlement; the surrounding geography varies by seed.
 if(x>=15&&x<=30&&y>=6&&y<=18)type='grass';
 if(y===12||x>=40&&y%16===12||y>=24&&x%16===8)type='road';
 return {type,growth:0,shade,stock:24,zone:'auto'};
}
root.GenesisWorld={noise,tile};
})(typeof window==='undefined'?globalThis:window);
