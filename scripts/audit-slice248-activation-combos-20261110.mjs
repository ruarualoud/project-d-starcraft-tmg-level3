import fs from 'node:fs';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});const result={rooms:[],modelCalls:0,originalWrites:0};
const core=new Set(['deploy','move','run','disengage','charge','fight','ranged_attack']);
for(const run of ['r1-daelaam','r1-known-enemy-a1','r1-ds','r1-daybreak-a1']){
 const dir='build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-'+run;
 const priv=JSON.parse(fs.readFileSync(dir+'/runner-private.json'));const db=new DatabaseSync(dir+'/room.sqlite',{readOnly:true});const row=db.prepare('select * from sc_rooms').get();db.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:JSON.parse(row.aggregate_cipher).keyId,cacheAggregatePayloads:false});
 const state=codec.decode(row.aggregate_cipher,`room:${row.room_id}:aggregate`).envelope.state;
 const report={run,activeAbilityCounts:{},rangedSequenceInterruptions:[],beforeAbilityWithoutMainAction:[]};
 let activation=null,sequence=null;
 for(const log of state.log||[]){
  const a=log.action?.sourceAction||log.action;if(!a||a.actionType==='ability_lifecycle')continue;
  const k=`${log.round}:${log.phase}:${a.sideKey}:${a.pieceId}`;
  if(sequence&&sequence.key!==k)sequence=null;
  const events=log.events||[];
  const ability=/^resolve_(characteristic|relocation|battlefield|unit_lifecycle|terran|zerg|protoss)/.test(a.actionType)||a.actionType==='use_active_ability';
  if(ability){
   const label=a.abilityName||a.characteristicStatusPlan?.abilityName||a.actionType;
   report.activeAbilityCounts[label]=(report.activeAbilityCounts[label]||0)+1;
   if(sequence)report.rangedSequenceInterruptions.push({round:log.round,phase:log.phase,logId:log.id,pieceId:a.pieceId,ability:label,opened:sequence.logId});
   if(activation?.key!==k)activation={key:k,main:false,buffs:[],round:log.round,phase:log.phase,pieceId:a.pieceId};
   if(!activation.main)activation.buffs.push({logId:log.id,ability:label});
  }
  if(core.has(a.actionType)){
   if(activation?.key!==k)activation={key:k,buffs:[],round:log.round,phase:log.phase,pieceId:a.pieceId};
   activation.main=true;
  }
  if(a.actionType==='finish_activation'){
   if(activation?.key===k&&!activation.main&&activation.buffs.length)report.beforeAbilityWithoutMainAction.push(activation);
   activation=null;sequence=null;
  }
  for(const e of events)if(typeof e.sequenceContinues==='boolean')sequence=e.sequenceContinues?{key:k,logId:log.id}:null;
  if(a.actionType==='finish_ranged_attack_sequence')sequence=null;
 }
 result.rooms.push(report);console.log(JSON.stringify({run,beforeAbilityWithoutMainAction:report.beforeAbilityWithoutMainAction.length,rangedSequenceInterruptions:report.rangedSequenceInterruptions.length,activeAbilityCounts:report.activeAbilityCounts}));
}
fs.writeFileSync(out+'/audit.json',JSON.stringify(result,null,2));
