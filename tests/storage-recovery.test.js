'use strict';
const assert=require('node:assert/strict');require('../js/storage.js');
(async()=>{
 const data=new Map();let fail=null;
 const local={getItem:k=>data.get(k)??null,setItem(k,v){if(fail===k)throw Error('controlled storage quota');data.set(k,v)},removeItem:k=>data.delete(k)};
 const store=GenesisStorage.create(null,local),backup=GenesisStorage.recoveryId;
 await store.save('slot1','命名世界',{seed:99});await store.save('auto','舊世界',{seed:1,terrainVersion:5,food:80});const old=await store.load('auto');
 await store.saveAuto('新世界',{seed:2,terrainVersion:5,food:79},true);const protectedOld=await store.load(backup);assert.deepEqual(protectedOld.data,old.data);assert.equal(protectedOld.updatedAt,old.updatedAt);
 await store.saveAuto('同世界後續進度',{seed:2,terrainVersion:5,food:85});assert.deepEqual(await store.load(backup),protectedOld);
 // Different tabs can have different worlds even when neither runtime thinks
 // this is its first save. The store still preserves the displaced world.
 const displaced=await store.load('auto');await store.saveAuto('另一分頁',{seed:3,terrainVersion:5,food:70});assert.deepEqual((await store.load(backup)).data,displaced.data);
 await assert.rejects(store.save(backup,'誤覆寫',{seed:123}),/保護備份/);await assert.rejects(store.compareAndSave(backup,2,'誤結算',{seed:123}),/保護備份/);
 const before=[...data];fail='genesis-slot-auto';await assert.rejects(store.saveAuto('寫入失敗',{seed:4,terrainVersion:5},true),/quota/);assert.deepEqual([...data],before,'failed new auto write restores previous protected backup');fail=null;
 fail='genesis-slot-'+backup;await assert.rejects(store.saveAuto('備份寫入失敗',{seed:4,terrainVersion:5},true),/quota/);assert.deepEqual([...data],before,'failure to protect old data must prevent overwrite');fail=null;
 data.delete('genesis-slot-'+backup);const noBackupBefore=[...data];fail='genesis-slot-auto';await assert.rejects(store.saveAuto('無舊備份且寫入失敗',{seed:4},true));assert.deepEqual([...data],noBackupBefore);fail=null;
 for(let i=0;i<30;i++)await store.saveAuto('後續'+i,{seed:4,terrainVersion:5,food:i});assert.equal((await store.list()).length,3);assert.equal((await store.load('slot1')).data.seed,99);
 console.log(JSON.stringify({status:'passed',backend:'localStorage fallback',priorWorldPreserved:true,sameWorldBackupStable:true,crossTabWorldChangeDetected:true,protectedWriteRejected:true,quotaFailureRollback:true,boundedRecords:true,namedSlotUntouched:true}));
})().catch(e=>{console.error(e);process.exitCode=1});
