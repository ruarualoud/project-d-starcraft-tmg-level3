// Concrete gap: an author cannot ask one bounded question joining a CURRENT
// Native movement candidate and the SAME candidate's marker-control result.
// This gate injects query replies. It is not a fresh Native or model experiment.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {describePregameWorkflowInputContractsV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';

const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c04-composition-'));
const report={pass:false,checks:[],actualProviderCalls:0,nativeExecutions:0,productionWrites:0,
  evidenceClass:'explicit_query_injection_not_native_measurement',trainingTruth:false};
try{
  const contract=describePregameWorkflowInputContractsV1().bounded_arrival_control;
  assert(contract,'Product tool contract must expose bounded same-action arrival/control composition');
  const {evaluatePregameBoundedArrivalControlV1:evaluate}=await import('../packages/roster-strategist/pregame-bounded-arrival-control-v1.mjs');
  const request=JSON.parse(await fs.readFile(path.join(root,'docs/handoffs/2026-10-24-roster-plan-optimization/evidence/latest-request.json'),'utf8'));
  const source=request.promptNodes.find(n=>n.kind==='registered_native_measurement_supplements').sources.find(s=>s.sourceEvidenceNumber===2358);
  const original=JSON.parse(await fs.readFile(path.join(root,'build/slice272-product-generation-v645-8aBuEV/workspace/decision-workflows/decision-7f410254-23ff-42dd-8470-e63d4e2c3dac/artifacts',source.sourceArtifactRef+'.json'),'utf8'));
  const historical=copy(original.receipt),before=copy(historical);let calls=[];
  const query={queryId:'injected-c04',base:{kind:'branch',branchStateHash:historical.baseStateHash},seatKey:'player1',
    unitId:'marine-1',domainId:'INJECTED-MISSING-MOVE',markerId:historical.board.missionMarkers[0].id,
    formationIntent:{maximumOptions:2},throughRound:1};
  const absent=await evaluate({query,context:historical,querySpatial:async()=>assert.fail('No current domain must not run any solver or initialize a new state')});
  assert.equal(absent.outcome,'current_action_unavailable');assert.equal(absent.provesNoRoute,false);
  assert.equal(absent.futureArrivalProven,false);assert.deepEqual(historical,before);
  report.checks.push('actual_post_deploy_menu_no_move_returns_without_initialization_or_retry');

  const context=copy(historical);context.actionSpace.parameterDomains.push({domainId:'INJECTED-MOVE',pieceId:'marine-1',actionType:'move'});
  query.domainId='INJECTED-MOVE';
  const authority={stateHash:context.baseStateHash,seatKey:'player1'};
  const receipt=(kind,result)=>({queryKind:kind,resultStatus:'ok',baseStateHash:context.baseStateHash,
    sourceStateHash:context.sourceStateHash,seatKey:'player1',queryReceipt:{queryKind:kind,ok:true,status:'exact',authority:copy(authority),result}});
  const options=[{formationOptionId:'INJECTED-1',domainId:query.domainId,canonicalParameters:{tag:'one'},actionHash:'INJECTED-ACTION-one',completeFormationPlacementChecked:true,rulesAuthority:true},
    {formationOptionId:'INJECTED-2',domainId:query.domainId,canonicalParameters:{tag:'two'},actionHash:'INJECTED-ACTION-two',completeFormationPlacementChecked:true,rulesAuthority:true}];
  const mock=async q=>{
    calls.push(copy(q));
    assert.deepEqual(q.base,query.base);assert.equal(q.seatKey,query.seatKey);
    if(q.queryKind==='space.solve_formation')return receipt(q.queryKind,{formationOptions:copy(options)});
    assert.equal(q.queryKind,'mission_marker_control');assert.deepEqual(q.arguments.markerIds,[query.markerId]);
    assert.deepEqual(q.arguments.unitIds,['marine-1']);assert.equal(q.arguments.domainId,query.domainId);
    const reached=q.arguments.parameters.tag==='two';
    return receipt(q.queryKind,{schemaVersion:'starcraft_tmg_mission_marker_control_inspection_v1',candidateProjection:{domainId:query.domainId,actionHash:'INJECTED-ACTION-'+q.arguments.parameters.tag,scope:'native_spatial_successor_not_applied'},
      contestRangeMilliInches:3000,markerRadiusMilliInches:590.551,lineOfSightPolicy:'INJECTED',allCompetingUnitsIncluded:true,
      markerResults:[{markerId:query.markerId,nextControlSideKey:reached?'player1':'player2',
        contestingUnitsBySide:{player1:reached?[{unitId:'marine-1',currentSupply:1,eligibleModelIds:['INJECTED-MODEL']}]:[],player2:[]},ineligibleUnits:reached?[]:[{unitId:'marine-1',reason:'INJECTED-NOT-IN-RANGE'}]}]});
  };
  const result=await evaluate({query,context,querySpatial:mock});
  assert.equal(result.outcome,'witness_found');assert.equal(calls.length,3);
  assert.equal(result.candidates[0].unitQualifies,false);assert.equal(result.candidates[1].unitQualifies,true);
  assert.equal(result.candidates[1].sideControls,true);assert.equal(result.candidates[1].conditionalArrivalRound,1);
  assert.deepEqual(result.candidates[1].canonicalParameters,options[1].canonicalParameters);
  assert.equal(result.provesEarliestArrival,false);assert.equal(result.applied,false);assert.equal(result.awardedVictoryPoints,false);
  report.checks.push('one_current_domain_two_native_candidates_same_parent_control_no_strategic_choice');

  calls=[];const future=await evaluate({query:{...query,throughRound:2},context,querySpatial:mock});
  assert.equal(future.outcome,'unsupported_horizon');assert.equal(calls.length,0);
  const empty=await evaluate({query,context,querySpatial:async q=>receipt(q.queryKind,{formationOptions:[]})});
  assert.equal(empty.outcome,'search_incomplete');assert.equal(empty.provesNoRoute,false);
  report.checks.push('future_horizon_and_empty_sample_are_not_negative_or_earliest_proofs');

  const bad=await evaluate({query,context,querySpatial:async q=>{
    if(q.queryKind==='space.solve_formation')return receipt(q.queryKind,{formationOptions:[options[0]]});
    const value=await mock(q);value.queryReceipt.authority.stateHash='0'.repeat(64);return value;
  }});
  assert.equal(bad.outcome,'incomplete_native_result');assert.equal(bad.candidates[0].unitQualifies,null);
  assert.equal(bad.provesNoRoute,false);
  const failed=await evaluate({query,context,querySpatial:async q=>({queryKind:q.queryKind,resultStatus:'unknown',unknownReason:'INJECTED-SOLVER-UNAVAILABLE'})});
  assert.equal(failed.outcome,'incomplete_native_result');assert.equal(failed.nativeEvidence[0].unknownReason,'INJECTED-SOLVER-UNAVAILABLE');
  report.checks.push('mismatched_native_state_or_unknown_keeps_raw_evidence_without_fabricated_result');
  report.pass=true;
}catch(error){report.error={name:error.name,message:error.message};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,...report}));
