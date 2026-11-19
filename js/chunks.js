(function(root){
'use strict';
const SIZE=32;
function create(){const chunks=new Map();let width=0,height=0,rows=[];
 return {chunks,
 rebuild(world,w,h){chunks.clear();rows=[];width=w;height=h;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const cx=Math.floor(x/SIZE),cy=Math.floor(y/SIZE),key=cx+','+cy;let chunk=chunks.get(key);if(!chunk){chunk={x:cx,y:cy,tiles:new Array(SIZE*SIZE)};chunks.set(key,chunk);(rows[cy]??=[])[cx]=chunk}chunk.tiles[(y%SIZE)*SIZE+x%SIZE]=world[y*w+x]}},
 get(x,y){if(x<0||y<0||x>=width||y>=height)return undefined;return rows[Math.floor(y/SIZE)]?.[Math.floor(x/SIZE)]?.tiles[(y%SIZE)*SIZE+x%SIZE]},
 visible(x,y,w,h){const result=[];for(let cy=Math.max(0,Math.floor(y/SIZE));cy<=Math.floor(Math.min(height-1,y+h)/SIZE);cy++)for(let cx=Math.max(0,Math.floor(x/SIZE));cx<=Math.floor(Math.min(width-1,x+w)/SIZE);cx++){const c=chunks.get(cx+','+cy);if(c)result.push(c)}return result}
 };
}
root.GenesisChunks={SIZE,create};
})(typeof window==='undefined'?globalThis:window);
