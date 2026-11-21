(function(root){
'use strict';
function tier(city,view,forced,mode){if(mode==='full'||forced.includes(city.id))return 'near';return city.x>=view.x-10&&city.x<=view.x+view.w+10&&city.y>=view.y-10&&city.y<=view.y+view.h+10?'near':'far'}
function due(id,tick,tier){let phase=0;for(const c of id)phase=(phase+c.charCodeAt(0))%4;return tier==='near'||tick%4===phase}
root.GenesisSimulation={tier,due};
})(typeof window==='undefined'?globalThis:window);
