import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode,createSqliteStarcraftTmgLiveDecisionStoreV1 as sqlite} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1 as port,selectStarcraftTmgPlannerLocalReplayAttemptV1 as replay} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/authoritative-engine/referee-crypto-v1.mjs';
import {placementTradeoffVersion} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/referee-deployment-facts-v4.mjs';
const root=import.meta.dirname;
const baseline=path.resolve(root,'../wave4-r23-luna-heldout-v1');
const denied=[];
const forbid=n=>()=>{denied.push(n);throw Error(n);};globalThis.fetch=forbid('network');
const items=[];
const directionOnly=process.argv.includes('--direction-only');
for(const arm of ['Gate']){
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
  for(const variant of ['reversed-prose']){
   const seed=structuredClone(record), current=seed.decisions[key], attempt=current.attempts[k], args=attempt.safeOutput.providerTurn.toolCalls[0].arguments;
   if(variant!=='original-v4')current.deploymentChoiceReviewVersion=placementTradeoffVersion;
   const synthetic=!variant.startsWith('original'),z=checked.placements[1],s=checked.placements[0];
   if(synthetic){
    const sentry=variant==='choose-sentry', preferred=sentry?s:z;
    const choice=args.deploymentDecision;
    delete choice.priority;delete choice.counterweight;choice.choice=preferred.placement;
    choice.byPlacement={
     [s.placement]:{gain:'retain_more_supply',forgo:'field_more_models'},
     [z.placement]:{gain:'field_more_models',forgo:'retain_more_supply'}};
    choice.contactWeight=arm==='Gate'?(sentry?'protect_target_decisive':'accept_exposure_for_other_gain'):'same_tested_protection';
    choice.reason=arm==='Gate'?(sentry?'Protecting the Stalker in this branch and retaining one supply outweighs one more model on the field.':'I accept the tested exposure of the Stalker for an extra model to contest a marker later.'):(sentry?'Both prevent this contact. Keeping one supply flexible matters more to my plan.':'Both prevent this contact. I spend the extra supply to field another model for later marker play.');
    if(variant==='reversed-prose')choice.reason='The tested charge is my Zealot attacking the enemy Raptor. I take it to gain pressure now.';
    args.plan.currentGoal='Deploy '+preferred.unit+' to support the current plan.';
    args.formationTacticalPurpose='Use the selected certified formation.';
    if(variant==='wrong-benefit')choice.byPlacement[s.placement].gain='field_more_models';
    if(variant==='wrong-contact')choice.contactWeight=arm==='Gate'?'same_tested_protection':'accept_exposure_for_other_gain';
    if(variant==='wrong-board'){choice.byPlacement[stale.placements[0].placement]=choice.byPlacement[s.placement];delete choice.byPlacement[s.placement];}
    attempt.outputHash=hash(attempt.safeOutput);
   }
   const archive=JSON.parse(await fs.readFile(path.resolve(root,'../wave4-r23-luna-deployment-tradeoff-v1/role-control.public.json'))).items[0];
   assert.equal(attempt.outputHash,archive.outputHash);assert.equal(original.outputHash,archive.originalOutputHash);assert.equal(choice.authority.stateHash,r.board);
   await fs.writeFile(path.join(root,'reversed-fixture.json'),JSON.stringify({outputHash:attempt.outputHash,safeOutput:attempt.safeOutput})+'\n',{mode:0o600});
  }
 }
}
