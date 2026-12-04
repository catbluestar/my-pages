(function(root){
'use strict';
function create(indexedDB,local){
 let dbPromise;
 async function database(){if(!indexedDB)return null;if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open('genesis-saves',1);req.onupgradeneeded=()=>req.result.createObjectStore('slots',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('存檔資料庫等待其他分頁關閉'))});return dbPromise}
 async function transaction(mode,action){const db=await database();if(!db)return null;return new Promise((resolve,reject)=>{const tx=db.transaction('slots',mode),req=action(tx.objectStore('slots'));let result;req.onsuccess=()=>{result=req.result};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('存檔中斷'))})}
 async function write(id,name,data,expected){
  const make=previous=>({id,name,updatedAt:new Date().toISOString(),revision:(previous?.revision||0)+1,data});
  if(!indexedDB){if(expected!=null)throw Error('離線結算需要IndexedDB');const previous=JSON.parse(local.getItem('genesis-slot-'+id)||'null'),record=make(previous);local.setItem('genesis-slot-'+id,JSON.stringify(record));return {applied:true,record}}
  const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction('slots','readwrite'),store=tx.objectStore('slots'),req=store.get(id);let result;req.onsuccess=()=>{const previous=req.result;if(expected!=null&&(previous?.revision||0)!==expected){result={applied:false,record:previous};return}const record=make(previous);store.put(record);result={applied:true,record}};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('存檔結算中斷'))});
 }
 return {
  async save(id,name,data){return (await write(id,name,data)).record},
  compareAndSave:(id,revision,name,data)=>write(id,name,data,revision),atomic:!!indexedDB,
  async load(id){let record=indexedDB?await transaction('readonly',s=>s.get(id)):JSON.parse(local.getItem('genesis-slot-'+id)||'null');if(record)return record;if(id==='slot1'){const raw=local.getItem('genesis-v05')||local.getItem('genesis-v04')||local.getItem('genesis-v03');if(raw)return {id,name:'舊版存檔',data:JSON.parse(raw)}}return null},
  async list(){if(indexedDB)return await transaction('readonly',s=>s.getAll());const records=[];for(const id of ['slot1','slot2','slot3','slot4','slot5','auto']){const raw=local.getItem('genesis-slot-'+id);if(raw)records.push(JSON.parse(raw))}return records},
  backend:indexedDB?'IndexedDB':'localStorage（備援）'
 };
}
root.GenesisStorage={create};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapter: extracted without changing function bodies or shared state.
function snapshot(){syncCity();return JSON.parse(JSON.stringify({gameVersion:GENESIS_VERSION,simulationMode,cities,selectedCity,nextCity,caravans,lastFounded,minutePart,terrainVersion,policy,budgetReport,world:GenesisStream.is(world)?[]:world,streamWorld:GenesisStream.store(world)?.encode(),npcs,player,food,wood,time,price,logs,weather,weatherOverride,worldEvents,chronicle,forestry,ore,shops,fiber,treasury,nextId,W,H,seed,nextShop,cam:godCamera||cam,census,lastExpansion,offline:{...offlineState},bridgeVersion:1}))}

async function refreshSlots(){try{const records=await saveStore.list();for(const option of $('saveSlot').options){const record=records.find(r=>r.id===option.value);option.textContent=(option.value==='auto'?'自動存檔':'存檔 '+option.value.slice(-1))+(record?' · '+record.name+' · '+new Date(record.updatedAt).toLocaleString('zh-TW'):' · 空白')}}catch(e){$('saveStatus').textContent='讀取存檔清單失敗：'+e.message}}

async function saveCurrent(auto=false){if(saving||jumping||transitioning)return;saving=true;try{await waitForSimulation();const id=auto?'auto':$('saveSlot').value,name=auto?'自動存檔':($('saveName').value.trim()||'第 '+day()+' 天');const record=await saveStore.save(id,name,createSaveSnapshot());if(!auto)offlineSession={id,revision:record.revision||0,name:record.name};$('saveStatus').textContent=(auto?'自動':'')+'儲存成功 · '+saveStore.backend;await refreshSlots()}catch(e){$('saveStatus').textContent='儲存失敗：'+e.message;note('儲存失敗，請匯出備份')}finally{saving=false}}

let slotNameRequest = 0;


let offlineState={enabled:false,savedAt:null,pendingMinutes:0},offlineSession=null,offlineRunning=false,cancelOffline=false;
function resetOfflineState(){offlineState={enabled:false,savedAt:null,pendingMinutes:0};offlineSession=null;offlineRunning=false;cancelOffline=false}
function createSaveSnapshot(){const data=snapshot();data.offline.savedAt=Date.now();return data}
function offerOffline(record){
 offlineState={enabled:false,savedAt:null,pendingMinutes:0,...record.data.offline};offlineSession={id:record.id,revision:record.revision||0,name:record.name};
 offlineState.pendingMinutes=GenesisOffline.pending(offlineState,Date.now());renderOffline();
}
async function settleOffline(){
 const result=await saveStore.compareAndSave(offlineSession.id,offlineSession.revision,offlineSession.name,createSaveSnapshot());
 if(result.applied){offlineSession.revision=result.record.revision;offlineState.savedAt=result.record.data.offline.savedAt;return true}
 if(result.record){applySavedRecord(result.record);offlineState={enabled:false,savedAt:null,pendingMinutes:0,...result.record.data.offline};offlineSession={id:result.record.id,revision:result.record.revision||0,name:result.record.name}}
 $('offlineStatus').textContent='另一個分頁已更新這份存檔，已讀回最新結果，沒有重複結算。';return false;
}
async function runOfflineProgress(){
 await waitForSimulation();if(offlineRunning||jumping||transitioning||saving||!offlineSession||!saveStore.atomic||!offlineState.pendingMinutes)return false;
 const before=snapshot(),oldPaused=paused;let total=Math.min(offlineState.pendingMinutes,Math.max(1,Math.floor(Number($('offlineMinutes').value)||offlineState.pendingMinutes))),completed=0;
 offlineRunning=true;cancelOffline=false;jumping=true;paused=true;playerInput.clear();clockScheduler.reset();motion.reset();$('cancelOffline').hidden=false;
 const buttons=[...document.querySelectorAll('button,input,select')].filter(b=>b.id!=='cancelOffline'),disabled=buttons.map(b=>b.disabled);buttons.forEach(b=>b.disabled=true);
 try{
  await GenesisOffline.run({remaining:total,advance:async()=>{await advanceMinuteAsync();offlineState.pendingMinutes--;completed++},now:()=>performance.now(),stop:()=>cancelOffline,yield:()=>new Promise(resolve=>setTimeout(resolve,0)),progress:()=>{$('offlineStatus').textContent='離線模擬 '+completed+' / '+total+' 分鐘｜尚餘 '+offlineState.pendingMinutes+' 分鐘'}});
  const success=await settleOffline();if(success)$('offlineStatus').textContent=(cancelOffline?'已停止並保存':'已完成並保存')+' '+completed+' 分鐘，剩餘 '+offlineState.pendingMinutes+' 分鐘可繼續。';return success;
 }catch(error){applySavedRecord({data:before,name:offlineSession.name});offlineState={...before.offline};$('offlineStatus').textContent='離線模擬未結算，已恢復開始前的進度：'+error.message;return false}
 finally{offlineRunning=false;jumping=false;paused=oldPaused;clockScheduler.reset();motion.reset();$('cancelOffline').hidden=true;buttons.forEach((b,i)=>b.disabled=disabled[i]);renderOffline()}
}
async function skipOfflineProgress(){await waitForSimulation();if(!offlineSession||offlineRunning||jumping||!saveStore.atomic)return;const pending=offlineState.pendingMinutes;offlineState.pendingMinutes=0;try{if(await settleOffline())$('offlineStatus').textContent='已略過 '+pending+' 分鐘，世界時間保持不變。'}catch(e){offlineState.pendingMinutes=pending;$('offlineStatus').textContent='未能保存：'+e.message}renderOffline()}
