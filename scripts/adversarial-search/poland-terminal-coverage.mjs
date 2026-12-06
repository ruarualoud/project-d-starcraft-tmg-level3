import assert from 'node:assert/strict';

// These are obligations for the bound Hold Position mission. A specimen proves
// reachability of its own state only. Leave any unexpected ruling visible.
export function terminalCoverage(terminal,ruleChecks,witnesses){
  const limit=terminal.scheduledRoundLimit,threshold=terminal.immediateLeadThresholdVp;
  assert.equal(limit,5);assert.equal(threshold,10);assert.equal(terminal.armyEliminationRuleOwner,'core_rules');
  const rows=[];
  for(const outcome of ['player1','player2','draw'])rows.push({reason:'mission_scheduled_round_limit',when:'scheduled',outcome});
  for(const when of ['before_limit','scheduled'])for(const outcome of ['player1','player2']){
    rows.push({reason:'mission_hold_position_special_lead_10_plus',when,outcome});
  }
  for(const outcome of ['player1','player2'])rows.push({reason:'army_elimination',when:'any',outcome});
  const sideScore=(s,side)=>side==='player1'?s.player1-s.player2:s.player2-s.player1;
  function matches(row,item){
    if(item.reason!==row.reason||item.outcome!==row.outcome)return false;
    if(row.when==='scheduled'&&item.round!==limit||row.when==='before_limit'&&item.round>=limit)return false;
    if(row.reason==='army_elimination')return true;
    const {scores}=item;if(!Number.isFinite(scores?.player1)||!Number.isFinite(scores?.player2))return false;
    if(row.reason==='mission_hold_position_special_lead_10_plus')return sideScore(scores,row.outcome)>=threshold;
    return Math.abs(scores.player1-scores.player2)<threshold&&(row.outcome==='draw'?scores.player1===scores.player2:sideScore(scores,row.outcome)>0);
  }
  const matched=new Set();
  for(const row of rows){
    row.ruleCases=ruleChecks.filter(c=>c.event?.terminal&&matches(row,{...c,reason:c.event.reason})).map(c=>({release:c.sourceRelease,revision:c.sourceRevision,scores:c.scores}));
    row.journals=witnesses.filter(w=>matches(row,w)).map(w=>w.journal);
    for(const j of row.journals){assert(!matched.has(j));matched.add(j);}
    row.reachability=row.journals.length?'witnessed':'open';
  }
  return {rows,simultaneousElimination:{ruling:'unresolved_by_core',reachability:'open'},
    unclassifiedJournals:witnesses.filter(w=>!matched.has(w.journal)).map(w=>w.journal),
    witnessedClasses:rows.filter(r=>r.journals.length).length,reachableStateDenominator:null,trainingTruth:false};
}

// Count only terminal states reachable from the requested position by positive-weight outcomes.
export function reachableTerminalStates(graph, start=graph.root){
  const positions=new Map(graph.coverage.map(p=>[p.journal,p]));
  const endings=new Map(graph.endings.map(e=>[e.journal,e]));
  const visited=new Set(),states=new Set(),pending=[start];
  let frontiers=0,openMenus=0,partialDice=0,pendingRulings=0;
  while(pending.length){
    const journal=pending.pop();
    if(visited.has(journal))continue;
    visited.add(journal);
    const p=positions.get(journal);assert(p);
    if(p.menu==='terminal'){
      const end=endings.get(journal);assert(end);assert.equal(p.state,end.state);
      states.add(p.state);
      if(!['player1','player2','draw'].includes(end.outcome))pendingRulings++;
      continue;
    }
    if(!p.actions.length){frontiers++;continue;}
    if(!['verified_finite','verified_singleton'].includes(p.menu))openMenus++;
    for(const action of p.actions){
      let weight=0;
      for(const edge of action.outcomes){
        if(edge.weight<=0||edge.outcome==='unknown')continue;
        weight+=edge.weight;
        pending.push(edge.child);
      }
      assert(action.total>0&&weight<=action.total);
      if(weight<action.total)partialDice++;
    }
  }
  const reported=new Set(graph.endings.filter(e=>visited.has(e.journal)).map(e=>e.state));
  assert.deepEqual(reported,states);
  return {positions:visited.size,states:[...states].sort(),frontiers,openMenus,partialDice,pendingRulings};
}

export function terminalDecisionFrontier(graph,{includeAncestors=false,winningSeat}={}){
  const seats=['player1','player2'];
  assert(winningSeat===undefined||seats.includes(winningSeat));
  const objectives=winningSeat?[winningSeat]:seats;
  const parents=new Map();
  for(const p of graph.coverage)for(const a of p.actions)for(const edge of a.outcomes)parents.set(edge.child,{p,a});
  const exact=b=>objectives.every(k=>b[k][0]===b[k][1]);
  const rows=new Map(),closedToRoot=[],pendingRulings=[],outcomeCounts={};
  for(const end of graph.endings){
    if(!['player1','player2','draw'].includes(end.outcome)){pendingRulings.push(end.journal);continue;}
    outcomeCounts[end.outcome]=(outcomeCounts[end.outcome]??0)+1;
    let id=end.journal,hasOpenDecision=false;
    while(id!==graph.root){
      const link=parents.get(id);assert(link);
      const {p,a}=link;
      if(!exact(p.bounds)){
        hasOpenDecision=true;
        let row=rows.get(p.journal);
        if(!row){
          const legal=p.declaredLegalActions?.length??(p.menu==='verified_singleton'?1:p.menu==='verified_finite'?p.actions.length:null);
          row={parent:p.journal,hand:p.revision+1,side:p.side,bounds:p.bounds,legal,tried:p.actions.length,
            exactActions:p.actions.filter(a=>exact(a.bounds)).length,partialDice:p.actions.filter(a=>a.missing>0).length,witnesses:[]};
          rows.set(p.journal,row);
        }
        row.witnesses.push({journal:end.journal,hand:end.revision,outcome:end.outcome,child:id,action:a.action});
        if(!includeAncestors)break;
      }
      id=p.journal;
    }
    if(!hasOpenDecision)closedToRoot.push(end.journal);
  }
  const ordered=[...rows.values()].sort((a,b)=>a.hand-b.hand||a.parent.localeCompare(b.parent));
  for(const row of ordered)row.witnesses.sort((a,b)=>outcomeCounts[a.outcome]-outcomeCounts[b.outcome]||a.hand-b.hand||a.journal.localeCompare(b.journal));
  return {terminals:graph.endings.length,outcomeCounts,closedToRoot,pendingRulings,rows:ordered};
}

export function terminalFrontiersByWinningSeat(graph){
  return Object.fromEntries(['player1','player2'].map(winningSeat=>[winningSeat,terminalDecisionFrontier(graph,{winningSeat})]));
}
