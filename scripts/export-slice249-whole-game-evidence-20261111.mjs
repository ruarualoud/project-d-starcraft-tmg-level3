import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {compilePostgameWholeGameEvidenceV1,projectWholeGameLearningOverviewV1} from '../packages/strategy-skills/postgame-whole-game-evidence-v1.mjs';
import {compilePostgameEnvironmentFactsV1} from '../packages/strategy-skills/postgame-environment-facts-v1.mjs';
import {writePostgameQueryArtifactsV1} from '../packages/strategy-skills/postgame-research-artifacts-v1.mjs';
const json=async p=>JSON.parse(await fs.readFile(p,'utf8'));const out=path.resolve(process.argv[2]);
const input=await json('output/pdf/2026-11-11-battle-reports/战报核对数据.json');await fs.mkdir(out,{recursive:true});
function readNative(dir,owner,through=Infinity){const db=new DatabaseSync(path.join(dir,'room.sqlite'),{readOnly:true});try{
 const first=db.prepare('SELECT * FROM sc_checkpoints ORDER BY state_revision LIMIT 1').get();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:owner.storeEncryptionKeyBase64,keyId:JSON.parse(first.checkpoint_cipher).keyId,cacheAggregatePayloads:false});
 const state=codec.decode(first.checkpoint_cipher,'room:'+first.room_id+':checkpoint:'+first.state_revision).state;
 const receipts=[];for(const row of db.prepare('SELECT * FROM sc_private_journal ORDER BY sequence').iterate()){
  const j=codec.decode(row.payload_cipher,'room:'+row.room_id+':private:'+row.sequence);
  if(j.type==='accepted_transition'&&j.payload.receipt.postStateRevision<=through)receipts.push(j.payload.receipt);
 }return {receipts,state};}finally{db.close();}}
const results=[];
for(const [id,b] of Object.entries(input.battles)){
 const segments=[];let initial;
 for(const [i,dir] of [b.prefixDirectory,b.sourceDirectory].entries()){
  const native=readNative(dir,await json(dir+'/runner-private.json'),i===0?b.prefixThrough:Infinity);initial??=native.state;
  const actions=(await fs.readFile(dir+'/actions.ndjson','utf8')).trim().split('\n').filter(Boolean).map(JSON.parse).filter(a=>i||a.postStateRevision<=b.prefixThrough);
  const segment={directory:dir,receipts:native.receipts,actions};
  if(i){segment.continuation=await json(dir+'/fork-receipt.json');segment.terminal=(await json(dir+'/training/postgame-review-episode.json')).terminalEvidence;}
  segments.push(segment);
 }
 const source={ref:'whole-game:'+id.toLowerCase()+':20261110',ancestryGroup:id.toLowerCase(),directory:b.sourceDirectory,stateHash:segments[0].receipts[0].preStateHash};
 const toolEvidence=new Map();
 if(process.argv.includes('--method-context-v2'))for(const segment of segments){
  const wanted=new Set(segment.actions.flatMap(a=>(a.decisionMaterialEvidence?.queryReceipts||a.intent?.queryReceipts||[]).map(q=>q.queryReceiptHash)));
  for(const seat of ['player1','player2']){
   const file=path.join(segment.directory,'seats',seat,'provider/live-decisions.sqlite');
   try{await fs.access(file);}catch(e){if(e.code==='ENOENT')continue;throw e;}
   const db=new DatabaseSync(file,{readOnly:true});try{for(const row of db.prepare('SELECT record_json FROM sc_live_decision_records').iterate()){
    let record=JSON.parse(row.record_json);if(record.encoding==='gzip-base64')record=JSON.parse(zlib.gunzipSync(Buffer.from(record.payload,'base64')));
    for(const d of Object.values(record.decisions||{}))for(const q of d.queryReceipts||[])if(wanted.has(q.queryReceiptHash)){
     const selected={handle:'query:'+q.queryReceiptHash,queryReceiptHash:q.queryReceiptHash,queryKind:q.queryKind,status:q.status,ok:q.ok,
      authority:{stateHash:d.authority?.stateHash,stateRevision:d.authority?.stateRevision,seatKey:d.authority?.seatKey},
      result:q.result,source:'saved_query_result',rulesAuthority:q.rulesAuthority};
     const old=toolEvidence.get(selected.handle);if(old&&JSON.stringify(old)!==JSON.stringify(selected))throw Error('QUERY_RECEIPT_IDENTITY_CONFLICT');
     toolEvidence.set(selected.handle,selected);
    }
   }}finally{db.close();}
  }
 }
 const game=compilePostgameWholeGameEvidenceV1({id:id.toLowerCase(),source,segments,
  ...(process.argv.includes('--method-context-v2')?{environmentFacts:compilePostgameEnvironmentFactsV1(initial),toolEvidence:await writePostgameQueryArtifactsV1([...toolEvidence.values()],path.join(out,id.toLowerCase()+'-queries')))}:{}),
  mission:initial.officialGameplayDataBundle.missionScoringProfile,
  armyConfigurationsBySeat:initial.armyBuildingConfigurationBySide,
  factionBySeat:Object.fromEntries(Object.entries(initial.armyBuildingConfigurationBySide).map(([seat,c])=>[seat,c.factionRecordKey])),
  rosters:initial.pieces.map(p=>({id:p.id,sideKey:p.sideKey,name:p.name,models:p.currentModels,recordKey:p.officialUnitRecordKey,upgrades:p.selectedUpgradeNames,equipment:p.equipment,weaponChoices:p.weaponChoices})),
  knownEngineeringIssues:[{id:'final-round-unlimited-supply',scope:{round:5,actionFamily:'reserve_deployment'},status:'source_and_product_handoff_fixed_original_board_geometry_not_reproven',effect:'Historical reserve options may have been hidden. Do not infer a deliberate choice to retain reserves from absence of deploy.',requiresCorrectedCounterfactual:true},
   {id:'future-horizon-beyond-mission',scope:{round:5,queries:['threat_relationships','formation_fire_exchange']},status:'source_and_product_handoff_fixed',effect:'Historical query could describe a next-round threat beyond the mission. Treat such predicted exposure as an engineering-contaminated premise.',requiresCorrectedCounterfactual:true}]});
 const bytes=JSON.stringify(game),overview=projectWholeGameLearningOverviewV1(game);await fs.writeFile(out+'/'+id.toLowerCase()+'.json.gz',zlib.gzipSync(bytes));
 await fs.writeFile(out+'/'+id.toLowerCase()+'-model-overview.json.gz',zlib.gzipSync(JSON.stringify(overview)));
 results.push({id,hash:game.hash,actions:game.timeline.length,rounds:game.rounds.map(r=>({round:r.round,actions:r.actionHandles.length})),publicExplanations:game.timeline.filter(t=>t.interpretation).length,planVersions:Object.keys(game.planVersions).length,fullBytes:Buffer.byteLength(bytes),modelBytes:Buffer.byteLength(JSON.stringify(overview)),terminal:game.terminal,segments:game.continuity.map(s=>s.actionCount)});
}
await fs.writeFile(out+'/material-summary.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
