'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync('js/storage.js','utf8'),ctx);const make=ctx.GenesisStorage.backup;
const stamp='2026-12-14T00:00:00.000Z',record={id:'slot1',name:'十一日村莊',revision:4,updatedAt:stamp,data:{seed:12,time:1440,npcs:[{id:7}],player:{ore:8},offline:{savedAt:10,pendingMinutes:60}}};
const before=JSON.stringify(record),result=JSON.parse(JSON.stringify(make(record,stamp)));assert.equal(result.format,'GENESIS');assert.equal(result.version,1);assert.equal(result.exportedAt,stamp);assert.deepEqual(result.data,record.data);assert.deepEqual(result.slot,{id:'slot1',name:record.name,revision:4,savedAt:stamp});assert.equal(JSON.stringify(record),before,'export never migrates, reloads, or timestamps stored data');
const protectedRecord={...record,id:'auto-backup'};assert.equal(make(protectedRecord,stamp).slot.id,'auto-backup');assert.equal(make(protectedRecord,stamp).data.offline.savedAt,10);assert.equal(make({id:'slot1',data:record.data},stamp).slot.savedAt,null);assert.throws(()=>make(null,stamp),/沒有存檔/);assert.throws(()=>make({id:'slot3'},stamp),/沒有存檔/);
console.log('Saved-slot backup: exact persisted data/offline timestamp, source metadata, protected/legacy records and empty-slot rejection passed.');
