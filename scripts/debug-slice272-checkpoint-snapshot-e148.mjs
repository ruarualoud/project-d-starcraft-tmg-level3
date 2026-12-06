import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const out=await fs.mkdtemp(root+'build/slice272-checkpoint-snapshot-e148-');
const report={checks:[],providerCalls:0,newNativeActions:0};
const hash=v=>createHash('sha256').update(v).digest('hex');
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 const store=createRosterDecisionWorkflowStoreV1({directory:out+'/unit'});
 assert.equal(typeof store.prepareCheckpoint,'function','Filesystem checkpoints still require an entire detached object clone before JSON serialization');
 const sample={revision:1,questions:[{status:'unknown',source:'exact-old-ref'}],nested:{keep:true}};
 const expected=JSON.stringify(sample),prepared=store.prepareCheckpoint(sample);
 sample.revision=2;sample.questions[0].status='not-a-fact';await prepared();
 assert.equal(await fs.readFile(out+'/unit/workflow.json','utf8'),expected);
 const two=store.prepareCheckpoint(sample);sample.revision=3;const three=store.prepareCheckpoint(sample);
 await two();assert.equal((await store.load()).revision,2);await three();assert.equal((await store.load()).revision,3);
 const before=await fs.readFile(out+'/unit/workflow.json','utf8');
 const cyclic={};cyclic.self=cyclic;assert.throws(()=>store.prepareCheckpoint(cyclic));
 assert.equal(await fs.readFile(out+'/unit/workflow.json','utf8'),before);
 const scope={army:'offline-army',plan:'unplanned',rules:'frozen-rules',map:'frozen-map',source:'frozen-source'};
 const coreStore=createRosterDecisionWorkflowStoreV1({directory:out+'/core'});
 let preparations=0,legacySaves=0,failNext=false;
 const tracked={...coreStore,prepareCheckpoint(s){preparations++;const persist=coreStore.prepareCheckpoint(s);
   return ()=>{if(failNext){failNext=false;throw Error('offline injected disk failure');}return persist();};},
   save(s){legacySaves++;return coreStore.save(s);}};
 let core=await createRosterDecisionWorkflowV1({store:tracked,execute:()=>assert.fail('no execution')});
 await core.dispatch({type:'initialize',scope});
 const job=id=>({id,role:'roster_workflow_fact_summary',bindings:scope,inputs:{question:{source:'literal',value:'Offline storage probe; no execution.'}}});
 await core.dispatch({type:'enqueue',work:[job('offline-e148-kept')]});
 assert.ok(preparations>=2);assert.equal(legacySaves,0);
 const durable=await coreStore.load();failNext=true;
 await assert.rejects(()=>core.dispatch({type:'enqueue',work:[job('offline-e148-not-persisted')]}),/offline injected disk failure/);
 assert.deepEqual(await coreStore.load(),durable);
 core=await createRosterDecisionWorkflowV1({store:tracked,execute:()=>assert.fail('no execution')});
 assert.equal((await core.inspect()).work.some(x=>x.id==='offline-e148-not-persisted'),false);
 await core.dispatch({type:'enqueue',work:[job('offline-e148-after-cold')]});
 assert.equal((await coreStore.load()).work.some(x=>x.id==='offline-e148-after-cold'),true);
 await mark('immutable-bytes-before-queue-ordered-save-failure-cold-recovery-core-uses-prepared-snapshot');

 // The immutable E147 fixture, not the currently running D, supplies this gate.
 const baseline=root+'build/slice272-review-reuse-scope-e147-T7Fc9e/workspace';
 const runId='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
 const baselineRun=path.join(baseline,'decision-workflows',runId);
 const bytes=await fs.readFile(path.join(baselineRun,'workflow.json'));
 const baselineHash=hash(bytes);
 const originalRoot=root+'build/slice272-product-generation-v645-SHfF8N';
 const env=JSON.parse(await fs.readFile(originalRoot+'/product-environment.json'));
 const journey=JSON.parse(await fs.readFile(originalRoot+'/workspace/decision-product-journeys/'+runId+'/journey.json'));
 const workspace=out+'/workspace',runDirectory=path.join(workspace,'decision-workflows',runId);
 await fs.mkdir(runDirectory+'/artifacts',{recursive:true});
 for(const name of await fs.readdir(baselineRun+'/artifacts'))
  if(/^[a-f0-9]{64}\.json$/u.test(name))await fs.symlink(path.join(baselineRun,'artifacts',name),path.join(runDirectory,'artifacts',name));
 await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const name of await fs.readdir(baseline+'/laboratory-sources'))
  if(/^[a-f0-9]{64}\.json\.gz$/u.test(name))await fs.symlink(path.join(baseline,'laboratory-sources',name),path.join(workspace,'laboratory-sources',name));
 await fs.writeFile(runDirectory+'/workflow.json',bytes);
 async function open(){
  const product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,
   mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes});
  const run=await product.openDecisionWorkflow({runId,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,
   onRequest:()=>{report.providerCalls++;assert.fail('No Provider');},onTool:()=>{report.newNativeActions++;assert.fail('No Native');}});
  return {product,run};
 }
 let opened=await open(),beforeState=await opened.run.inspect();
 const currentScope=beforeState.scope,draftRef=beforeState.draftRef;
 const identity=s=>s.work.map(x=>({id:x.id,status:x.status,resultRef:x.resultRef,pending:x.operationState?.pending??null,calls:x.operationState?.calls??[]}));
 const beforeIdentity=identity(beforeState);
 beforeState=null;
 const probe={id:'offline-e148-product-durability',role:'roster_workflow_fact_summary',bindings:currentScope,
   inputs:{question:{source:'literal',value:'Offline persistence-only fixture. Do not execute.'}}};
 const t=performance.now();await opened.run.enqueue([probe]);report.productCheckpointMs=performance.now()-t;
 const saved=JSON.parse(await fs.readFile(runDirectory+'/workflow.json'));
 assert.equal(saved.draftRef,draftRef);assert.equal(saved.draftRevision,30);
 assert.deepEqual(identity({...saved,work:saved.work.filter(x=>x.id!==probe.id)}),beforeIdentity);
 assert.equal(saved.work.find(x=>x.id===probe.id).status,'ready');
 await mark('same-full-product-enqueue-preserves-all-original-work-replies-unknowns-and-draft');
 await opened.product.closeDecisionWorkflows();opened=null;
 opened=await open();
 const restored=await opened.run.inspect();
 assert.equal(restored.draftRef,draftRef);assert.equal(restored.work.find(x=>x.id===probe.id).status,'ready');
 assert.deepEqual(identity({...restored,work:restored.work.filter(x=>x.id!==probe.id)}),beforeIdentity);
 assert.equal(hash(await fs.readFile(path.join(baselineRun,'workflow.json'))),baselineHash);
 assert.equal(report.providerCalls,0);assert.equal(report.newNativeActions,0);
 await opened.product.closeDecisionWorkflows();
 await mark('full-product-cold-rebuild-keeps-exact-original-work-and-unexecuted-probe-source-fixture-unchanged');
 report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
