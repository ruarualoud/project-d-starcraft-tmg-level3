import fs from 'node:fs/promises';
import path from 'node:path';import {DatabaseSync} from 'node:sqlite';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';
const D=import.meta.dirname,prev=path.resolve(D,'../wave4-r23-raptor-intervention-20261204'),rt="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime";
const local=n=>import(path.join(rt,n)),un=async f=>JSON.parse(gunzipSync(await fs.readFile(f))),json=async f=>JSON.parse(await fs.readFile(f));
const {hashStarcraftTmgContract:hash}=await local('packages/authoritative-engine/referee-crypto-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode}=await local('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const {selectStarcraftTmgPlannerLocalReplayAttemptV1:replay}=await local('packages/online-agent-session/live-flash-decision-port-v1.mjs');
const {readBoundDeploymentReview:read,boundDeploymentRows:bind}=await local('packages/online-agent-session/bound-deployment-review-v2.mjs');
const {currentDeploymentProbe:project}=await local('packages/online-agent-session/deployment-probe-reading-v1.mjs');
const error=(code,detail)=>Object.assign(new Error(code),{code,detail});const results=[];
for(const tag of ['Near','Far']){
 const dir=path.join(prev,tag+'-planning'),s=await un(path.join(prev,'state',tag+'-complete-input.gz'));const input={...s.input,memory:s.input.matchMemory};
 const db=new DatabaseSync(path.join(dir,'live-decisions.sqlite'),{readOnly:true});const record=decode(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);db.close();
 const result=await json(path.join(dir,'result.public.json')),raw=result.submissions[0].arguments,choice=Object.values(record.decisions).find(c=>c.authority.stateHash===result.stateHash);assert(choice);assert.equal(choice.attemptKeys.length,1);const id=choice.attemptKeys[0];
 const opts={eligibleAlreadyRevalidatedAttemptKeys:[id],onlyValid:true};assert.equal(replay(choice,input,opts),id);
 const prompt=await un(path.join(dir,'prompt.private.gz'));const paid=new DatabaseSync(path.join(dir,'provider-attempts.sqlite'),{readOnly:true});assert.deepEqual(paid.prepare('select prompt_assembly_hash from sc_provider_attempts').all().map(r=>r.prompt_assembly_hash),[prompt.promptArtifactHash]);paid.close();
 const peer=prompt.nodes.find(n=>n.nodeId==='deployment-placement-comparison').content;const original=peer.conditionalAssaultProbe;const rows=bind(input,{...choice,stage:'planning'});
 const body={version:'deployment_reachability_v1',kind:'tested_layouts',authority:choice.authority,placements:rows.map(({unitId,actionHash})=>({unitId,actionHash})),...original};
 const probe={...body,evidenceRef:hash(body)},p=project(probe,rows,choice.authority);assert(p);
 const auditChoice={...choice,stage:'planning',deploymentPeerEvidence:{...peer,conditionalAssaultProbe:probe}};
 assert.equal(replay(auditChoice,input,opts),null);let issue;
 try{read(raw,rows,raw.recommendedCandidateId,error,p);}catch(e){issue={code:e.code,detail:e.detail};}
 assert.equal(issue?.code,tag==='Near'?'PLANNER_DEPLOYMENT_RELATIVE_LANE_DENIAL_UNSUPPORTED':'PLANNER_DEPLOYMENT_TESTED_PATH_OVER_BUDGET_OMITTED');
 const allowed=[];for(const selected of rows){const basis={...raw.deploymentChoiceReview,selectedRow:selected.ref,evidenceRef:p.evidenceRef,observedEffect:p.finding,choiceBasis:'other_priority',
 opponentEffect:tag==='Near'?'Both placements allow contact; only the tested follower formation differs.':'Both tested routes exceed the rolled budget.',
 marginalPayoff:selected.ref==='A'?'Spend one more supply to place one extra model.':'Keep one supply available for a later deployment.'};assert(read({deploymentChoiceReview:basis},rows,selected.candidateId,error,p));allowed.push(selected.ref);}
 const other=input.spatialActionSpace.parameterDomains.find(d=>!rows.some(r=>r.candidateId===d.domainId));assert(other);
 const otherReview={...raw.deploymentChoiceReview,selectedRow:'other_current_choice',evidenceRef:p.evidenceRef,observedEffect:p.finding,choiceBasis:'other_priority',opponentEffect:'Keep the scoped referee observation on record.',marginalPayoff:'Prefer another current deployment to pursue the mission marker.'};
 assert(read({deploymentChoiceReview:otherReview},rows,other.domainId,error,p));allowed.push('other_current_choice');
 assert.equal(project(probe,[...rows].reverse(),choice.authority),null);assert.equal(project(probe,rows,{...choice.authority,stateRevision:24}),null);
 const compliant={...raw.deploymentChoiceReview,opponentEffect:'Both tested paths exceed the rolled budget.',marginalPayoff:'Keep options open.',evidenceRef:p.evidenceRef,observedEffect:p.finding,choiceBasis:'other_priority'};
 assert.throws(()=>read({deploymentChoiceReview:{...compliant,observedEffect:'only_A_reaches_target'}},rows,raw.recommendedCandidateId,error,p));
 assert.throws(()=>read({deploymentChoiceReview:{...compliant,evidenceRef:'0'.repeat(64)}},rows,raw.recommendedCandidateId,error,p));
 results.push({tag,originalPrompt:prompt.promptArtifactHash,originalReplyHash:hash(raw),oldContractAccepts:true,revisedContractAccepts:false,issue,finding:p.finding,validChoices:allowed,providerCalls:0});
}await fs.writeFile(D+'/old-replies.public.json',JSON.stringify(results,null,2));console.log(results.map(r=>[r.tag,r.issue.code,r.validChoices]));
