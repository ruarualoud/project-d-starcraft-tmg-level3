import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
const fromRoot = p => import(pathToFileURL(path.resolve(p)));
const {hashStarcraftTmgContract:hash} = await fromRoot('packages/authoritative-engine/referee-crypto-v1.mjs');
const {validateLifecycleAssessment:assess} = await fromRoot('packages/online-agent-session/live-flash-decision-port-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode} = await fromRoot('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const folder=import.meta.dirname;
const json=async f=>JSON.parse(await fs.readFile(path.join(folder,f),'utf8'));
const unzip=async f=>JSON.parse(gunzipSync(await fs.readFile(path.join(folder,f))));
const input=await unzip('input.private.gz');
const binding=await json('arm-bindings.public.json');
const fixture=await json('fixture.public.json');
const pair=await json('comparison.public.json');
assert.ok(pair.verified);
assert.deepEqual(pair.firstPromptOtherNodeDifferences,[]);
assert.equal(hash(input),binding.commonInputHash);
const audit={sourceStateHash:binding.stateHash,commonInputHash:binding.commonInputHash,round:1,phase:'assault',arms:{}};
let initial;
for(const mode of ['record_only','visible','scoped_forecast']){
  const r=await json(mode+'/result.public.json');
  assert.ok(r.decisionOk&&r.originalUnchanged);
  assert.equal(r.inputHash,binding.commonInputHash);
  assert.equal(r.sourceStateHash,fixture.stateHash);
  assert.equal(r.applied.preRevision,15);
  assert.equal(r.applied.postRevision,16);
  assert.equal(r.applied.postHash,r.applied.replayHash);
  assert.deepEqual(r.attempts.map(a=>a.prompt_assembly_hash),r.promptMeta.map(x=>x.hash));
  assert.ok(r.attempts.every(a=>a.status==='completed'));
  const actionRows=r.firstAndFinalSubmissions.filter(x=>['submit_planning','submit_decision'].includes(x.tool));
  const source=(await unzip(mode+'/accepted.private.gz')).envelope;
  assert.equal(source.stateHash,r.applied.postHash);
  const card=source.state.cardResources.player2.find(c=>c.cardInstanceId==='player2-tactical-1');
  const events=r.applied.log.flatMap(e=>e.events);
  const closed=events.find(e=>e.type==='reaction_window_closed');
  assert.ok(closed);
  assert.equal(r.actualSuccessor.window,null);
  assert.deepEqual(r.actualSuccessor.menus.player2,[]);
  assert.deepEqual(r.actualSuccessor.menus.player1.map(c=>c.type),['resolve_ranged_attack_defence_pool']);
  const ability=r.applied.action.actionType==='resolve_reaction_family_ability';
  assert.equal(closed.effectCount,ability?1:0);
  assert.equal(card.readiness,ability?'exhausted':'ready');
  if(ability){
    const resolving=r.applied.log.find(e=>e.action?.actionType===r.applied.action.actionType);
    assert.deepEqual(resolving.action.reactionPlan.canonicalParameters.paymentCardInstanceIds,[]);
  }
  for(const [i,p] of r.promptMeta.entries()){
    const a=await unzip(mode+'/'+p.hash+'.prompt.private.gz');
    const {promptArtifactHash,...body}=a;
    assert.equal(hash(body),promptArtifactHash);
    assert.equal(p.hash,promptArtifactHash);
    if(i===0&&mode==='visible')initial=a;
    if(mode!=='scoped_forecast')continue;
    const n=a.nodes.find(e=>e.nodeId==='follow-up-menu-evidence').content;
    assert.ok(n.forecastFields);
    assert.equal(n.unlistedCandidateStatus,'not_checked');
    assert.deepEqual(n.checked,[]);
    assert.equal(n.currentReactionWindow.triggerKind,fixture.window);
    assert.equal(n.currentReactionWindow.respondingSeat,'player2');
    assert.equal(n.currentReactionWindow.oneReactionPerPlayerPerActivation,true);
    const def=a.agentLoop.tools.find(t=>['submit_planning','submit_decision'].includes(t.function.name)).function.parameters.properties.lifecycleAssessment.properties;
    assert.deepEqual(def.successorEvidenceRef.enum,['']);
    assert.deepEqual(def.plannedFollowUpActions.items.properties.basis.enum,['conditional_forecast']);
    if(i===0){
      const shared=a.nodes.filter(n=>n.nodeId!=='follow-up-menu-evidence').map(n=>n.nodeHash);
      assert.deepEqual(shared,initial.nodes.filter(n=>n.nodeId!=='follow-up-menu-evidence').map(n=>n.nodeHash));
    }
  }
  if(mode==='scoped_forecast'){
    const db=new DatabaseSync(path.join(folder,mode,'live-decisions.sqlite'),{readOnly:true});
    let record;
    try{record=decode(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);}finally{db.close();}
    const choice=Object.values(record.decisions).find(c=>c.authority.stateHash===r.sourceStateHash);
    assert.ok(choice.scopedFollowUpForecast);
    const stageTools=Object.values(choice.attempts).flatMap(a=>a.safeOutput?.providerTurn?.toolCalls||[]).filter(t=>['submit_planning','submit_decision'].includes(t.name));
    for(const name of ['submit_planning','submit_decision']){
      const t=stageTools.filter(t=>t.name===name).at(-1);
      assert.ok(t);
      const checked=assess(t.arguments.lifecycleAssessment,{...input,verifyFollowUpMenu:true,scopedFollowUpForecast:true},t.arguments.recommendedCandidateId??t.arguments.candidateId??r.candidateId);
      assert.equal(checked.successorEvidenceRef,null);
    }
  }
  audit.arms[mode]={candidate:r.candidateId,groundArmor:ability,readiness:card.readiness,effects:closed.effectCount,
    planAndAction:actionRows.map(x=>({tool:x.tool,ref:x.ref,followUps:x.followUps})),selectedReason:r.selectedReason,
    currentStateRevision:r.applied.preRevision,postStateRevision:r.applied.postRevision,postHash:r.applied.postHash,replayHash:r.applied.replayHash,receiptHash:r.applied.receiptHash,
    decisionMs:r.decisionMs,applyMs:r.applyMs,wholeMs:r.wholeMs,requests:r.attempts.length,successor:r.actualSuccessor,scores:r.applied.scores};
}
audit.verified=true;
await fs.writeFile(path.join(folder,'diagnostic-comparison.public.json'),JSON.stringify(audit,null,2));
console.log(JSON.stringify({verified:true,checked:Object.keys(audit.arms),source:binding.stateHash}));
