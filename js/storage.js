(function(root){
'use strict';
function create(indexedDB,local){
 let dbPromise;
 async function database(){if(!indexedDB)return null;if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open('genesis-saves',1);req.onupgradeneeded=()=>req.result.createObjectStore('slots',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('存檔資料庫等待其他分頁關閉'))});return dbPromise}
 async function transaction(mode,action){const db=await database();if(!db)return null;return new Promise((resolve,reject)=>{const tx=db.transaction('slots',mode),req=action(tx.objectStore('slots'));let result;req.onsuccess=()=>{result=req.result};tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('存檔中斷'))})}
 return {
  async save(id,name,data){const record={id,name,updatedAt:new Date().toISOString(),data};if(indexedDB){await transaction('readwrite',s=>s.put(record));return record}local.setItem('genesis-slot-'+id,JSON.stringify(record));return record},
  async load(id){let record=indexedDB?await transaction('readonly',s=>s.get(id)):JSON.parse(local.getItem('genesis-slot-'+id)||'null');if(record)return record;if(id==='slot1'){const raw=local.getItem('genesis-v05')||local.getItem('genesis-v04')||local.getItem('genesis-v03');if(raw)return {id,name:'舊版存檔',data:JSON.parse(raw)}}return null},
  async list(){if(indexedDB)return await transaction('readonly',s=>s.getAll());const records=[];for(const id of ['slot1','slot2','slot3','slot4','slot5','auto']){const raw=local.getItem('genesis-slot-'+id);if(raw)records.push(JSON.parse(raw))}return records},
  backend:indexedDB?'IndexedDB':'localStorage（備援）'
 };
}
root.GenesisStorage={create};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapter: extracted without changing function bodies or shared state.
function snapshot(){syncCity();return JSON.parse(JSON.stringify({gameVersion:GENESIS_VERSION,simulationMode,cities,selectedCity,nextCity,caravans,lastFounded,minutePart,terrainVersion,policy,budgetReport,world,npcs,player,food,wood,time,price,logs,weather,weatherOverride,ore,shops,fiber,treasury,nextId,W,H,seed,nextShop,cam:godCamera||cam,census,lastExpansion,bridgeVersion:1}))}

async function refreshSlots(){try{const records=await saveStore.list();for(const option of $('saveSlot').options){const record=records.find(r=>r.id===option.value);option.textContent=(option.value==='auto'?'自動存檔':'存檔 '+option.value.slice(-1))+(record?' · '+record.name+' · '+new Date(record.updatedAt).toLocaleString('zh-TW'):' · 空白')}}catch(e){$('saveStatus').textContent='讀取存檔清單失敗：'+e.message}}

async function saveCurrent(auto=false){if(saving||jumping||transitioning)return;saving=true;try{const id=auto?'auto':$('saveSlot').value,name=auto?'自動存檔':($('saveName').value.trim()||'第 '+day()+' 天');await saveStore.save(id,name,snapshot());$('saveStatus').textContent=(auto?'自動':'')+'儲存成功 · '+saveStore.backend;await refreshSlots()}catch(e){$('saveStatus').textContent='儲存失敗：'+e.message;note('儲存失敗，請匯出備份')}finally{saving=false}}

let slotNameRequest = 0;
