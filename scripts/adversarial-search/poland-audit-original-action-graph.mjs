import assert from 'node:assert/strict';
import {scoreProbeEvidence} from './poland-score-original-line.mjs';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {checkedMenu,endingMenuPacket,endingTreePacket,verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {readOriginalMenu,originalMenuRef} from './poland-original-menu-proof.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {fileURLToPath} from 'node:url';
import {coordinateSource} from './poland-coordinate-budget.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';

assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
const folder=new URL('equipped-match/',directory),bytes=fs.readFileSync(new URL('original-action-graph.public.json',folder));
const graph=JSON.parse(bytes),rows=new Map(graph.coverage.map(p=>[p.journal,p]));
const endings=new Map(graph.endings.map(e=>[e.journal,e])),forks=new Map(graph.forks.map(f=>[f.journal,f]));
const scored=new Map(),sourceCounts={},finiteRouteSources=new Map();
const lineDecision={search_policy:'native_policy_sample',search_replayed_choice:'same_recorded_proposal',search_marker_trial:'score_marker_move',search_score_pass:'score_probe_pass'};
function checkInputSources(p,a){
  for(const {kind,ref} of a.sources??[]){
    if(Object.hasOwn(lineDecision,kind)){
      assert(/^original-score-lines\/[a-f0-9]{64}\/[1-9]\d*\.json$/.test(ref));
      const step=JSON.parse(fs.readFileSync(new URL(ref,folder)));
      assert.equal(step.decision,lineDecision[kind]);
      if(kind==='search_marker_trial'||kind==='search_score_pass'){
        const ticket=JSON.parse(fs.readFileSync(new URL(ref.replace(/[^/]+$/,'status.public.json'),folder)));
        assert.equal(ticket.sourceAction,'deploy');assert.equal(ticket.goalRound,2);assert.equal(ticket.binding,graph.binding);
        scoreProbeEvidence(step,ticket.requiredControlChanges);
      }
      assert.equal(step.receipt.previousJournalHash,p.journal);assert.equal(step.receipt.proposalHash,a.action);
      assert(a.outcomes.some(o=>o.child===step.receipt.journalHash));sourceCounts[kind]=(sourceCounts[kind]??0)+1;continue;
    }
    if(kind==='search_terminal_scenario'){
      assert(/^original-score-lines\/[a-f0-9]{64}\/[1-9]\d*\.json$/.test(ref));
      const step=JSON.parse(fs.readFileSync(new URL(ref,folder))),task=ref.split('/')[1],request=JSON.parse(fs.readFileSync(new URL('terminal-scenarios/'+task+'.json',folder)));
      assert.equal(task,hash(['terminal-scenario-v1',graph.binding,graph.root,request.goal,request.seed]));
      for(const k of ['reason','when','outcome'])assert.equal(step.probe[k],request.goal[k]);
      assert.equal(step.receipt.previousJournalHash,p.journal);assert.equal(step.receipt.proposalHash,a.action);
      assert(a.outcomes.some(o=>o.child===step.receipt.journalHash));assert(['scenario_pass','scenario_probe'].includes(step.decision));
      if(step.decision==='scenario_pass'){assert.notEqual(p.side,request.goal.outcome);assert.equal(a.kind,'pass');}
      else {assert.equal(p.side,request.goal.outcome);assert.equal(step.probe.unit,step.receipt.action.pieceId);
        if(step.probe.target)assert.equal(step.probe.target,step.receipt.proposal.parameters.targetUnitId);}
      sourceCounts[kind]=(sourceCounts[kind]??0)+1;continue;
    }
    if(kind==='search_finite_ending'){
      assert(/^finite-forks\/[a-f0-9]{64}\.json$/.test(ref));
      const line=finiteRouteSources.get(ref)??JSON.parse(fs.readFileSync(new URL(ref,folder)));
      assert.equal(line.binding,graph.binding);assert.equal(line.root,graph.root);
      assert.equal(ref,'finite-forks/'+hash([line.root,line.parent,line.action])+'.json');
      assert(line.steps.some(s=>s.parent===p.journal&&s.action===a.action&&a.outcomes.some(o=>o.child===s.journal)));
      finiteRouteSources.set(ref,line);sourceCounts[kind]=(sourceCounts[kind]??0)+1;continue;
    }
    if(kind==='search_status_payment'){
      assert.equal(ref,'opening-status-abilities/'+p.journal+'.json');const record=JSON.parse(fs.readFileSync(new URL(ref,folder)));
      assert.equal(record.root,graph.root);assert.equal(record.parent,p.journal);assert.equal(record.state,p.state);
      assert.equal(record.side,p.side);assert.equal(record.binding,graph.binding);
      const sample=record.attempts.find(r=>r.status==='verified'&&r.action===a.action);assert(sample);
      const edge=a.outcomes.find(o=>o.child===sample.receipt);assert(edge);
      const r=receipt(edge.ref,edge.child);assert.deepEqual(r.proposal,sample.proposal);assert.equal(r.postStateHash,sample.state);
      const space=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),p.journal).space;
      assert.equal(space.legalSpaceHash,r.legalSpaceHash);assert.equal(space.legalSpaceHash,record.menu);
      const domain=space.parameterDomains.find(d=>d.domainId===r.proposal.domainId);assert(domain);
      assert.equal(domain.actionType,'resolve_characteristic_status_ability');assert.equal(domain.abilityName,sample.ability);
      const params=r.proposal.parameters,schema=domain.parameterSchema;
      assert.equal(params.activeUnitId,domain.pieceId);assert.equal(schema.activeUnitId.const,params.activeUnitId);
      assert(schema.paymentCardInstanceIds.enum.some(cards=>hash(cards)===hash(params.paymentCardInstanceIds)));
      assert(checkedEndingCheckpoint(r));sourceCounts[kind]=(sourceCounts[kind]??0)+1;continue;
    }
    if(kind==='search_opening_reaction'||kind==='search_opening_edge_lock'){
      assert.equal(ref,'opening-menu-scans/'+p.journal+'.json');
      const scan=JSON.parse(fs.readFileSync(new URL(ref,folder)));
      assert.equal(scan.root,graph.root);assert.equal(scan.binding,graph.binding);assert.equal(scan.side,p.side);assert.equal(scan.state,p.state);
      const isLock=kind==='search_opening_edge_lock';
      const sample=(isLock?scan.edgeLocks:scan.reactions).find(s=>s.status==='verified'&&s.action===a.action);assert(sample);
      const e=a.outcomes.find(o=>o.child===sample.receipt),r=receipt(e.ref,e.child);
      assert.equal(r.action.abilityName,sample.ability);assert.equal(r.proposal.domainId,sample.domain);
      let native=r.action;while(native.sourceAction)native=native.sourceAction;
      if(isLock){
        const space=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),p.journal).space;
        const d=space.parameterDomains.find(d=>d.domainId===sample.domain);
        assert.equal(space.legalSpaceHash,r.legalSpaceHash);assert.equal(d.definitionId,'card:orbital_command/comsat-station-any@1');
        assert.equal(r.action.actionType,'resolve_relocation_ability');assert.equal(d.sourceInstanceId,sample.source);
        assert.equal(native.relocationPlan.sourceInstanceId,sample.source);assert(d.parameterSchema.edgeSide.enum.includes(sample.edgeSide));
        assert.deepEqual(r.proposal.parameters,{edgeSide:sample.edgeSide});assert.equal(a.edgeSide,sample.edgeSide);
        assert(r.events.some(e=>e.type==='enemy_deployment_edge_locked'&&e.edgeSide===sample.edgeSide&&e.expiresAt==='round_end'));
      }else{
        assert.equal(r.action.actionType,'resolve_reaction_family_ability');assert.equal(native.reactionPlan.sourceInstanceId,sample.source);
        assert(r.events.some(e=>e.type==='reaction_ability_resolved'&&e.sourceInstanceId===sample.source));
      }
      assert.equal(r.legalSpaceHash,scan.legalSpace);assert.equal(r.postStateHash,sample.state);
      assert.equal(checkedEndingCheckpoint(r).checkpoint,sample.checkpoint);
      sourceCounts[kind]=(sourceCounts[kind]??0)+1;continue;
    }
    if(kind==='search_terminal_alternative'){
      assert(/^terminal-reply-trials\/[a-f0-9]{64}-[a-f0-9]{64}\.json$/.test(ref));
      const doc=JSON.parse(fs.readFileSync(new URL(ref,folder))),b=doc.boundary;
      assert.equal(doc.root,graph.root);assert.equal(doc.binding,graph.binding);assert.equal(b.parent,p.journal);assert.equal(b.side,p.side);
      if(doc.declared!==null){assert.equal(doc.declared,p.declaredLegalActions.length);assert(p.declaredLegalActions.includes(a.action));}
      assert.notEqual(a.action,b.action);
      assert(p.actions.some(o=>o.action===b.action&&o.outcomes.some(v=>v.child===b.child)));
      const originalEnd=endings.get(b.end);assert.equal(originalEnd.outcome,b.winner);assert.deepEqual(originalEnd.scores,b.scores);
      assert(doc.alternatives.some(t=>t.action===a.action&&a.outcomes.some(o=>o.child===t.journal)));
      sourceCounts[kind]=(sourceCounts[kind]??0)+1;continue;
    }
    assert(/^(?:original-table-deployment|original-graph-requests|score-counterplay)\/(?:index\.public|[a-f0-9]{64}(?:-[a-f0-9]{64})?(?:\.replies)?)\.json$/.test(ref));
    const data=JSON.parse(fs.readFileSync(new URL(ref,folder)));
    const matches=id=>a.outcomes.some(o=>o.child===id);
    if(kind==='search_coordinate'||kind==='search_relocation'){
      assert.equal(data.root,graph.root);assert.equal(data.receipt.matchBindingHash,graph.binding);
      assert.equal(data.receipt.previousJournalHash,p.journal);assert.equal(data.receipt.preStateHash,p.state);
      assert.equal(data.receipt.proposalHash,a.action);assert(matches(data.receipt.journalHash));
      assert.deepEqual(coordinateSource(data),{kind,ref});assert(checkedEndingCheckpoint(data.receipt));
    }else if(kind==='player_draft'){
      assert.equal(data.root,graph.root);assert.equal(data.receipt.previousJournalHash,p.journal);
      assert.equal(data.receipt.proposalHash,a.action);assert(matches(data.receipt.journalHash));assert(data.playerDraft);
      assert.equal(data.playerDraft.ruleAction,hash(data.receipt.action));
    }else if(kind==='search_deployment'){
      const generator=ref==='original-table-deployment/index.public.json'?data.autonomous:data.group.automatic;
      assert.equal(data.binding,graph.binding);assert.equal(generator.parent,p.journal);
      assert.equal(a.kind,'deploy');assert(generator.attempts.some(t=>t.action===a.action&&matches(t.receipt)));
    }else if(kind==='search_continuation'){
      assert.equal(data.root,graph.root);assert.equal(data.binding,graph.binding);
      assert(data.lines.some(l=>l.steps.slice(1).some(s=>s.parent===p.journal&&s.action===a.action&&matches(s.journal))));
    }else{
      assert(['search_scoring_move','search_counter_response'].includes(kind));
      assert.equal(data.root,graph.root);assert.equal(data.binding,graph.binding);assert.equal(data.parent,p.journal);
      assert.equal(!!data.referenceReply,kind==='search_counter_response');
      assert(data.attempts.some(t=>t.status==='signed'&&t.action===a.action&&matches(t.journal)));
    }
    sourceCounts[kind]=(sourceCounts[kind]??0)+1;
  }
}
const coldValues=new Map(),used=new Set(),parents=new Map(),cached=new Map();
const zero=[0n,1n],one=[1n,1n];
function fraction(n,d){
  assert(d>0n&&n>=0n);
  let a=n,b=d;
  while(b){const r=a%b;a=b;b=r;}
  return [n/a,d/a];
}
const plus=(a,b)=>fraction(a[0]*b[1]+b[0]*a[1],a[1]*b[1]);
const weight=(a,n,d)=>fraction(a[0]*BigInt(n),a[1]*BigInt(d));
const atMost=(a,b)=>a[0]*b[1]<=b[0]*a[1];
const display=a=>a[0]+'/'+a[1];
const sides=['player1','player2'];
const gaps={frontiers:0,openMenus:0,partialDice:0},terminalRulingsPending=[];
function receipt(ref,id){
  const [file,section]=ref.split('#');
  assert(/^(?:[a-z0-9.-]+\/)*[a-z0-9.-]+\.json$/.test(file)&&!file.includes('..'));
  const data=cached.get(file)??JSON.parse(fs.readFileSync(new URL(file,folder)));
  if(section)cached.set(file,data);
  if(section&&/^original-graph-requests\/[a-f0-9]{64}\.json$/.test(file)){
    const index=/^signed-parent-(0|[1-9]\d*)$/.exec(section);assert(index);
    const parents=data.signedParents??(data.signedParent?[data.signedParent]:[]);
    const r=parents[Number(index[1])];assert.equal(r?.journalHash,id);return r;
  }
  if(file==='score-opening-comparison.public.json')return data[section].receipts.find(r=>r.journalHash===id);
  if(file==='original-opening-replies.public.json')return data.groups[section].receipts.find(r=>r.journalHash===id);
  if(file.startsWith('original-table-deployment/')&&file.endsWith('.replies.json')){
    if(section==='finish'){assert.equal(data.finish.journalHash,id);return data.finish;}
    assert.equal(section,'replies');return data.group.receipts.find(r=>r.journalHash===id);
  }
  if(file==='ending-orders.public.json')return data.receipts.find(r=>r.journalHash===id);
  return data.receipt??data;
}
function checkEdge(p,a,edge){
  const r=receipt(edge.ref,edge.child),child=rows.get(edge.child);assert(r&&child);
  const {audit,journalHash,refereeSignature,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(journalHash,edge.child);assert.equal(r.matchBindingHash,graph.binding);
  assert.equal(r.previousJournalHash,p.journal);assert.equal(r.preStateHash,p.state);assert.equal(r.postStateHash,child.state);
  assert.equal(r.preStateRevision,p.revision);assert.equal(r.postStateRevision,child.revision);assert.equal(child.revision,p.revision+1);
  assert.equal(r.applyingSeatKey,p.side);assert.equal(r.proposalHash,a.action);assert.equal(hash(r.proposal),a.action);
  assert.equal(r.action.actionType,a.kind);assert.equal(r.action.pieceId??null,a.unit);
  if(a.ability)assert.equal(a.ability,r.action.abilityName);
  const points=r.events.filter(e=>e.type==='mission_victory_points_scored');
  if(points.length)scored.set(r.journalHash,points.map(e=>({round:e.round,hand:r.postStateRevision,journal:r.journalHash,scores:e.resultingScores})));
  let total=1,n=1,outcome='forced';
  if(r.chanceReveal){
    const {spec,reveals}=r.chanceReveal;
    if(spec.kind==='fixed_roll_sequence'&&spec.faces===6&&Number.isSafeInteger(6**spec.count)){
      assert.equal(reveals.length,spec.count);assert(reveals.every(x=>Number.isInteger(x.outcome)&&x.outcome>=1&&x.outcome<=6));
      total=6**spec.count;outcome='d6-'+reveals.map(x=>x.outcome).join('-');
    }else{n=0;outcome='unknown';}
  }
  assert.equal(edge.outcome,outcome);assert.equal(a.total,total);assert.equal(edge.weight,n);
  const leaf=endings.get(edge.child),checks=r.events.filter(e=>e.type==='mission_end_game_checked'&&e.terminal);
  if(checks.length===1){
    assert(leaf,'Signed ending omitted from the index');const e=checks[0];assert.equal(e.round,leaf.round);assert.equal(e.reason,leaf.reason);
    if(leaf.outcome!=='unknown'){
      const declared=e.result==='draw'&&e.winnerSideKey==null?'draw':e.result==='win'?e.winnerSideKey:null;
      assert.equal(leaf.outcome,declared);
    }
  }else if(leaf)terminalRulingsPending.push(edge.child);
  assert(!used.has(edge.child));used.add(edge.child);parents.set(edge.child,p.journal);
}
for(const live of graph.liveEndingEdges??[]){
  const r=receipt(live.ref,live.journal);
  assert.equal(r.journalHash,live.journal);assert.equal(r.previousJournalHash,live.parent);assert.equal(r.postStateRevision,live.hand);
  const verified=checkedEndingCheckpoint(r);assert(verified);assert.equal(live.checkpoint,verified.checkpoint);
  if(verified.terminal)assert.equal(verified.terminal.outcome,endings.get(live.journal).outcome);
}
const certifiedMenus=new Map();
function verifyDeclaredMenu(p){
  let actions;
  if(p.nativeMenuEvidence==='ending-tree/root-menu.json'){
    const origin=receipt(p.actions[0].outcomes[0].ref,p.actions[0].outcomes[0].child);
    const packet=endingMenuPacket(origin);assert(packet);actions=packet.moves.map(o=>hash(o.proposal));
  }else if(p.nativeMenuEvidence===originalMenuRef(p.journal)){
    const certificate=readOriginalMenu(p.journal);assert(certificate);
    const witness=certificate.witness,action=p.actions.find(a=>a.action===witness.proposalHash);
    const signed=action?.outcomes.find(o=>o.child===witness.journalHash);assert(signed);
    const r=receipt(signed.ref,signed.child);assert.equal(r.legalSpaceHash,certificate.menu.legalSpace);
    assert.equal(r.previousJournalHash,p.journal);assert.equal(r.preStateHash,p.state);assert.equal(r.preStateRevision,p.revision);
    actions=certificate.actions;
  }else{
    const file=p.nativeMenuEvidence,hit=/^ending-tree\/case-([a-f0-9]{64})\.json$/.exec(file);assert(hit);
    if(!certifiedMenus.has(file)){
      const proof=JSON.parse(fs.readFileSync(new URL(file,folder)));
      const witness=JSON.parse(fs.readFileSync(new URL('steps/'+(proof.revision+1)+'.json',folder))).receipt;
      const packet=endingTreePacket(hit[1],witness),menus=new Map();
      function visit(node){
        if(node.terminal||node.open)return;
        menus.set(node.menu.journal,checkedMenu(node.menu,packet.spaces[node.menu.journal]));
        for(const branch of node.branches)visit(branch.child);
      }
      visit(packet.proof.tree);certifiedMenus.set(file,menus);
    }
    const options=certifiedMenus.get(file).get(p.journal);assert(options);actions=options.map(o=>hash(o.proposal));
  }
  assert.deepEqual([...actions].sort(),[...p.declaredLegalActions].sort());
  assert(p.actions.every(a=>actions.includes(a.action)));assert.equal(p.untriedLegalActions,actions.length-p.actions.length);
  if(p.menu==='verified_finite')assert.equal(p.untriedLegalActions,0);
}
for(const p of [...rows.values()].sort((a,b)=>b.revision-a.revision)){
  const fork=forks.get(p.journal),actions=new Map(),leaf=endings.get(p.journal);
  if(p.nativeMenuEvidence)verifyDeclaredMenu(p);
  if(p.openingMenu){
    const m=p.openingMenu,space=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),p.journal).space;
    assert.equal(m.ref,'opening-menu-scans/'+p.journal+'.json');assert.equal(space.stateHash,p.state);assert.equal(space.sideKey,p.side);
    assert.equal(m.legalSpace,space.legalSpaceHash);assert.equal(m.finite,space.finiteActions.length);
    assert.deepEqual(m.domains,space.parameterDomains.map(d=>({kind:d.actionType,ability:d.abilityName??null,unit:d.pieceId??null,source:d.sourceInstanceId??null})));
    for(const a of p.actions)for(const e of a.outcomes)assert.equal(receipt(e.ref,e.child).legalSpaceHash,m.legalSpace);
  }
  if(p.actions.length){
    assert(['open','verified_singleton','verified_finite'].includes(p.menu));assert(sides.includes(p.side));
    if(p.menu==='open')gaps.openMenus++;
    if(p.menu==='verified_singleton'){assert.equal(p.actions.length,1);assert.equal(p.onlyAction,p.actions[0].action);}
    if(p.menu==='verified_finite')assert.deepEqual([...p.legalActions].sort(),p.actions.map(a=>a.action).sort());
    assert.equal(!!fork,p.actions.length>=2);
    for(const a of p.actions){
      assert(!actions.has(a.action));assert(a.total>0);
      const covered=a.outcomes.reduce((x,e)=>x+e.weight,0);
      assert.equal(a.missing,a.total-covered);assert(a.missing>=0);if(a.missing)gaps.partialDice++;
      assert.equal(new Set(a.outcomes.map(e=>e.outcome)).size,a.outcomes.length);
      for(const e of a.outcomes)checkEdge(p,a,e);
      checkInputSources(p,a);
      const value={};
      for(const side of sides){
        let lo=zero,hi=weight(one,a.missing,a.total);
        for(const e of a.outcomes){
          const child=coldValues.get(e.child)[side];
          lo=plus(lo,weight(child[0],e.weight,a.total));hi=plus(hi,weight(child[1],e.weight,a.total));
        }
        assert(atMost(lo,hi)&&atMost(hi,one));value[side]=[lo,hi];
        if(a.bounds)assert.deepEqual(a.bounds[side],[display(lo),display(hi)]);
        if(fork)assert.deepEqual(fork.choices.find(c=>c.action===a.action)[side],[display(lo),display(hi)]);
      }
      actions.set(a.action,value);
    }
  }else if(leaf){assert.equal(p.menu,'terminal');assert.equal(leaf.state,p.state);}
  else{assert.equal(p.menu,'frontier');gaps.frontiers++;}
  const v={};
  for(const side of sides){
    if(!actions.size){
      const w=leaf?.outcome??'unknown';assert(['player1','player2','draw','unknown'].includes(w));
      const val=w===side?one:zero;v[side]=w==='unknown'?[zero,one]:[val,val];continue;
    }
    const candidates=[...actions.values()].map(a=>a[side]);
    if(p.menu==='open')candidates.push([zero,one]);
    v[side]=[0,1].map(i=>candidates.map(x=>x[i]).reduce((a,b)=>atMost(a,b)===(p.side===side)?b:a));
    if(fork)assert.deepEqual(v[side].map(display),fork[side]);
  }
  for(const a of p.actions){
    const optimal=sides.filter(side=>{
      const others=[...actions].filter(([key])=>key!==a.action).map(([,value])=>value[side]);
      if(p.menu==='open')others.push([zero,one]);
      const [lo,hi]=actions.get(a.action)[side];
      return others.every(([otherLo,otherHi])=>p.side===side?atMost(otherHi,lo):atMost(hi,otherLo));
    });
    if(a.bestFor)assert.deepEqual(a.bestFor,optimal);
    if(fork)assert.deepEqual(fork.choices.find(c=>c.action===a.action).bestFor??[],optimal);
  }
  if(p.bounds)for(const side of sides)assert.deepEqual(p.bounds[side],v[side].map(display));
  coldValues.set(p.journal,v);
}
assert.equal(rows.size,graph.nodes);assert.equal(used.size,graph.edges);
for(const line of finiteRouteSources.values()){
  const original=rows.get(line.parent);assert.deepEqual([...line.legal].sort(),[...original.declaredLegalActions].sort());
  assert(line.legal.includes(line.action));
  let at=line.parent;
  for(const [i,s] of line.steps.entries()){
    if(!rows.has(s.journal))break; // The worker can append steps after this graph was published.
    assert.equal(parents.get(s.journal),at);assert.equal(s.parent,at);assert.equal(rows.get(s.journal).state,s.state);
    if(!i)assert.equal(s.action,line.action);at=s.journal;
  }
  const source=line.sourceEnding;
  if(source){
    const end=endings.get(source.journal);assert.equal(end?.outcome,source.outcome);assert.equal(end.revision,source.hand);
    let id=source.journal;while(id!==source.child){assert(parents.has(id));id=parents.get(id);}
    assert.equal(parents.get(id),line.parent);
  }
}
for(const line of graph.finiteEndingRoutes??[]){
  const doc=finiteRouteSources.get(line.file);assert(doc);
  assert.equal(line.parent,doc.parent);assert.equal(line.action,doc.action);assert.equal(line.child,doc.steps[0].journal);
  assert.deepEqual(line.source,doc.sourceEnding);assert(doc.steps.some(s=>s.journal===line.head));
  if(line.end){assert.equal(line.end,line.head);assert(endings.has(line.end));}
  let id=line.head;
  while(id!==line.child){assert(parents.has(id));id=parents.get(id);}
  assert.equal(parents.get(id),line.parent);
}
assert.equal(rows.size,parents.size+1);assert(!parents.has(graph.root));
for(const id of rows.keys())assert(id===graph.root||parents.has(id));
assert.deepEqual(gaps,graph.gaps);assert.equal(rows.get(graph.root).state,graph.rootState);
for(const card of graph.replyScorecards??[]){
  const req=JSON.parse(fs.readFileSync(new URL('original-reply-requests/'+card.task+'.json',folder)));
  assert.equal(req.task,card.task);assert.equal(req.root,graph.root);assert.equal(req.reply,card.reply);
  assert(card.rounds.length&&card.rounds.at(-1).journal===card.head);
  const path=[];
  for(let id=card.head;id!==card.reply;id=parents.get(id)){assert(parents.has(id));path.push(id);}
  assert.deepEqual(path.reverse().flatMap(id=>scored.get(id)??[]),card.rounds);
}
// Check the comparison shown at the opening against each parent's independently verified edge.
const menuRows=Object.entries(graph.openingReplyMenus??{}).flatMap(([opening,menus])=>menus.map(menu=>({opening,menu})));
const checkedReplies=new Map();
for(const {opening,menu} of menuRows){
  assert.equal(parents.get(menu.placement),graph.root);
  assert(rows.get(graph.root).actions.some(a=>a.action===opening&&a.outcomes.some(o=>o.child===menu.placement)));
  if(menu.finish){assert.equal(menu.parent,menu.finish);assert.equal(parents.get(menu.finish),menu.placement);}
  else assert.equal(menu.parent,menu.placement);
  const p=rows.get(menu.parent);assert.equal(menu.hand,p.revision+1);
  const saved=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),menu.parent);
  if(saved){
    const space=saved.space;assert.equal(saved.state,p.state);assert.equal(space.stateRevision,p.revision);
    assert.equal(space.matchBindingHash,graph.binding);assert.equal(space.sideKey,menu.side);
    assert.equal(space.finiteActions.length,menu.finite);assert.equal(space.parameterDomains.length,menu.domains);
  }
  if(p.side!==null)assert.equal(menu.side,p.side);
  else{
    // Older graphs left the owner empty until the first outgoing receipt was added.
    assert(saved);assert.equal(p.menu,'frontier');assert.equal(p.actions.length,0);assert.equal(menu.replies.length,0);
  }
  for(const reply of menu.replies){
    const a=p.actions.find(x=>x.action===reply.action),edge=a?.outcomes.find(o=>o.child===reply.receipt);assert(edge);
    const r=receipt(edge.ref,edge.child),act=r.action;
    assert.equal(reply.input,hash([r.applyingSeatKey,act.actionType,act.pieceId??null,act.phase,act.executorId,act.executorVersion,
      r.proposal.kind==='finite'?act:r.proposal]));
    assert.equal(reply.kind,act.actionType);assert.equal(reply.unit,act.pieceId??null);
    if(reply.kind==='deploy')assert.deepEqual(reply.parameters,r.proposal.parameters);
    for(const side of sides)assert.deepEqual(reply[side],a.bounds[side]);
    if(reply.continuation){
      const task=reply.continuation.task;assert(/^[a-f0-9]{64}$/.test(task));
      const req=JSON.parse(fs.readFileSync(new URL('original-reply-requests/'+task+'.json',folder)));
      assert.equal(req.root,graph.root);assert.equal(req.binding,graph.binding);assert.equal(req.placement,menu.placement);
      assert.equal(req.reply,r.journalHash);assert.equal(task,hash(['original-opening-reply-to-terminal-v1',graph.binding,graph.root,menu.placement,req.reply]));
    }
    const f=reply.line?.frontier;
    if(f){
      assert(reply.line.terminal&&endings.has(reply.line.journal));assert(f.hand>menu.hand);
      let id=reply.line.journal;
      while(id!==f.child){const p=rows.get(parents.get(id));assert(p);assert(sides.every(k=>p.bounds[k][0]===p.bounds[k][1]));id=p.journal;}
      assert.equal(parents.get(f.child),f.parent);
      const p=rows.get(f.parent);assert(sides.some(k=>p.bounds[k][0]!==p.bounds[k][1]));
      assert.equal(p.side,f.side);assert.equal(p.revision+1,f.hand);assert.equal(f.step,p.revision-rows.get(graph.root).revision);
      assert.equal(f.legal,p.declaredLegalActions?.length??(p.menu==='verified_singleton'?1:p.menu==='verified_finite'?p.actions.length:null));
      assert.equal(f.tried,p.actions.length);assert.equal(f.exact,p.actions.filter(a=>sides.every(k=>a.bounds[k][0]===a.bounds[k][1])).length);
    }
    checkedReplies.set(r.journalHash,{opening,menu,reply});
  }
}
let sharedDeployments=0;
for(const {menu} of menuRows)for(const trial of menu.sharedDeployments??[]){
  const src=checkedReplies.get(trial.sourceReply);assert(src);
  assert.equal(src.menu.parent,trial.sourceParent);assert.equal(src.menu.placement,trial.sourcePlacement);
  assert.equal(src.opening,trial.sourceAction);assert.notEqual(src.menu.placement,menu.placement);
  assert.equal(src.reply.input,trial.input);assert.equal(src.reply.kind,'deploy');
  if(trial.status!=='verified'){assert(['rejected','unavailable','chance_pending'].includes(trial.status));assert(!trial.reply&&!trial.tasks);continue;}
  const dst=checkedReplies.get(trial.reply);assert.equal(dst.menu.parent,menu.parent);assert.equal(dst.reply.input,src.reply.input);
  assert.equal(dst.reply.unit,src.reply.unit);assert.deepEqual(dst.reply.parameters,src.reply.parameters);
  if(trial.tasks){assert.equal(trial.tasks.source,src.reply.continuation?.task);assert.equal(trial.tasks.target,dst.reply.continuation?.task);}
  sharedDeployments++;
}
const root=coldValues.get(graph.root);
for(const side of sides)assert.deepEqual(root[side].map(display),graph[side]);
const result={openingReplyReceipts:checkedReplies.size,sharedDeployments,binding:graph.binding,root:graph.root,graphSha256:createHash('sha256').update(bytes).digest('hex'),verifiedThrough:graph.verifiedThrough,
  verifiedJournal:graph.verifiedJournal,nodes:rows.size,edges:used.size,forks:forks.size,endings:endings.size,gaps,
  player1:root.player1.map(display),player2:root.player2.map(display),allForkIntervalsMatched:true,allBestActionLabelsMatched:graph.coverage.every(p=>p.actions.every(a=>Array.isArray(a.bestFor))),allPublishedNodeAndActionBoundsMatched:graph.coverage.every(p=>p.bounds&&p.actions.every(a=>a.bounds)),terminalRulingsPending,verifiedInputSources:sourceCounts,trainingTruth:false};
writeJson(new URL('original-action-graph-audit.public.json',folder),result);
console.log(JSON.stringify(result));
