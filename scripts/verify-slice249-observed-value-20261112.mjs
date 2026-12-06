import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {seal} from '../packages/skill-production/common.mjs';
import {createMemento2LearningRuntimeV1} from '../packages/strategy-skills/memento2-learning-runtime-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {compileMemento2ObservedValueV1,createMemento2ObservedValueStudyV1} from '../packages/strategy-skills/memento2-observed-value-v1.mjs';

const out=path.resolve(process.argv[2]), red=process.argv.includes('--red');
await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,newNativeActions:0,originalWrites:0};
let store;
try {
  if(red){
    const records=new Map(), memoryStore={load:async id=>records.get(id),commit:async(id,rev,r)=>{records.set(id,r);return {ok:true}}};
    const before={seat:'player1',environmentHash:'injected-only',featureContract:'native-metrics',stateHash:'before',features:[0]};
    const runtime=createMemento2LearningRuntimeV1({store:memoryStore,sourcePort:{
      readObservation:async()=>before,
      readOutcome:async()=>({status:'completed',replayMatchesCurrent:true,sourceUnchanged:true,audited:true,
        seat:'player1',environmentHash:'injected-only',beforeStateHash:'before',
        afterObservation:{...before,stateHash:'after',features:[1]},beforeScore:0,afterScore:1,
        beforeOpponentScore:0,afterOpponentScore:2,nativeReceiptRef:'explicit-injected-bug',terminal:false})}});
    await runtime.start({id:'red',scope:{ownerSeat:'player1'},environmentHash:before.environmentHash,
      featureContract:before.featureContract,cases:[],reward:{kind:'score_delta',scale:10}});
    await runtime.retrieve({id:'red',queryId:'q',observationRef:{fixture:true}});
    await runtime.delivered({id:'red',queryId:'q',consumerRef:'injected-consumer',stateHash:'before'});
    const op=await runtime.feedback({id:'red',queryId:'q',executionRef:'injected-only'});
    report.actual=op.feedback.update.reward;report.expected=-0.1;
    assert.equal(report.actual,report.expected,'own +1 / opponent +2 must not be positive relative reward');
  }else{
    const input=JSON.parse(await fs.readFile(out+'/input.json','utf8'));
    const sources=new Map();
    for(const s of input.sources){const db=new DatabaseSync(s.database,{readOnly:true});try{
      const row=db.prepare('SELECT record_json FROM sc_postgame_review_v2 WHERE review_id=?').get(s.reviewId);
      assert(row);const game=JSON.parse(row.record_json).definition.learningContext.wholeGames.find(g=>g.id===s.gameId);
      assert(game);sources.set(s.gameId,game);
    }finally{db.close()}}
    // Explicitly injected minimal Native-score envelope, never a real game.
    const scoring=(round,a,b,at,bt)=>({type:'mission_victory_points_scored',round,
      resultingScores:{player1:at,player2:bt},breakdowns:Object.fromEntries([
        ['player1',a],['player2',b]].map(([s,n])=>[s,{roundVp:n,objectiveVp:n,destroyedEnemySupplyVp:0}]))});
    const row=(n,round,events)=>({handle:'injected/action-'+n,source:{journalHash:'injected-'+n},
      observedFacts:{context:{round,phase:'movement'},decision:{actionType:'run',actorSeat:'player1'},events},
      geometry:{},interpretation:null});
    const fixture=()=>seal({schemaVersion:'postgame_whole_game_evidence_v1',id:'injected',purpose:'development_discovery',
      heldoutEvidence:false,source:{ref:'injected',ancestryGroup:'explicit-test-only'},terminal:{terminal:true},
      knownEngineeringIssues:[],timeline:[row(1,1,[]),row(2,1,[scoring(1,1,2,1,2)]),
        row(3,2,[{type:'supply_loss_recorded',supplyDelta:2,ownerSideKey:'player2'}]),
        row(4,2,[scoring(2,3,0,4,2)]),row(5,2,[{type:'mission_end_game_checked',terminal:true,winnerSideKey:'player1',result:'win',round:2}])]});
    const f=fixture(), v=compileMemento2ObservedValueV1({game:f});
    assert.equal(v.cases[0].bySeat.player1.windows.round.normalizedMarginGain,-.1);
    assert.equal(v.cases[0].bySeat.player2.windows.round.normalizedMarginGain,.1);
    assert.equal(v.cases[0].bySeat.player1.windows.nextRound.marginGain,2);
    assert.equal(v.cases[0].bySeat.player1.windows.remainder.marginGain,2);
    assert.equal(v.cases[0].bySeat.player1.terminal.result,1);
    assert.equal(v.cases[0].bySeat.player2.terminal.result,-1);
    assert.equal(v.cases[2].bySeat.player1.windows.round.marginGain,3); // Supply event not counted again.
    report.checks.push('relative_sign_delayed_return_terminal_and_no_double_supply_credit');
    const cut=compileMemento2ObservedValueV1({game:f,throughRound:1});
    assert.equal(cut.cases[0].bySeat.player1.windows.nextRound.status,'not_observed');
    assert.equal(cut.cases[0].bySeat.player1.terminal.result,null);
    const contaminated=structuredClone(f);delete contaminated.hash;
    contaminated.knownEngineeringIssues=[{id:'injected-round2-bug',scope:{round:2},requiresCorrectedCounterfactual:true}];
    const cv=compileMemento2ObservedValueV1({game:seal(contaminated)});
    assert(cv.cases[0].bySeat.player1.windows.round.eligibleAsObservedEvidence);
    assert(!cv.cases[0].bySeat.player1.windows.nextRound.eligibleAsObservedEvidence);
    assert(!cv.cases[0].bySeat.player1.terminal.eligibleAsObservedEvidence);
    const bad=structuredClone(f);delete bad.hash;bad.timeline[3].observedFacts.events[0].breakdowns.player2.roundVp=null;
    assert.throws(()=>compileMemento2ObservedValueV1({game:seal(bad)}),/NATIVE_SCORE_MISSING/);
    const dup=structuredClone(f);delete dup.hash;dup.timeline.push(dup.timeline[1]);
    assert.throws(()=>compileMemento2ObservedValueV1({game:seal(dup)}),/DUPLICATE_RECEIPT/);
    report.checks.push('censored_future_contamination_missing_fact_and_duplicate_rejection');
    store=open({filename:out+'/value.sqlite'});
    let readCount=0;
    const sourcePort={readWholeGame:async ref=>{readCount++;return sources.get(ref)}};
    let runtime=createMemento2ObservedValueStudyV1({store,sourcePort,hooks:{afterSaved:async()=>{throw Error('INJECTED_AFTER_SAVE')}}});
    const first=[...sources.keys()][0];
    await assert.rejects(runtime.run({id:first,sourceRef:first}),/INJECTED_AFTER_SAVE/);
    store.close();store=open({filename:out+'/value.sqlite'});
    runtime=createMemento2ObservedValueStudyV1({store,sourcePort:{readWholeGame:async()=>{throw Error('DO_NOT_REREAD')}}});
    await runtime.run({id:first,sourceRef:first});assert.equal(readCount,1);
    const handle=sources.get(first).timeline.find(t=>t.observedFacts.context.round===3).handle;
    const page=await runtime.readCase({id:first,handle,seat:'player1',windowKind:'nextRound'});
    assert.equal(page.value.endRound,4);assert.equal(page.currentMatchHistory,false);assert.equal(page.rulesAuthority,false);
    assert.equal(page.value.causalActionCredit,null);
    await assert.rejects(runtime.run({id:first,sourceRef:first,scale:20}),/IDENTITY_CHANGED/);
    report.checks.push('product_run_saved_then_cold_recovery_to_case_consumer_exactly_once');
    runtime=createMemento2ObservedValueStudyV1({store,sourcePort});report.games=[];
    for(const [id,game] of sources){
      const saved=await runtime.run({id,sourceRef:id});const result=saved.result;
      await fs.writeFile(out+'/'+id+'-round-values.json',JSON.stringify(result.roundValues,null,2));
      report.games.push({id,actions:result.cases.length,
        rounds:result.roundValues.map(r=>({round:r.round,scores:r.after,
          p1:r.bySeat.player1.normalizedMarginGain,p2:r.bySeat.player2.normalizedMarginGain,
          p1Old:r.bySeat.player1.oldOwnScoreReward,p2Old:r.bySeat.player2.oldOwnScoreReward,
          objectiveMargin:r.bySeat.player1.objectiveMargin,supplyScoreMargin:r.bySeat.player1.supplyScoreMargin,
          eligible:r.bySeat.player1.eligibleAsObservedEvidence})),
        terminal:result.terminal,
        policyPromoted:false,criticUpdated:false});
      const movement=game.timeline.find(t=>t.observedFacts.context.round===3 && t.observedFacts.decision.actionType==='move');
      if(movement)await fs.writeFile(out+'/'+id+'-movement-example.json',JSON.stringify(
        await runtime.readCase({id,handle:movement.handle,seat:movement.observedFacts.decision.actorSeat,windowKind:'nextRound'}),null,2));
    }
    report.checks.push('both_actual_whole_games_evaluated_without_model_or_native_replay');
    report.status='passed';
  }
}catch(error){report.status=red?'reproduced':'failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
finally{store?.close();await fs.writeFile(out+'/'+(red?'red':'result')+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
