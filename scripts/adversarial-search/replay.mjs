import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {canonicalWarmachineSearchJson} from '../../../portable-search-kit/reference/src/storage/content-address-v1.mjs';
import {createHost} from './adapter.mjs';
import {read,write,hash,directory} from './native-context.mjs';
import {loadEntryRecipe,instantiateEntryStep} from './entry-recipe.mjs';
const h=createHost();
if(process.argv.includes('--strong-only')){
  const saved=read('strong-delivery.json');assert.equal(saved.version,h.version);
  const result=h.native.engine.replay({initialEnvelope:saved.initialEnvelope,journal:saved.journal});
  assert.equal(result.ok,true,JSON.stringify(result));
  const proof={status:'passed',newProcess:true,hostVersion:h.version,authorityReceiptSteps:saved.journal.length,modelCalls:0};
  write('strong-independent-replay.public.json',proof);console.log(JSON.stringify(proof));process.exit(0);
}
const digest=value=>createHash('sha256').update(canonicalWarmachineSearchJson(value)).digest('hex');
let state=h.native.initial;
const prefix=read('tactical-prefix-progress.json').steps.slice(0,read('opening.json').prefixSteps);
const entryRecipe=loadEntryRecipe(h.native);
for(const [index,step] of prefix.entries()){
  assert.equal(hash(state),step.beforeHash);
  if(index<entryRecipe.steps.length)assert.equal(hash(instantiateEntryStep(h.native,state,entryRecipe.steps[index]).action),hash(step.action));
  const result=h.native.step(state,step.action,step.rolls);
  assert.equal(hash(result.state),step.afterHash);assert.equal(hash(result.event),hash(step.event));state=result.state;
  if((index+1)%10===0)console.log('independent prefix accepted',index+1);
}
assert.equal(hash(state),hash(h.decode(h.openings()[0].state)));state=h.encode(state);
write('independent-prefix.public.json',{hostVersion:h.version,steps:prefix.length,rootHash:hash(h.decode(state)),newProcess:true,modelCalls:0});
const deadline=Date.now()+60*60*1000;
while(!fs.existsSync(new URL('search.json',directory))){
  if(Date.now()>deadline)throw Error('SEARCH_REPORT_NOT_READY');await new Promise(resolve=>setTimeout(resolve,2000));
}
const report=read('search.json');assert.equal(report.binding.host,h.version);
for(const step of report.verifiedWitness){
  assert.equal(h.owner(state),step.owner);assert.ok(h.menu(state).actions.includes(step.action));
  assert.equal(digest(state),step.beforeHash);
  const kernel=h.chance(state,step.action),outcome=kernel.outcomes.find(o=>o.id===step.outcome);assert.ok(outcome);
  assert.deepEqual(step.probability,{numerator:String(outcome.weight),denominator:String(kernel.total)});
  const result=h.apply(state,step.action,step.outcome);
  assert.equal(digest(result.state),step.afterHash);assert.equal(digest(result.event),step.eventHash);state=result.state;
}
assert.equal(h.terminal(state),1);
const delivery=read('delivery.json');assert.equal(delivery.version,h.version);
const replay=h.native.engine.replay({initialEnvelope:delivery.initialEnvelope,journal:delivery.journal});
assert.equal(replay.ok,true,JSON.stringify(replay));
while(!fs.existsSync(new URL('strong-delivery-replay.public.json',directory))){
  if(Date.now()>deadline)throw Error('STRONG_DELIVERY_NOT_READY');await new Promise(resolve=>setTimeout(resolve,2000));
}
const strong=read('strong-delivery.json'),strongHost=createHost();assert.equal(strong.version,strongHost.version);
const strongReplay=strongHost.native.engine.replay({initialEnvelope:strong.initialEnvelope,journal:strong.journal});
assert.equal(strongReplay.ok,true,JSON.stringify(strongReplay));
write('strong-independent-replay.public.json',{status:'passed',newProcess:true,hostVersion:strongHost.version,
  authorityReceiptSteps:strong.journal.length,modelCalls:0});
const output={status:'passed',newProcess:true,hostVersion:h.version,legalPrefixSteps:prefix.length,
  nativeWitnessSteps:report.verifiedWitness.length,authorityReceiptSteps:delivery.journal.length,
  strongAuthorityReceiptSteps:strong.journal.length,
  actualGoalValue:1,modelCalls:0,trainingTruth:false};
write('independent-replay.public.json',output);console.log(JSON.stringify(output,null,2));
