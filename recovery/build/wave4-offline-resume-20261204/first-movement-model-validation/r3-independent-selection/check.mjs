import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import {projectStarcraftTmgSubmittedPlanningV1 as project,validateOpeningPassComparisonV1 as checkOpening,selectStarcraftTmgPlannerLocalReplayAttemptV1 as validateFull} from '../../code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {assessReserveComparison as checkReserve} from '../../code/packages/online-agent-session/reserve-window-comparison-v1.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../../code/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {decodeStarcraftTmgGeometryColumnReuseV2 as geom} from '../../code/packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
import {hashStarcraftTmgContract as hash} from '../../code/packages/authoritative-engine/referee-crypto-v1.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)), current=Number(process.argv[2]);
const getDir=i=>i===1?'.':'turn-'+i;
const a=read('treatment.prompt.json'), base=read('../r3-selection-contract/treatment.prompt.json');const getNode=p=>Object.fromEntries(p.nodes.map(x=>[x.nodeId,x.content]));const n=getNode(a),control=getNode(base);
const db=new DatabaseSync('../phase-a/player1/live-decisions.sqlite',{readOnly:true});const m=decode(db.prepare('select record_json from sc_live_decision_records').get().record_json);db.close();
const c=m.decisions[a.receipt.choiceKey],ob=n['current-spatial-observation'],finite=c.actionIndex.filter(i=>i.kind==='finite').map(i=>({candidateId:i.id,action:i.action})),domains=c.actionIndex.filter(i=>i.kind==='parameterized').map(i=>i.action);
const input={scope:m.scope,roomProjection:n['player-room-projection'],legalSpace:{...n['current-legal-space'],finiteActions:finite,parameterDomains:domains},spatialActionSpace:{authority:n['current-action-index'].authority,actionSpaceHash:c.authority.spatialActionSpaceHash,finiteActions:finite,parameterDomains:domains},spatialObservation:{...ob,...ob.authority,terrain:geom(ob.terrain)},matchMemory:n['same-match-memory'],planState:n['turn-plan-state'],preexecutionSearch:n['asynchronous-preexecution'],deploymentComparison:c.deploymentComparison};
const oldReceipts=base.receipt.queryReceiptHashes.map(k=>c.queryReceipts.find(x=>x.queryReceiptHash===k));assert.ok(oldReceipts.every(Boolean));const receipts=[...oldReceipts],attempts=[];
for(let i=1;i<=current;i++){
 const dir=getDir(i), reply=read(dir+'/worker-reply.private.json'),r=reply.usageReceipt,p=read(dir+'/treatment.prompt.json');
 const reservation=read(dir+'/reservation.public.json');assert.equal(reservation.artifactHash,p.promptArtifactHash);assert.equal(reservation.requestId,r.requestId);
 for(const id of ['player-room-projection','current-spatial-observation','current-legal-space','current-action-index','reserve-entry-coverage','strategy-skill-snapshot','turn-plan-state','same-match-memory'])assert.deepEqual(getNode(p)[id],control[id]);
 const {receiptHash,...rb}=r;assert.equal(hash(rb),receiptHash);assert.equal(r.physicalAttempts,1);assert.equal(r.automaticRetries,0);assert.deepEqual(r.providerProfileRef,read('../r3-selection-contract/settlement.public.json').receipt.providerProfileRef);
 const call=reply.output.providerTurn.toolCalls[0];assert.equal(call.argumentIssue??null,null);assert.equal(reply.output.providerTurn.finishReason,'tool_calls');
 attempts.push({model:r.reportedModel,usage:r.usage,tool:call.name,query:call.arguments.queryKind||null});
 if(i<current){const rc=read(dir+'/query-receipt.json');assert.equal(rc.authority?.stateHash??a.receipt.stateHash,a.receipt.stateHash);receipts.push(rc);}
 else assert.equal(call.name,'submit_planning');
}
const oldEntry=read('../r3-selection-contract/worker-reply.private.json');const last=read(getDir(current)+'/worker-reply.private.json');
function assess(output,queryReceipts){
 const raw=output.providerTurn.toolCalls[0].arguments;const out=project(raw,input,{terminal:true});const pick=c.actionIndex.find(x=>x.id===out.recommendedCandidateId);assert.ok(pick);
 const validate=fn=>{try{fn();return 'passed'}catch(e){if(!e.code)throw e;return e.code}};
 const key='lab-'+hash(output),candidate={...c,plannerResult:null,queryReceipts,attemptKeys:[key],attempts:{[key]:{attemptKey:key,status:'completed',stage:'planning',safeOutput:output}}};
 const full=validateFull(candidate,input,{onlyValid:true,eligibleAlreadyRevalidatedAttemptKeys:[key]})===key;
 const row=c.deploymentComparison.rows.find(r=>r.evidenceRef===raw.actionSelection.ref);
 return {action:pick.action.actionType,unit:pick.action.pieceId??null,choice:raw.actionSelection,row:row?{unit:row.unit,actualEntry:row.actualEntry,cost:row.cost,target:row.target,unitGap:row.unitGap,status:row.status}:null,compared:raw.candidateComparisons.map(x=>({id:x.candidateId,evaluation:x.evaluation})),rawComparison:raw.reserveComparison,goal:raw.plan.currentGoal,planChanges:raw.plan.futureActionPlans,verdict:raw.assessment.verdict,lifecycle:raw.lifecycleAssessment,opening:validate(()=>checkOpening(input,pick,out.candidateComparisons,queryReceipts)),reserve:validate(()=>checkReserve(input,pick,out,out.candidateComparisons,(code,msg)=>Object.assign(new Error(msg),{code}))),fullPlannerReplay:full};
}
const originalSuccessful=c.attempts[c.plannerResultAttemptKey];const calibration=assess(originalSuccessful.safeOutput,oldReceipts);
const old=assess(oldEntry.output,oldReceipts), fresh=assess(last.output,receipts);
const roomDB=new DatabaseSync('../phase-a/room.sqlite',{readOnly:true});const signed=JSON.parse(roomDB.prepare("select payload_json from sc_public_journal where json_extract(payload_json,'$.type')='accepted_transition' order by sequence desc limit 1").get().payload_json).payload;roomDB.close();
assert.equal(signed.postStateRevision,2);assert.equal(signed.postStateHash,a.receipt.stateHash);
const result={sample:'Stukov r2, independent step-3 planning only',attempts,calibrationPassed:calibration.fullPlannerReplay,baseline:old,treatment:fresh,signedRevision:signed.postStateRevision,signedState:signed.postStateHash,trainingTruth:false};
fs.writeFileSync('verified.public.json',JSON.stringify(result,null,2)+'\n',{mode:0o600});console.log(JSON.stringify({calibration:result.calibrationPassed,control:[old.action,old.opening,old.reserve],fresh:[fresh.action,fresh.row,fresh.opening,fresh.reserve,fresh.fullPlannerReplay],steps:attempts.map(x=>x.tool),room:result.signedRevision}));
