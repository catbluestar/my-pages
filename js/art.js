(function(root){
  'use strict';
  const directions={down:0,left:1,right:2,up:3};
  const jobs={'麵包師':'baker','鐵匠':'blacksmith','商人':'merchant','裁縫師':'tailor','旅店主人':'innkeeper','管理員':'librarian','教師':'teacher','醫師':'healer','採集者':'gatherer'};
  function facing(from,to,fallback='down'){
    if(!to)return fallback;
    const dx=to.x-from.x,dy=to.y-from.y;
    return Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):dy?(dy>0?'down':'up'):fallback;
  }
  function connections(x,y,same){return [[0,-1],[1,0],[0,1],[-1,0]].reduce((mask,[dx,dy],i)=>same(x+dx,y+dy)?mask|(1<<i):mask,0)}
  function pathFacing(path,index){
    const here=path[index];if(!here)return 'down';
    const previous=path[index-1];return facing(here,path[index+1],previous?facing(previous,here):'down');
  }
  function portrait(n,cold,player=false){
    if(!player&&n.age<18)return 'child';
    if(!player&&n.age>=65)return 'elder';
    if(cold&&n.coat)return 'adult-coat';
    return player?'adult':jobs[n.job]||({'農夫':'farmer','伐木工':'woodcutter','礦工':'miner'})[n.job]||'adult-npc';
  }
  function workBody(portrait,action){
    if(portrait==='adult')return ({farm:'adult-farm',chop:'adult-chop',mine:'adult-mine'})[action]||null;
    return ({'farmer:farm':'farmer-work','woodcutter:chop':'woodcutter-work','miner:mine':'miner-work'})[portrait+':'+action]||null;
  }
  function create(){
    let previous=null,elapsed=0,actions=new WeakMap(),lastFrozen=true;
    function tick(now,frozen){
      if(previous!==null&&!frozen&&!lastFrozen)elapsed+=Math.min(250,Math.max(0,now-previous));
      previous=now;lastFrozen=frozen;return elapsed;
    }
    function trigger(entity,kind,target=null,duration=800){actions.set(entity,{kind,target,start:elapsed,end:elapsed+duration})}
    function cancel(entity){actions.delete(entity)}
    function action(entity,moving){
      const value=actions.get(entity);
      if(value&&(moving||elapsed>=value.end)){actions.delete(entity);return null}
      return value||null;
    }
    function frame(fps=8,count=4,phase=0){return Math.floor((elapsed+phase)*fps/1000)%count}
    function reset(){previous=null;elapsed=0;actions=new WeakMap();lastFrozen=true}
    return {tick,trigger,cancel,action,frame,reset,get now(){return elapsed}};
  }
  root.GenesisArt={directions,jobs,facing,pathFacing,connections,portrait,workBody,create};
})(typeof window==='undefined'?globalThis:window);
