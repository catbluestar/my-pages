(function(root){
'use strict';
const directions={w:'up',a:'left',s:'down',d:'right',arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right'};
function create(interval=180){const held=new Map();let last=-Infinity;return {
 press(key,now){key=key.toLowerCase();if(!directions[key])return null;if(held.has(key))return null;held.set(key,directions[key]);last=now;return directions[key]},
 release(key){held.delete(key.toLowerCase())},
 next(now,enabled){if(!enabled){this.clear();return null}if(!held.size||now-last<interval)return null;last=now;return [...held.values()].at(-1)},
 clear(){held.clear();last=-Infinity}
};}
root.GenesisInput={create};
})(typeof window==='undefined'?globalThis:window);
