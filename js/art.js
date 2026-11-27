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

(function(root){
'use strict';
function create(host,local){
 let preferences={enabled:false,muted:false,volume:.2};try{const saved=JSON.parse(local.getItem('genesis-audio-v1')||'null');if(saved)preferences={enabled:saved.enabled===true,muted:saved.muted===true,volume:Number.isFinite(saved.volume)?Math.max(0,Math.min(1,saved.volume)):.2}}catch(e){}
 let context=null,master=null,ambience=null,filter=null,source=null,analyser=null,lastAmbient=-Infinity,lastStep=-Infinity,silent=true;const voices=new Set(),stats={effects:0,peakVoices:0,starts:0,weather:'clear'};
 const persist=()=>{try{local.setItem('genesis-audio-v1',JSON.stringify(preferences))}catch(e){}};
 const ramp=(parameter,value,seconds=.08)=>{if(parameter){parameter.cancelScheduledValues(context.currentTime);parameter.setTargetAtTime(value,context.currentTime,seconds)}};
 function output(){if(context)ramp(master.gain,!preferences.enabled||preferences.muted||silent?0:preferences.volume)}
 async function arm(){
  if(!preferences.enabled)return false;
  const Audio=host.AudioContext||host.webkitAudioContext;if(!Audio)return false;
  if(!context){context=new Audio();master=context.createGain();master.gain.value=0;analyser=context.createAnalyser();analyser.fftSize=256;master.connect(analyser);analyser.connect(context.destination);ambience=context.createGain();ambience.gain.value=0;filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=800;source=context.createBufferSource();const buffer=context.createBuffer(1,Math.floor(context.sampleRate*2),context.sampleRate),data=buffer.getChannelData(0);let rng=0x61756469;for(let i=0;i<data.length;i++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;const fade=Math.min(1,i/256,(data.length-1-i)/256);data[i]=((rng/4294967296)*2-1)*fade}source.buffer=buffer;source.loop=true;source.connect(filter);filter.connect(ambience);ambience.connect(master);source.start();stats.starts++}
  try{await context.resume();silent=false;output();return true}catch(e){return false}
 }
 function configure(values){if(typeof values.enabled==='boolean')preferences.enabled=values.enabled;if(typeof values.muted==='boolean')preferences.muted=values.muted;if(Number.isFinite(values.volume))preferences.volume=Math.max(0,Math.min(1,values.volume));persist();output();if(!preferences.enabled)stopVoices();return {...preferences}}
 function stopVoices(){if(!context)return;for(const voice of voices){try{voice.gain.gain.cancelScheduledValues(context.currentTime);voice.gain.gain.setValueAtTime(0,context.currentTime);voice.osc.stop()}catch(e){}voice.osc.disconnect();voice.gain.disconnect()}voices.clear()}
 function tone(frequency,duration=.12,volume=.12,delay=0){
  if(!context||context.state!=='running'||!preferences.enabled||preferences.muted||silent||voices.size>=8)return false;
  const osc=context.createOscillator(),gain=context.createGain(),now=context.currentTime+delay;osc.type='triangle';osc.frequency.setValueAtTime(frequency,now);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(volume,now+.01);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(gain);gain.connect(master);const voice={osc,gain};voices.add(voice);stats.peakVoices=Math.max(stats.peakVoices,voices.size);osc.onended=()=>{voices.delete(voice);osc.disconnect();gain.disconnect()};osc.start(now);osc.stop(now+duration+.02);return true;
 }
 function effect(kind,now=0){
  if(kind==='step'){if(now-lastStep<110)return false;lastStep=now}
  const sound={step:[115,.045,.08],farm:[330,.10,.13],chop:[165,.08,.15],mine:[880,.10,.10],trade:[659,.16,.12],build:[220,.15,.15],eat:[392,.08,.09],rest:[262,.24,.08],talk:[440,.08,.08],read:[523,.10,.08]}[kind]||[294,.10,.08];
  const result=tone(...sound);if(result)stats.effects++;return result;
 }
 function update(state){
  if(!context)return;const stopped=state.hidden||state.jumping||state.paused;
  if(stopped){if(!silent){silent=true;output();stopVoices();context.suspend().catch(()=>{})}return}
  if(silent){silent=false;if(preferences.enabled)context.resume().then(output).catch(()=>{})}output();stats.weather=state.weather;
  const level=state.indoor?.003:state.weather==='storm'?.11:state.weather==='rain'?.06:state.weather==='snow'?.012:state.weather==='cloud'?.006:.002;
  ramp(ambience.gain,level,.6);ramp(filter.frequency,state.weather==='rain'||state.weather==='storm'?1800:state.weather==='snow'?240:550,.5);
  if(state.now-lastAmbient>24000){lastAmbient=state.now;const night=state.hour<6||state.hour>=20;tone(night?196:523,.45,.035);tone(night?294:659,.4,.025,.35)}
 }
 async function close(){stopVoices();if(source){source.stop();source.disconnect()}if(context)await context.close();context=null;master=null;source=null;analyser=null;stats.starts=0}
 return {arm,configure,effect,update,close,stats,get preferences(){return {...preferences}},get context(){return context},get analyser(){return analyser},get voices(){return voices.size}};
}
root.GenesisAudio={create};
})(typeof window==='undefined'?globalThis:window);
