import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode,createSqliteStarcraftTmgLiveDecisionStoreV1 as sqlite} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1 as port,selectStarcraftTmgPlannerLocalReplayAttemptV1 as replay} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/authoritative-engine/referee-crypto-v1.mjs';
import {directedDeploymentVersion} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/referee-deployment-facts-v4.mjs';
const root=import.meta.dirname;
const baseline=path.resolve(root,'../wave4-r23-luna-deployment-tradeoff-v1');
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
  const variants=['old-native','old-on-new','choose-zealot','choose-sentry','stale-reference','swapped-actors'];
  if(arm==='Gate')variants.push('archived-native','archived-on-new','contradictory-with-reference','reversed-goal','passive-reversed','future-other-attack');
  for(const variant of variants){
   const seed=structuredClone(record), current=seed.decisions[key], attempt=current.attempts[k];
   const archived=variant.startsWith('archived');
   if(archived){
    const fixture=JSON.parse(await fs.readFile(path.join(root,'reversed-fixture.json')));
    attempt.safeOutput=fixture.safeOutput;attempt.outputHash=fixture.outputHash;assert.equal(attempt.outputHash,hash(attempt.safeOutput));
   }
   const args=attempt.safeOutput.providerTurn.toolCalls[0].arguments;
   if(!['old-native','archived-native'].includes(variant))current.deploymentChoiceReviewVersion=directedDeploymentVersion;
   const synthetic=!archived && !variant.startsWith('old-');
   if(synthetic){
    const [s,z]=checked.placements;
    const sentry=variant==='choose-sentry',preferred=sentry?s:z, d=args.deploymentDecision;
    delete d.reason;delete d.contactWeight;
    d.choice=preferred.placement;d.byPlacement={
     [s.placement]:{gain:'retain_more_supply',forgo:'field_more_models'},
     [z.placement]:{gain:'field_more_models',forgo:'retain_more_supply'}};
    const weight=arm==='Gate'?(sentry?'protect_target_decisive':'accept_exposure_for_other_gain'):'same_tested_protection';
    d.contactAssessment={[checked.observation.observedFactRef]:weight};
    args.plan.currentGoal=arm==='Gate'?(sentry?'The tested Raptor charge on our Stalker makes protection worth foregoing a third model.':'I will spend one more supply for a third body to contest the marker, accepting that in the tested branch the Raptor can engage our Stalker.'):'The same tested result at both placements leaves model count and reserve supply to weigh.';
    args.formationTacticalPurpose='Deploy the chosen certified formation.';
    if(variant==='stale-reference')d.contactAssessment={[stale.observation.observedFactRef]:weight};
    if(variant==='swapped-actors')d.contactAssessment={[checked.observation.observedFactRef]:{weight,attacker:checked.observation.target,target:checked.observation.actor}};
    const reversed='The tested charge is my Zealot attacking the enemy Raptor. I take it to gain pressure now.';
    if(variant==='contradictory-with-reference')d.reason=reversed;
    if(variant==='reversed-goal')args.plan.currentGoal=reversed;
    if(variant==='passive-reversed')args.formationTacticalPurpose='In the measured charge the Raptor is engaged by our Stalker.';
    if(variant==='future-other-attack')args.plan.currentGoal='Later the Zealot could attack the Raptor if the opponent moves. I accept the current risk for marker pressure.';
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
  const expected=['old-native','archived-native','choose-zealot','choose-sentry','future-other-attack'].includes(variant);
  assert.equal(!!signed,expected,JSON.stringify({arm,variant,correction}));
  if(!expected)assert.match(correction,/PLANNER_DEPLOYMENT_(DIRECTED_CONTACT|CONTACT_REVERSED|PLACEMENT_TRADEOFF)/);
  if(expected){assert(exact);if(synthetic){assert.deepEqual(decision.placementTradeoff.certifiedContact,checked.certifiedContact);assert.equal(decision.placementTradeoff.contactWeight,args.deploymentDecision.contactAssessment[checked.observation.observedFactRef]);}}
  items.push({arm,variant,source:archived?'archived-hash-matched-control':synthetic?'constructed-control':'unaltered-model-output',signed,correction,outputHash:attempt.outputHash,originalOutputHash:original.outputHash,exact,menu,providerCalls:0});
  }
 }
}
assert.deepEqual(denied,[]);
await fs.writeFile(path.join(root,armArg+'-offline.public.json'),JSON.stringify({items,newProviderCalls:0,roomActions:0},null,2)+'\n');
console.log(items.map(x=>[x.arm,x.model,x.signed,!!x.exact]));
