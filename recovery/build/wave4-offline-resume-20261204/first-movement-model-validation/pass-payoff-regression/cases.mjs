import fs from 'node:fs';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../code/packages/authoritative-engine/referee-crypto-v1.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../../code/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {decodeStarcraftTmgGeometryColumnReuseV2 as geom} from '../../code/packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
import {buildStarcraftTmgLivePromptArtifactV1 as build,projectStarcraftTmgSubmittedPlanningV1 as project,labNormalize,labParts,labInput} from '../../code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
export const read=p=>JSON.parse(fs.readFileSync(p)),seal=(v,key)=>{const {[key]:_,...body}=v;return {...body,[key]:hash(body)}}, write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v)+'\n',{mode:0o600,flag:'wx',flush:true});
const pair="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/roster-trials/purchase-library-20261202-01/rematches/movement-fixes-stage1-20261203-01/watch/reserve-window-refinement-FCzS5T";
export function get(step){
 const loc=step===3?'../r3-independent-selection':path.join(pair,step===16?'../reserve-window-3pHaz6/player2':'player1');
 const prompt=step===3?read(loc+'/turn-2/treatment.prompt.json'):read(loc+'/live/'+read(loc+'/sample.public.json').prompts[0].hash+'.prompt.json');
 assert.equal(seal(prompt,'promptArtifactHash').promptArtifactHash,prompt.promptArtifactHash);
 const db=new DatabaseSync(step===3?'../phase-a/player1/live-decisions.sqlite':loc+'/live/live-decisions.sqlite',{readOnly:true});
 const m=decode(db.prepare('select record_json from sc_live_decision_records').get().record_json);db.close();const c=m.decisions[prompt.receipt.choiceKey];
 const nodes=Object.fromEntries(prompt.nodes.map(i=>[i.nodeId,i.content])), obs=nodes['current-spatial-observation'];
 const finite=c.actionIndex.filter(a=>a.kind==='finite').map(a=>({candidateId:a.id,action:a.action})),domains=c.actionIndex.filter(a=>a.kind==='parameterized').map(a=>a.action);
 const input={scope:m.scope,roomProjection:nodes['player-room-projection'],legalSpace:{...nodes['current-legal-space'],finiteActions:finite,parameterDomains:domains},spatialActionSpace:{authority:nodes['current-action-index'].authority,actionSpaceHash:c.authority.spatialActionSpaceHash,finiteActions:finite,parameterDomains:domains},spatialObservation:{...obs,...obs.authority,terrain:geom(obs.terrain)},matchMemory:nodes['same-match-memory'],planState:nodes['turn-plan-state'],preexecutionSearch:nodes['asynchronous-preexecution'],deploymentComparison:c.deploymentComparison};
 assert.equal(input.roomProjection.room.stateRevision,step-1);assert.equal(c.authority.stateHash,input.roomProjection.room.stateHash);
 const fetched=step===3?[read(loc+'/query-receipt.json')]:[];const receipts=prompt.receipt.queryReceiptHashes.map(k=>[...fetched,...c.queryReceipts].find(q=>q.queryReceiptHash===k));assert.ok(receipts.every(Boolean));for(const r of receipts)assert.equal(seal(r,'queryReceiptHash').queryReceiptHash,r.queryReceiptHash);
 assert.deepEqual(nodes['strategy-skill-snapshot'].snapshot.skillRefs.map(s=>s.role),['general','faction','matchup']);
 const prevOutput=step===3?read(loc+'/turn-2/worker-reply.private.json').output:c.attempts[c.plannerResultAttemptKey].safeOutput;
 const payer=step===3?read(loc+'/turn-2/settlement.public.json').receipt:null;
 const stage=nodes['agent-stage'];const choice={...c,currentPlan:input.planState.plan,plannerResult:null,providerContinuationMessages:prompt.agentLoop.continuationMessages,warnings:stage.currentCorrections,queryReceipts:receipts};
 const rebuilt=build(m,input,choice,prompt.receipt.round,receipts,'planning',true,stage.terminalSubmissionForced,stage.terminalForceReason).artifact;
 const B=structuredClone(prompt),dep=B.nodes.find(n=>n.nodeId==='reserve-entry-coverage'),actual=rebuilt.nodes.find(n=>n.nodeId===dep.nodeId);
 assert.deepEqual(dep.content.rows.map(r=>r.actionHash),actual.content.rows.map(r=>r.actionHash));
 const oldNode=structuredClone(dep.content);Object.assign(dep,actual);
 const submitTool=p=>p.agentLoop.tools.find(t=>t.function.name==='submit_planning');
 const field=p=>submitTool(p).function.parameters.properties;
 field(B).reserveComparison=field(rebuilt).reserveComparison;
 assert.equal(B.receipt.strategySkillSetHash,rebuilt.receipt.strategySkillSetHash);
 B.receipt.nodeHashes=B.nodes.map(n=>n.nodeHash);B.receipt=seal(B.receipt,'receiptHash');Object.assign(B,seal(B,'promptArtifactHash'));
 const outDir='s'+step;fs.mkdirSync(outDir,{recursive:true,mode:0o700});
 function judge(output,added=[]){const parts=labParts(output);const x=labInput(input,{...choice,queryReceipts:[...receipts,...added]});const projected=project(parts.planning,x,{terminal:!!parts.terminal});const pick=c.actionIndex.find(a=>a.id===projected.recommendedCandidateId);
  let accepted=false,issue=null;try{labNormalize(projected,x,[...receipts,...added]);accepted=true}catch(e){issue={code:e.code,detail:e.message,issues:e.correctionIssues||[]}}
  const raw=parts.planning;return {accepted,issue,selection:raw.actionSelection,action:pick?.action?.actionType,unit:pick?.action?.pieceId??null,details:raw.reserveComparison,goal:raw.plan?.currentGoal,comparisons:raw.candidateComparisons?.length,measured:input.deploymentComparison.rows.find(r=>r.evidenceRef===raw.reserveComparison?.nowRef)||null};}
 return {m,c,input,choice,receipts,nodes,prompt,B,prevOutput,payer,judge,outDir};
}
