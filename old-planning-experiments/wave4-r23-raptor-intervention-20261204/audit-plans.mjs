import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
const D=import.meta.dirname,rt="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime",local=n=>import(path.join(rt,n)),json=async f=>JSON.parse(await fs.readFile(f)),un=async f=>JSON.parse(gunzipSync(await fs.readFile(f)));
const {selectStarcraftTmgPlannerLocalReplayAttemptV1:revalidate}=await local('packages/online-agent-session/live-flash-decision-port-v1.mjs');
const {boundDeploymentRows,readBoundDeploymentReview}=await local('packages/online-agent-session/bound-deployment-review-v2.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode}=await local('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');const gate=await json(path.join(D,'paired-gate.public.json'));const records=[];
for(const tag of ['Near','Far']){
 const dir=path.join(D,tag+'-planning'),r=await json(path.join(dir,'result.public.json')),setup=await un(path.join(D,'state',tag+'-complete-input.gz')),prompt=await un(path.join(dir,'prompt.private.gz'));
 const db=new DatabaseSync(path.join(dir,'live-decisions.sqlite'),{readOnly:true});let dec;try{dec=decode(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);}finally{db.close();}
 const c=Object.values(dec.decisions).find(x=>x.authority.stateHash===r.stateHash);assert(c);assert.equal(r.attempts.length,1);const pd=new DatabaseSync(path.join(dir,'provider-attempts.sqlite'),{readOnly:true});let row;try{row=pd.prepare('select prompt_assembly_hash,status,usage_known from sc_provider_attempts').get();}finally{pd.close();}
 assert.equal(row.prompt_assembly_hash,prompt.promptArtifactHash);assert.deepEqual(prompt.nodes.find(n=>n.nodeId==='deployment-placement-comparison').content.conditionalAssaultProbe,gate.visible[tag]);
 const input={...setup.input,memory:setup.input.matchMemory};const ids=c.attemptKeys;assert.equal(ids.length,1);const replayKey=revalidate(c,input,{eligibleAlreadyRevalidatedAttemptKeys:ids,onlyValid:true});const raw=r.submissions.find(t=>t.tool==='submit_planning')?.arguments;const rows=boundDeploymentRows(input,{...c,stage:'planning'});let selection=null;if(raw){try{selection=readBoundDeploymentReview(raw,rows,raw.recommendedCandidateId,c=>new Error(c));}catch(e){selection={error:e.message};}}
 const a=r.attempts[0];const ready=Boolean(replayKey&&replayKey===c.plannerResultAttemptKey);
 records.push({tag,revision:23,stateHash:r.stateHash,promptHash:row.prompt_assembly_hash,conditionalTestInDispatchedArtifact:true,providerStatus:a.status,inputUnits:a.reported_input_units,outputUnits:a.reported_output_units,attempts:1,plannerAcceptedAtLeastOnce:!!c.plannerResultAttemptKey,locallyValidSavedReply:replayKey!==null,acceptedAndLocallyReplayed:ready,acceptedThenReopened:!!c.plannerResultAttemptKey&&!r.planner,stageOnBudgetExit:c.stage,subsequentReview:c.movementOpportunity?{unit:c.movementOpportunity.pieceId,marker:c.movementOpportunity.targetId,status:c.movementOpportunity.status,reason:c.movementOpportunity.reason}:null,submission:raw?{recommendedCandidateId:raw.recommendedCandidateId,review:selection}:null,corrections:r.corrections,warnings:c.warnings,stackSeconds:r.elapsedMs/1000,decisionSeconds:r.decideMs/1000,providerSeconds:(Date.parse(a.settled_at)-Date.parse(a.reserved_at))/1000,signedRoomActions:0});
}
await fs.writeFile(path.join(D,'comparison.public.json'),JSON.stringify(records,null,2));
for(const r of records)console.log(r.tag,{acceptedDuringRun:r.plannerAcceptedAtLeastOnce,validInOfflineReplay:r.locallyValidSavedReply,selectedRow:r.submission?.review?.selectedRow,stackSeconds:r.stackSeconds});
