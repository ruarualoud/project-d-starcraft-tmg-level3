// Concrete product stop: new input checks cannot repair an already completed
// coverage judgment whose delegated work never returned a factual answer.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRosterExperimentSourceReviewV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
import {rosterInquiryReviewStageMismatchV1} from '../packages/roster-strategist/roster-inquiry-review-stage-v1.mjs';
import {rosterSourceReviewNeedsContractCheckV1} from '../packages/roster-strategist/roster-source-review-repair-handoff-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=root+'/build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const read=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const review=state.work.find(w=>w.id.endsWith(':source-review:v2'));
const owner=state.work.find(w=>w.id===review.experimentSourceReviewOf);
const out=await fs.mkdtemp(root+'/build/slice272-inquiry-owner-recovery-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const next=await createRosterExperimentSourceReviewV1({state,owner,result:await read(owner.resultRef),store:{get:read}});
  assert(next?.sourceReviewRepairHandoff,'Actual stopped product must return the proven coverage-scope violation to its reviewer');
  assert(rosterSourceReviewNeedsContractCheckV1(review),'Product synchronize must discover the saved violation');
  assert(next.sourceReviewRepairHandoff.staleRequests.some(r=>r.unassignedPredicateErrors?.length));
  assert.equal(next.claimReviews?.length??0,0,'Passed source assertions must not be purchased again');
  assert.equal(next.ruleFieldReviews?.length??0,0);
  assert.equal(next.sourceReviewRecheckOf,review.id);
  assert.equal(next.sourceReviewRepairHandoff.nativeReplay,false);
  assert.equal(next.sourceReviewRepairHandoff.historyReset,false);
  assert.deepEqual(next.sourceReviewRepairHandoff.retiredRootIds,[owner.id+':source-revision']);
  assert.equal(next.inputs.question.value.necessaryQuestions.length,1);
  report.checks.push('actual source review requeued alone; passed evidence and original predicate retained; wrong delegated branch retired');
  // A version bump alone cannot repurchase a correct judgment. The synthetic
  // alternate below changes only classification, not the real saved response.
  const valid=structuredClone(await read(review.resultRef));
  valid.value.checks[0].dataQuestions=valid.value.checks[0].dataQuestions.filter(q=>q.classification!=='necessary_fact');
  const validRead=ref=>ref===review.resultRef?Promise.resolve(valid):read(ref);
  assert.equal(await rosterInquiryReviewStageMismatchV1({review,readArtifact:validRead}),null);
  const inFlight=structuredClone(state);inFlight.work.find(w=>w.id===owner.id+':source-revision').operationState.pending={synthetic:true};
  assert.equal(await createRosterExperimentSourceReviewV1({state:inFlight,owner,result:await read(owner.resultRef),store:{get:read}}),null);
  report.checks.push('no re-review for a valid old result; no replacement of in-flight work');
  let copy=structuredClone(state);const memory=new Map();
  const store={load:async()=>structuredClone(copy),save:async value=>{copy=structuredClone(value);},
    get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  const product=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No operation execution allowed')});
  const {sourceProjections,claimReviews=[],ruleFieldReviews=[],...job}=next;
  for(const projection of sourceProjections)if(!copy.evidence.some(e=>e.id===projection.id))
    await product.dispatch({type:'publish_evidence',...projection});
  await product.dispatch({type:'enqueue',work:[...claimReviews,...ruleFieldReviews,job]});
  const once=await product.inspect();
  assert.equal(once.work.find(w=>w.id===owner.id+':source-revision').status,'superseded');
  assert.equal(once.work.find(w=>w.id===review.id).resultRef,review.resultRef);
  assert.equal(once.draftRef,state.draftRef);
  await product.dispatch({type:'reconcile_source_review_lineage'});
  const after=await product.inspect();
  assert.equal(after.work.find(w=>w.id===owner.id+':source-revision').status,'superseded',
    'Lineage reconciliation must not revive an unfinished method as a completed answer');
  assert.notEqual(after.work.find(w=>w.id===next.id).status,'superseded');
  assert.equal(after.evidence.find(e=>e.id==='tool:product:initial-army-and-plan:investigation:order0:audit-candidate-a').artifactRef,
    '83837851aab4b096d82bb4e481ceb4e0d9ea9eb6cda4eae1943eb1a5a04b1379');
  report.checks.push('real enqueue and cold reconciliation retire only unfinished delegation; retain draft and original audit');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
