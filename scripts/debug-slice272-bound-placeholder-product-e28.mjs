// Concrete E28 transport defect, same Product Run. Saved model output is an
// explicitly labelled engineering replay; no new Native/Provider observation.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-bound-placeholder-product-e28-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const replyRef='d3549381167f5e1bf32482b2487ca2e49d689ac62c40a4b497c4c0fd63630516';
const saved=original.work.find(w=>w.operationState?.calls?.some(c=>c.replyRef===replyRef)),id=saved.id;
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,injectedReplies:0,productionWrites:0};
try{
 let state=copy(original),captured,stop=false;const memory=new Map();
 const tailArg=process.argv.find(arg=>arg.startsWith('--resume-tail='));
 const tailDirectory=tailArg?path.resolve(tailArg.slice('--resume-tail='.length)):null;
 let previousInjectedReplies=0;
 if(tailDirectory){
  if(path.dirname(tailDirectory)!==path.join(root,'build')||!path.basename(tailDirectory).startsWith('slice272-bound-placeholder-product-e28-'))
   throw Error('E28_EXACT_LOCAL_TAIL_REQUIRED');
  const checkpoint=JSON.parse(await fs.readFile(path.join(tailDirectory,'tail-checkpoint.json'),'utf8'));
  assert.equal(checkpoint.version,1);assert.equal(checkpoint.sourceHash,hash(original));assert.equal(checkpoint.workId,id);
  assert.equal(checkpoint.parentCompiled,true);
  state=copy(checkpoint.state);captured=copy(checkpoint.captured);stop=true;
  for(const [ref,value]of checkpoint.artifacts){assert.equal(hash(value),ref);memory.set(ref,copy(value));}
  previousInjectedReplies=checkpoint.injectedReplies;
  report.resumedTailFrom=tailDirectory;
 }else{
 // Reconstruct only the affected pre-reply boundary in the isolated store.
 // Preserve draft/sources/ancestors. Do not replay Native hydration history.
 state.work=state.work.filter(w=>!w.id.startsWith(id+':'));
 const work=state.work.find(w=>w.id===id);work.status='ready';work.resultRef=null;
 for(const k of ['operationState','inputRef','dispatchKey','failure','branchReturnRef'])delete work[k];
 // The saved edit was made after these exact source bodies were delivered.
 // Preserve that ledger rather than making a replay look like an unread edit.
 work.operationState={version:1,turn:0,reads:copy(saved.operationState.reads),calls:[],
  deliveredReads:copy(saved.operationState.deliveredReads),correction:null,consecutiveCorrections:0,pending:null};
 state.events=[];
 }
 const store={load:async()=>copy(state),save:async s=>{state=copy(s);},
  get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),put:async v=>{const ref=hash(v);memory.set(ref,copy(v));return ref;}};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e28-bound-product-injected',
  shouldStopReadQuery:()=>stop,
  laboratory:{labDescriptor:()=>copy(saved.inputs.tools.value.laboratory),
   querySpatial(){report.nativeCalls++;assert.fail('No Native');},runScenarioBranch(){report.nativeCalls++;assert.fail('No Native');}},
  builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Builder');}},
  createDraftContext(){assert.fail('No draft mutation');},
  onRequest(request){captured=copy(request);},onReply(){stop=true;},
  deliberation:{async deliberate(){report.injectedReplies++;assert(report.injectedReplies<=2);
   const reply=await get(replyRef);return {output:reply.output,receipt:{...reply.receipt,
    sessionId:captured.sessionId,contextHash:captured.contextHash,roundKind:captured.roundKind,roundIndex:captured.roundIndex,
    outputContractRef:copy(captured.responseFormat.outputContractRef),
    providerKind:'saved_reply_engineering_replay',paidProviderCall:false}};}}});
 if(!tailDirectory){
 const run=await make();await run.advance({concurrency:1});
 // This reconstruction may first complete the selected-source preparation.
 // That is a normal product read/confirm boundary, not a compiler rejection.
 const prepared=state.work.find(w=>w.id===id);
 if(prepared.status==='needs_model_choice'&&prepared.operationState?.evidenceDelivery){
  assert.equal(prepared.operationState.correction,null);
  report.checks.push('原产品先保存精确来源补读；尚不提交工作单，不冒充编译失败或成功');
  stop=false;await run.advance({concurrency:1});
 }
 }
 const after=state.work.find(w=>w.id===id);
 await fs.writeFile(path.join(out,'trace.json'),JSON.stringify({captured,work:after,events:state.events,
  queuedWork:state.work.filter(w=>w.id.startsWith(id+':'))},null,2)+'\n');
 assert.equal(after.status,'evidence_ready',JSON.stringify(after.failure));
 const result=await store.get(after.resultRef);
 assert.deepEqual(result.value.failedWorkOrders,[]);
 // Persist the actual isolated product boundary BEFORE tail assertions. A
 // fixture assertion must not force a repeat of already-passed role turns.
 if(!tailDirectory)await fs.writeFile(path.join(out,'tail-checkpoint.json'),JSON.stringify({version:1,
  sourceHash:hash(original),workId:id,parentCompiled:true,state,captured,
  artifacts:[...memory],injectedReplies:report.injectedReplies})+'\n');
 report.checks.push('父方法evidence_ready且failedWorkOrders为空；独立子队列断言和冷恢复尚待');
 // The subtree also contains its owner/fan-in node, without a tool request.
 // Only actual tool jobs are candidates; missing queries still fail length=2.
 const queries=state.work.filter(w=>w.id.startsWith(id+':order0:')&&w.role==='roster_workflow_tool'
  &&w.inputs?.request?.value?.operation==='bounded_arrival_control');
 assert.equal(queries.length,2);
 assert(queries.every(w=>w.inputs.request.value.args.domainId===''&&w.inputs.request.value.bindings.some(b=>b.pointer==='/domainId')));
 assert(queries.every(w=>w.resultRef===null));
 assert(state.work.some(w=>w.id===id+':order0:deploy-marine-1'&&w.resultRef===null));
 assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
 const prior=copy(state.work.filter(w=>w.id===id||w.id.startsWith(id+':')));
 const cold=await make();assert.deepEqual((await cold.inspect()).work.filter(w=>w.id===id||w.id.startsWith(id+':')),prior);
 assert(report.injectedReplies+previousInjectedReplies>=1&&report.injectedReplies+previousInjectedReplies<=2);
 if(tailDirectory)assert.equal(report.injectedReplies,0);
 assert.equal(report.nativeCalls,0);
 report.checks.push('原产品Run：旧公开编辑回复→真实角色解码/编译→父方法落盘→部署/检查/两查询依赖入队；未执行、未批准、稿不变',
  '冷构造保留原占位和精确绑定、未运行任务与父状态，不重放模型或工具；最终值合法性复用MvQkZB');
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,code:e.code,detail:e.detail,stack:e.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
