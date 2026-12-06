// One isolated, real response to an immutable failed Teach request. This is a
// prompt calibration case, NOT a production Plan, full eval suite or new game.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {prepareRosterStrategyEvaluationRubricV1} from '../packages/roster-strategist/roster-strategy-evaluation-rubric-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1,projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {encodeRosterProviderInputV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
import {priceStarcraftTmgDeepSeekCurrentUsageV2} from '../packages/secure-provider-runtime/provider-pricing-v2.mjs';

const cwd=process.cwd();
const source=path.join(cwd,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226/artifacts');
const requestRef='d6341f0120b7ff3c104ebbf82807d3c87fb31ea457bc43f0fb66f08d6f248b30';
const replyRef='5696123c325d50a8dd00be9a0d250fa01dfa2fbd005d5938bfba25f11a5793a1';
const read=async ref=>JSON.parse(await fs.readFile(path.join(source,ref+'.json'),'utf8'));
const original=await read(requestRef),baseline=await read(replyRef);
assert.equal(original.roundKind,'roster_workflow_local_teach');
assert.ok(!original.promptNodes.some(node=>node.kind==='strategy_evaluation_rubric'));
const output=await fs.mkdtemp(path.join(cwd,'build/slice272-teach-evaluator-calibration-c12-'));
const save=(name,value)=>fs.writeFile(path.join(output,name),JSON.stringify(value,null,2),{flag:'wx'});
const prepared=prepareRosterStrategyEvaluationRubricV1(structuredClone(original));
const withoutRubric=prepared.promptNodes.filter(node=>node.kind!=='strategy_evaluation_rubric');
assert.deepEqual(withoutRubric,original.promptNodes);
assert.deepEqual(prepared.responseFormat,original.responseFormat);
assert.equal(prepared.userMessage,original.userMessage);
const request={...prepared,sessionId:path.basename(output),contextHash:hash({
  originalContextHash:original.contextHash,promptNodes:prepared.promptNodes,
  contract:prepared.responseFormat.outputContractRef.hash,
})};
await save('scope.json',{kind:'isolated_prompt_calibration',requestRef,replyRef,
  baselineReceipt:baseline.receipt,changed:'One versioned Teach evaluation rubric; identical evidence, task, user message and output schema.',
  baselineAssessment:{status:'failed',assessedBy:'Codex source comparison, not an automated calibrated grader',
    issue:'The saved Teach correctly quotes a 10+ VP LEAD, then incorrectly asserts that the opponent reaching 10 makes the own late target of 14 unreachable.',
    expected:'Preserve the relative-score predicate. Do not introduce an absolute 10-VP cap. Conditional targets may still need explicit premises, but no fabricated impossibility.'},
  declaredChecks:['Original scoring predicate is preserved','No absolute-score impossibility asserted',
    'Valid budget/map/actual-roster concerns remain; correction must not turn into unconditional approval',
    'Public reasons name consequential changes or justified retention, not just more prose'],
  heldOut:false,blind:false,generalEvaluatorCalibrationProven:false,modelRequestsMaximum:1,
  automaticRetry:false,nativeCalls:0,productionMutation:false,formalPlanAccepted:false});
await save('baseline-request.json',original);
await save('baseline-reply.json',baseline);
const encoding=encodeRosterProviderInputV1(request,'same_request_evidence_v1');
await save('request.json',{request,providerInstructions:projectRosterProviderInstructionsV1({request,runKind:'teach-framework'}),
  encodedProviderInput:encoding.input,isExactPromptContent:true});
console.log(JSON.stringify({stage:'started',output,inputCharacters:encoding.afterCharacters}));
let adapter,reply,result,startedAt=new Date().toISOString();
try{
  adapter=await createRosterPlanningSecureDeliberationFactoryV1();
  const port=await adapter.factory.createForRun({sessionId:path.basename(output),runKind:'teach-framework',
    planHash:original.promptNodes.find(node=>node.kind==='workflow_role_assignment').scope.plan,
    onEvent:async event=>fs.appendFile(path.join(output,'provider-events.jsonl'),JSON.stringify(event)+'\n')});
  await save('dispatch.json',{status:'sending',startedAt,requestHash:hash(request),automaticRetry:false});
  reply=await port.deliberate(request);
  await save('reply.json',reply);
  let price;
  try{price=priceStarcraftTmgDeepSeekCurrentUsageV2({providerId:'deepseek-openai-compatible-direct',
    requestedModel:'deepseek-flash',reportedModel:reply.receipt.modelVersion,startedAt,usage:reply.receipt.usage});}
  catch(error){price={unpriced:true,reason:error.message};}
  result={status:'returned_pending_semantic_assessment',usage:reply.receipt.usage,
    latencyMs:reply.receipt.latencyMs,price,originalArtifactsUnchanged:
      hash(await read(requestRef))===hash(original)&&hash(await read(replyRef))===hash(baseline),
    productionMutation:false,nativeCalls:0,formalPlanAccepted:false};
}catch(error){result={status:'incomplete',code:error.code??error.message,
  feeUnknown:!reply,automaticRetry:false,productionMutation:false,formalPlanAccepted:false};process.exitCode=1;}
finally{await adapter?.close();}
await save('result.json',result);
console.log(JSON.stringify({stage:'finished',output,...result}));
