import {terminalOutcome} from './poland-terminal-outcome.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {directory,writeJson} from './poland-budget-root.mjs';
import {equippedReplayStatus,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {reverseRoute} from './poland-reverse-route.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const folder=new URL('equipped-match/',directory);
const sides=['player1','player2'];
const leader=s=>s.player1===s.player2?'draw':s.player1>s.player2?'player1':'player2';

// Invert this scoring operation with fixed supply losses. Each assignment
// is a scoring obligation. Its spatial feasibility must be searched separately.
export function scoreObligations(mission,affinities,control,scoring,before,{retainPatterns=false}={}){
  assert.equal(mission.missionRef.family,'hold_position');
  assert.equal(control.round,scoring.round);
  const rules=mission.scoring.objectiveRules.filter(r=>r.startsRound<=scoring.round);
  assert(rules.every(r=>r.kind==='marker_affinity_control_vp'&&r.timing==='end_of_round_scoring'));
  const supply=Object.fromEntries(sides.map(s=>[s,scoring.breakdowns[s].destroyedEnemySupplyVp]));
  const markers=control.markerResults.filter(m=>m.isActivated).map(m=>{
    const affinity=affinities[m.markerNumber]??null;
    const points=Object.fromEntries(sides.map(s=>{
      const relation=affinity===null?'neutral':affinity===s?'own':'opponent';
      const matches=rules.filter(r=>r.affinityRelativeToActor.includes(relation));
      assert(!rules.length||matches.length===1);
      const value=matches[0]?.vpPerControlledMarker??0;
      assert(Number.isSafeInteger(value)&&value>=0);return [s,value];
    }));
    assert([null,...sides].includes(m.nextControlSideKey));
    return {number:m.markerNumber,controller:m.nextControlSideKey,affinity,points};
  });
  assert.equal(new Set(markers.map(m=>m.number)).size,markers.length);
  const observed=markers.map(m=>m.controller);
  function score(controls){
    const result=Object.fromEntries(sides.map(s=>[s,before[s]+supply[s]]));
    for(const [i,side] of controls.entries())if(side)result[side]+=markers[i].points[side];
    return result;
  }
  assert.deepEqual(score(observed),scoring.resultingScores);
  const goals=Object.fromEntries([...sides,'draw'].map(key=>[key,{minimumChanges:null,patterns:0,examples:[]}]));
  let assignments=0;
  const assignmentsByLead={player1:0,player2:0,draw:0};
  function visit(controls){
    if(controls.length<markers.length){
      for(const side of [null,...sides])visit([...controls,side]);
      return;
    }
    assignments++;
    const scores=score(controls),goal=goals[leader(scores)];
    assignmentsByLead[leader(scores)]++;
    const changes=controls.flatMap((side,i)=>side===observed[i]?[]:[{marker:markers[i].number,from:observed[i],to:side}]);
    if(goal.minimumChanges===null||changes.length<goal.minimumChanges){
      goal.minimumChanges=changes.length;goal.patterns=0;goal.examples=[];
      if(retainPatterns)goal.minimumPatterns=[];
    }
    if(changes.length===goal.minimumChanges){
      goal.patterns++;
      if(retainPatterns)goal.minimumPatterns.push({changes,scores});
      if(goal.examples.length<3)goal.examples.push({changes,scores});
    }
  }
  visit([]);assert.equal(assignments,3**markers.length);
  return {round:scoring.round,before,supply,markers,observed:scoring.resultingScores,
    lead:leader(scoring.resultingScores),assignments,...(retainPatterns?{assignmentsByLead}:{}),goals,geometryVerified:false};
}

export async function follow(loop){
  const initial=JSON.parse(fs.readFileSync(new URL('initial.json',folder))),st=initial.state,missionState=st.officialMissionRuntimeState;
  const mission=st.officialMissionEffectCatalogue.missions.find(m=>m.missionEffectIrHash===missionState.missionEffectIrHash);
  assert.equal(st.mission.recordKey,'faction_cards:mission_hold_position');assert(mission);
  let state=initial.stateHash,journal=initial.journalHeadHash,scores=st.scores,control,scoring,opening;
  const latestFile=new URL('regression.public.json',folder);
  const published=fs.existsSync(latestFile)?JSON.parse(fs.readFileSync(latestFile)):null;
  let publishedRevision=published?.binding===initial.matchBindingHash?published.revision:0;
  let revision=0;const rows=[];
  do{
    const head=equippedReplayStatus();
    if(head){
      assert.equal(head.binding,initial.matchBindingHash);assert.equal(head.initialHash,initial.stateHash);
      while(revision<head.revision){
        const step=verifiedEquippedStep(++revision),r=step.receipt,frame=step.frame;
        assert.equal(r.previousJournalHash,journal);assert.equal(r.preStateHash,state);
        assert.equal(r.postStateHash,frame.hash);assert.equal(r.postStateRevision,revision);assert.equal(r.matchBindingHash,head.binding);
        assert.equal(hash(r.events),r.eventsHash);assert.equal(hash(r.proposal),r.proposalHash);
        if(step.public.type==='deploy'&&!opening)opening={revision:revision-1,state,journal,action:r.proposalHash,
          unit:step.public.actor,point:r.proposal.parameters.path.at(-1)};
        if(opening)rows.push({frame:{hash:frame.hash},receipt:{preStateHash:state,postStateHash:frame.hash,proposalHash:r.proposalHash,
          applyingSeatKey:r.applyingSeatKey,eventsHash:r.eventsHash,chanceReveal:r.chanceReveal},journal:r.journalHash});
        const activity=r.events.find(e=>e.type==='mission_marker_control_determined');
        if(activity)control={event:activity,journal:r.journalHash};
        const score=r.events.find(e=>e.type==='mission_victory_points_scored');
        if(score){
          assert(control);assert.deepEqual(score.resultingScores,frame.scores);
          scoring={...scoreObligations(mission,missionState.markerAffinityByNumber,control.event,score,scores),
            revision,journal:r.journalHash,controlJournal:control.journal,missionIr:mission.missionEffectIrHash};
        }
        state=frame.hash;journal=r.journalHash;scores=frame.scores;
        if(!opening||(!score&&!frame.terminal))continue;
        const winner=terminalOutcome(frame,r.events);
        const goal=frame.terminal?'realized-result-'+winner:'realized-score-'+score.round+'-'+scores.player1+'-'+scores.player2;
        const {windows,route}=reverseRoute(rows,opening.state,goal,opening.revision);
        const witness=route.map((s,i)=>({revision:opening.revision+i+1,journal:rows[i].journal,action:s.action,owner:s.owner,outcome:s.outcome}));
        assert.equal(witness[0].action,opening.action);assert.equal(witness.at(-1).journal,journal);
        const meta={binding:head.binding,opening,round:frame.round,goal,terminal:!!frame.terminal,winner,scores,
          revision,journal,state,verifiedSteps:witness.length,windows,scoring:scoring?.round===frame.round?scoring:null,
          scope:'actual_signed_route_and_conditional_scoring',optimalPlayProved:false,trainingTruth:false};
        const roundFile=new URL('regression-round-'+frame.round+'.public.json',folder);
        if(revision>=publishedRevision||!fs.existsSync(roundFile))writeJson(roundFile,{...meta,witness});
        if(revision>=publishedRevision){
          writeJson(latestFile,meta);
          publishedRevision=revision;
        }
        console.log('Reverse witness',opening.revision,'to',revision,goal,witness.length,JSON.stringify(scores));
      }
      assert.equal(state,head.stateHash);assert.equal(journal,head.journal);if(head.terminal)return;
    }
    if(loop)await delay(7000);
  }while(loop);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await follow(process.argv.includes('--follow'));
