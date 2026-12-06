// Concrete C04 regressions: straight-only Move/Run, lifecycle depth, and
// eager sibling transitions consuming the budget before inspecting a witness.
// Synthetic inputs are labelled; these are NOT full Native product proofs.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {searchStarcraftTmgLegalFormationOptionsV1 as search} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
import {createOfficialPhysicalFootprintV1 as footprint,evaluateOfficialSweptPhysicalFootprintCollisionV1 as sweep}
  from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {evaluateSingleUnitTemporal} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
const out=await fs.mkdtemp(path.join(import.meta.dirname,'../build/slice272-c04-route-search-'));
const checks=[];
async function check(name,fn){try{checks.push({name,passed:true,evidence:await fn()});}
  catch(e){checks.push({name,passed:false,error:e.message});}}
await check('ordinary_move_run_detour_same_geometry_kernel',async()=>{
  const start={xMilliInches:2000,yMilliInches:5000},target={xMilliInches:8000,yMilliInches:5000};
  const profile={modelId:'u1',baseShape:'round',baseWidthMilliInches:400,baseDepthMilliInches:400,startPoint:start};
  const state={board:{widthInches:12,heightInches:10,terrain:[{id:'wall',terrainKind:'ordinary',
    standableHorizontalSurface:false,footprint:{shape:'axis_aligned_rectangle',minXMilliInches:4800,
      maxXMilliInches:5200,minYMilliInches:4000,maxYMilliInches:6000}}],missionMarkers:[]},pieces:[]};
  const wall=footprint({objectId:'wall',kind:'terrain',shape:'rectangle',center:{xMilliInches:5000,yMilliInches:5000},
    widthMilliInches:400,depthMilliInches:2000,rotationDegrees:0});
  const at=p=>footprint({objectId:'u1',kind:'model_base',shape:'round',center:p,widthMilliInches:400,depthMilliInches:400,rotationDegrees:0});
  const evidence=[];
  for(const actionType of ['move','run']){
    const domain={domainId:'injected-'+actionType,actionType,pieceId:'u',sideKey:'player1',constraints:{
      modelProfiles:[profile],maxDistanceMilliInches:9000,battlefieldWidthMilliInches:12000,battlefieldHeightMilliInches:10000}};
    let calls=0;
    const result=search({state,domain,request:{preferredAnchor:target,maximumOptions:1,maximumCandidateAttempts:32},
      instantiate:(_state,_domain,parameters)=>{calls++;let previous=start,length=0;
        for(const point of parameters.path){if(sweep({movingStart:at(previous),movingEnd:at(point),blocker:wall}).collides)
          throw Error('SELECTED_SPATIAL_TERRAIN_PATH_BLOCKED:wall');
          length+=Math.hypot(point.xMilliInches-previous.xMilliInches,point.yMilliInches-previous.yMilliInches);previous=point;}
        assert(length<=9001);return {canonicalParameters:parameters,action:{actionType,pieceId:'u',parameters}};}});
    assert.equal(result.optionCount,1,'same-kernel candidate must be found');
    assert.deepEqual(result.formationOptions[0].anchor,target,'must reach requested endpoint, not first nearby straight fallback');
    assert(result.formationOptions[0].canonicalParameters.path.length>1,'requires detour, not a straight path');
    evidence.push({actionType,calls,path:result.formationOptions[0].canonicalParameters.path});
  }
  return {evidence,injectedInstantiate:true,officialSweptGeometry:true,realNativeProduct:false};
});
const baseQuery={queryId:'injected',seatKey:'player1',unitId:'u',markerId:'m',start:{kind:'current_snapshot'},
  throughRound:2,maximumStates:64,maximumUnitActionsPerPath:1,phaseFirstActorSideKey:'player1',
  opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',
  formationIntent:{preferredAnchor:{xMilliInches:10000,yMilliInches:10000},maximumOptions:2}};
function portsFor({lifecycleCount=30,siblings=false}={}){
  const applied=[];const index=base=>Number(base?.branchStateHash?.slice(1)??0);
  const spatial={domainId:'move-u',actionType:'move',pieceId:'u',sideKey:'player1'};
  const exact=(i,kind,result)=>({sourceStateHash:'s0',baseStateHash:'s'+i,seatKey:'player1',queryKind:kind,
    queryReceipt:{queryKind:kind,ok:true,status:'exact',authority:{stateHash:'s'+i,seatKey:'player1'},result}});
  return {applied,
    inspect:async(base,side)=>{const i=index(base);return {sourceStateHash:'s0',baseStateHash:'s'+i,
      round:i<lifecycleCount?1:2,phase:'movement',availableUnits:[{unitId:'u',sideKey:'player1',onTable:true}],
      board:{missionMarkers:[{id:'m'}]},actionSpace:side!=='player1'?{}:i<lifecycleCount?{
        finiteActions:[{action:{actionType:'advance_phase',sideKey:'player1'},proposal:{actionKey:'advance'}}]}:
        i===lifecycleCount?{parameterDomains:[spatial],finiteActions:siblings?[
          {action:{actionType:'pass',sideKey:'player1'},proposal:{actionKey:'pass'}}]:[]}:{} };},
    control:async(base)=>{const i=index(base);return exact(i,'mission_marker_control',{allCompetingUnitsIncluded:true,
      markerResults:[{markerId:'m',nextControlSideKey:i===lifecycleCount+1?'player1':null,
        contestingUnitsBySide:{player1:i===lifecycleCount+1?[{unitId:'u'}]:[],player2:[]}}]});},
    formations:async(base)=>exact(index(base),'space.solve_formation',{formationOptions:[{
      domainId:spatial.domainId,actionHash:'injected-move',rulesAuthority:true,completeFormationPlacementChecked:true,canonicalParameters:{}}]}),
    apply:async(base,selection)=>{applied.push(selection.actionType);const i=selection.actionType==='pass'?999:index(base)+1;
      return {base:{kind:'branch',branchStateHash:'s'+i},stateHash:'s'+i,round:i<lifecycleCount?1:2,phase:'movement',
        nativeAction:{actionType:selection.actionType},nativeEvents:[]};},
  };
}
await check('lifecycle_does_not_consume_explicit_unit_action_budget',async()=>{
  const ports=portsFor();const result=await evaluateSingleUnitTemporal({query:baseQuery,ports});
  assert.equal(result.outcome,'witness_found');assert.equal(result.witness.steps.length,31);
  assert.equal(result.witness.unitActionCount,1);assert.equal(result.provesEarliestArrival,false);
  const {maximumUnitActionsPerPath,...legacy}=baseQuery;
  const capped=await evaluateSingleUnitTemporal({query:{...legacy,maximumActionsPerPath:24},ports:portsFor()});
  assert.equal(capped.resultStatus,'unknown','explicit old absolute cap must not silently change');
  return {nativeSteps:31,unitActions:1,legacyAbsoluteCapPreserved:true,injectedResultsOnly:true};
});
await check('inspect_priority_successor_before_spending_sibling_transitions',async()=>{
  const {maximumUnitActionsPerPath,...legacy}=baseQuery;const ports=portsFor({lifecycleCount:0,siblings:true});
  const result=await evaluateSingleUnitTemporal({query:{...legacy,maximumActionsPerPath:3,maximumStates:2},ports});
  assert.equal(result.outcome,'witness_found');assert.deepEqual(ports.applied,['move']);
  return {applied:ports.applied,injectedResultsOnly:true};
});
const result={status:checks.every(c=>c.passed)?'passed':'failed',checks,providerCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({out,...result}));
if(result.status!=='passed')process.exitCode=1;
