import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../../code/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../code/packages/authoritative-engine/referee-crypto-v1.mjs';
import {decodeStarcraftTmgGeometryColumnReuseV2 as geom} from '../../code/packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
export {hash};export const read=p=>JSON.parse(fs.readFileSync(p)),write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v)+'\n',{mode:0o600,flag:'wx',flush:true});
export const base=path.resolve('../reserve-fields-stage1-20261204-01'),pause=read(base+'/pause.public.json'),room=pause.roomId;
const cold=base+'/watch/cold-r3-databases/rooms/'+room;export const dir=base+'/rooms/'+room+'/player1';
export function dbFor(seat,name){return new DatabaseSync(path.join(cold,seat,name),{readOnly:true});}
const db=dbFor('player1','live-decisions.sqlite');export const m=decode(db.prepare('select record_json from sc_live_decision_records').get().record_json);db.close();
export const c=Object.values(m.decisions).find(v=>v.authority.stateRevision===2);
export const turns=c.attemptKeys.map(k=>c.attempts[k]).filter(a=>a.stage==='planning');
export const saved=a=>{const p=read(dir+'/'+a.promptArtifactHash+'.prompt.json');const {promptArtifactHash,...body}=p;assert.equal(hash(body),promptArtifactHash);assert.equal(p.receipt.stateHash,c.authority.stateHash);return p;};
export const first=turns.find(a=>a.safeOutput?.providerTurn?.toolCalls[0]?.name==='submit_planning'),last=c.attempts[c.plannerResultAttemptKey];
export function loadFrame(a){
 const p=saved(a),ns=Object.fromEntries(p.nodes.map(n=>[n.nodeId,n.content])),obs=ns['current-spatial-observation'];
 const fin=c.actionIndex.filter(a=>a.kind==='finite').map(a=>({candidateId:a.id,action:a.action})),domains=c.actionIndex.filter(a=>a.kind==='parameterized').map(a=>a.action);
 const input={scope:m.scope,roomProjection:ns['player-room-projection'],legalSpace:{...ns['current-legal-space'],finiteActions:fin,parameterDomains:domains},spatialActionSpace:{authority:ns['current-action-index'].authority,actionSpaceHash:c.authority.spatialActionSpaceHash,finiteActions:fin,parameterDomains:domains},spatialObservation:{...obs,...obs.authority,observationHash:c.authority.spatialObservationHash,terrain:geom(obs.terrain)},planState:ns['turn-plan-state'],matchMemory:ns['same-match-memory'],preexecutionSearch:ns['asynchronous-preexecution'],deploymentComparison:c.deploymentComparison};
 const qr=p.receipt.queryReceiptHashes.map(h=>c.queryReceipts.find(q=>q.queryReceiptHash===h));assert.ok(qr.every(Boolean));
 assert.deepEqual(ns['strategy-skill-snapshot'].snapshot.skillRefs.map(s=>s.role),['general','faction','matchup']);
 return {p,ns,input,qr};
}
