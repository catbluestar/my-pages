(function (root) {
  'use strict';
  // Advance at most one simulation tick per frame. When overloaded, slow down
  // instead of running a burst of ticks that blocks input and skips clock labels.
  function create() {
    let due = null, previousSpeed = 0;
    return {
      reset() { due = null; previousSpeed = 0; },
      ready(now, speed, active) {
        if (!active || !Number.isFinite(now) || speed <= 0) { this.reset(); return false; }
        const interval = 1000 / speed;
        if (due === null || speed !== previousSpeed) { due = now + interval; previousSpeed = speed; return false; }
        if (now < due) return false;
        due = now - due >= interval ? now + interval : due + interval;
        return true;
      }
    };
  }
  root.GenesisClock = { create };
})(typeof window === 'undefined' ? globalThis : window);

// Runtime adapter: extracted without changing function bodies or shared state.
function advanceMinute(){advanceCaravans();minutePart++;if(minutePart===10){minutePart=0;minuteDriven=true;try{step()}finally{minuteDriven=false}}else{if(weatherOverride&&minutes()>=weatherOverride.until)updateWeather();travel()}expirePlayerContract()}

async function jumpDays(days){await waitForSimulation();if(jumping||transitioning||mode!=='god'||!Number.isInteger(days)||days<1||days>90)return false;clockScheduler.reset();motion.reset();const oldPaused=paused,start=time,initialPop=npcs.length,initialShops=Object.keys(shops).length,total=days*144;jumping=true;canvas.classList.add('jump-panning');cancelJump=false;paused=true;const buttons=[...document.querySelectorAll('#mode,#pause,[data-speed],#expand,#tools button,#tools select,#tools input,#jump,#jumpDays,#save,#load,#reset')];buttons.forEach(b=>b.disabled=true);$('cancelJump').hidden=false;$('jumpProgress').hidden=false;$('jumpProgress').max=total;$('jumpProgress').value=0;try{while(time-start<total&&!cancelJump){const sliceStart=performance.now();do{for(let minute=0;minute<10;minute++)await advanceMinuteAsync()}while(time-start<total&&!cancelJump&&performance.now()-sliceStart<8);$('jumpProgress').value=time-start;$('jumpNotice').textContent='模擬中 '+Math.floor((time-start)/144)+' / '+days+' 天｜第 '+day()+' 天 '+stamp();await new Promise(resolve=>setTimeout(resolve,0))}note('跳越完成：'+((time-start)/144).toFixed(2)+' 天，人口 '+initialPop+' → '+npcs.length+'，設施 '+initialShops+' → '+Object.keys(shops).length);$('jumpNotice').textContent=(cancelJump?'已停止':'完成')+'｜第 '+day()+' 天 '+stamp()+'｜人口 '+initialPop+' → '+npcs.length+'｜新增設施 '+(Object.keys(shops).length-initialShops);return true}finally{clockScheduler.reset();motion.reset();jumping=false;jumpPan=null;canvas.classList.remove('jump-panning');paused=oldPaused;buttons.forEach(b=>b.disabled=false);$('cancelJump').hidden=true;$('jumpProgress').hidden=true}}


(function(root){
'use strict';
function valid(state){return state==null||typeof state==='object'&&!Array.isArray(state)&&typeof state.enabled==='boolean'&&(state.savedAt==null||Number.isSafeInteger(state.savedAt)&&state.savedAt>=0)&&Number.isSafeInteger(state.pendingMinutes)&&state.pendingMinutes>=0}
function pending(state,now){if(!valid(state)||!state?.enabled)return 0;const elapsed=state.savedAt==null?0:Math.max(0,Math.floor((now-state.savedAt)/1000));return Math.min(Number.MAX_SAFE_INTEGER,(state.pendingMinutes||0)+elapsed)}
async function run(options){let remaining=options.remaining;if(!Number.isSafeInteger(remaining)||remaining<0)throw Error('離線分鐘不符');while(remaining&&!options.stop()){const start=options.now();do{await options.advance();remaining--}while(remaining&&!options.stop()&&options.now()-start<8);options.progress?.(remaining);await options.yield()}return remaining}
root.GenesisOffline={valid,pending,run};
})(typeof window==='undefined'?globalThis:window);


let simulationBusy=false;
async function waitForSimulation(){while(simulationBusy)await new Promise(resolve=>setTimeout(resolve,8))}
async function advanceMinuteAsync(){
 if(simulationBusy)await waitForSimulation();
 if(minutePart!==9){advanceMinute();return}
 advanceCaravans();minutePart=0;minuteDriven=true;simulationBusy=true;setSimulationLock(true);const started=performance.now();
 try{const iterator=simulationSteps();let complete=false;while(!complete){const start=performance.now();do{complete=iterator.next().done}while(!complete&&performance.now()-start<8);if(!complete)await new Promise(resolve=>setTimeout(resolve,0))}}
 finally{simulationStats.lastTickWallMs=performance.now()-started;currentCityTier='near';routinePlanning=true;minuteDriven=false;simulationBusy=false;setSimulationLock(false);clockScheduler.reset();expirePlayerContract()}
}
