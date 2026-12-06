import assert from 'node:assert/strict';
import {planStarcraftTmgFormationQueryRecoveryV1 as recover} from '../packages/online-agent-session/formation-query-recovery-v1.mjs';

const authority={roomId:'original-room',seatKey:'player2',stateRevision:12,stateHash:'same-state',legalSpaceHash:'same-space'};
const choice={status:'provider_output_invalid',stage:'action',authority,
  plannerResultAttemptKey:'settled-planning',attemptKeys:['settled-planning'],processedAttemptKeys:['settled-planning'],
  attempts:{'settled-planning':{status:'completed'}},
  plannerResult:{recommendedCandidateId:'phase',formationSearchRequest:{maximumOptions:4}},
  actionIndex:[{id:'phase',action:{actionType:'resolve_relocation_ability',parameterKind:'official_relocation_family_plan_v1',effectKind:'direct_place'}}],
  placementToolFailure:{queryKind:'space.solve_formation',reason:'RULES_QUERY_IMPLEMENTATION_TYPE_ERROR',receipt:{
    failureStage:'search_current_rules_domain',safeFailureClass:'type_error',authority:{stateHash:'same-state'},queryReceiptHash:'failed-query'}}};
const before=structuredClone(choice), plan=recover(choice,authority);
assert.ok(plan);
assert.equal(plan.providerRequestRepeated,false);
assert.deepEqual(plan.priorFailure,choice.placementToolFailure);
assert.deepEqual(choice,before);
assert.equal(recover(choice,{...authority,stateRevision:13}),null);
assert.equal(recover({...choice,formationQueryRecovery:plan},authority),null);
assert.equal(recover({...choice,completedDecision:{}},authority),null);
assert.equal(recover({...choice,processedAttemptKeys:[]},authority),null);
assert.equal(recover({...choice,attemptKeys:['settled-planning','unsettled'],attempts:{...choice.attempts,unsettled:{status:'provider_transport_failed'}}},authority),null);
assert.equal(recover({...choice,placementToolFailure:{...choice.placementToolFailure,reason:'RULES_QUERY_NO_LEGAL_FORMATION_OPTION'}},authority),null);
assert.equal(recover({...choice,actionIndex:[{id:'phase',action:{...choice.actionIndex[0].action,effectKind:'friendly_anchor_place'}}]},authority),null);
console.log('relocation formation query recovery: settled reply reused; stale, unsettled, repeated and unrelated recovery refused');
