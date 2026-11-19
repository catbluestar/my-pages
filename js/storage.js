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
