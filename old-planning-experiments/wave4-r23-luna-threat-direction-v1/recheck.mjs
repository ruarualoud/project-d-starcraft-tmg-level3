import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode,createSqliteStarcraftTmgLiveDecisionStoreV1 as sqlite} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1 as port,selectStarcraftTmgPlannerLocalReplayAttemptV1 as replay} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/authoritative-engine/referee-crypto-v1.mjs';
import {scopedContactGoalVersion} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/referee-deployment-facts-v4.mjs';
const root=import.meta.dirname;
const baseline=root;
const denied=[];
const forbid=n=>()=>{denied.push(n);throw Error(n);};globalThis.fetch=forbid('network');
const items=[];
const armArg=process.argv[2];assert(['Gate','Far'].includes(armArg));
for(const arm of [armArg]){
 const source=root;
 const setup=JSON.parse(gunzipSync(await fs.readFile(path.join(source,'state',arm+'-complete-input.gz'))));
 const input={...setup.input,memory:setup.input.matchMemory};
 for(const model of ['luna']){
  const livePath=path.join(baseline,arm+'-'+model,'live'),r=JSON.parse(await fs.readFile(path.join(livePath,'result.public.json')));
  if(!r.args){items.push({arm,model,replayable:false,status:r.attempts[0]?.status});continue;}
  const db=new DatabaseSync(path.join(livePath,'live-decisions.sqlite'),{readOnly:true});
  let record,choice;
  try{for(const row of db.prepare('select payload from experiment_commits order by revision').iterate()){
   const seed=decode(row.payload),c=Object.values(seed.decisions).find(c=>c.authority.stateHash===r.board);
   if(c?.attempts?.[c.attemptKeys[0]]?.status==='completed'&&!c.processedAttemptKeys.length){record=seed;choice=c;break;}
  }}finally{db.close();}
  assert(choice);const key=choice.choiceKey,sk=record.scope.scopeKey,k=choice.attemptKeys[0],original=choice.attempts[k];
  assert.deepEqual(original.safeOutput.providerTurn.toolCalls[0].arguments,r.args);
  const checked=JSON.parse(await fs.readFile(path.join(root,arm+'-luna/preflight/checked.json')));
  const opposite=arm==='Gate'?'Far':'Gate';
  const stale=JSON.parse(await fs.readFile(path.join(baseline,opposite+'-luna/preflight/checked.json')));
  const variants=['as-sent','new-reader','correct-directed-goal','wrong-victim','swapped-passive','correct-passive','other-legal-choice'];
  if(arm==='Gate')variants.push('archived-reversal','reversed-goal');
  for(const variant of variants){
   const seed=structuredClone(record),current=seed.decisions[key],attempt=current.attempts[k];
   if(variant!=='as-sent')current.deploymentChoiceReviewVersion=scopedContactGoalVersion;
   const archived=variant==='archived-reversal';
   if(archived){const f=JSON.parse(await fs.readFile(path.join(root,'reversed-fixture.json')));attempt.safeOutput=f.safeOutput;attempt.outputHash=f.outputHash;assert.equal(hash(attempt.safeOutput),f.outputHash);}
   const args=attempt.safeOutput.providerTurn.toolCalls[0].arguments;
   const synthetic=!archived && !['as-sent','new-reader'].includes(variant);
   if(synthetic){
    const [s,z]=checked.placements,sentry=variant==='other-legal-choice',d=args.deploymentDecision;
    d.choice=(sentry?s:z).placement;
    d.byPlacement={[s.placement]:{gain:'retain_more_supply',forgo:'field_more_models'},[z.placement]:{gain:'field_more_models',forgo:'retain_more_supply'}};
    d.contactAssessment={[checked.observation.observedFactRef]:arm==='Gate'?(sentry?'protect_target_decisive':'accept_exposure_for_other_gain'):'same_tested_protection'};
    args.plan.currentGoal=arm==='Gate'?(sentry?'I will protect the Stalker and keep one supply instead of fielding one additional model.':'With the Zealot placement the tested Raptor charge can reach our Stalker. I accept that exposure for a third model to contest a marker later.'):'I value the selected placement for round-two marker support. Both placements give the same tested contact outcome.';
    if(variant==='correct-passive')args.plan.currentGoal=arm==='Gate'?'After the Zealot placement our Stalker is reachable by the tested opposing Raptor charge. I accept the risk for a third model.':'Our Stalker is unreachable by the tested opposing Raptor charge at either placement. I prefer the third model for a marker later.';
    if(variant==='swapped-passive')args.plan.currentGoal='The Raptor is reachable by the tested friendly Stalker charge.';
    if(variant==='wrong-victim')args.plan.currentGoal='The Zealot is reachable by the tested opposing Raptor charge.';
    if(variant==='reversed-goal')args.plan.currentGoal='The tested charge is my Zealot attacking the enemy Raptor.';
    args.formationTacticalPurpose='Use the certified formation.';
    attempt.outputHash=hash(attempt.safeOutput);
   }
   const store=sqlite({filename:':memory:'});await store.commit(sk,null,{...seed,revision:0});
  let menu=null,correction=null;
  const stop=Error('offline_boundary');
  const hook={load:store.load,async commit(scope,rev,next){const saved=await store.commit(scope,rev,next);assert(saved.ok);const c=next.decisions[key];if(c.semanticCorrectionRounds>0){correction=c.warnings.find(v=>v.startsWith('SEMANTIC_CORRECTION_REQUIRED:'));throw stop;}return saved;}};
  const agent=port({store:hook,profileCandidates:[record.selectedProfile],providerInteractionMode:'native_tools',
   providerSupervisor:{sendTurn:forbid('send'),readState:forbid('new-state')},
   profileAvailabilityPort:{check:forbid('discovery')},strategySkillPort:{resolve:forbid('new-skill')},spatialQueryPort:{query:forbid('new-query')},
   promptArtifactStore:{put:({artifact})=>{const stage=artifact.nodes.find(n=>n.nodeId==='agent-stage').content.stage;
    assert.equal(stage,'action');const props=artifact.agentLoop.tools.find(t=>t.function.parameters.properties?.selection)?.function.parameters.properties;
    menu={stage,kinds:props?.selection?.properties?.kind?.enum??[],candidates:props?.candidateId?.enum??[]};throw stop;},release:forbid('release')}});
  try{await agent.decide(input);}catch(e){if(e!==stop)throw e;}
  const after=await store.load(sk);store.close();const saved=after.decisions[key];
  assert.equal(after.usage.providerCalls,record.usage.providerCalls);
  assert.deepEqual(saved.attempts[k].safeOutput,attempt.safeOutput);assert.equal(saved.attempts[k].outputHash,attempt.outputHash);
  const signed=saved.stage==='action'&&saved.plannerResultAttemptKey===k;
  const decision=saved.plannerResult;const row=setup.rows.find(x=>x.candidateId===decision?.recommendedCandidateId);
  let exact=null;
  if(signed){
   assert(menu);assert.equal(replay(saved,input,{eligibleAlreadyRevalidatedAttemptKeys:[k],onlyValid:true}),k);
   if(row&&decision.formationIntentSource?.kind==='certified_deployment_instantiation'){
    const q=setup.receipts.find(x=>x.queryReceiptHash===decision.formationIntentSource.queryReceiptHash);
    assert.equal(q.result.actionHash,row.actionHash);assert.deepEqual(menu.kinds,['host_exact']);assert.deepEqual(menu.candidates,[row.candidateId]);exact=row.actionHash;
   }
  }
  const expected=['as-sent','other-legal-choice','correct-directed-goal','correct-passive'].includes(variant) || (variant==='new-reader' && arm==='Far');
  assert.equal(!!signed,expected,JSON.stringify({arm,variant,correction}));
  if(!expected)assert.match(correction,/PLANNER_DEPLOYMENT_(DIRECTED_CONTACT|CONTACT_REVERSED|CONTACT_PARTICIPANTS)/);
  if(expected){assert(exact);assert.deepEqual(decision.placementTradeoff.certifiedContact,checked.certifiedContact);}
  items.push({arm,variant,source:archived?'archived-hash-matched-control':synthetic?'constructed-control':'unaltered-model-output',signed,correction,outputHash:attempt.outputHash,originalOutputHash:original.outputHash,exact,menu,providerCalls:0});
  }
 }
}
assert.deepEqual(denied,[]);
await fs.writeFile(path.join(root,armArg+'-recheck.public.json'),JSON.stringify({items,newProviderCalls:0,roomActions:0},null,2)+'\n');
console.log(items.map(x=>[x.arm,x.model,x.signed,!!x.exact]));
