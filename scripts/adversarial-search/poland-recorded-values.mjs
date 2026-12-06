import {originalChoiceStamp} from './poland-original-inputs.mjs';
import {attachOriginalGraph} from './poland-original-action-graph.mjs';
import {releaseVersion} from './poland-release-profile.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {setTimeout as wait} from 'node:timers/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {evaluateWarmachineExactOwnerChanceDagV1 as evaluate} from '../../../portable-search-kit/reference/src/search/exact-owner-chance-dag-value-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {equippedReplayStatus,endingDecisionRevision,recordedMenuWitness,paymentReference,verifiedEquippedStep,withPositionEvidence} from './poland-equipped-history.mjs';
import {rollKernel} from './poland-regress.mjs';
import {resolvedCombatEvents,describeCombat} from './poland-combat-events.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {endingTreeEvidence} from './poland-ending-tree-evidence.mjs';
import {paymentEvidence} from './poland-payment-evidence.mjs';
import {canonicalReactionPass,canonicalFinishActivation} from './poland-only-action.mjs';
import {initiativeRollOffDistributionV1,initiativeRollOffOutcomeV1} from '../../packages/rule-atoms/initiative-roll-off-kernel-v1.mjs';

const location=new URL('equipped-match/',directory);
const file=name=>new URL(name,location);
const read=name=>JSON.parse(fs.readFileSync(file(name)));
const rational=(numerator,denominator=1)=>({numerator:String(numerator),denominator:String(denominator)});
const fraction=x=>x.numerator+'/'+x.denominator;
const unknown='@open';

export function initiativeAt(receipt){
  if(receipt.action.actionType!=='resolve_current_product_next_round_initiative'||!receipt.chanceReveal)return null;
  const {spec,reveals}=receipt.chanceReveal,distribution=initiativeRollOffDistributionV1(spec);
  if(!distribution)return null;
  const faces=reveals.map(r=>r.outcome),observed=initiativeRollOffOutcomeV1(faces);
  const event=receipt.events.find(e=>e.type===(observed.winnerSideKey?'current_product_initiative_roll_resolved':'current_product_initiative_roll_tied'));
  assert(event);assert.deepEqual(event.outcomes,faces);assert.equal(event.player1Total,observed.player1Total);
  assert.equal(event.player2Total,observed.player2Total);assert.equal(event.nextFirstPlayer??null,observed.winnerSideKey);
  return {total:distribution.elementaryOutcomeCount,ties:distribution.tiedOutcomeCount,branches:distribution.branches.map(b=>({
    side:b.winnerSideKey,count:b.singleAttemptOutcomeCount,afterRerolls:fraction(b.probabilityFraction)})),
    observed:faces,observedWinner:observed.winnerSideKey,scope:'initiative_only'};
}

function endingChoices(ending,owner){
  return ending.rootChoices.map(c=>{
    const choice={...c,player1:ending.values.player1.choices[c.action],player2:ending.values.player2.choices[c.action]};
    let from=ending.journal,prior=ending.state;
    const line=[];
    for(const [index,kind] of ['choose_first_actor','pass','pass','determine_current_product_mission_marker_control','score_mission','check_mission_end_game'].entries()){
      const step=ending.receipts?.find(r=>r.previousJournalHash===from&&r.action.actionType===kind&&(!index?r.proposalHash===c.action:true));
      if(!step||step.matchBindingHash!==ending.binding||step.preStateHash!==prior||step.chanceReveal)break;
      line.push(step);from=step.journalHash;prior=step.postStateHash;
    }
    if(line.length===6&&ending.terminalJournals?.[from]&&line[1].applyingSeatKey===c.first&&line[2].applyingSeatKey!==c.first){
      const scoring=line[4].events.find(e=>e.type==='mission_victory_points_scored');assert(scoring);
      choice.bothPassed={scores:scoring.resultingScores,winner:ending.terminalJournals[from],journal:from,
        firstPass:line[1].journalHash,replyPass:line[2].journalHash};
    }
    if(ending.openEdges!==0||ending.unexpanded!==0)return choice;
    let step=ending.receipts.find(r=>r.previousJournalHash===ending.journal&&r.proposalHash===c.action);
    while(step&&!step.chanceReveal){
      const replies=ending.receipts.filter(r=>r.previousJournalHash===step.journalHash);
      if(replies.length!==1)break;
      step=replies[0];assert.equal(step.matchBindingHash,ending.binding);
      if(step.applyingSeatKey!==owner){
        choice.forcedOpponentReply={side:step.applyingSeatKey,kind:step.action.actionType,journal:step.journalHash};break;
      }
    }
    return choice;
  });
}

export function recordedValues(rows,head,forced,ending=null){
  assert.ok(rows.length);
  if(head.terminal)assert(['player1','player2','draw','unknown'].includes(head.winner),'Unrecognized terminal winner');
  if(ending){
    const at=rows[ending.revision];
    assert(head.terminal&&ending.binding===head.binding&&at?.parent===ending.journal&&at.before===ending.state);
    assert.equal(at.child,ending.sourceReceipt);assert.equal(at.action,ending.recordedAction);
    assert.equal(at.kind,'choose_first_actor');assert.equal(at.weight,at.total);assert.equal(at.total,1);
    assert.deepEqual(ending.rootChoices.map(c=>c.first).sort(),['player1','player2']);
    assert.equal(new Set(ending.rootChoices.map(c=>c.action)).size,2);assert(ending.rootChoices.some(c=>c.action===at.action));
  }
  const graph={nodes:[],edges:[],rootBranches:[]};
  const coveredAlternatives=new Set();
  function edge(from,action,to,n,d){
    graph.edges.push({fromStateHash:from,actionKey:action,toStateHash:to,probability:rational(n,d)});
  }
  for(const r of rows){
    const from=r.parent;
    graph.nodes.push({stateHash:from,decisionKind:'owned_choice',decisionOwnerSideKey:r.side});
    graph.rootBranches.push({actionKey:from,successors:[{stateHash:from,probability:rational(1)}]});
    if(ending&&r.revision===ending.revision){
      for(const c of ending.rootChoices)edge(from,c.action,'@ending-'+c.action,1,1);
      if(ending.rootMenuOpen!==false)edge(from,'@other',unknown,1,1);
      continue;
    }
    for(const paid of r.paidActions??[]){
      assert(paid.exact&&paid.action!==r.action&&['player1','player2','draw'].includes(paid.winner));
      assert(!forced.has(r.child),'Additional payment contradicts a sole legal choice');
      edge(from,paid.action,'@payment-'+paid.action,1,1);
    }
    const keys=new Set([r.action,...(r.paidActions??[]).map(p=>p.action)]);
    for(const choice of r.treeActions??[]){
      if(keys.has(choice.action))continue;
      edge(from,choice.action,'@tree-'+choice.action,1,1);
      keys.add(choice.action);
    }
    const menuCovered=r.menuActions?.length&&r.menuActions.every(k=>keys.has(k));
    if(menuCovered&&(r.treeActions??[]).every(c=>c.action===r.action||(r.paidActions??[]).some(p=>p.action===c.action)||
      ['player1','player2'].every(side=>c.bounds[side][0]===c.bounds[side][1])))coveredAlternatives.add(from);
    if(r.menuActions)assert([...keys].every(k=>r.menuActions.includes(k)),'Action absent from the native root menu');
    if(r.reconfirmedJournal){
      // The historical child is a checkpoint, not an available edge. Evaluate
      // this legal action only through its independently certified branch.
      assert(!forced.has(r.child)&&r.weight===0&&r.total===1);
      const branch=r.treeActions?.find(c=>c.action===r.action);
      edge(from,r.action,branch?'@tree-'+r.action:unknown,1,1);
    }else{
      if(r.weight)edge(from,r.action,r.child,r.weight,r.total);
      if(r.weight<r.total)edge(from,r.action,unknown,r.total-r.weight,r.total);
    }
    if(!forced.has(r.child)&&!menuCovered)edge(from,'@other',unknown,1,1);
  }
  const positions=rows.map(r=>({revision:r.revision,before:r.before,journal:r.parent,proposal:r.action,
    nextJournal:r.child,ruleActionHash:r.ruleActionHash,side:r.side,kind:r.kind,round:r.round,observedMass:fraction(rational(r.weight,r.total)),
    ...(r.reconfirmedJournal?{missingNextOriginal:true,reconfirmedJournal:r.reconfirmedJournal}:{}),
    alternativesOpen:!forced.has(r.child)&&!coveredAlternatives.has(r.parent),onlyAction:forced.has(r.child),...(r.combat?.length?{combat:r.combat}:{}),
    ...(r.initiative?{initiative:r.initiative}:{})}));
  const paidActions=rows.flatMap(r=>r.paidActions??[]);
  for(const side of ['player1','player2']){
    const leaves=new Map([[unknown,{lower:0,upper:1}],[head.journal,head.terminal&&head.winner!=='unknown'?
      {lower:Number(head.winner===side),upper:Number(head.winner===side)}:{lower:0,upper:1}]]);
    for(const paid of paidActions){
      const win=Number(side===paid.winner);leaves.set('@payment-'+paid.action,{lower:win,upper:win});
    }
    for(const choice of rows.flatMap(r=>r.treeActions??[])){
      const bounds=choice.bounds[side];
      assert(bounds.length===2&&bounds.every(n=>['0/1','1/1'].includes(n))&&bounds[0]<=bounds[1]);
      const paid=paidActions.find(c=>c.action===choice.action);
      if(paid){const value=paid.winner===side?'1/1':'0/1';assert(bounds[0]<=value&&value<=bounds[1]);}
      leaves.set('@tree-'+choice.action,{lower:Number(bounds[0][0]),upper:Number(bounds[1][0])});
    }
    if(ending)for(const {action} of ending.rootChoices){
      const bounds=ending.values[side].choices[action];assert(bounds.length===2&&bounds.every(x=>['0/1','1/1'].includes(x)));
      assert(bounds[0]<=bounds[1]);leaves.set('@ending-'+action,{lower:Number(bounds[0][0]),upper:Number(bounds[1][0])});
    }
    // The two order searches and the actual game share this recorded transition.
    // Reuse the real continuation whenever the finite-order search leaves it open.
    const observedBounds=ending?.values[side].choices[ending.recordedAction];
    const openOrder=observedBounds?.[0]==='0/1'&&observedBounds[1]==='1/1';
    const sideGraph=openOrder?{...graph,edges:graph.edges.map(edge=>
      edge.fromStateHash===ending.journal&&edge.actionKey===ending.recordedAction?
        {...edge,toStateHash:ending.sourceReceipt}:edge)}:graph;
    const result=evaluate(sideGraph,{perspectiveSideKey:side,terminalMetricByStateHash:leaves,
      objectives:[{objectiveKey:'lower',dimensionKeys:['lower']},{objectiveKey:'upper',dimensionKeys:['upper']}]});
    assert(result.exactComplete,result.issues.join(', '));
    for(const [index,objective] of result.objectives.entries()){
      const dimension=index===0?'lower':'upper';
      const lookup=new Map(objective.policyRows.map(r=>[r.stateHash,r]));
      for(const pos of positions){
        const policy=lookup.get(pos.journal),selected=policy.actionRows.find(a=>a.actionKey===pos.proposal);
        pos[side]??={before:[],selected:[]};pos[side].before.push(fraction(policy.value[dimension]));
        pos[side].selected.push(fraction(selected.value[dimension]));
      }
    }
  }
  if(ending){
    const at=positions[ending.revision];
    at.endingChoices=endingChoices(ending,at.side);
    const observed=at.endingChoices.find(choice=>choice.action===ending.recordedAction);
    for(const side of ['player1','player2']){
      const bounded=ending.values[side].before;
      if(bounded[0]===bounded[1])assert.deepEqual(at[side].before,bounded);
      const child=positions[ending.revision+1];
      assert.equal(child.journal,ending.sourceReceipt);
      const compared=observed[side];
      if(compared[0]!==compared[1])assert.deepEqual(at[side].selected,child[side].before);
      else if(child[side].before[0]===child[side].before[1])assert.deepEqual(compared,child[side].before);
      observed[side]=at[side].selected;
    }
    at.endingOpen=ending.openEdges+ending.unexpanded;
    at.alternativesOpen=ending.rootMenuOpen!==false||ending.openEdges!==0||ending.unexpanded!==0;
  }
  const fights=positions.filter(p=>p.combat?.length);
  return {binding:head.binding,verified:head.revision,journal:head.journal,terminal:head.terminal,winner:head.winner??null,
    scores:head.scores,positions,forced:positions.filter(p=>p.onlyAction).length,
    resolvedAttacks:fights.reduce((n,p)=>n+p.combat.length,0),firstCombat:fights[0]??null,
    ...(ending?{endingEvidence:ending}:{}),trainingTruth:false};
}

function attachEndingAbilities(report, proof) {
  const row=report.positions[proof.revision];
  assert(row&&proof.binding===report.binding&&row.before===proof.state&&row.journal===proof.journal);
  assert.equal(proof.side,row.side);assert.equal(proof.comparedWith,row.nextJournal);
  const tested=proof.lines.map(line=>{
    const first=line.receipts[0];
    assert.equal(first.preStateHash,proof.state);assert.equal(first.proposalHash,line.firstAction);
    assert.equal(first.applyingSeatKey,proof.side);
    assert.equal(first.action.actionType,'resolve_characteristic_status_ability');
    assert.equal(first.action.abilityName,line.ability);assert.equal(first.action.pieceId,line.unit);
    assert.equal(first.proposal.parameters.activeUnitId,line.unit);
    assert.deepEqual(first.proposal.parameters.paymentCardInstanceIds,line.payment);
    assert(proof.options.some(o=>o.domain===first.proposal.domainId&&o.ability===line.ability&&o.unit===line.unit));
    let parent=proof.journal,state=proof.state;
    for(const receipt of line.receipts){
      assert.equal(receipt.matchBindingHash,proof.binding);assert.equal(receipt.previousJournalHash,parent);
      assert.equal(receipt.preStateHash,state);parent=receipt.journalHash;state=receipt.postStateHash;
    }
    assert.equal(parent,line.finalJournal);assert.equal(state,line.final);
    const end=line.receipts.at(-1).events.find(e=>e.type==='mission_end_game_checked');
    assert(end?.terminal);assert.equal(end.winnerSideKey,line.winner);
    const score=line.receipts.flatMap(r=>r.events).findLast(e=>e.type==='mission_victory_points_scored');
    assert.deepEqual(score?.resultingScores,line.scores);
    return {unit:line.unit,ability:line.ability,paidCards:line.payment.length,scores:line.scores,winner:line.winner,
      firstJournal:first.journalHash,finalJournal:parent};
  });
  const families=Array.from(new Set(proof.options.map(o=>o.ability)),ability=>{
    const options=proof.options.filter(o=>o.ability===ability);
    return {ability,units:new Set(options.map(o=>o.unit)).size,paymentChoices:options.reduce((n,o)=>n+o.payments.length,0)};
  });
  row.endingAbilities={options:proof.options.length,families,tested};
}

function attachScoreTrials(report,progress){
  if(!progress||progress.binding!==report.binding)return;
  for(const round of progress.reverse??[]){
    const forecast=read('regression-round-'+round.goalRound+'.public.json');
    if(round.goalJournal!==forecast.journal||forecast.binding!==report.binding||forecast.revision>report.verified)continue;
    const root=report.positions[forecast.opening.revision],goal=report.positions[forecast.revision-1];
    if(!root||root.journal!==forecast.opening.journal||root.proposal!==forecast.opening.action||goal?.nextJournal!==round.goalJournal)continue;
    const plan=read('score-tasks-round-'+round.goalRound+'.public.json'),tail=plan.forcedScoreTail;
    if(tail&&plan.binding===report.binding&&plan.goalJournal===round.goalJournal&&tail.scoreJournal===forecast.scoring?.journal){
      const at=report.positions[tail.fromRevision];
      if(at?.before===tail.source&&at.journal===tail.sourceJournal&&tail.moves.length){
        const evidence={fromRevision:tail.fromRevision,toRevision:tail.toRevision,scores:tail.scores,proof:tail.scoreJournal};
        for(const position of new Set([root,goal,at]))(position.forcedScoreTails??=[]).push(evidence);
      }
    }
    for(const placement of round.deploymentSources??[]){
      const at=report.positions[placement.revision];
      if(at?.journal!==placement.journal||at.before!==placement.state||at.nextJournal!==placement.recordedReceipt||at.side!==placement.side)continue;
      (at.deploymentScoreTargets??=[]).push({unit:placement.unit,actionRevision:placement.actionRevision,round:round.goalRound,
        scoreRevision:forecast.scoring.revision,scoreJournal:forecast.scoring.journal,scores:round.conditionalScores});
    }
    for(const c of [...round.comparisons,...(round.deploymentComparisons??[])]){
      const source=report.positions[c.revision-1];
      if(!c.scoreIf||source?.nextJournal!==c.observed.receipt||source.side!==c.side)continue;
      const entry={...c,goalRevision:forecast.revision,goalRound:round.goalRound,goalJournal:round.goalJournal,
        observedScores:round.conditionalScores,sourceRevision:source.revision,sourceJournal:source.journal,
        sourceState:source.before,terminalGoal:round.terminalGoal};
      (source.scoreTrials??=[]).push(entry);
      for(const position of new Set([root,goal]))(position.scoreTrialSources??=[]).push({revision:source.revision,unit:c.unit,
        side:c.side,marker:c.marker,goalRound:round.goalRound,goalRevision:forecast.revision,source:source.before,job:c.job});
    }
  }
}

async function publishOriginalGraph(report,progress){
  const repaired=new Set();
  for(;;){
    try{attachOriginalGraph(report,progress);return;}
    catch(error){
      const file=error.endingEdgeFile;
      if(!file||repaired.has(file))throw error;
      repaired.add(file);
      const {repairEndingCheckpoint}=await import('./poland-repair-line-checkpoint.mjs');
      const restored=await repairEndingCheckpoint(file);
      console.log('Recovered signed ending checkpoint',restored.revision,restored.journal);
    }
  }
}
export async function publishRecordedValues(loop=false,followPayments=false){
  const initial=read('initial.json'),rows=[];
  let prev={journal:initial.journalHeadHash,state:initial.stateHash},lastHead,lastProof,lastPayments,lastScoreEvidence,lastOriginalReplies;
  async function publishCurrent(){
    const head=equippedReplayStatus();
    if(!head?.revision){if(!loop)throw Error('No verified receipts');return {delay:4000};}
    assert.equal(head.binding,initial.matchBindingHash);assert.equal(head.initialHash,initial.stateHash);
    const proofFiles=fs.readdirSync(location).filter(name=>/^forced-(?:actions|\d+-\d+)\.public\.json$/.test(name)).sort();
    const proofs=JSON.stringify(proofFiles.flatMap(name=>read(name).reports));
    const treeRevision=endingDecisionRevision();
    const treeSource=treeRevision!==null&&head.revision>treeRevision?recordedMenuWitness(treeRevision):null;
    const ref=releaseVersion!=='v2'&&head.revision>290?paymentReference():null,paymentSource=ref?.witness;
    const paid=ref?paymentEvidence(ref.witness,ref.observed):null;
    const trees=treeSource?endingTreeEvidence(treeSource):null;
    const currentPayments=JSON.stringify([paid?.cases.map(c=>[c.action,c.final,c.exact,c.winner]),trees?.actions,trees?.cases.map(c=>c.digest)]);
    const progressFile=file('fixed-pair-progress.public.json');
    const progress=fs.existsSync(progressFile)?JSON.parse(fs.readFileSync(progressFile)):null;
    const scoreEvidence=progress?.binding===head.binding?hash(progress.reverse??[]):null;
    if(scoreEvidence&&progress?.reverseDigest)assert.equal(progress.reverseDigest,scoreEvidence);
    const repliesStamp=releaseVersion==='v2'?originalChoiceStamp(location):'';
    if(lastHead!==head.journal||lastProof!==proofs||lastPayments!==currentPayments||lastScoreEvidence!==scoreEvidence||lastOriginalReplies!==repliesStamp){
      lastOriginalReplies=repliesStamp;
      assert(head.revision>=rows.length);
      while(rows.length<head.revision){
        const n=rows.length+1,step=verifiedEquippedStep(n);
        if(!step){
          assert(n===291&&ref&&ref.observed!==ref.witness.journalHash,'An unverified history gap has no decision witness');
          const r=ref.witness,next=verifiedEquippedStep(n+1).receipt;
          assert.equal(r.previousJournalHash,prev.journal);assert.equal(r.preStateHash,prev.state);
          assert.equal(r.postStateRevision,n);assert.equal(r.matchBindingHash,head.binding);
          assert.equal(r.action.actionType,'pass');assert(!r.chanceReveal&&!r.manualAdjudication);
          assert.equal(next.previousJournalHash,ref.observed);assert.equal(next.preStateHash,r.postStateHash);
          rows.push({revision:n-1,parent:prev.journal,before:prev.state,action:r.proposalHash,ruleActionHash:hash(r.action),
            child:ref.observed,reconfirmedJournal:r.journalHash,side:r.applyingSeatKey,kind:r.action.actionType,
            round:verifiedEquippedStep(n-1).frame.round,total:1,weight:0});
          prev={journal:next.previousJournalHash,state:next.preStateHash};continue;
        }
        const {receipt:r,frame,public:move}=step;
        assert.equal(r.previousJournalHash,prev.journal);assert.equal(r.preStateHash,prev.state);
        assert.equal(r.postStateHash,frame.hash);assert.equal(r.postStateRevision,n);assert.equal(r.matchBindingHash,head.binding);
        assert.equal(r.applyingSeatKey,move.side);
        const k=rollKernel(r);assert.ok(k.outcomes.length<=1);
        const names=new Map(frame.pieces.map(piece=>[piece.id,piece.name]));
        const combat=resolvedCombatEvents(r.events).map(event=>describeCombat(event,names));
        rows.push({revision:n-1,parent:r.previousJournalHash,before:r.preStateHash,action:r.proposalHash,ruleActionHash:hash(r.action),child:r.journalHash,
          side:move.side,kind:move.type,round:move.round,total:k.total,weight:k.outcomes[0]?.weight??0,combat,initiative:initiativeAt(r),
          passDomain:canonicalReactionPass(r)?r.proposal.domainId:null,finishDomain:canonicalFinishActivation(r)?r.proposal.domainId:null});
        prev={journal:r.journalHash,state:frame.hash,terminal:frame.terminal,winner:terminalOutcome(frame,r.events),scores:frame.scores};
      }
      assert.equal(prev.journal,head.journal);assert.equal(prev.state,head.stateHash);assert.equal(!!prev.terminal,!!head.terminal);
      const forced=new Set();
      for(const proof of JSON.parse(proofs)){
        const r=rows[proof.revision];if(!r)continue;
        assert.equal(proof.binding,head.binding);assert.equal(proof.state,r.before);assert.equal(proof.proposal,r.action);
        assert.equal(proof.sourceReceipt,r.child);assert.equal(proof.side,r.side);assert.equal(proof.otherSeatActions,0);
        if(proof.nativeSingleton){
          const domain={official_reaction_pass_v1:r.passDomain,official_finish_activation_v1:r.finishDomain}[proof.nativeSingleton];
          assert(domain);assert.equal(proof.domain,domain);assert.equal(proof.finiteActions,0);assert.equal(proof.parameterDomains,1);
        }else{assert.equal(proof.finiteActions,1);assert.equal(proof.parameterDomains,0);}
        forced.add(r.child);
      }
      const ending=head.terminal&&fs.existsSync(file('ending-orders.public.json'))?read('ending-orders.public.json'):null;
      if(paymentSource){assert.equal(rows[290].parent,paymentSource.previousJournalHash);rows[290].paidActions=paid?.cases.filter(item=>item.exact)??[];}
      if(treeSource){
        const at=rows[treeRevision];assert.equal(at.parent,treeSource.previousJournalHash);
        at.treeActions=trees?.cases??[];at.menuActions=trees?.actions;
      }
      const report=recordedValues(rows,{...head,winner:prev.winner,scores:prev.scores},forced,ending);
      if(head.terminal&&fs.existsSync(file('ending-abilities.public.json')))attachEndingAbilities(report,read('ending-abilities.public.json'));
      for(const i of [2,290]){
        if(report.positions[i])report.positions[i]=withPositionEvidence(report.positions[i],verifiedEquippedStep(i+1)?.receipt);
      }
      if(report.positions[290]?.reconfirmedJournal&&paid)report.positions[290].payments=paid;
      if(trees&&report.positions[treeRevision]){
        const row=report.positions[treeRevision],closed=new Set((paid?.cases??[]).filter(c=>c.exact).map(c=>c.action));
        if(['player1','player2'].every(side=>row[side].selected[0]===row[side].selected[1]))closed.add(row.proposal);
        for(const choice of trees.cases)if(['player1','player2'].every(side=>choice.bounds[side][0]===choice.bounds[side][1]))closed.add(choice.action);
        assert([...closed].every(action=>trees.actions.includes(action)));
        row.endingTrees={total:trees.total,resolved:closed.size,cases:trees.cases};
      }
      attachScoreTrials(report,progress);
      if(releaseVersion==='v2'){await publishOriginalGraph(report,progress);report.nativeInputStamp=repliesStamp;}
      report.scoreEvidence=scoreEvidence;lastScoreEvidence=scoreEvidence;
      writeJson(file('source-values.public.json'),report);
      lastHead=head.journal;lastProof=proofs;lastPayments=currentPayments;
      console.log('Reverse values',rows.length,'decisions;',rows.filter(row=>row.reconfirmedJournal).length,'independently reconfirmed;',forced.size,'compulsory;',head.terminal?'terminal':'open');
    }
    const pendingPayments=followPayments&&(!paid||paid.cases.length<paid.total||!trees||trees.cases.length<trees.total);
    return {done:head.terminal&&!pendingPayments,delay:8000};
  }
  for(;;){
    // Read the source and publish the graph and its values under the same writer lock.
    // Following a live game releases the writer before sleeping between revisions.
    const writer=releaseVersion==='v2'?new DatabaseSync(fileURLToPath(file('graph-publisher.sqlite'))):null;
    let result;
    try{
      if(writer)for(;;){
        try{writer.exec('BEGIN IMMEDIATE');break;}
        catch(error){if((error.errcode&255)!==5)throw error;await wait(200);}
      }
      result=await publishCurrent();
    }finally{writer?.close();}
    if(!loop||result.done)return;
    await wait(result.delay);
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await publishRecordedValues(process.argv.includes('--follow')||process.argv.includes('--follow-payments'),process.argv.includes('--follow-payments'));
