import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
const spec=JSON.parse(await fs.readFile(process.argv[2],'utf8'));
const out=path.resolve(process.argv[3]);await fs.mkdir(out,{recursive:true});
const count=(rows,key)=>{const result={};for(const x of rows){const k=key(x);result[k]=(result[k]||0)+1}return result};
const decode=s=>{let v=JSON.parse(s);if(v.encoding==='gzip-base64')v=JSON.parse(zlib.gunzipSync(Buffer.from(v.payload,'base64')).toString());return v};
const results={observedAt:new Date().toISOString(),round:spec.round,status:'read_only_snapshot',rooms:{},realModelCalls:0,roomWrites:0};
for(const [arm,dir] of Object.entries(spec.rooms)){
 const actions=(await fs.readFile(dir+'/actions.ndjson','utf8')).trim().split('\n').filter(Boolean).map(JSON.parse).filter(a=>a.round===spec.round);
 const indices=new Set(actions.map(a=>a.postStateRevision));const low=Math.min(...indices)-1,high=Math.max(...indices);
 const db=new DatabaseSync(dir+'/room.sqlite',{readOnly:true});
 const room=db.prepare('select room_id,aggregate_cipher from sc_rooms').get();
 const secret=JSON.parse(await fs.readFile(dir+'/runner-private.json','utf8'));
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(room.aggregate_cipher).keyId});
 const aggregate=codec.decode(room.aggregate_cipher,'room:'+room.room_id+':aggregate');
 const state=aggregate.envelope.state;
 const wholeJournal=db.prepare('select payload_json from sc_public_journal order by sequence').all().map(row=>JSON.parse(row.payload_json).payload);const journal=wholeJournal.filter(p=>indices.has(p.postStateRevision));const roundInitialization=wholeJournal.flatMap(p=>(p.events||[]).filter(e=>e.type==='current_product_round_activation_opened'&&[spec.round,spec.round+1].includes(e.round)).map(e=>({revision:p.postStateRevision,...e})));db.close();
 const events=journal.flatMap(p=>(p.events||[]).map(e=>({revision:p.postStateRevision,...e})));
 const decisions=[];for(const seat of ['player1','player2']){
   const file=dir+'/seats/'+seat+'/provider/live-decisions.sqlite';
   const ddb=new DatabaseSync(file,{readOnly:true});
   for(const row of ddb.prepare('select record_json from sc_live_decision_records').all()){
    const rec=decode(row.record_json);for(const decision of Object.values(rec.decisions||{}))if(decision.authority.stateRevision>=low&&decision.authority.stateRevision<high)decisions.push({seat,...decision});
   }ddb.close();
 }
 const queries=decisions.flatMap(d=>(d.queryReceipts||[]).map(q=>({seat:d.seat,revision:d.authority.stateRevision,kind:q.queryKind,status:q.status,reason:q.reason||q.result?.reason||null,scope:q.result?.noLegalPositionProven===false?'finite_search_not_global_impossibility':null})));
 const failures=decisions.flatMap(d=>Object.values(d.attempts||{}).filter(a=>a.failure||/failed|error/.test(a.status||'')).map(a=>({revision:d.authority.stateRevision,seat:d.seat,stage:a.stage,status:a.status,failure:a.failure?.reason||a.failure?.code||a.failure||null})));
 const gamePieces=(state.pieces||[]).filter(p=>!p.isToken);
 const totals={};for(const seat of ['player1','player2']){const units=gamePieces.filter(p=>p.sideKey===seat);const on=units.filter(p=>p.isOnField&&!p.isInReserves&&!p.isDestroyed&&!p.isRemoved);totals[seat]={onField:on.length,reserves:units.filter(p=>p.isInReserves&&!p.isDestroyed).length,destroyed:units.filter(p=>p.isDestroyed||p.isRemoved).length,livingFieldModels:on.reduce((n,p)=>n+(p.models||[]).filter(m=>!m.isDestroyed&&!m.isRemoved).length,0),fieldSupply:on.reduce((n,p)=>n+(p.currentSupply||0),0)}}
 const unitList=gamePieces.map(p=>({id:p.id||p.pieceId,name:p.name,seat:p.sideKey,onField:p.isOnField,reserve:p.isInReserves,destroyed:p.isDestroyed,removed:p.isRemoved,supply:p.currentSupply,models:(p.models||[]).filter(m=>!m.isDestroyed&&!m.isRemoved).length}));
 const complete=state.round>spec.round||state.terminal===true||state.gameOver===true;
 const summary={roundComplete:complete,at:{round:state.round,phase:state.phase,revision:aggregate.stateRevision,scores:state.scores},actionCount:actions.length,types:count(actions,a=>a.actionType),replayMismatch:actions.filter(a=>a.replayMatchesCurrent===false).length,missingReplay:actions.filter(a=>a.replayMatchesCurrent!==true).length,screenshotWarnings:actions.flatMap(a=>(a.screenshotWarnings||[]).map(w=>({r:a.postStateRevision,warning:w}))),queries:count(queries,q=>q.kind+':'+q.status),queryFailures:queries.filter(q=>!['exact','advisory_estimate','deferred'].includes(q.status)),attemptFailures:failures,events:count(events,e=>e.type),roundInitialization,scoringEvents:events.filter(e=>/score|marker_control|game_end/.test(e.type)),totals,units:unitList,planChanges:actions.filter(a=>a.planRevision||a.decisionMaterialEvidence?.planRevised).map(a=>({revision:a.postStateRevision,seat:a.sideKey,goal:a.planRevision?.currentGoal||a.intent?.currentGoal,reason:a.assessment?.revisionReason})),lastBoardScreenshot:actions.at(-1)?.boardScreenshot};
 results.rooms[arm]=summary;
 await fs.writeFile(out+'/'+arm+'-actions.json',JSON.stringify(actions.map(a=>({revision:a.postStateRevision,seat:a.sideKey,phase:a.phase,type:a.actionType,piece:a.pieceId,reason:a.selectedReason,summary:a.publicDecisionSummary,planRevision:a.planRevision,assessment:a.assessment,providerCalls:a.providerCalls,inputUnits:a.providerInputUnits,outputUnits:a.providerOutputUnits,boardScreenshot:a.boardScreenshot})),null,2));
 await fs.writeFile(out+'/'+arm+'-events.json',JSON.stringify(events,null,2));
}
results.status=Object.values(results.rooms).every(r=>r.roundComplete)?'round_complete_pending_semantic_review':'waiting_for_round_end';
await fs.writeFile(out+'/result.json',JSON.stringify(results,null,2));
console.log(JSON.stringify({status:results.status,rooms:Object.fromEntries(Object.entries(results.rooms).map(([k,r])=>[k,{at:r.at,roundComplete:r.roundComplete,actions:r.actionCount,replayMismatch:r.replayMismatch,queries:r.queries,failures:r.attemptFailures,totals:r.totals}]))}));
