import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { completeOfficialCurrentProductCleanupStateV1, resolveOfficialCurrentProductInitiativeV1 } from '../packages/product-composition/official-match-cleanup-successor-v1.mjs';
import { OFFICIAL_MISSION_ROUND_START_POLICY_V13 } from '../packages/rule-atoms/official-mission-round-start-policy-v13.mjs';
import { priorCleanup, priorInitiative } from '../build/ticket-28-wave2-capabilities-20261113-v1/nerazim-cleanup-continuation/prior-match-stage-oracle.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base='build/ticket-28-wave2-capabilities-20261113-v1/nerazim-cleanup-continuation/';
const repairRef=process.argv.find(arg=>arg.startsWith('--repair-ref='))?.slice(13);
const result=await runProductBoundaryCheck({directory:path.join(root,base,'shared-match-compatibility'),identity:{
 factoryModule:'packages/product-composition/official-match-cleanup-successor-v1.mjs',factoryExport:'completeOfficialCurrentProductCleanupStateV1',
 sourceRef:base+'original-match-stage-bodies.json',contractVersion:'T28-shared-Match-cleanup-and-initiative-mechanical-extraction-v1',
},steps:[{name:'consume',repairRef,openProduct:async()=>({state:JSON.parse(await fs.readFile(path.join(root,base,'exhausted/authority.json'),'utf8')).state}),check:async({state})=>{
 const cases=[];
 for(const updated of [false,true]){
  const input=structuredClone(state);
  if(updated)input.officialMissionRoundStartPolicy=structuredClone(OFFICIAL_MISSION_ROUND_START_POLICY_V13);
  const before=structuredClone(input);
  assert.deepEqual(completeOfficialCurrentProductCleanupStateV1(input),priorCleanup(input).state);
  assert.deepEqual(input,before);
  cases.push({kind:'cleanup',missionBeforePriority:updated,exact:true});
 }
 for(const [scores,rolls] of [[{player1:0,player2:1},[]],[{player1:1,player2:0},[]],
  [{player1:1,player2:1},[1,1,1,1]],[{player1:1,player2:1},[6,6,1,1]],[{player1:1,player2:1},[1,1,6,6]]]){
  const input=priorCleanup(state).state;input.scores=scores;
  const action={actionType:'resolve_current_product_next_round_initiative',sideKey:input.firstPlayerSideKey,phase:'cleanup'};
  const options={chanceReveals:rolls.map(outcome=>({outcome}))};
  const before=structuredClone(input);
  assert.deepEqual(resolveOfficialCurrentProductInitiativeV1(input,action,options),priorInitiative(input,action,options));
  assert.deepEqual(input,before);cases.push({kind:'initiative',scores,rolls,exact:true});
 }
 const ref=base+'shared-match-compatibility.json';
 await atomicWrite(path.join(root,ref),JSON.stringify({cases,source:'mechanically captured pre-change product code, test oracle only',nativeTransitions:0,modelCalls:0},null,2)+'\n');
 return {evidenceRef:ref,checkpointRef:ref};
}}]});
console.log(JSON.stringify({status:result.status,passed:Object.keys(result.passed),failures:result.failures}));
