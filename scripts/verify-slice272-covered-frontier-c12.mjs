// Concrete P3 defect: a proven chance case still spends Native transitions on
// queued alternatives before checking coverage. Injected search ports only;
// never a game receipt, production checkpoint or strategy-effectiveness test.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {evaluateSingleUnitTemporal} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const out=await fs.mkdtemp(path.join(root,'build/slice272-covered-frontier-c12-'));
const chance={kind:'fixed_roll_sequence',faces:6,count:4,layout:{initiativePlayer1:2,initiativePlayer2:2}};
const query={queryId:'covered-frontier',seatKey:'player1',unitId:'u',markerId:'m',
  start:{kind:'reserve_entry',entrySegmentId:'e'},throughRound:2,maximumStates:6,
  maximumUnitActionsPerPath:3,phaseFirstActorSideKey:'player1',
  opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',
  formationIntent:{preferredAnchor:{xMilliInches:1000,yMilliInches:1000},maximumOptions:8}};
function portsFor({secondNeedsMove=false,secondHasWitness=true}={}){
  const calls=[],key=base=>base?.branchStateHash??'root';
  const goal=id=>id==='first-goal'||id==='second-goal'||id==='second'&&!secondNeedsMove&&secondHasWitness;
  const wrap=(id,kind,result)=>({baseStateHash:id,sourceStateHash:'injected-fixture',seatKey:'player1',queryKind:kind,
    queryReceipt:{ok:true,status:'exact',queryKind:kind,authority:{stateHash:id,seatKey:'player1'},result}});
  return {calls,
    inspect:async(base,seatKey)=>{const id=key(base),movable=id==='first'||id==='second'&&secondNeedsMove;
      return {baseStateHash:id,sourceStateHash:'injected-fixture',round:id==='root'?1:2,phase:id==='root'?'cleanup':'movement',
        availableUnits:[{unitId:'u',sideKey:'player1',onTable:id!=='root'}],board:{missionMarkers:[{id:'m'}]},
        actionSpace:{finiteActions:id==='root'&&seatKey==='player1'?[{action:{actionType:'resolve_current_product_next_round_initiative',sideKey:seatKey,chance},proposal:{actionKey:'roll'}}]:[],
          parameterDomains:movable&&seatKey==='player1'?[{domainId:'move-'+id,actionType:'move',pieceId:'u',sideKey:seatKey}]:[]}};},
    control:async base=>{const id=key(base);return wrap(id,'mission_marker_control',{allCompetingUnitsIncluded:true,
      markerResults:[{markerId:'m',nextControlSideKey:goal(id)?'player1':null,contestingUnitsBySide:{player1:goal(id)?[{unitId:'u'}]:[],player2:[]}}]});},
    formations:async(base,seat,domain)=>{const id=key(base);return wrap(id,'space.solve_formation',{
      formationOptions:Array.from({length:id==='first'?8:1},(_,index)=>({domainId:domain.domainId,
        rulesAuthority:true,completeFormationPlacementChecked:true,canonicalParameters:{index},actionHash:id+'-'+index}))});},
    apply:async(base,selected)=>{const id=key(base),roll=selected.action.outcome?.chanceReveals;
      const winner=roll?(roll[0]+roll[1]>roll[2]+roll[3]?'player1':'player2'):null;
      const next=winner?(winner==='player1'?'first':'second')
        :selected.action.parameters.index===0&&!(id==='second'&&!secondHasWitness)?id+'-goal':id+'-unused-'+selected.action.parameters.index;
      calls.push({from:id,to:next,actionType:selected.actionType});
      return {base:{kind:'branch',branchStateHash:next},stateHash:next,round:2,phase:'movement',
        nativeAction:{actionType:selected.actionType},nativeEvents:winner?[{type:'current_product_initiative_roll_resolved',nextFirstPlayer:winner}]:[]};}};
}
const report={status:'running',cases:[],errors:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedPorts:true};
for(const item of [
  {name:'finite-budget-preserves-unproved-sibling',budget:6,expected:3,complete:true},
  {name:'redundant-transitions-eliminated',budget:40,expected:3,complete:true},
  {name:'unproved-sibling-still-executes-own-move',budget:6,secondNeedsMove:true,expected:4,complete:true},
  {name:'missing-sibling-stays-unproved',budget:6,secondNeedsMove:true,secondHasWitness:false,expected:4,complete:false},
]){
  try{
    const ports=portsFor(item),r=await evaluateSingleUnitTemporal({query:{...query,maximumStates:item.budget},ports});
    report.cases.push({name:item.name,applyCalls:ports.calls,search:r.search,complete:r.randomness.conditionalWitnessPolicyComplete,
      witnessCount:r.witnesses.length,randomDraws:r.randomness.randomDraws});
    assert.equal(r.randomness.conditionalWitnessPolicyComplete,item.complete,'Do not spend the budget on an already-proved chance case');
    assert.equal(ports.calls.length,item.expected,'Skip covered queued alternatives BEFORE Native apply');
    assert.equal(ports.calls.some(c=>c.to.includes('-unused-')&&c.from==='first'),false);
    assert.equal(r.search.negativeReachabilityProven,false);
    assert.equal(r.randomness.randomDraws,0);
    assert.equal(r.randomness.overallArrivalProbability,null);
  }catch(error){report.errors.push({case:item.name,message:error.message});}
}
report.status=report.errors.length?'failed':'passed';
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));if(report.errors.length)process.exitCode=1;
