import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../../../code/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../../code/packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectStarcraftTmgSubmittedPlanningV1 as project,labInput,labNormalize} from '../../../code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {decodeStarcraftTmgGeometryColumnReuseV2 as geom} from '../../../code/packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
const base=path.resolve(import.meta.dirname,'..'),read=p=>JSON.parse(fs.readFileSync(p));
const id=read(path.join(base,'opening-r0.public.json')).roomId,dir=path.join(base,'rooms',id,'player1');
const db=new DatabaseSync(path.join(dir,'live-decisions.sqlite'),{readOnly:true});
const m=decode(db.prepare('select record_json from sc_live_decision_records').get().record_json);db.close();
const c=Object.values(m.decisions).find(c=>c.authority.stateRevision===2);
const a=c.attempts[c.plannerResultAttemptKey];
assert.equal(a.stage,'planning');const call=a.safeOutput.providerTurn.toolCalls[0];assert.equal(call.name,'submit_planning');
const prompt=read(path.join(dir,a.promptArtifactHash+'.prompt.json'));
const {promptArtifactHash,...body}=prompt;assert.equal(promptArtifactHash,hash(body));
const ns=Object.fromEntries(prompt.nodes.map(n=>[n.nodeId,n.content])),obs=ns['current-spatial-observation'];
const fin=c.actionIndex.filter(a=>a.kind==='finite').map(a=>({candidateId:a.id,action:a.action})),domains=c.actionIndex.filter(a=>a.kind==='parameterized').map(a=>a.action);
const input=labInput({scope:m.scope,roomProjection:ns['player-room-projection'],legalSpace:{...ns['current-legal-space'],finiteActions:fin,parameterDomains:domains},spatialActionSpace:{authority:ns['current-action-index'].authority,actionSpaceHash:c.authority.spatialActionSpaceHash,finiteActions:fin,parameterDomains:domains},spatialObservation:{...obs,...obs.authority,terrain:geom(obs.terrain)},planState:ns['turn-plan-state'],matchMemory:ns['same-match-memory'],preexecutionSearch:ns['asynchronous-preexecution']},c);
const qr=prompt.receipt.queryReceiptHashes.map(h=>c.queryReceipts.find(q=>q.queryReceiptHash===h));assert.ok(qr.every(Boolean));
function check(change){
  const x=structuredClone(call.arguments);change?.(x.reserveComparison);
  try{const n=labNormalize(project(x,input,{terminal:true}),input,qr);return {accepted:true,choice:n.selectedActionIdentity?.actionType,delayedPlan:n.futureActionPlanAmendment?.futureActionPlans[0]};}
  catch(e){return {accepted:false,code:e.code,detail:e.message};}
}
const probes={original:check(),noAdvantage:check(c=>{c.laterUse.advantage='Deploying this Roach in round 2 provides no benefit over deploying it now. Waiting is strictly worse because it forfeits current board presence.';}),noChangeAndNoAdvantage:check(c=>{c.laterUse.trigger='No change at this entry or marker. The currently open lane remains open.';c.laterUse.advantage='Waiting has no incremental advantage over the same deployment now.';}),noPayoffOrPlan:check(c=>{c.immediatePassBenefit=null;c.laterUse=null;})};
assert.ok(probes.original.accepted);assert.ok(!probes.noPayoffOrPlan.accepted);
const prior=c.attemptKeys.filter(k=>c.attempts[k].stage==='planning').map(k=>{const a=c.attempts[k],q=a.safeOutput?.providerTurn?.toolCalls?.[0];if(!q)return null;return {tool:q.name,field:q.arguments?.field,selection:q.arguments?.actionSelection,forfeited:q.arguments?.lifecycleAssessment?.forfeitedCurrentActionTypes};});
const counts={};for(const opt of c.actionIndex){const k=opt.action?.actionType;counts[k]=(counts[k]||0)+1;}
const survey=c.deploymentComparison,src=c.plannerResult.reserveComparison;
const alternatives=c.actionIndex.filter(x=>!['deploy','pass'].includes(x.action?.actionType)).map(x=>({name:x.action?.abilityName,unit:x.action?.pieceId,type:x.action?.actionType,kind:x.kind,ability:x.action?.abilityRecordKey}));
const row=survey.rows.find(row=>row.evidenceRef===src.laterUse.currentPlacementRef);
const out={roomId:id,preRevision:2,stateHash:c.authority.stateHash,promptArtifactHash,model:m.selectedProfile?.model,actionCounts:counts,otherCandidates:alternatives,exactRows:survey.rows.filter(r=>r.status==='exact').length,selected:'pass',currentAlternative:{unit:row.unit,entry:row.actualEntry,target:row.target,cost:row.cost,gap:row.unitGap},comparison:src,prior,corrections:c.semanticCorrectionFeedbackHistory?.map(x=>x.correction),counterexamples:probes,roomWrites:0,newModelCalls:0};
fs.writeFileSync(path.join(base,'watch','r3-pass-verification.public.json'),JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({counts,alternatives,probes:Object.fromEntries(Object.entries(probes).map(([k,v])=>[k,v.accepted])),prior}).slice(0,1900));
