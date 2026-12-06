import {createHash} from 'node:crypto';
import fs from 'node:fs';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';import assert from 'node:assert/strict';import {read,write,seal,get} from './cases.mjs';
import {hashStarcraftTmgContract as hash} from '../../code/packages/authoritative-engine/referee-crypto-v1.mjs';
const pair="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/roster-trials/purchase-library-20261202-01/rematches/movement-fixes-stage1-20261203-01/watch/reserve-window-refinement-FCzS5T",reference=read(path.join(pair,'paired-result.public.json')),last={3:3,16:Number(process.argv[2]),18:2},batch=[];
for(const step of [3,16,18]){
 const x=get(step),base=read(x.outDir+'/source.json'),samples=[];
 const roomFile=step===3?'../phase-a/room.sqlite':path.join(pair,'../../rooms',x.input.roomProjection.room.roomId,'room.sqlite');
 let head;
 if(step===3){
  const db=new DatabaseSync(roomFile,{readOnly:true});const row=db.prepare("select payload_json from sc_public_journal where json_extract(payload_json,'$.type')='accepted_transition' order by sequence desc limit 1").get();
  const signed=JSON.parse(row.payload_json).payload;head=signed.postStateRevision;assert.equal(signed.postStateHash,base.board);assert.equal(head,2);db.close();
 }else{
  const journalBytes=fs.readFileSync(path.join(pair,'../../phase-actions.public.jsonl'));assert.equal(createHash('sha256').update(journalBytes).digest('hex'),'150a0f1c8fd38708df756b88588610db7e5b4d21a8f9a91e5f512f730ac12aee');
  assert.equal(createHash('sha256').update(fs.readFileSync(path.join(pair,'paired-result.public.json'))).digest('hex'),'14900e4df06cff080d7262decb6696ede0684130747ffd00e0bd39a25061df6d');
  const journal=journalBytes.toString('utf8').trim().split('\n').map(JSON.parse);const prior=journal.find(row=>row.revision===step-1);assert.equal(prior.stateHash,base.board);assert.equal(prior.roomId,x.input.roomProjection.room.roomId);
  const arm=step===16?'../reserve-window-3pHaz6/player2':'player1';const counterfactual=read(path.join(pair,arm,'fork-action.json'));assert.equal(counterfactual.pre,base.board);assert.equal(counterfactual.replayed,true);const prev=reference.pair[x.m.scope.seatKey];assert.equal(counterfactual.actionType,prev.selected);if(prev.selectionSource)assert.equal(counterfactual.actionHash,prev.selectionSource.actionHash);
  head=journal.at(-1).revision;assert.equal(head,reference.originalRoom.rev);assert.equal(journal.at(-1).stateHash,reference.originalRoom.hash);
 }
 const p1=read(x.outDir+'/prompt-1.json');assert.deepEqual(x.B,p1);const selectionTool=a=>a.agentLoop.tools.find(t=>t.function.name==='submit_planning');
 const before=structuredClone(x.prompt.agentLoop),after=structuredClone(p1.agentLoop);const prop=selectionTool({agentLoop:before}).function.parameters.properties;prop.reserveComparison=selectionTool({agentLoop:after}).function.parameters.properties.reserveComparison;assert.deepEqual(before,after);
 for(let i=1;i<=last[step];i++){
  const path=x.outDir+'/turn-'+i,rr=read(path+'.response.json'),reservation=read(path+'.reservation.json'),a=read(x.outDir+'/prompt-'+i+'.json');assert.equal(a.promptArtifactHash,reservation.hash);assert.equal(rr.usageReceipt.requestId,reservation.requestId);assert.equal(rr.usageReceipt.reportedModel,'gpt-5.4-mini-2026-03-17');assert.equal(seal(rr.usageReceipt,'receiptHash').receiptHash,rr.usageReceipt.receiptHash);assert.equal(rr.usageReceipt.physicalAttempts,1);assert.equal(rr.usageReceipt.automaticRetries,0);
  for(const id of ['player-room-projection','turn-plan-state','strategy-skill-snapshot','same-match-memory','current-spatial-observation','current-action-index','current-legal-space'])assert.equal(a.nodes.find(n=>n.nodeId===id).nodeHash,x.prompt.nodes.find(n=>n.nodeId===id).nodeHash);
  const result=x.judge(rr.output);assert.equal(result.accepted,i===last[step],JSON.stringify([step,i,result.issue]));
  const proj=a.nodes.find(y=>y.nodeId==='reserve-entry-coverage').content;
  const measured=proj.rows.find(row=>row.evidenceRef===result.selection.ref);
  if(measured){assert.equal(measured.actionHash,result.measured.actionHash);assert.equal(measured.status,'exact');}
  samples.push({turn:i,action:result.action,unit:result.unit,selected:result.selection,accepted:result.accepted,issue:result.issue,goal:result.goal,comparison:result.details,row:measured,comparedAlternatives:result.comparisons});
 }
 batch.push({step,seat:x.m.scope.seatKey,stateHash:base.board,roomHead:head,baseline:base.archiveDecision,decisions:samples});
}
write('final.json',batch);console.log(batch.map(x=>[x.step,x.decisions.map(r=>[r.action,r.unit,r.accepted]),x.roomHead]));
