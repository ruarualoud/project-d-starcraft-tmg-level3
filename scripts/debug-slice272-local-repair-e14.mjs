import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-local-repair-e14-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes),copy=structuredClone;
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const workId='product:after-teach:r23:subject-v1';
const report={status:'running',checks:[],injectedReplies:0,paidProviderCalls:0,nativeCalls:0,productionWrites:0};
try{
  for(const retainsNecessary of [false,true]){
    let state={...copy(original),work:[copy(original.work.find(w=>w.id===workId))],events:[]};
    const artifacts=new Map();
    const store={load:async()=>copy(state),save:async next=>{state=copy(next);},
      get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
      put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
    const descriptor=original.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value.laboratory;
    let stop=false,captured,mapped;
    const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
      sessionId:'e14-injected-local-patch',shouldStopReadQuery:()=>stop,
      laboratory:{labDescriptor:()=>copy(descriptor),querySingleUnitTemporal(){report.nativeCalls++;assert.fail('No temporal execution');}},
      builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Builder execution');}},
      createDraftContext(){assert.fail('No army/Plan mutation');},onReply:()=>{stop=true;},
      deliberation:{deliberate:async request=>{
        captured=copy(request);
        const node=request.promptNodes.find(n=>n.kind==='strategy_semantic_repair');
        assert.equal(node?.version,2,'Existing question-local repair is shadowed by whole-author command');
        const prior=request.promptNodes.find(n=>n.kind==='local_contract_feedback').originalOutput;
        const output={action:'repair',publicReason:'工程注入：只测试显式问题分类补丁，不批准事实或策略。',reads:[],catalogueQueries:[],
          questionRepairs:[{questionNumber:1,classification:retainsNecessary?'necessary_fact':'future_condition',
            publicReason:retainsNecessary?'工程负例：必要事实仍未解决，且没有指定后继。':'工程注入：保留原问题，联合未来控点仍是条件目标，不声称单单位见证证明全军。当前路线事实与未来结果不混同。',
            evidenceNumbers:[1353,1366,1367,357,1336]}],
          decisionPublicReason:'工程注入：只修原问题的声明分类，军表和Plan不变；其余事实和卡牌理由仍受原独立审核。',
          alternatives:null,replacementDecision:null,inquiryAuthorization:null};
        mapped=projectRosterStrategyRepairOutputV1({request,output});
        assert.deepEqual(mapped.errors,[]);
        assert.deepEqual(mapped.output.decisions[0].dataQuestions.slice(1),prior.decisions[0].dataQuestions.slice(1));
        assert.equal(mapped.output.decisions[0].dataQuestions[0].question,prior.decisions[0].dataQuestions[0].question);
        assert.deepEqual(mapped.output.decisions[0].mutation,prior.decisions[0].mutation);
        report.injectedReplies++;
        return {output,receipt:{providerKind:'explicit_engineering_injection',paidProviderCall:false,
          contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,
          roundIndex:request.roundIndex,outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef,
          usage:{inputUnits:0,outputUnits:0,totalUnits:0},trainingTruth:false}};
      }}
    });
    let run=await make();
    await run.resumeRoleCorrection({workId,reason:'E14 isolated local repair precedence, no production continuation'});
    await run.advance({concurrency:1});
    const work=state.work.find(w=>w.id===workId);
    assert(captured,'same product must issue an author request');
    report.lastProtocol=captured.promptNodes.find(n=>n.kind==='strategy_semantic_repair')?.version;
    assert.equal(report.lastProtocol,2,'Whole-author command shadows the existing question-local repair');
    assert.equal(state.draftRef,original.draftRef);assert.equal(state.draftRevision,23);
    assert.equal(state.acceptanceGranted,false);
    if(retainsNecessary){
      assert.equal(work.status,'needs_repair');
      assert(work.operationState.correction.errors.some(e=>e.code==='strategy_required_work_has_no_next_step'));
      report.checks.push('保留必要未解且无后继的负例仍拒绝，局部协议不豁免事实');
    }else{
      assert.equal(work.status,'evidence_ready',JSON.stringify(work.failure??work.operationState.correction));
      const result=await store.get(work.resultRef);
      assert.equal(result.kind,'proposal');
      assert.equal(result.value.decisions[0].dataQuestions[0].classification,'future_condition');
      assert.equal(result.value.decisions[0].dataQuestions[0].question,mapped.output.decisions[0].dataQuestions[0].question);
      report.checks.push('同产品局部补丁保存并交回原决策，原问题/其余分类/表/Plan保留；未最终批准');
    }
    run=await make();const cold=await run.inspect();
    assert.equal(cold.draftRef,original.draftRef);
    assert.equal(cold.work.find(w=>w.id===workId).status,work.status);
    assert.equal(cold.work.find(w=>w.id===workId).operationState.calls.length,work.operationState.calls.length);
    report.checks.push(`${retainsNecessary?'拒绝':'返回'}路径冷恢复保持原停点，无重放`);
  }
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,10)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
