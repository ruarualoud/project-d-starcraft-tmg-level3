// Concrete repeated-state defect observed in E7Jbhw Native memory trace:
// c059a8da... occurs at steps32/59 with unchanged state. Inject only the search
// ports to isolate whether a longer path to the SAME state is explored again.
// These are scheduler fixtures, not fabricated Rules or game evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {evaluateSingleUnitTemporal} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-dominance-c12-'));
const query={queryId:'injected-control-flow',seatKey:'player1',unitId:'unit',markerId:'marker',
  start:{kind:'reserve_entry',entrySegmentId:'entry'},throughRound:1,maximumStates:20,
  maximumActionsPerPath:6,phaseFirstActorSideKey:'player1',opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',
  formationIntent:{preferredAnchor:{xMilliInches:12000,yMilliInches:24000},maximumOptions:1}};
function ports(graph,goal=null){
  const sourceStateHash='injected-source',key=base=>base?.branchStateHash??'A';
  return {
    inspect:async(base,seat)=>({baseStateHash:key(base),sourceStateHash,round:1,phase:'movement',
      availableUnits:[{unitId:'unit',sideKey:'player1',onTable:key(base)===goal}],board:{missionMarkers:[{id:'marker'}]},
      actionSpace:{parameterDomains:[],finiteActions:seat==='player1'?(graph[key(base)]??[]).map(to=>({
        action:{actionType:'pass',sideKey:'player1'},proposal:{actionKey:to}})):[]}}),
    apply:async(base,selected)=>({base:{kind:'branch',branchStateHash:selected.action.actionKey},stateHash:selected.action.actionKey,
      nativeAction:{actionType:'pass',sideKey:'player1'},nativeEvents:[],round:1,phase:'movement'}),
    control:async(base)=>({baseStateHash:key(base),sourceStateHash,seatKey:'player1',queryKind:'mission_marker_control',
      queryReceipt:{ok:true,status:'exact',queryKind:'mission_marker_control',authority:{stateHash:key(base),seatKey:'player1'},
        result:{allCompetingUnitsIncluded:true,markerResults:[{markerId:'marker',nextControlSideKey:'player1',
          contestingUnitsBySide:{player1:[{unitId:'unit'}],player2:[]}}]}}}),
    formations:()=>{throw Error('UNEXPECTED_FORMATION');},
  };
}
const report={status:'running',checks:[],injectedPorts:true,providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const loop=await evaluateSingleUnitTemporal({query,ports:ports({A:['B'],B:['A']})});
  assert.equal(loop.search.exploredStates,2,'Repeated same state with worse remaining budgets must not consume all search states');
  assert.equal(loop.search.actionAttempts,2);assert.equal(loop.search.dominatedStateVisits,1);
  assert.equal(loop.search.negativeReachabilityProven,false);
  report.checks.push('Longer duplicate state is pruned without claiming impossibility');
  const shorter=await evaluateSingleUnitTemporal({query:{...query,maximumActionsPerPath:4},
    ports:ports({A:['B','D'],B:['C'],C:['D'],D:['E'],E:['F']},'F')});
  assert.equal(shorter.outcome,'witness_found');assert.equal(shorter.witness.steps.length,3);
  assert.deepEqual(shorter.witness.steps.map(s=>s.stateHash),['D','E','F']);
  report.checks.push('A later shorter path is retained; first visit is not a blanket prune');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code??error.message,detail:error.detail??null};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
