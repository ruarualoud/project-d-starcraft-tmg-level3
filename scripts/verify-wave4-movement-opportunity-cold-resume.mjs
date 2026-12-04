import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {decodeStarcraftTmgGeometryColumnReuseV2 as geometry} from '../packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
import {createInMemoryStarcraftTmgLiveDecisionStoreV1 as memory,createStarcraftTmgLiveFlashDecisionPortV1 as port} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const [capture,room]=process.argv.slice(2);
const record=decode(gunzipSync(await fs.readFile(capture)).toString());
const c=Object.values(record.decisions).find(x=>x.movementOpportunity?.reason==='no_completed_local_result');
assert.ok(c,'capture the reserved native read before its result is committed');
const prompt=c.attempts[c.attemptKeys[0]].promptArtifactHash;
const original=JSON.parse(await fs.readFile(path.join(room,record.scope.seatKey,prompt+'.prompt.json')));
const nodes=Object.fromEntries(original.nodes.map(n=>[n.nodeId,n.content]));
const obs=nodes['current-spatial-observation'],space={
  finiteActions:c.actionIndex.filter(x=>x.kind==='finite').map(x=>({candidateId:x.id,action:x.action})),
  parameterDomains:c.actionIndex.filter(x=>x.kind==='parameterized').map(x=>x.action),
  authority:nodes['current-action-index'].authority,actionSpaceHash:c.authority.spatialActionSpaceHash};
const input={scope:record.scope,roomProjection:nodes['player-room-projection'],
  spatialObservation:{...obs,...obs.authority,terrain:geometry(obs.terrain)},spatialActionSpace:space,
  legalSpace:{...nodes['current-legal-space'],finiteActions:space.finiteActions,parameterDomains:space.parameterDomains},
  matchMemory:nodes['same-match-memory'],planState:nodes['turn-plan-state'],preexecutionSearch:nodes['asynchronous-preexecution']};
const store=memory();assert.ok((await store.commit(record.scope.scopeKey,null,record)).ok);
let queries=0,network=0,actual=null;
function forbid(){network++;throw Error('network disabled during cold replay');}
const decider=port({store,profileCandidates:[record.selectedProfile],providerInteractionMode:record.providerInteractionMode,
  costAccountingMode:record.costAccountingMode,providerSupervisor:{sendTurn:forbid,readState:forbid},
  profileAvailabilityPort:{check:forbid},strategySkillPort:{resolve:forbid},
  promptArtifactStore:{put({artifact}){actual=artifact;throw Object.assign(Error('cold replay prompt reached'),{code:'COLD_PROMPT_BOUNDARY'});},release(){}},
  spatialQueryPort:{query(){queries++;throw Error('duplicated independent search');}}});
const verdict=await decider.decide(input);
assert.equal(verdict.reason,'COLD_PROMPT_BOUNDARY');assert.equal(queries,0);assert.equal(network,0);
const node=actual.nodes.find(n=>n.nodeId==='movement-opportunity');
assert.equal(node.content.status,'unknown');assert.ok(node.content.fallback.candidateId);assert.equal(node.content.provesNoLegalAction,false);
console.log(JSON.stringify({preRevision:c.authority.stateRevision,coldResumeTo:'planning',nativeReadsAfterRestart:queries,
  providerCalls:network,legalFallback:node.content.fallback.actionType,status:node.content.status,canClaimImpossible:node.content.provesNoLegalAction}));
