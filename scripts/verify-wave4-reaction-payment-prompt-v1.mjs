import assert from 'node:assert/strict';
import {selectStarcraftTmgChoiceOutputLimitV1, planStarcraftTmgOutputCapacityRecoveryV1} from '../packages/online-agent-session/live-output-capacity-policy-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {decodeStarcraftTmgGeometryColumnReuseV2 as decode} from '../packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
import {reactionPaymentChoicesForPromptV1, projectReactionPaymentNodeV1, planReactionPaymentPromptRetryV1} from '../packages/online-agent-session/reaction-payment-prompt-recovery-v1.mjs';

const cards = ['A','B','C','D','E','F','G','H'];
const domains = Array.from({length:254}, (_,i) => ({
  domainId:'payment-'+(i+1), actionType:'resolve_reaction_family_ability', abilityName:'Corrode Armor',
  parameterSchema:{type:'object',required:['paymentCardInstanceIds'],
    paymentCardInstanceIds:{const:cards.filter((_,bit) => (i+1) & (1 << bit))}},
}));
domains.push({domainId:'pass',actionType:'pass_reaction_family_window',parameterSchema:{type:'object',required:[]}});
const choices = reactionPaymentChoicesForPromptV1(domains);
assert.equal(choices.size,255);
assert.equal(reactionPaymentChoicesForPromptV1(domains,[{candidateId:'another-action'}]),null);
const fields = {'current-action-index':'parameterDomains','round-phase-lifecycle':'currentActions','required-evidence-by-candidate':'candidates'};
const nodes = Object.entries(fields).map(([nodeId,field]) => ({nodeId,content:{[field]:domains.map(domain => ({
  [field==='parameterDomains'?'domainId':'candidateId']:domain.domainId, actionType:domain.actionType,
  ruleSource:'native-authoritative-reaction-window',abilityName:domain.abilityName??null,
  evidence:{required:['instantiate_parameterized_action'],hostConfirmsBeforeApply:true},
}))}}));
for (const node of nodes) {
  const compact=projectReactionPaymentNodeV1(node.nodeId,node.content,choices), field=fields[node.nodeId];
  assert.deepEqual(decode(compact[field]),node.content[field]);
  if (field==='parameterDomains') for (const [id,params] of compact.reactionPaymentChoices.rows) {
    const d=domains.find(domain=>domain.domainId===id);
    assert.deepEqual(params,id==='pass'?{}:{paymentCardInstanceIds:d.parameterSchema.paymentCardInstanceIds.const});
  }
}
const authority={stateHash:'state',legalSpaceHash:'legal',spatialActionSpaceHash:'spatial'};
const receipt={choiceKey:'choice',stateHash:authority.stateHash,legalSpaceHash:authority.legalSpaceHash,actionSpaceHash:authority.spatialActionSpaceHash};
const body={receipt,nodes}, artifact={...body,promptArtifactHash:hash(body)};
const attempt={stage:'planning',status:'provider_failed_after_possible_egress',failure:'provider_http_rejected',providerHttpStatus:400,promptArtifactHash:artifact.promptArtifactHash};
const choice={choiceKey:'choice',stage:'planning',status:'provider_failed_requires_explicit_retry',authority,attemptKeys:['attempt'],
  attempts:{attempt},actionIndex:domains.map(action=>({id:action.domainId,kind:'parameterized',action}))};
const options={retryApproved:true,retryOnlyAttemptKey:'attempt',authority,readArtifact:async()=>artifact};
const approved=await planReactionPaymentPromptRetryV1(choice,options);
assert.ok(approved && approved.originalBytes>approved.projectedBytes);
for(const overrides of [{retryApproved:false},{retryOnlyAttemptKey:'another'}, {authority:{...authority,stateHash:'stale'}},
  {readArtifact:async()=>({...artifact,extra:'mutated'})}]) {
  assert.equal(await planReactionPaymentPromptRetryV1(choice,{...options,...overrides}),null);
}
assert.equal(await planReactionPaymentPromptRetryV1({...choice,reactionPaymentPromptRetry:approved},options),null);

const cutKey = 'truncated-action';
const cut = {stage:'action',status:'provider_output_invalid',attemptKeys:[cutKey],
  attempts:{[cutKey]:{stage:'action',status:'completed',requestedMaxOutputUnits:4096,
    usage:{outputUnits:4096},safeOutput:{providerTurn:{finishReason:'length',kind:'tool_calls',
      toolCalls:[{name:'submit_decision',argumentIssue:'output_truncated',arguments:{}}]}}}}};
const single = {baseOutputLimit:4096,maxRecoveryOutputUnits:32768,retryOnlyAttemptKey:cutKey,retryApproved:true};
const expanded = selectStarcraftTmgChoiceOutputLimitV1(cut,single);
assert.equal(expanded,8192);
assert.equal(selectStarcraftTmgChoiceOutputLimitV1(cut,{...single,retryApproved:false}),4096);
assert.equal(selectStarcraftTmgChoiceOutputLimitV1(cut,{...single,retryOnlyAttemptKey:'other'}),4096);
assert.equal(selectStarcraftTmgChoiceOutputLimitV1({attemptKeys:[]},single),4096);
const recovery = planStarcraftTmgOutputCapacityRecoveryV1(cut,{retryApproved:true,requestOutputLimit:expanded,baselineOutputUnits:4096});
assert.deepEqual(recovery.capacityAttemptKeys,[cutKey]);
assert.equal(selectStarcraftTmgChoiceOutputLimitV1({...cut,status:'generating',outputCapacityRecoveries:[recovery]},{...single,retryApproved:false}),8192);

console.log('Verified 254 payment alternatives, reaction Pass, all projected fields and single-attempt recovery.');
