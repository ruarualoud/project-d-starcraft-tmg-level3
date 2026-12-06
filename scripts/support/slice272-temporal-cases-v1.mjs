// Explicit fault injections for the missing TG06 operation. Not Native proof.
import assert from 'node:assert/strict';
import {evaluateSingleUnitTemporal,assertSingleUnitTemporalInput,assertTemporalTransition,temporalActionAllowed}
  from '../../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
import {assertRosterLocalNativeTransitionV1} from '../../packages/roster-strategist/roster-experiment-scope-v1.mjs';
import {compileRosterWorkflowExperimentV1} from '../../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
export const query={queryId:'injected',seatKey:'player1',unitId:'u',markerId:'m',
  start:{kind:'reserve_entry',entrySegmentId:'entry-1'},throughRound:2,maximumStates:12,maximumActionsPerPath:8,
  phaseFirstActorSideKey:'player1',opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',
  formationIntent:{preferredAnchor:{xMilliInches:10000,yMilliInches:10000},maximumOptions:1}};
function injectedPorts({unknownControl=false,wrongParent=false}={}){
  let applied=0;const index=base=>Number(base?.branchStateHash?.slice(1)??0);
  const menu=i=>i===0?{parameterDomains:[{domainId:'deploy-u',pieceId:'u',sideKey:'player1',actionType:'deploy'}]}:
    i===1?{finiteActions:[{action:{actionType:'advance_phase',sideKey:'player1'},proposal:{actionKey:'next'}}]}:
    i===2?{parameterDomains:[{domainId:'move-u',pieceId:'u',sideKey:'player1',actionType:'move'}]}:{};
  const receipt=(base,seat,kind,result)=>({sourceStateHash:'s0',baseStateHash:wrongParent?'wrong':'s'+index(base),
    seatKey:seat,queryKind:kind,resultStatus:'ok',queryReceipt:{ok:true,status:'exact',queryKind:kind,
      authority:{stateHash:'s'+index(base),seatKey:seat},result}});
  return {get applied(){return applied;},
    inspect:async(base,seat)=>{const i=index(base);return {sourceStateHash:'s0',baseStateHash:'s'+i,
      round:i<2?1:2,phase:'movement',availableUnits:[{unitId:'u',sideKey:'player1',onTable:i>0}],
      board:{missionMarkers:[{id:'m'}]},actionSpace:seat==='player1'?menu(i):{}};},
    formations:async(base,seat,domain)=>receipt(base,seat,'space.solve_formation',{formationOptions:[{
      domainId:domain.domainId,rulesAuthority:true,actionHash:'injected-action-'+domain.domainId,
      completeFormationPlacementChecked:true,canonicalParameters:{entrySegmentId:'entry-1'}}]}),
    control:async(base)=>{const r=receipt(base,'player1','mission_marker_control',{allCompetingUnitsIncluded:true,
      markerResults:[{markerId:'m',contestingUnitsBySide:{player1:index(base)===3?[{unitId:'u'}]:[],player2:[]},
        ineligibleUnits:[],nextControlSideKey:index(base)===3?'player1':null}]});
      if(unknownControl)r.queryReceipt.status='unknown';return r;},
    apply:async(base,selected)=>{applied++;const i=index(base)+1;return {base:{kind:'branch',branchStateHash:'s'+i},
      stateHash:'s'+i,round:i<2?1:2,phase:'movement',nativeAction:{actionType:selected.actionType},nativeEvents:[]};},
  };
}
export async function verifyTemporalCases(){
  const checks=[];
  const positive=await evaluateSingleUnitTemporal({query,ports:injectedPorts()});
  assert.equal(positive.outcome,'witness_found');assert.equal(positive.witness.arrivalRound,2);
  assert.equal(positive.witness.steps.length,3);assert.equal(positive.provesEarliestArrival,false);
  assert.equal(positive.realMatchHistory,false);checks.push('injected_native_path_and_round_witness');
  for(const [name,change]of [['horizon',{throughRound:1}],['path',{maximumActionsPerPath:1}],['search',{maximumStates:1}]]){
    const r=await evaluateSingleUnitTemporal({query:{...query,...change},ports:injectedPorts()});
    assert.equal(r.resultStatus,'unknown');assert.equal(r.witness,null);
    assert.equal(r.search.negativeReachabilityProven,false);checks.push(name+'_miss_not_impossibility');
  }
  for(const settings of [{unknownControl:true},{wrongParent:true}]){
    const r=await evaluateSingleUnitTemporal({query,ports:injectedPorts(settings)});
    assert.equal(r.resultStatus,'unknown');assert.equal(r.witness,null);
  }checks.push('unknown_and_wrong_parent_never_prove_arrival');
  for(const change of [{unitIds:['u','v']},{opponentAssumption:'enemy_moves'},
    {maximumStates:Infinity},{start:{kind:'reserve_entry',entrySegmentId:'entry-1',phase:'movement'}}])
    assert.throws(()=>assertSingleUnitTemporalInput({...query,...change}),/PREGAME_TEMPORAL_INPUT_INVALID/);
  for(const action of [{actionType:'move',pieceId:'v',sideKey:'player1'},
    {actionType:'move',pieceId:'u',sideKey:'player2'},{actionType:'attack',pieceId:'u',sideKey:'player1'},
    {actionType:'choose_first_actor',sideKey:'player2',chosenFirstActorSideKey:'player2'}])
    assert.equal(temporalActionAllowed({action},query),false);
  checks.push('no_multi_unit_opponent_attack_or_unbounded_scope');
  const parent={round:1,board:{terrain:[],accessPoints:[]},pieces:[{id:'u'},{id:'v',models:[{id:'v1',hp:2}]}]};
  assert.doesNotThrow(()=>assertTemporalTransition({parent,successor:{...parent,round:2},query}));
  const changed=structuredClone(parent);changed.pieces[1].models[0].hp=1;
  assert.throws(()=>assertTemporalTransition({parent,successor:changed,query}),/OTHER_UNIT_CHANGED/);
  const scope={kind:'route_feasibility',decisionQuestion:'can u arrive?',decisionImpact:'route choice',
    participantUnitIds:['u'],participantConfigurations:[],scenarioDescription:'injected exact snapshot',
    stopPredicate:'bounded result',collectScenarioExperience:false,hypothesisTest:null,comparisonBinding:null};
  assert.throws(()=>assertRosterLocalNativeTransitionV1({scope,parent,successor:{...parent,round:2},action:{actionType:'advance_phase'}}),
    /CROSS_ROUND_SIMULATION_FORBIDDEN/);checks.push('ordinary_native_action_stays_round_scoped');
  const {queryId,...args}=query;
  const order={orderId:'temporal',purpose:'TG06 injection',experimentScope:scope,scenarioAssumptions:['no opponent actions'],
    stopAndReturnToModelWhen:'bounded result',steps:[{stepId:'temporal',operation:'bounded_unit_temporal',
      argumentsJson:JSON.stringify(args),bindings:[],guards:[],publicReason:'conditional arrival witness'}]};
  assert.equal(compileRosterWorkflowExperimentV1({scope:{},namespace:'test',order,evidenceDirectory:[]}).length,1);
  assert.throws(()=>compileRosterWorkflowExperimentV1({scope:{},namespace:'test',evidenceDirectory:[],
    order:{...order,experimentScope:{...scope,participantUnitIds:['u','v']}}}),/SINGLE_PARTICIPANT_REQUIRED/);
  checks.push('actual_product_compile_singleton_contract');
  return {checks,providerCalls:0,realNativeCalls:0,productionWrites:0,injectedResultsOnly:true};
}
