(function(root){
  'use strict';
  const directions={down:0,left:1,right:2,up:3};
  const jobs={'麵包師':'baker','鐵匠':'blacksmith','商人':'merchant','運輸員':'porter','裁縫師':'tailor','旅店主人':'innkeeper','管理員':'librarian','教師':'teacher','醫師':'healer','採集者':'gatherer'};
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
    return player?'adult':jobs[n.job]||({'農夫':'farmer','畜牧人':'farmer','伐木工':'woodcutter','礦工':'miner'})[n.job]||'adult-npc';
  }
  function workBody(portrait,action){
    if(portrait==='adult')return ({farm:'adult-farm',chop:'adult-chop',mine:'adult-mine'})[action]||null;
    return ({'farmer:farm':'farmer-work','woodcutter:chop':'woodcutter-work','miner:mine':'miner-work'})[portrait+':'+action]||null;
  }
  // Complete, isolated particles inside the existing ChatGPT weather sheets.
  // These are source rectangles only; the formal PNG bytes stay unchanged.
  const weatherSprites={rain:[24,2,6,14],snow:[[21,7,7,9],[42,2,7,11],[82,6,7,10],[102,2,6,9]]};
  function createWeather(){
    const rain=Array.from({length:210},(_,i)=>({layer:i%3}));
    const snow=Array.from({length:126},(_,i)=>({layer:i%3}));
    const splashes=Array.from({length:32},()=>({age:1,life:0}));
    const levels={rain:0,snow:0,cloud:0,storm:0};
    const state={rain,snow,splashes,levels,time:0,wind:0,rainCount:0,snowCount:0,width:960,height:576};
    let initialized=false,lastNow=null,worldKey,seedValue,previousType,rng=1,viewX=0,viewY=0,zoom=1,drips=0,nextSplash=0;
    const clamp=n=>Math.max(0,Math.min(1,n));
    function random(){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)/4294967296}
    function targets(type,key){return key==='rain'?Number(type==='rain'||type==='storm'):key==='cloud'?Number(['cloud','rain','storm','snow'].includes(type)):Number(type===key)}
    function populate(p,isSnow){
      const depth=[.55,.85,1.2][p.layer];
      p.depth=depth;p.x=random()*(state.width+48)-24;p.y=random()*(state.height+48)-24;
      p.speed=(isSnow?15+random()*24:230+random()*210)*depth;
      p.height=isSnow?2.4+p.layer*1.5+random()*.9:8+p.layer*3+random()*4;
      p.baseAlpha=(isSnow?[.4,.65,.88]:[.25,.43,.65])[p.layer]+random()*.08;
      p.phase=random()*Math.PI*2;p.sway=6+random()*12;p.variant=Math.floor(random()*4);p.alpha=0;p.angle=0;
    }
    function start(now,type,view){
      worldKey=view.worldKey;seedValue=view.seed??1;rng=((seedValue|0)^0x6a09e667)>>>0||1;
      state.width=view.width||960;state.height=view.height||576;state.time=0;
      viewX=view.x||0;viewY=view.y||0;zoom=view.zoom||1;drips=0;nextSplash=0;
      for(const key of Object.keys(levels))levels[key]=targets(type,key);
      for(const p of rain)populate(p,false);for(const p of snow)populate(p,true);
      for(const p of splashes)p.age=p.life=0;
      lastNow=now;previousType=type;initialized=true;
    }
    function update(now,type,view={}){
      if(!initialized||worldKey!==view.worldKey||seedValue!==(view.seed??1)||now<lastNow)start(now,type,view);
      const dt=Math.min(64,Math.max(0,now-lastNow))/1000;lastNow=now;state.time+=dt;
      const width=view.width||960,height=view.height||576,nextZoom=view.zoom||1;
      if(width!==state.width||height!==state.height){
        for(const particles of [rain,snow])for(const p of particles){p.x*=width/state.width;p.y*=height/state.height}
        state.width=width;state.height=height;
      }
      const dx=(viewX-(view.x||0))*24*nextZoom,dy=(viewY-(view.y||0))*24*nextZoom;
      if(nextZoom!==zoom)for(const p of splashes)p.age=p.life;
      viewX=view.x||0;viewY=view.y||0;zoom=nextZoom;
      const blend=1-Math.exp(-dt/0.65);
      for(const key of Object.keys(levels)){
        const target=targets(type,key);
        if(dt===0&&view.frozen&&previousType!==type)levels[key]=target;
        else levels[key]+=(target-levels[key])*blend;
        if(Math.abs(target-levels[key])<.001)levels[key]=target;
      }
      previousType=type;
      state.wind=-26+34*Math.sin(state.time*.27+(seedValue%31))+18*Math.sin(state.time*.83+.7)-levels.storm*70;
      const rainAmount=(150+levels.storm*60)*levels.rain,snowAmount=126*levels.snow;
      state.rainCount=Math.ceil(rainAmount);state.snowCount=Math.ceil(snowAmount);
      for(const [particles,amount,isSnow] of [[rain,rainAmount,false],[snow,snowAmount,true]]){
        for(let i=0;i<Math.ceil(amount);i++){
          const p=particles[i],parallax=[.25,.45,.7][p.layer];
          const vx=isSnow?(state.wind*.26+Math.sin(state.time*.9+p.phase)*p.sway)*p.depth:state.wind*(.5+p.layer*.25);
          const vy=isSnow?p.speed*(.88+.12*Math.sin(state.time*.6+p.phase)):p.speed*(1+levels.storm*.35);
          p.x+=vx*dt+dx*parallax;p.y+=vy*dt+dy*parallax;
          p.angle=isSnow?Math.sin(state.time*.55+p.phase)*.5:-Math.atan2(vx,vy)-.24;
          p.alpha=clamp(amount-i)*p.baseAlpha;
          const spanX=width+48,spanY=height+48;
          p.x=((p.x+24)%spanX+spanX)%spanX-24;
          if(p.y>height+24){p.y=((p.y+24)%spanY+spanY)%spanY-24;p.x=random()*spanX-24}
          else if(p.y< -24)p.y=((p.y+24)%spanY+spanY)%spanY-24;
        }
      }
      for(const p of splashes)if(p.age<p.life){p.age+=dt;p.x+=dx;p.y+=dy}
      drips+=dt*(12+levels.storm*10)*levels.rain;
      while(drips>=1){
        drips--;const x=random()*width,y=random()*height,kind=view.surfaceAt?.(x,y);
        if(kind!=='water'&&kind!=='ground')continue;
        const p=splashes[nextSplash++%splashes.length];p.x=x;p.y=y;p.kind=kind;p.age=0;p.life=kind==='water'?.5:.32;
      }
      return state;
    }
    function hold(now){lastNow=now;drips=0}
    function reset(){initialized=false;lastNow=null}
    return {update,hold,reset,state};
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
  root.GenesisArt={directions,jobs,facing,pathFacing,connections,portrait,workBody,create,createWeather,weatherSprites};
})(typeof window==='undefined'?globalThis:window);
