import {forcedScoreTail} from './poland-forced-score-tail.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {directory,writeJson} from './poland-budget-root.mjs';
import {scoreObligations,follow} from './poland-equipped-regression.mjs';
import {equippedReplayStatus,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const folder=new URL('equipped-match/',directory);
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
export const planFile=round=>new URL('score-tasks-round-'+round+'.public.json',folder);
export const trialFile=id=>{
  assert(/^[0-9a-f]{64}$/.test(id));
  return new URL('score-trial-'+id+'.public.json',folder);
};
function verify(step,binding,journal){
  const {refereeSignature,journalHash,audit,...body}=step.receipt;
  assert(verifyPolandReceipt(body,refereeSignature));
  assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(journalHash,journal);assert.equal(body.matchBindingHash,binding);
  assert.equal(body.postStateHash,step.frame.hash);
  return body;
}
export function buildScoreTasks(round){
  assert(Number.isInteger(round)&&round>=2&&round<=5);
  const proof=read(new URL('regression-round-'+round+'.public.json',folder));
  const head=equippedReplayStatus(),initial=read(new URL('initial.json',folder));
  assert.equal(proof.binding,initial.matchBindingHash);assert.equal(head.binding,proof.binding);
  assert(proof.revision<=head.revision);assert.equal(proof.scoring.round,round);
  const witness=new Map(proof.witness.map(s=>[s.revision,s.journal]));
  const opening=verifiedEquippedStep(proof.opening.revision);
  verify(opening,proof.binding,proof.opening.journal);assert.equal(opening.frame.hash,proof.opening.state);
  if(witness.has(proof.opening.revision))assert.equal(witness.get(proof.opening.revision),proof.opening.journal);
  witness.set(proof.opening.revision,proof.opening.journal);
  const end=verifiedEquippedStep(proof.revision);
  verify(end,proof.binding,proof.journal);assert.equal(end.frame.hash,proof.state);
  assert.equal(Boolean(end.frame.terminal),proof.terminal);
  const scoreStep=verifiedEquippedStep(proof.scoring.revision);
  const scoreReceipt=verify(scoreStep,proof.binding,proof.scoring.journal);
  const event=scoreReceipt.events.find(e=>e.type==='mission_victory_points_scored'&&e.round===round);
  assert(event);assert.deepEqual(scoreStep.frame.scores,event.resultingScores);
  const controlRef=proof.witness.find(s=>s.journal===proof.scoring.controlJournal);
  assert(controlRef&&controlRef.revision<=proof.scoring.revision);
  const control=verify(verifiedEquippedStep(controlRef.revision),proof.binding,controlRef.journal)
    .events.find(e=>e.type==='mission_marker_control_determined'&&e.round===round);
  assert(control);
  const st=initial.state;assert.equal(hash(st),initial.stateHash);assert.equal(head.initialHash,initial.stateHash);
  const mission=st.officialMissionEffectCatalogue.missions.find(m=>m.missionEffectIrHash===st.officialMissionRuntimeState.missionEffectIrHash);
  assert.equal(mission.missionEffectIrHash,proof.scoring.missionIr);
  let before=st.scores;
  const sources=[],deploymentSources=[];
  for(const item of proof.witness){
    if(item.revision>=proof.scoring.revision)break;
    const step=verifiedEquippedStep(item.revision);
    const scored=step.receipt.events.find(e=>e.type==='mission_victory_points_scored');
    if(scored){verify(step,proof.binding,item.journal);before=scored.resultingScores;}
    const kind=step.receipt.action.actionType;
    if(step.public.round!==round-1||!['move','run','deploy'].includes(kind))continue;
    const r=verify(step,proof.binding,item.journal),revision=item.revision-1,previous=verifiedEquippedStep(revision);
    assert.equal(r.previousJournalHash,witness.get(revision));verify(previous,proof.binding,r.previousJournalHash);
    assert.equal(r.preStateHash,previous.frame.hash);assert.equal(previous.frame.round,round-1);
    if(kind==='deploy'){
      deploymentSources.push({revision,actionRevision:item.revision,round:round-1,side:r.applyingSeatKey,unit:r.action.pieceId,
        state:r.preStateHash,journal:r.previousJournalHash,recordedAction:hash(r.action),recordedReceipt:item.journal});
      continue;
    }
    const unit=r.action.pieceId,side=r.applyingSeatKey;
    const models=previous.frame.pieces.find(p=>p.id===unit&&p.side===side).models.filter(m=>m.field&&!m.dead);
    assert(models.length);
    sources.push({revision,round:round-1,side,unit,state:r.preStateHash,journal:r.previousJournalHash,
      recordedAction:hash(r.action),recordedReceipt:item.journal,lead:[models[0].x,models[0].y],markers:previous.frame.markers.map(m=>({id:m.id,x:m.x,y:m.y}))});
  }
  assert.deepEqual(before,proof.scoring.before);
  const score=scoreObligations(mission,st.officialMissionRuntimeState.markerAffinityByNumber,control,event,before,{retainPatterns:true});
  assert.deepEqual(score.observed,proof.scores);
  const tail=forcedScoreTail(proof.scoring,proof.binding);
  const tasks=[],goals={};
  for(const [target,goal] of Object.entries(score.goals)){
    const patterns=goal.minimumPatterns??[];assert.equal(patterns.length,goal.patterns);
    goals[target]={minimumChanges:goal.minimumChanges,patterns};
    for(const [index,pattern] of patterns.entries())for(const change of pattern.changes){
      const attacker=change.to??(change.from==='player1'?'player2':'player1');
      const marker=st.board.missionMarkers.find(m=>m.number===change.marker);
      for(const src of sources.filter(s=>s.side===attacker&&s.revision<tail.fromRevision)){
        const id=hash([proof.binding,proof.journal,proof.scoring.journal,target,pattern,change,src.journal,src.unit]);
        const location=src.markers.find(m=>m.id===marker.id);assert(location);
        const distance=Math.hypot(src.lead[0]-location.x,src.lead[1]-location.y);
        tasks.push({id,target,pattern:index,change,sourceRevision:src.revision,unit:src.unit,distance});
      }
    }
  }
  assert.equal(new Set(tasks.map(t=>t.id)).size,tasks.length);
  tasks.sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));
  const result=terminalOutcome(end.frame,end.receipt.events);
  const endCheck=end.receipt.events.find(e=>e.type==='mission_end_game_checked'&&e.terminal&&e.round===round);
  const terminalScoreGoal=Boolean(endCheck&&round>=mission.terminal.scheduledRoundLimit&&
    endCheck.reason===end.frame.reason&&result===score.lead&&result===proof.winner);
  const plan={round,forcedScoreTail:tail,terminalScoreGoal,terminalReason:end.frame.reason??null,binding:proof.binding,terminal:proof.terminal,observedWinner:proof.winner,goalJournal:proof.journal,
    goalRevision:proof.revision,scoreJournal:proof.scoring.journal,controlJournal:proof.scoring.controlJournal,mission:proof.scoring.missionIr,
    fixedPriorScores:before,fixedDestroyedSupplyVp:score.supply,observedScores:score.observed,controlAssignments:score.assignments,assignmentsByLead:score.assignmentsByLead,
    goals,sources,deploymentSources,tasks,otherControlPatternsOpen:true,otherEarlierActionsOpen:true,resultantControlProved:false,optimalPlayProved:false,trainingTruth:false};
  writeJson(planFile(round),plan);return plan;
}
// Called after independent replay. A verified terminal supersedes the interim score at the same round.
export async function latestScorePlan(){
  const head=equippedReplayStatus();
  if(!head||head.round<4)return null;
  const last=new URL('regression.public.json',folder);
  let reg=fs.existsSync(last)?read(last):null;
  let changed=!reg||reg.binding!==head.binding||head.terminal&&!reg.terminal;
  if(!changed){
    for(let revision=reg.revision+1;revision<=head.revision;revision++){
      if(verifiedEquippedStep(revision).receipt.events.some(e=>e.type==='mission_victory_points_scored')){changed=true;break;}
    }
  }
  if(changed){
    await follow(false);
    reg=fs.existsSync(last)?read(last):null;
  }
  if(!reg?.scoring||reg.round<4)return null;
  const file=planFile(reg.round),saved=fs.existsSync(file)?read(file):null;
  return saved?.binding===reg.binding&&saved.goalJournal===reg.journal&&typeof saved.terminalScoreGoal==='boolean'&&saved.assignmentsByLead&&saved.forcedScoreTail&&Array.isArray(saved.deploymentSources)?saved:buildScoreTasks(reg.round);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const plan=await latestScorePlan();
  console.log(plan&&{round:plan.round,terminal:plan.terminal,assignments:plan.controlAssignments,
    sources:plan.sources.length,tasks:plan.tasks.length,journal:plan.goalJournal});
}
