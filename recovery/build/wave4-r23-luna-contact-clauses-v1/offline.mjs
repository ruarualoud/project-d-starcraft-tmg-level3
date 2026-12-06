import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode,createSqliteStarcraftTmgLiveDecisionStoreV1 as sqlite} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1 as port,selectStarcraftTmgPlannerLocalReplayAttemptV1 as replay} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/authoritative-engine/referee-crypto-v1.mjs';
import {deploymentRoleGoalVersion,scopedContactGoalVersion} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/referee-deployment-facts-v4.mjs';
const root=import.meta.dirname;
const baseline=path.resolve(root,'../wave4-r23-luna-directed-goal-pair-v1');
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
  const checked=JSON.parse(await fs.readFile(path.join(baseline,arm+'-luna/preflight/checked.json')));
  assert.equal(arm,'Gate');
  const historical=JSON.parse(await fs.readFile(path.join(baseline,'gate-wording-control.public.json'))).items;
  for(const variant of ['legacy','original','archived-wrong','wrong-without-suffix','wrong-attacker','extra-target','independent-wrong-charge','other-subject','deployment-before','reverse-passive','prior-wrong-victim']){
   const seed=structuredClone(record),current=seed.decisions[key],attempt=current.attempts[k];
   assert.equal(current.deploymentChoiceReviewVersion,scopedContactGoalVersion);
   if(variant!=='legacy')current.deploymentChoiceReviewVersion=deploymentRoleGoalVersion;
   const args=attempt.safeOutput.providerTurn.toolCalls[0].arguments,initial=args.plan.currentGoal;
   switch(variant){
    case 'archived-wrong':args.plan.currentGoal=historical.find(i=>i.variant==='wrong-target').modelGoalOrDiagnosticEdit;break;
    case 'wrong-without-suffix':args.plan.currentGoal=initial.replace('can reach the friendly Stalker','can reach the friendly Zealot');break;
    case 'wrong-attacker':args.plan.currentGoal=initial.replace('the tested opposing Raptor (Zergling)','the tested Zealot');break;
    case 'extra-target':args.plan.currentGoal='The tested Raptor can reach the Stalker and the Zealot.';break;
    case 'independent-wrong-charge':args.plan.currentGoal='The tested Raptor can reach the Stalker and the Zealot can also engage the Stalker.';break;
    case 'other-subject':args.plan.currentGoal='The tested Raptor can reach the Stalker, but the Sentry mitigates that risk in the other branch.';break;
    case 'deployment-before':args.plan.currentGoal='After deploying the Zealot, the tested Raptor can reach the Stalker.';break;
    case 'reverse-passive':args.plan.currentGoal='After deploying the Zealot, the opposing Raptor is reachable by the tested Stalker charge.';break;
    case 'prior-wrong-victim':args.plan.currentGoal='The Zealot is reachable by the tested opposing Raptor charge where the Sentry placement is unreachable.';break;
   }
   if(args.plan.currentGoal!==initial)attempt.outputHash=hash(attempt.safeOutput);
   if(variant==='archived-wrong')assert.equal(attempt.outputHash,historical.find(i=>i.variant==='wrong-target').outputHash);
   if(['original','legacy'].includes(variant))assert.equal(attempt.outputHash,r.outputHash);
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
  const expected=['original','other-subject','deployment-before'].includes(variant);
  assert.equal(!!signed,expected,JSON.stringify({variant,correction}));
  if(expected)assert(exact);
  else assert.match(correction,/PLANNER_DEPLOYMENT_CONTACT_(PARTICIPANTS|REVERSED)/);
  items.push({arm,variant,synthetic:!['legacy','original'].includes(variant),signed,correction,originalOutputHash:original.outputHash,outputHash:attempt.outputHash,modelGoalOrDiagnosticEdit:args.plan.currentGoal,exact,providerCalls:0});
  }
 }
}
assert.deepEqual(denied,[]);
await fs.writeFile(path.join(root,'offline.public.json'),JSON.stringify({items,newProviderCalls:0,roomActions:0},null,2)+'\n');
console.log(items.map(x=>[x.arm,x.model,x.signed,!!x.exact]));
