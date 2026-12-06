import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {DatabaseSync} from 'node:sqlite';import {gunzipSync} from 'node:zlib';import path from 'node:path';
const D=import.meta.dirname,rt="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime",local=n=>import(path.join(rt,n)),json=async n=>JSON.parse(await fs.readFile(path.join(D,n))),un=async n=>JSON.parse(gunzipSync(await fs.readFile(path.join(D,n))));
const {selectStarcraftTmgPlannerLocalReplayAttemptV1:replay}=await local('packages/online-agent-session/live-flash-decision-port-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode}=await local('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const {currentDeploymentProbe:project}=await local('packages/online-agent-session/deployment-probe-reading-v1.mjs');
const {boundDeploymentRows:bind,readBoundDeploymentReview:read}=await local('packages/online-agent-session/bound-deployment-review-v2.mjs');
const q=(await json('qualified-current.public.json')).probe,s=await un('state/Gate-complete-input.gz'),i={...s.input,memory:s.input.matchMemory},r=await json('Gate-planning/result.public.json'),raw=r.submissions[0].arguments;
const db=new DatabaseSync(path.join(D,'Gate-planning/live-decisions.sqlite'),{readOnly:true});let rec;try{rec=decode(db.prepare('select record_json from sc_live_decision_records').get().record_json);}finally{db.close();}
const source=Object.values(rec.decisions).find(c=>c.authority.stateHash===r.stateHash),c={...source,stage:'planning'},opt={eligibleAlreadyRevalidatedAttemptKeys:c.attemptKeys,onlyValid:true};
assert.equal(c.attemptKeys.length,1);assert.equal(replay(c,i,opt),c.attemptKeys[0]);const current={...c,deploymentPeerEvidence:{...c.deploymentPeerEvidence,conditionalAssaultProbe:q}};assert.equal(replay(current,i,opt),null);
const rows=bind(i,current),p=project(q,rows,c.authority,i.spatialObservation),error=(code,detail)=>Object.assign(new Error(code),{code,detail});assert(p.roles);let issue;try{read(raw,rows,raw.recommendedCandidateId,error,p);}catch(e){issue={code:e.code,detail:e.detail};}assert.equal(issue?.code,'PLANNER_DEPLOYMENT_LEGALITY_CONFLATED_WITH_CHARGE');
const checks=[];
function check(ref,extra={},expect=null){const row=rows.find(v=>v.ref===ref);const reading={...raw.deploymentChoiceReview,evidenceRef:q.evidenceRef,observedEffect:p.finding,chargeActorId:p.roles.chargeActor.unitId,chargeTargetId:p.roles.chargeTarget.unitId,selectedRow:ref,selectedExposure:ref==='A'?'opponent_can_engage':'opponent_cannot_engage',choiceBasis:ref==='A'?'other_priority':'deny_this_contact',payoffStatus:'conditional',opponentEffect:'Raptor can reach our Stalker after A and cannot reach it after B at this roll.',marginalPayoff:ref==='A'?'Accept exposure of Stalker to put one more Zealot model on the board.':'Prevent this contact and preserve one supply.',...extra};
 const validate=()=>read({deploymentChoiceReview:reading},rows,row.candidateId,error,p);
 if(expect)assert.throws(validate,{code:expect});else assert.doesNotThrow(validate);checks.push({ref,extra,expectedError:expect});}
check('A');check('B');check('A',{chargeActorId:rows[0].unitId},'PLANNER_DEPLOYMENT_CHARGE_ROLES_MISMATCH');check('B',{chargeTargetId:p.roles.chargeActor.unitId},'PLANNER_DEPLOYMENT_CHARGE_ROLES_MISMATCH');
check('A',{selectedExposure:'opponent_cannot_engage'},'PLANNER_DEPLOYMENT_SELECTED_EXPOSURE_MISMATCH');check('B',{selectedExposure:'opponent_can_engage'},'PLANNER_DEPLOYMENT_SELECTED_EXPOSURE_MISMATCH');
check('A',{choiceBasis:'deny_this_contact'},'PLANNER_DEPLOYMENT_CHOICE_EFFECT_UNPROVED');
check('B',{marginalPayoff:'Both deployments are legal. B alone prevents this contact.'});
const {hashStarcraftTmgContract:hash}=await local('packages/authoritative-engine/referee-crypto-v1.mjs');
await fs.writeFile(path.join(D,'perspective-replay.public.json'),JSON.stringify({unchangedPaidReplyHash:hash(raw),originallyAccepted:true,replayedUnderIssuedContract:true,revisedContractAccepted:false,issue,checks,extraProviderCalls:0},null,2));console.log(issue.code,checks.length);
