// Reproduces event1950: the supplied [2,2,2,2] was reused forever after
// a Native tie. Port injections test search control, NOT game-rule evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {evaluateSingleUnitTemporal} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-chance-branches-c12-'));
const query={queryId:'event1950-tie-injection',seatKey:'player1',unitId:'unit',markerId:'marker',
  start:{kind:'reserve_entry',entrySegmentId:'entry'},throughRound:2,maximumStates:20,
  maximumUnitActionsPerPath:4,phaseFirstActorSideKey:'player1',
  opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',
  initiativeOutcome:{chanceReveals:[2,2,2,2]},
  formationIntent:{preferredAnchor:{xMilliInches:12000,yMilliInches:24000},maximumOptions:1}};
const chance={kind:'fixed_roll_sequence',faces:6,count:4,layout:{initiativePlayer1:2,initiativePlayer2:2}};
function ports({winnerAllowed='both',unknownChance=false}={}){
  let serial=0;const states=new Map([['start',{tie:true,round:1}]]),applied=[];
  const key=base=>base?.branchStateHash??'start';
  return {applied,
    inspect:async(base,seat)=>{const s=states.get(key(base));return {baseStateHash:key(base),sourceStateHash:'source',
      round:s.round,phase:s.tie?'cleanup':'movement',
      availableUnits:[{unitId:'unit',sideKey:'player1',onTable:!s.tie}],board:{missionMarkers:[{id:'marker'}]},
      actionSpace:{parameterDomains:[],finiteActions:s.tie&&seat==='player1'?[{
        action:{actionType:'resolve_current_product_next_round_initiative',sideKey:'player1',
          chance:unknownChance?{...chance,faces:8}:chance},proposal:{actionKey:'initiative'}}]:[]}};},
    apply:async(base,selected)=>{const rolls=selected.action.outcome?.chanceReveals;
      assert.ok(Array.isArray(rolls),'chance input must be engine-assembled');applied.push(rolls);
      const p1=rolls[0]+rolls[1],p2=rolls[2]+rolls[3],tie=p1===p2;
      const winner=tie?null:p1>p2?'player1':'player2',id='state-'+(++serial);
      states.set(id,{tie,winner,round:tie?1:2});
      return {base:{kind:'branch',branchStateHash:id},stateHash:id,round:tie?1:2,phase:tie?'cleanup':'movement',
        nativeAction:{actionType:selected.actionType},nativeEvents:[{type:tie?'current_product_initiative_roll_tied':'current_product_initiative_roll_resolved',nextFirstPlayer:winner}]};},
    control:async(base)=>{const s=states.get(key(base)),qualifies=winnerAllowed==='both'||s.winner===winnerAllowed;
      return {baseStateHash:key(base),sourceStateHash:'source',seatKey:'player1',queryKind:'mission_marker_control',
        queryReceipt:{ok:true,status:'exact',queryKind:'mission_marker_control',authority:{stateHash:key(base),seatKey:'player1'},
          result:{allCompetingUnitsIncluded:true,markerResults:[{markerId:'marker',nextControlSideKey:qualifies?'player1':null,
            contestingUnitsBySide:{player1:qualifies?[{unitId:'unit'}]:[],player2:[]}}]}}};},
    formations:()=>{throw Error('UNEXPECTED_FORMATION');},
  };
}
const report={status:'running',checks:[],providerCalls:0,productionWrites:0,portInjections:true};
try{
  const p=ports(),r=await evaluateSingleUnitTemporal({query,ports:p});
  assert.equal(r.outcome,'witness_found','Fixed tie must not consume the search bound forever');
  assert.equal(p.applied.length,3,'Explicit prefix once, then two terminal Native branches');
  assert.deepEqual(p.applied[0],[2,2,2,2]);
  assert.deepEqual(r.witnesses.map(w=>w.chanceConditions.at(-1).winnerSideKey).sort(),['player1','player2']);
  assert.equal(r.randomness.randomDraws,0);assert.equal(r.randomness.overallArrivalProbability,null);
  assert.equal(r.randomness.chancePoints[0].branches.every(b=>b.status==='witness_found'),true);
  report.checks.push('Saved fixed tie consumed once; both initiative cases have separate witnesses, zero random draws');
  const {initiativeOutcome,...automatic}=query;
  const one=await evaluateSingleUnitTemporal({query:automatic,ports:ports({winnerAllowed:'player1'})});
  assert.equal(one.witnesses.length,1);
  assert.deepEqual(one.randomness.chancePoints[0].branches.map(b=>b.status).sort(),['bounded_no_witness','witness_found']);
  assert.equal(one.search.negativeReachabilityProven,false);
  report.checks.push('One initiative case is not promoted to universal success; no witness is not impossibility');
  const bounded=await evaluateSingleUnitTemporal({query:{...automatic,maximumStates:2},ports:ports()});
  assert.ok(bounded.randomness.chancePoints[0].branches.some(b=>b.status==='not_fully_explored'));
  report.checks.push('Unexplored sibling is visible when bounded search stops');
  const unsupported=ports({unknownChance:true});
  const unknown=await evaluateSingleUnitTemporal({query:automatic,ports:unsupported});
  assert.equal(unsupported.applied.length,0);assert.equal(unknown.resultStatus,'unknown');
  assert.equal(unknown.failures[0].reason,'unsupported_native_chance_contract');
  report.checks.push('Unknown dice contract is not approximated or silently sampled');
  const {initiativeRollOffOutcomeV1,describeInitiativeRollOffChanceV1,initiativeRollOffDistributionV1}
    =await import('../packages/rule-atoms/initiative-roll-off-kernel-v1.mjs');
  const d=initiativeRollOffDistributionV1(describeInitiativeRollOffChanceV1());
  const counts={tie:0,player1:0,player2:0};
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++)for(let e=1;e<=6;e++){
    const result=initiativeRollOffOutcomeV1([a,b,c,e]);counts[result.winnerSideKey??'tie']++;
  }
  assert.deepEqual(counts,{tie:146,player1:575,player2:575});
  assert.equal(d.elementaryOutcomeCount,1296);assert.equal(d.tiedOutcomeCount,146);
  for(const b of d.branches){assert.equal(b.singleAttemptOutcomeCount,575);
    assert.equal(b.eventualProbability,0.5);
    assert.equal(initiativeRollOffOutcomeV1(b.representativeRolls).winnerSideKey,b.winnerSideKey);}
  report.checks.push('All 1296 rule outcomes counted; repeated ties analytically yield 1/2 per winner');
  report.status='passed';report.receipt=r;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report,receipt:report.receipt?{outcome:report.receipt.outcome,randomness:report.receipt.randomness}:null}));
