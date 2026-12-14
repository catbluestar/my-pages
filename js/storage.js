(function(root){
'use strict';
function create(indexedDB,local){
 let dbPromise;
 const recoveryId='auto-backup',protectedMessage='這是保護備份，請選擇其他欄位另存。';
 async function database(){if(!indexedDB)return null;if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open('genesis-saves',1);req.onupgradeneeded=()=>req.result.createObjectStore('slots',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('存檔資料庫等待其他分頁關閉'))});return dbPromise}
 async function transaction(mode,action){const db=await database();if(!db)return null;return new Promise((resolve,reject)=>{const tx=db.transaction('slots',mode),req=action(tx.objectStore('slots'));let result;req.onsuccess=()=>{result=req.result};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('存檔中斷'))})}
 async function write(id,name,data,expected){
  if(id===recoveryId)throw Error(protectedMessage);
  const make=previous=>({id,name,updatedAt:new Date().toISOString(),revision:(previous?.revision||0)+1,data});
  if(!indexedDB){if(expected!=null)throw Error('離線結算需要IndexedDB');const previous=JSON.parse(local.getItem('genesis-slot-'+id)||'null'),record=make(previous);local.setItem('genesis-slot-'+id,JSON.stringify(record));return {applied:true,record}}
  const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction('slots','readwrite'),store=tx.objectStore('slots'),req=store.get(id);let result;req.onsuccess=()=>{const previous=req.result;if(expected!=null&&(previous?.revision||0)!==expected){result={applied:false,record:previous};return}const record=make(previous);store.put(record);result={applied:true,record}};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('存檔結算中斷'))});
 }
 async function saveAuto(name,data,preservePrevious=false){
  const shouldPreserve=previous=>!!previous&&(preservePrevious||previous.data?.seed!==data.seed||(previous.data?.terrainVersion||1)!==(data.terrainVersion||1));
  const make=previous=>({id:'auto',name,updatedAt:new Date().toISOString(),revision:(previous?.revision||0)+1,data});
  const recovery=(previous,backup)=>({...previous,id:recoveryId,revision:(backup?.revision||0)+1});
  if(!indexedDB){
   const previous=JSON.parse(local.getItem('genesis-slot-auto')||'null'),record=make(previous),backupRaw=local.getItem('genesis-slot-'+recoveryId);let backedUp=false;
   try{if(shouldPreserve(previous)){local.setItem('genesis-slot-'+recoveryId,JSON.stringify(recovery(previous,JSON.parse(backupRaw||'null'))));backedUp=true}local.setItem('genesis-slot-auto',JSON.stringify(record));return record}
   catch(error){if(backedUp)try{if(backupRaw!=null)local.setItem('genesis-slot-'+recoveryId,backupRaw);else if(local.removeItem)local.removeItem('genesis-slot-'+recoveryId);else local.setItem('genesis-slot-'+recoveryId,'null')}catch{}throw error}
  }
  const db=await database();return new Promise((resolve,reject)=>{
   const tx=db.transaction('slots','readwrite'),store=tx.objectStore('slots'),request=store.get('auto');let record,failure;
   const put=(previous,backup)=>{try{if(shouldPreserve(previous))store.put(recovery(previous,backup));record=make(previous);store.put(record)}catch(error){failure=error;tx.abort()}};
   request.onsuccess=()=>{const previous=request.result;if(shouldPreserve(previous)){const backup=store.get(recoveryId);backup.onsuccess=()=>put(previous,backup.result)}else put(previous,null)};
   tx.oncomplete=()=>resolve(record);tx.onerror=event=>{failure=failure||event.target?.error||tx.error||Error('自動存檔中斷，原進度未覆寫')};tx.onabort=()=>reject(failure||tx.error||Error('自動存檔中斷，原進度未覆寫'));
  });
 }
 return {
  async save(id,name,data){return (await write(id,name,data)).record},
  saveAuto,
  compareAndSave:(id,revision,name,data)=>write(id,name,data,revision),atomic:!!indexedDB,
  async load(id){let record=indexedDB?await transaction('readonly',s=>s.get(id)):JSON.parse(local.getItem('genesis-slot-'+id)||'null');if(record)return record;if(id==='slot1'){const raw=local.getItem('genesis-v05')||local.getItem('genesis-v04')||local.getItem('genesis-v03');if(raw)return {id,name:'舊版存檔',data:JSON.parse(raw)}}return null},
  async list(){if(indexedDB)return await transaction('readonly',s=>s.getAll());const records=[];for(const id of ['slot1','slot2','slot3','slot4','slot5','auto',recoveryId]){const raw=local.getItem('genesis-slot-'+id);if(raw){const record=JSON.parse(raw);if(record)records.push(record)}}return records},
  backend:indexedDB?'IndexedDB':'localStorage（備援）'
 };
}
function backup(record,exportedAt=new Date().toISOString()){
 if(!record?.data)throw Error('這個欄位沒有存檔，請先儲存，或選「匯出目前世界」。');
 return {format:'GENESIS',version:1,exportedAt,slot:{id:record.id,name:record.name||'',revision:record.revision||0,savedAt:record.updatedAt||null},data:record.data};
}
root.GenesisStorage={create,backup,recoveryId:'auto-backup'};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapter: extracted without changing function bodies or shared state.
function snapshot(){syncCity();return JSON.parse(JSON.stringify({gameVersion:GENESIS_VERSION,simulationMode,cities,selectedCity,nextCity,caravans,lastFounded,minutePart,terrainVersion,policy,budgetReport,world:GenesisStream.is(world)?[]:world,streamWorld:GenesisStream.store(world)?.encode(),npcs,player,food,wood,time,price,logs,weather,weatherOverride,worldEvents,chronicle,forestry,ore,shops,fiber,treasury,nextId,W,H,seed,nextShop,cam:godCamera||cam,census,lastExpansion,offline:{...offlineState},bridgeVersion:1}))}

let saveWorldGeneration=0,lastAutoGeneration=-1,saveRecoveryNotice=null,saveRecoveryAvailable=false;
function resetSaveContext(){saveWorldGeneration++;clearBackupDownload()}
function renderSaveSafety(){
 const readonly=$('saveSlot').value===GenesisStorage.recoveryId;
 if(readonly){$('save').disabled=true;$('importSave').disabled=true}else if(!jumping&&!transitioning&&!simulationBusy&&!offlineRunning){$('save').disabled=false;$('importSave').disabled=false}
 $('saveName').readOnly=readonly;
 if(saveRecoveryNotice)saveRecoveryNotice.textContent=readonly?(saveRecoveryAvailable?'這是換世界前的保護備份，不能覆寫。可直接匯出選取存檔；讀取後請另存到命名欄位。':'目前尚無保護備份；有舊自動存檔時，換世界後第一次自動存檔會保留它。'):'重新整理或換世界後，第一次自動存檔會保留上一份進度到「上次世界自動備份」。重要世界也可另存命名欄位或匯出。';
}
async function refreshSlots(){try{
 setupSaveExportUI();
 if(!saveRecoveryNotice){const option=document.createElement('option');option.value=GenesisStorage.recoveryId;option.textContent='上次世界自動備份';$('saveSlot').append(option);saveRecoveryNotice=document.createElement('p');saveRecoveryNotice.id='saveRecoveryNotice';saveRecoveryNotice.className='muted';$('saveStatus').before?.(saveRecoveryNotice)}
 renderSaveSafety();const records=await saveStore.list();saveRecoveryAvailable=records.some(r=>r.id===GenesisStorage.recoveryId);
 for(const option of $('saveSlot').options)renderSaveOption(option,records.find(r=>r.id===option.value));
 renderSaveSlotDetails(records.find(r=>r.id===$('saveSlot').value),$('saveSlot').value);
 }catch(e){$('saveStatus').textContent='讀取存檔清單失敗：'+e.message}finally{renderSaveSafety()}}

async function saveCurrent(auto=false){if(saving||jumping||transitioning)return;if(!auto&&$('saveSlot').value===GenesisStorage.recoveryId){$('saveStatus').textContent='這是保護備份，請選擇其他欄位另存。';return}saving=true;try{await waitForSimulation();const id=auto?'auto':$('saveSlot').value,name=auto?'自動存檔':($('saveName').value.trim()||'第 '+day()+' 天'),savedGeneration=saveWorldGeneration,data=createSaveSnapshot();const record=id==='auto'?await saveStore.saveAuto(name,data,lastAutoGeneration!==savedGeneration):await saveStore.save(id,name,data);if(id==='auto')lastAutoGeneration=savedGeneration;if(!auto)offlineSession={id,revision:record.revision||0,name:record.name};$('saveStatus').textContent=(auto?'自動':'')+'儲存成功 · '+saveStore.backend;await refreshSlots()}catch(e){$('saveStatus').textContent='儲存失敗：'+e.message;note('儲存失敗，請匯出備份')}finally{saving=false}}

let slotNameRequest = 0;

let saveExportUIReady=false,saveExportBusy=false,backupDownloadURL=null;
function savedSlotTitle(id){return id==='auto-backup'?'上次世界自動備份':id==='auto'?'自動存檔':id==='current'?'目前世界':'存檔 '+id.slice(4)}
function renderSaveOption(option,record){const label=savedSlotTitle(option.value)+(option.value===GenesisStorage.recoveryId?'（保護）':''),date=record?.updatedAt?new Date(record.updatedAt):null;option.textContent=label+(record?' · '+record.name+' · '+(date&&Number.isFinite(date.getTime())?date.toLocaleString('zh-TW'):'儲存時間未知'):' · 空白')}
function renderSaveSlotDetails(record,id){
 if(!saveExportUIReady||id!==$('saveSlot').value)return;
 const option=[...$('saveSlot').options].find(o=>o.value===id);if(option)renderSaveOption(option,record);if(id===GenesisStorage.recoveryId){saveRecoveryAvailable=!!record;renderSaveSafety()}
 $('saveSlotDetails').textContent=record?.data?savedSlotTitle(id)+'：'+(record.name||'未命名')+'｜第 '+(Math.floor(record.data.time/144)+1)+' 天｜'+record.data.npcs.length+' 人。匯出會保留這份已儲存的進度。':savedSlotTitle(id)+'：空白。請先按「儲存」，或選「匯出目前世界」。';
}
function clearBackupDownload(){if(backupDownloadURL){URL.revokeObjectURL(backupDownloadURL);backupDownloadURL=null}if(saveExportUIReady){$('backupDownload').hidden=true;$('backupDownload').removeAttribute?.('href')}}
function setupSaveExportUI(){
 if(saveExportUIReady)return;saveExportUIReady=true;
 const hint=document.createElement('p');hint.id='saveHelp';hint.className='muted';hint.textContent='儲存：保留在這個瀏覽器。讀取：繼續該欄位的世界。匯出選取存檔：下載該欄位的JSON備份，可保管或換裝置匯入。';$('exportSave').before?.(hint);
 const details=document.createElement('p');details.id='saveSlotDetails';details.className='muted';details.setAttribute('aria-live','polite');$('exportSave').before?.(details);
 $('exportSave').textContent='匯出選取存檔';
 const current=document.createElement('button');current.id='exportCurrent';current.type='button';current.textContent='匯出目前世界';current.onclick=()=>exportSaveBackup(true);$('exportSave').after?.(current);
 const link=document.createElement('a');link.id='backupDownload';link.hidden=true;link.style.overflowWrap='anywhere';link.textContent='再次下載備份';current.after?.(link);
}
async function exportSaveBackup(current=false){
 if(saveExportBusy)return;const id=current?'current':$('saveSlot').value;saveExportBusy=true;$('saveStatus').textContent='正在準備'+savedSlotTitle(id)+'備份…';
 try{
  await waitForSimulation();while(saving)await new Promise(resolve=>setTimeout(resolve,0));
  const record=current?{id,name:'目前世界',data:createSaveSnapshot()}:await saveStore.load(id);
  const data=GenesisStorage.backup(record),json=JSON.stringify(data),filename='genesis-'+id+'-day-'+(Math.floor(data.data.time/144)+1)+'-seed-'+data.data.seed+'.json';
  clearBackupDownload();backupDownloadURL=URL.createObjectURL(new Blob([json],{type:'application/json'}));
  const link=$('backupDownload');link.href=backupDownloadURL;link.download=filename;link.textContent='再次下載：'+filename;link.hidden=false;link.click();
  $('saveStatus').textContent='已準備'+savedSlotTitle(id)+'備份（第 '+(Math.floor(data.data.time/144)+1)+' 天，'+data.data.npcs.length+' 人）。請查看瀏覽器下載；也可點「再次下載」。';return data;
 }catch(error){$('saveStatus').textContent='匯出失敗：'+error.message;return null}finally{saveExportBusy=false}
}


let offlineState={enabled:false,savedAt:null,pendingMinutes:0},offlineSession=null,offlineRunning=false,cancelOffline=false;
function resetOfflineState(){offlineState={enabled:false,savedAt:null,pendingMinutes:0};offlineSession=null;offlineRunning=false;cancelOffline=false}
function createSaveSnapshot(){const data=snapshot();data.offline.savedAt=Date.now();return data}
function offerOffline(record){
 offlineState={enabled:false,savedAt:null,pendingMinutes:0,...record.data.offline};offlineSession={id:record.id,revision:record.revision||0,name:record.name};
 offlineState.pendingMinutes=GenesisOffline.pending(offlineState,Date.now());renderOffline();
 if(record.id===GenesisStorage.recoveryId){offlineSession=null;renderOffline();$('offlineStatus').textContent='已讀回保護備份。請先另存到命名欄位，再處理離線進度。'}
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
