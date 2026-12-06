// Concrete defect in 1.6.0: two successful initiative cases still expand
// unrelated alternative prefixes. Inject search ports, never game evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {evaluateSingleUnitTemporal} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-witness-stop-c12-'));
const query={queryId:'complete-case-stop',seatKey:'player1',unitId:'u',markerId:'m',
  start:{kind:'reserve_entry',entrySegmentId:'e'},throughRound:3,maximumStates:40,maximumUnitActionsPerPath:4,
  phaseFirstActorSideKey:'player1',opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',
  formationIntent:{preferredAnchor:{xMilliInches:10000,yMilliInches:10000},maximumOptions:1}};
const chance={kind:'fixed_roll_sequence',faces:6,count:4,layout:{initiativePlayer1:2,initiativePlayer2:2}};
function graphPorts(graph){
  const calls=[],key=b=>b?.branchStateHash??'root';
  return {calls,inspect:async(base,seat)=>{const id=key(base),s=graph[id];return {baseStateHash:id,sourceStateHash:'injected',
    round:s.round,phase:s.goal?'movement':'cleanup',availableUnits:[{unitId:'u',sideKey:'player1',onTable:s.goal===true}],
    board:{missionMarkers:[{id:'m'}]},actionSpace:{parameterDomains:[],finiteActions:seat==='player1'?[
      ...(s.winners?[{action:{actionType:'resolve_current_product_next_round_initiative',sideKey:seat,chance},proposal:{actionKey:'roll'}}]:[]),
      ...(s.alternative?[{action:{actionType:'pass',sideKey:seat},proposal:{actionKey:'alternative'}}]:[])]:[]}};},
    apply:async(base,selected)=>{const id=key(base),s=graph[id];calls.push({from:id,action:selected.action.actionKey});
      const roll=selected.action.outcome?.chanceReveals;
      const winner=roll?(roll[0]+roll[1]>roll[2]+roll[3]?'player1':'player2'):null;
      const next=winner?s.winners[winner]:s.alternative;
      return {base:{kind:'branch',branchStateHash:next},stateHash:next,round:graph[next].round,
        phase:graph[next].goal?'movement':'cleanup',nativeAction:{actionType:selected.actionType},
        nativeEvents:winner?[{type:'current_product_initiative_roll_resolved',nextFirstPlayer:winner}]:[]};},
    control:async(base)=>({baseStateHash:key(base),sourceStateHash:'injected',seatKey:'player1',queryKind:'mission_marker_control',
      queryReceipt:{ok:true,status:'exact',queryKind:'mission_marker_control',authority:{stateHash:key(base),seatKey:'player1'},
        result:{allCompetingUnitsIncluded:true,markerResults:[{markerId:'m',nextControlSideKey:'player1',contestingUnitsBySide:{player1:[{unitId:'u'}],player2:[]}}]}}}),
    formations:()=>{throw Error('UNEXPECTED_FORMATION');}};
}
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedPorts:true};
try{
  const simple=graphPorts({root:{round:1,winners:{player1:'a',player2:'b'},alternative:'unused'},
    a:{round:2,goal:true},b:{round:2,goal:true},unused:{round:1}});
  const r=await evaluateSingleUnitTemporal({query,ports:simple});
  assert.equal(simple.calls.length,2,'Do not explore another prefix after both outcomes of one common prefix have witnesses');
  assert.equal(r.witnesses.length,2);assert.equal(r.randomness.conditionalWitnessPolicyComplete,true);
  assert.equal(r.search.exhaustive,false);assert.equal(r.randomness.overallArrivalProbability,null);
  report.checks.push('Two complete sibling cases stop the existential search without expanding an unused prefix');
  const incomplete=graphPorts({root:{round:1,winners:{player1:'a',player2:'missing'},alternative:'fallback'},
    a:{round:2,goal:true},missing:{round:2},fallback:{round:1,winners:{player1:'c',player2:'d'}},
    c:{round:2,goal:true},d:{round:2,goal:true}});
  const r2=await evaluateSingleUnitTemporal({query,ports:incomplete});
  assert.equal(incomplete.calls.length,5,'A single favourable witness must not skip fallback exploration');
  assert.equal(r2.randomness.conditionalWitnessPolicyComplete,true);
  report.checks.push('Incomplete first prefix does not borrow a different prefix\'s one-sided success');
  const nested=graphPorts({root:{round:1,winners:{player1:'second',player2:'b'},alternative:'unused'},
    second:{round:2,winners:{player1:'c',player2:'d'}},b:{round:2,goal:true},
    c:{round:3,goal:true},d:{round:3,goal:true},unused:{round:1}});
  const r3=await evaluateSingleUnitTemporal({query,ports:nested});
  assert.equal(nested.calls.length,4);assert.equal(r3.witnesses.length,3);
  assert.equal(r3.randomness.conditionalWitnessPolicyComplete,true);
  report.checks.push('Completion propagates only after ALL nested chance cases have Native-port witnesses');
  const missing=graphPorts({root:{round:1,winners:{player1:'second',player2:'b'}},
    second:{round:2,winners:{player1:'c',player2:'d'}},b:{round:2,goal:true},c:{round:3,goal:true},d:{round:3}});
  const r4=await evaluateSingleUnitTemporal({query,ports:missing});
  assert.equal(r4.randomness.conditionalWitnessPolicyComplete,false);
  assert.equal(r4.search.negativeReachabilityProven,false);assert.equal(r4.witnesses.length,2);
  report.checks.push('A missing deeper outcome stays unknown; partial witnesses do not certify a policy');
  report.status='passed';report.counts=[simple.calls.length,incomplete.calls.length,nested.calls.length,missing.calls.length];
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
