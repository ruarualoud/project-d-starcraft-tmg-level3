import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {inspectStarcraftTmgSelectedActionIdentityClaimsV1 as inspect} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const roomId='authored-2e06ce5dea965b596e78ba81c980e78957d044ed';
const room=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored/rooms',roomId);
const db=new DatabaseSync(path.join(room,'player1/live-decisions.sqlite'),{readOnly:true});
let session;try {session=JSON.parse(db.prepare('SELECT record_json FROM sc_live_decision_records LIMIT 1').get().record_json);}finally{db.close();}
if(session.encoding==='gzip-base64')session=JSON.parse(gunzipSync(Buffer.from(session.payload,'base64')));
const choice=Object.values(session.decisions).find(c=>c.authority?.stateRevision===17);
assert.ok(choice,'SCANNER_R17_CHOICE_MISSING');assert.equal(choice.authority.roomId,roomId);
const spatialActionSpace={parameterDomains:choice.actionIndex.filter(a=>a.kind==='parameterized').map(a=>({...a.action,domainId:a.id})),finiteActions:[]};
const candidateId=choice.plannerResult.recommendedCandidateId;
assert.equal(spatialActionSpace.parameterDomains.find(a=>a.domainId===candidateId).effectKind,'detection_indicator');
const replies=Object.values(choice.attempts).filter(a=>a.stage==='action'&&a.status==='completed')
  .flatMap(a=>(a.safeOutput?.providerTurn?.toolCalls||[]).filter(c=>c.name==='submit_decision').map(c=>({attemptKey:a.attemptKey,value:c.arguments})));
assert.equal(replies.length,3);
for(const r of replies){
 const verdict=inspect({spatialActionSpace,candidateId,stage:'action',value:r.value});
 assert.equal(verdict.status,'consistent','Saved Scanner Sweep answer incorrectly rejected: '+JSON.stringify(verdict.contradictions));
}
for(const text of [
 'Place a reserve-deploy indicator to deploy one Ground Unit from Reserves at End of Round.',
 'Place a Faction Indicator that will deploy one Ground Unit from Reserves at End of Round.',
 'Place a Faction Indicator that lets a Ground Unit deploy from Reserves at End of Round.',
])assert.equal(inspect({spatialActionSpace,candidateId,stage:'action',value:{selectedReason:text}}).status,'contradicted',text);
for(const text of [
 'Place a Faction Indicator.',
 'Place a Faction Indicator whose detection aura removes HIDDEN within range.',
 'Place a detection indicator, not a reserve-deploy indicator.',
])assert.equal(inspect({spatialActionSpace,candidateId,stage:'action',value:{selectedReason:text}}).status,'consistent',text);
const reserveId='reserve-test';
const reserveSpace={parameterDomains:[{domainId:reserveId,actionType:'resolve_battlefield_asset_ability',abilityName:'Reserve Entry',effectKind:'reserve_deploy_indicator',sideKey:'player1',pieceId:'test'}]};
assert.equal(inspect({spatialActionSpace:reserveSpace,candidateId:reserveId,stage:'action',value:{selectedReason:'Place a Faction Indicator whose detection aura removes HIDDEN within range.'}}).status,'contradicted');
console.log(JSON.stringify({passed:true,actualSavedReplies:replies.length,actualAuthority:choice.authority,positiveAndNegativeEffectChecks:7,providerCalls:0,roomMutationCalls:0}));
