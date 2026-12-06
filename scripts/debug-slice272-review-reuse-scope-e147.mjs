import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {selectReusableRosterReviewsV1} from '../packages/roster-strategist/roster-review-reuse-v1.mjs';
import path from 'node:path';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const source=JSON.parse(await fs.readFile(root+'build/e145-current.json')).workflowDirectory;
const out=await fs.mkdtemp(root+'build/slice272-review-reuse-scope-e147-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
const digest=v=>createHash('sha256').update(v).digest('hex');
const original=await fs.readFile(source+'/workflow.json'),originalHash=digest(original);
let state=JSON.parse(original),memory=new Map();
const readiness=JSON.parse(await fs.readFile(root+'build/e147-r30-readiness.json'));
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const targetId='final-review:r30:component_choices:check:1',oldId='final-review:r29:component_choices:check:1';
const target=state.work.find(w=>w.id===targetId),old=state.work.find(w=>w.id===oldId),oldDraft=state.draftRef;
const select=(inputState=state,assignment=target,reader=get)=>selectReusableRosterReviewsV1({state:inputState,readiness,assignments:[assignment],readArtifact:reader});
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
// Use the complete product factory. Descriptor methods are executable capabilities,
// so a metadata-only laboratory would correctly invalidate the old tool contract.
const originalWorkspace=path.dirname(path.dirname(source));
const environment=JSON.parse(await fs.readFile(path.join(originalWorkspace,'..','product-environment.json')));
const runId=path.basename(source);
const journey=JSON.parse(await fs.readFile(path.join(originalWorkspace,'decision-product-journeys',runId,'journey.json')));
const productDirectory=path.join(out,'workspace');
const isolatedRun=path.join(productDirectory,'decision-workflows',runId);
async function seedProduct(){
 await fs.mkdir(path.join(isolatedRun,'artifacts'),{recursive:true});
 // Store.put reuses existing content-addressed files and never overwrites them.
 // Only immutable payloads are linked; the mutable workflow is a new local copy.
 for(const name of await fs.readdir(path.join(source,'artifacts')))
  if(/^[a-f0-9]{64}\.json$/u.test(name))await fs.symlink(path.join(source,'artifacts',name),path.join(isolatedRun,'artifacts',name));
 await fs.mkdir(path.join(productDirectory,'laboratory-sources'),{recursive:true});
 for(const name of await fs.readdir(path.join(originalWorkspace,'laboratory-sources')))
  if(/^[a-f0-9]{64}\.json\.gz$/u.test(name))await fs.symlink(path.join(originalWorkspace,'laboratory-sources',name),path.join(productDirectory,'laboratory-sources',name));
 await fs.writeFile(path.join(isolatedRun,'workflow.json'),JSON.stringify(state));
}
async function make(){
 const product=await createRosterPlanningProductModuleV1({root,fixtureRoot:environment.fixtureRoot,
  dataDirectory:productDirectory,mapConfiguration:environment.mapConfiguration,referenceArmyRecipes:environment.referenceArmyRecipes});
 return product.openDecisionWorkflow({runId,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,
  onRequest:()=>{report.providerCalls++;assert.fail('No Provider in engineering');},
  onTool:()=>{report.nativeCalls++;assert.fail('No new tool execution in review reuse gate');}});
}
try{
 assert.equal(state.draftRevision,30);assert.equal(target.status,'ready');assert.equal(old.operationState.calls.length,1);
 if(!process.argv.includes('--product-only')){
 const selection=await select();await fs.writeFile(out+'/selection.json',JSON.stringify(selection,null,2));
 assert.ok(selection.reused.some(r=>r.appliesToWorkId===targetId),'Unchanged inventory review is invalidated solely by global carriedQuestions it never received');
 const proof=selection.reused[0].reuseProof;assert.equal(proof.carriedQuestionDependency.mode,'not_delivered_background');assert.equal(proof.carriedQuestionDependency.checkedRequestRefs.length,1);
 assert.equal(selection.reused[0].resultRef,old.resultRef);
 const changed=copy(target);changed.inputs.review.value.obligations[0].question+=' new obligation';assert.equal((await select(state,changed)).reused.length,0);
 const newFact={...state,evidence:[...state.evidence,{id:'offline-e147-new-tool-fact',kind:'tool_receipt',artifactRef:'0'.repeat(64)}]};assert.equal((await select(newFact)).reused.length,0);
 const ref=old.operationState.calls[0].requestRef;
 const legacy=async r=>{const value=await get(r);if(r!==ref)return value;value.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.reviewScope.value=copy(old.inputs.reviewScope.value);return value;};
 assert.equal((await select(state,target,legacy)).reused.length,0);
 const missing=async r=>{if(r===ref)throw Error('offline missing old request');return get(r);};assert.equal((await select(state,target,missing)).reused.length,0);
 await mark('actual-unshown-global-ledger-only-reuse-and-changed-fact-obligation-legacy-missing-source-rejection');
 }else report.reusedPassedEvidence='build/slice272-review-reuse-scope-e147-to1alx/result.json#checks[0]';
 await seedProduct();let run=await make();const scheduled=await run.requestFinalReviews();
 await fs.writeFile(out+'/schedule.json',JSON.stringify(scheduled,null,2));state=await run.inspect();
 const applied=state.work.find(w=>w.id===targetId);assert.equal(applied.status,'evidence_ready');assert.equal(applied.resultRef,old.resultRef);assert.equal(applied.operationState?.calls?.length??0,0);assert.equal(applied.reviewDependencyReuse.originWorkId,old.id);
 assert.equal(state.work.find(w=>w.id==='final-review:r30:map_and_arrival').status,'ready');
 const assessment=await run.finalAssessment();assert.equal(assessment.readyForRelease,false);assert.equal(state.draftRef,oldDraft);
 await fs.writeFile(out+'/schedule.json',JSON.stringify(scheduled,null,2));await fs.writeFile(out+'/assessment.json',JSON.stringify(assessment,null,2));
 await mark('same-product-reuses-exact-pass-without-model-keeps-changed-map-review-and-final-blockers');
 report.coldCheckpoint=path.join(isolatedRun,'workflow.json');run=null;run=await make();state=await run.inspect();
 const cold=await run.finalAssessment();assert.equal(cold.readyForRelease,false);assert.equal(state.work.find(w=>w.id===targetId).resultRef,old.resultRef);assert.equal(state.work.find(w=>w.id===targetId).operationState?.calls?.length??0,0);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);assert.equal(report.providerCalls,0);
 await mark('cold-product-keeps-original-verdict-proof-and-release-blocker-original-D-unchanged');report.pass=true;
}catch(e){await fs.writeFile(out+'/failure-state.json.gz',gzipSync(JSON.stringify({state,memory:[...memory]})));report.pass=false;report.error={message:e.message,code:e.code,stack:e.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
