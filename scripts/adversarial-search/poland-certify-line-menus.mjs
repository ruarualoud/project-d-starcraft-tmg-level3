import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseArgs} from 'node:util';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {originalGraph,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {originalMenuRef,readOriginalMenu,saveOriginalMenu} from './poland-original-menu-proof.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {endingMenu} from './poland-ending-menu.mjs';

import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {terminalDecisionFrontier} from './poland-terminal-coverage.mjs';
import {restoreOriginalReply} from './poland-original-reply-replay.mjs';
import {savedDecisionSpace,saveDecisionSpace} from './poland-decision-space.mjs';

const match=new URL('equipped-match/',directory),scans=new URL('terminal-menu-scans/',match);
function scanFile(parent){assert(/^[a-f0-9]{64}$/.test(parent));return new URL(parent+'.json',scans);}
export function nextTerminalMenuProbe(graph=originalGraph(),{preferAncestors=false}={}){
  if(!graph)return null;
  const frontier=terminalDecisionFrontier(graph.data);
  const needsProbe=row=>{
    if(row.legal!==null||fs.existsSync(new URL(originalMenuRef(row.parent),match)))return false;
    const file=scanFile(row.parent);
    if(!fs.existsSync(file))return true;
    const scan=JSON.parse(fs.readFileSync(file));
    assert.equal(scan.binding,graph.data.binding);assert.equal(scan.root,graph.data.root);assert.equal(scan.parent,row.parent);
    return !['open_parameters','native_scope_open'].includes(scan.status);
  };
  const nearest=frontier.rows.sort((a,b)=>frontier.outcomeCounts[a.witnesses[0].outcome]-frontier.outcomeCounts[b.witnesses[0].outcome]||
    b.hand-a.hand||a.parent.localeCompare(b.parent)).find(needsProbe);
  if(nearest&&!preferAncestors)return nearest;
  const ancestry=terminalDecisionFrontier(graph.data,{includeAncestors:true});
  const priority=row=>graph.rows.get(row.parent).actions.some(a=>a.kind==='choose_first_actor');
  const immediate=new Set(frontier.rows.map(row=>row.parent));
  const unresolved=ancestry.rows.filter(row=>row.legal===null&&!immediate.has(row.parent));
  // A witnessed initiative decision is inexpensive to enumerate across rounds.
  // Other menus remain eligible, in order of their distance from a witnessed ending.
  unresolved.sort((a,b)=>Number(priority(b))-Number(priority(a))||
    (priority(a)?a.hand-b.hand:(a.witnesses[0].hand-a.hand)-(b.witnesses[0].hand-b.hand))||a.parent.localeCompare(b.parent));
  const ancestor=unresolved.find(needsProbe);
  return ancestor?{...ancestor,scope:'terminal_ancestor'}:nearest??null;
}
// Work backwards from a signed ending along fully witnessed deterministic edges.
// A single observed action is only a candidate until the native menu confirms it.
export function nextTerminalTail(graph=originalGraph(),fork=null){
  if(!graph)return null;
  const exact=b=>['player1','player2'].every(k=>b[k][0]===b[k][1]);
  const evidence=new Map(),candidates=[];
  function knownMenu(p){
    if(!evidence.has(p.journal)){
      let legal=p.declaredLegalActions?.length??(p.menu==='verified_singleton'?1:p.menu==='verified_finite'?p.actions.length:null);
      legal??=readOriginalMenu(p.journal)?.actions.length??null;
      if(legal===null&&fs.existsSync(scanFile(p.journal))){
        const scan=JSON.parse(fs.readFileSync(scanFile(p.journal)));
        assert.equal(scan.root,graph.data.root);assert.equal(scan.binding,graph.data.binding);assert.equal(scan.state,p.state);
        if(['native_scope_open','open_parameters'].includes(scan.status))legal='open';
      }
      evidence.set(p.journal,legal);
    }
    return evidence.get(p.journal);
  }
  for(const end of graph.data.endings){
    if(!['player1','player2','draw'].includes(end.outcome))continue;
    let child=end.journal,first=null,missing=0;
    while(child!==graph.data.root){
      const {p,a,edge}=graph.parents.get(child);
      if(a.missing||a.total!==1||a.outcomes.length!==1||edge.outcome!=='forced'||edge.weight!==1)break;
      const legal=knownMenu(p);
      if(p.actions.length>1||Number.isInteger(legal)&&legal>1){
        if(first&&!exact(a.bounds)&&(!fork||fork===p.journal)){
          candidates.push({row:first,missing,closedSibling:p.actions.some(s=>exact(s.bounds)),finite:Number.isInteger(legal)});
        }
        break;
      }
      if(legal==='open')break;
      if(legal===null&&!exact(p.bounds)){
        missing++;
        first??={parent:p.journal,hand:p.revision+1,side:p.side,scope:'terminal_tail',
          witnesses:[{journal:end.journal,child,action:a.action}]};
      }
      child=p.journal;
    }
  }
  candidates.sort((a,b)=>Number(b.finite)-Number(a.finite)||Number(b.closedSibling)-Number(a.closedSibling)||
    a.missing-b.missing||b.row.hand-a.row.hand||a.row.parent.localeCompare(b.row.parent));
  return candidates[0]?.row??null;
}

export function* terminalMenuScans(){
  if(!fs.existsSync(scans))return;
  for(const name of fs.readdirSync(scans).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()){
    const record=JSON.parse(fs.readFileSync(new URL(name,scans)));
    assert.equal(name,record.parent+'.json');yield record;
  }
}
export function checkedTerminalMenuScans(graph){
  const rows=new Map(graph.coverage.map(p=>[p.journal,p])),parents=new Map(),ends=new Set(graph.endings.map(e=>e.journal));
  for(const p of rows.values())for(const a of p.actions)for(const e of a.outcomes)parents.set(e.child,p.journal);
  const evidence=[];
  for(const s of terminalMenuScans()){
    const name=s.parent+'.json';
    assert.equal(s.root,graph.root);assert.equal(s.binding,graph.binding);
    if(!ends.has(s.sourceEnding)||!parents.has(s.sourceChild))continue;
    const p=rows.get(s.parent);assert.equal(p.revision+1,s.hand);assert.equal(p.state,s.state);
    assert.equal(parents.get(s.sourceChild),s.parent);assert(p.actions.some(a=>a.action===s.sourceAction&&a.outcomes.some(o=>o.child===s.sourceChild)));
    let id=s.sourceEnding;while(id!==s.sourceChild){assert(parents.has(id));id=parents.get(id);}
    const pack=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),s.parent);
    assert.equal(pack.space.legalSpaceHash,s.legalSpace);assert.equal(pack.space.stateHash,p.state);assert.equal(pack.space.sideKey,s.side);
    assert.equal(pack.space.finiteActions.length,s.finite);assert.deepEqual(pack.space.parameterDomains.map(d=>[d.domainId,d.actionType,d.pieceId]),s.domains.map(d=>[d.id,d.kind,d.unit]));
    if(s.status==='certified'){const proof=readOriginalMenu(s.parent);assert.equal(proof.ref,s.proof);assert.equal(proof.actions.length,s.legal);}
    else{assert(['open_parameters','native_scope_open'].includes(s.status));assert.equal(s.legal,null);}
    const witness=indexedOriginalReceipt(graph.root,s.sourceChild);
    assert.equal(witness.previousJournalHash,s.parent);assert.equal(witness.preStateHash,s.state);
    const {round,phase}=witness.preGameClock;
    if(s.round!==undefined){assert.equal(s.round,round);assert.equal(s.phase,phase);}
    evidence.push({...s,round,phase,file:'terminal-menu-scans/'+name});
  }
  return evidence;
}
function readMenuPosition(graph,journal,child,room){
  const parent=graph.rows.get(journal),witness=indexedOriginalReceipt(graph.data.root,child);
  assert.equal(witness.previousJournalHash,journal);
  const link=graph.parents.get(journal),ref=link?.edge.ref.split('#')[0];
  let env;
  if(ref){
    const prev=indexedOriginalReceipt(graph.data.root,journal);
    const candidates=['ending-tree/positions/'+journal+'.deflate','original-opening-reply-positions/'+journal+'.deflate'];
    if(/^original-score-lines\/[a-f0-9]{64}\/[1-9]\d*\.json$/.test(ref))candidates.unshift(ref.replace(/\.json$/,'.deflate'));
    if(/^original-table-deployment\/[a-f0-9]{64}\.json$/.test(ref))candidates.unshift(ref.replace(/\.json$/,'.deflate'));
    for(const file of candidates){
      env=readVerifiedPosition(room.engine,room.initial,prev,new URL(file,match));if(env)break;
    }
  }
  env??=restoreOriginalReply({branch:{job:graph.data.root,leaf:child,step:parent.revision-graph.rows.get(graph.data.root).revision}},room);
  assert.equal(env.journalHeadHash,journal);assert.equal(env.stateHash,witness.preStateHash);
  const decision=room.menu(env);assert.equal(decision.side,witness.applyingSeatKey);assert.equal(decision.space.legalSpaceHash,witness.legalSpaceHash);
  return {env,decision,witness};
}
async function probeFrontier(graph,row,room){
  const via=row.witnesses[0],{env,decision,witness}=readMenuPosition(graph,row.parent,via.child,room);
  assert.equal(witness.proposalHash,via.action);
  const plan=endingMenu(room,env,decision),proof=await saveOriginalMenu(plan,witness);
  await saveDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),env,decision);
  const result={binding:graph.data.binding,root:graph.data.root,parent:row.parent,state:env.stateHash,hand:row.hand,side:row.side,
    scope:row.scope??'terminal_frontier',round:witness.preGameClock.round,phase:witness.preGameClock.phase,
    sourceEnding:via.journal,sourceChild:via.child,sourceAction:via.action,legalSpace:witness.legalSpaceHash,
    status:proof?'certified':plan.menu.covered?'open_parameters':'native_scope_open',legal:proof?.actions.length??null,
    finite:plan.menu.finite.length,domains:plan.menu.domains.map(d=>({id:d.id,kind:d.kind,unit:d.piece})),
    proof:proof?.ref??null,trainingTruth:false};
  writeJson(scanFile(row.parent),result,{flush:true});
  console.log('Original terminal frontier',row.hand,result.status,result.legal??'open',row.parent);
}
const openingScans=new URL('opening-menu-scans/',match);
function openingScanFile(parent){assert(/^[a-f0-9]{64}$/.test(parent));return new URL(parent+'.json',openingScans);}

function edgeLockDomain(d){
  return d.definitionId==='card:orbital_command/comsat-station-any@1'&&
    d.actionType==='resolve_relocation_ability'&&d.parameterKind==='official_relocation_family_plan_v1'&&
    d.rulesTruth==='official_current_product_relocation_parameter_domain'&&
    d.parameterSchema?.required?.length===1&&d.parameterSchema.required[0]==='edgeSide'&&
    Array.isArray(d.parameterSchema.edgeSide?.enum);
}

export function nextOpeningMenuProbe(graph=originalGraph(),placement=null){
  if(!graph)return null;
  const root=graph.rows.get(graph.data.root),candidates=[];
  const placements=placement?new Set(Array.isArray(placement)?placement:[placement]):null;
  for(const action of root.actions){
    if(action.kind!=='deploy'||action.missing||action.outcomes.length!==1||action.outcomes[0].outcome!=='forced')continue;
    if(placements&&!placements.has(action.outcomes[0].child))continue;
    let parent=graph.rows.get(action.outcomes[0].child);
    while(parent?.actions.length){
      const proof=parent.declaredLegalActions??readOriginalMenu(parent.journal)?.actions;
      const known=proof??(parent.menu==='verified_singleton'?[parent.onlyAction]:
        parent.menu==='verified_finite'?parent.actions.map(a=>a.action):null);
      if(known){
        const a=parent.actions[0],e=a.outcomes[0];
        if(known.length!==1||parent.actions.length!==1||known[0]!==a.action||a.missing||a.total!==1||a.outcomes.length!==1||e.outcome!=='forced'||e.weight!==1)break;
        parent=graph.rows.get(e.child);continue;
      }
      const witness=parent.actions[0].outcomes[0].child;
      const file=openingScanFile(parent.journal),saved=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
      if(saved){assert.equal(saved.binding,graph.data.binding);assert.equal(saved.parent,parent.journal);}
      let needsScan=!saved||!(saved.scanVersion>=2);
      if(saved?.scanVersion===2){
        const archived=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),parent.journal);
        needsScan=!archived||archived.space.parameterDomains.some(edgeLockDomain);
      }
      if(needsScan){
        candidates.push({placement:action.outcomes[0].child,parent:parent.journal,child:witness,hand:parent.revision+1});
      }
      break;
    }
  }
  candidates.sort((a,b)=>a.hand-b.hand||a.parent.localeCompare(b.parent));
  return candidates[0]??null;
}

function openingAbilityInputs(domains){
  const inputs=[];
  for(const d of domains){
    const schema=d.parameterSchema;
    if(edgeLockDomain(d)){
      for(const edgeSide of schema.edgeSide.enum)inputs.push({d,parameters:{edgeSide},edgeSide});
    }else if(d.actionType==='resolve_reaction_family_ability'&&d.parameterKind==='official_reaction_family_choice_v1'&&
      d.rulesTruth==='official_current_product_reaction_parameter_domain'&&schema?.required?.length===1&&
      schema.required[0]==='paymentCardInstanceIds'&&Array.isArray(schema.paymentCardInstanceIds?.const)&&schema.followupTargetUnitId==null){
      inputs.push({d,parameters:{paymentCardInstanceIds:schema.paymentCardInstanceIds.const}});
    }
  }
  return inputs;
}

function sampleOpeningAbilities(graph,room,cold,env,decision,inputs){
  const study=studyFor(env,{},room),reactions=[],edgeLocks=[];
  for(const {d,parameters,edgeSide} of inputs){
    const proposal={kind:'parameterized',domainId:d.domainId,parameters};
    const samples=edgeSide?edgeLocks:reactions;
    const origin={domain:d.domainId,ability:d.abilityName,source:d.sourceInstanceId,action:hash(proposal),...(edgeSide?{edgeSide}:{})};
    const v=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal});
    if(!v.ok){samples.push({...origin,status:'rejected',reason:v.error?.code??v.reason});continue;}
    const core=v.preview.core;assert.deepEqual(core.proposal,proposal);
    if(core.result.chancePending){samples.push({...origin,status:'chance_pending'});continue;}
    const tag=edgeSide?'opening-edge-lock-':'opening-reaction-';
    const r=commitOriginalSample(study,env,decision,proposal,tag+env.journalHeadHash+'-'+core.proposalHash,v.preview);
    assert.equal(r.proposalHash,origin.action);assert.equal(r.action.actionType,d.actionType);assert.equal(r.action.abilityName,d.abilityName);
    const replay=cold.engine.replay({initialEnvelope:env,journal:[r]});assert(replay.ok,JSON.stringify(replay.error));
    assert.equal(replay.appliedCount,1);assert.equal(replay.envelope.stateHash,r.postStateHash);assert.equal(replay.envelope.journalHeadHash,r.journalHash);
    if(edgeSide){
      const other=decision.side==='player1'?'player2':'player1',locks=replay.envelope.state.board.deploymentEdgeLocks;
      assert(r.events.some(e=>e.type==='enemy_deployment_edge_locked'&&e.edgeSide===edgeSide&&e.expiresAt==='round_end'));
      assert(locks.some(l=>l.edgeSide===edgeSide&&l.sourceDefinitionId===d.definitionId&&l.sourceSideKey===decision.side&&
        l.targetSideKey===other&&l.roundApplied===env.state.round&&l.expiresAt==='round_end'));
    }
    saveVerifiedPosition(cold.engine,replay.envelope,new URL('ending-tree/positions/'+r.journalHash+'.deflate',match));
    const check=checkedEndingCheckpoint(r);assert(check);
    const req=saveOriginalChoice(graph,r);
    samples.push({...origin,status:'verified',hand:r.postStateRevision,parent:r.previousJournalHash,receipt:r.journalHash,
      state:r.postStateHash,checkpoint:check.checkpoint,task:req.task,terminal:check.terminal});
  }
  return {reactions,edgeLocks};
}

export function refreshReactionMenu(parent){
  const file=new URL('reaction-replies/'+parent+'.json',match);
  if(!fs.existsSync(file))return null;
  const proof=readOriginalMenu(parent);if(!proof)return null;
  const packet=JSON.parse(fs.readFileSync(file));
  assert.equal(proof.menu.journal,packet.parent);assert.equal(proof.menu.state,packet.state);
  assert.equal(proof.menu.binding,packet.binding);assert.equal(proof.menu.side,packet.side);
  const pass=indexedOriginalReceipt(packet.root,packet.pass);assert(pass&&proof.actions.includes(pass.proposalHash));
  const seen=new Set([pass.proposalHash]);
  for(const r of packet.reactions.filter(x=>x.status==='verified')){
    assert.equal(r.parent,parent);assert(proof.actions.includes(r.action));seen.add(r.action);
  }
  if(packet.legal!==proof.actions.length||packet.proof!==proof.ref||packet.visited!==seen.size){
    writeJson(file,{...packet,legal:proof.actions.length,proof:proof.ref,visited:seen.size},{flush:true});
  }
  return {legal:proof.actions.length,visited:seen.size,proof:proof.ref};
}
async function sampleRecordedReaction(parent){
  assert(/^[a-f0-9]{64}$/.test(parent));
  const graph=originalGraph(),p=graph.rows.get(parent);
  const pass=p?.actions.find(a=>a.kind==='pass_reaction_family_window');
  assert(pass?.outcomes.length,'A signed opportunity to pass is required');
  const room=restoreEquippedPolandRoom().room,cold=restoreEquippedPolandRoom({reuse:false}).room;
  const {decision,env,witness}=readMenuPosition(graph,parent,pass.outcomes[0].child,room);
  const window=env.state.pendingOfficialReactionWindow;assert(window?.triggerKind);
  const plan=endingMenu(room,env,decision),proof=await saveOriginalMenu(plan,witness);
  await saveDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),env,decision);
  const inputs=openingAbilityInputs(decision.space.parameterDomains).filter(i=>i.d.actionType==='resolve_reaction_family_ability');
  const {reactions}=sampleOpeningAbilities(graph,room,cold,env,decision,inputs);
  const dst=new URL('reaction-replies/',match);fs.mkdirSync(dst,{recursive:true});
  writeJson(new URL(parent+'.json',dst),{root:graph.data.root,binding:env.matchBindingHash,parent,state:env.stateHash,
    hand:p.revision+1,side:decision.side,trigger:window.triggerKind,pass:witness.journalHash,legal:proof?.actions.length??null,
    reactions,trainingTruth:false},{flush:true});
  refreshReactionMenu(parent);
  console.log(JSON.stringify({hand:p.revision+1,trigger:window.triggerKind,side:decision.side,legal:proof?.actions.length??null,reactions}));
}

async function scanOpeningMenus(budget,placement){
  fs.mkdirSync(openingScans,{recursive:true});
  const db=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',openingScans)));
  try{
    try{db.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)===5)return;throw e;}
    let room,cold;
    for(let i=0;i<budget;i++){
      const graph=originalGraph(),task=nextOpeningMenuProbe(graph,placement);if(!task)break;
      room??=restoreEquippedPolandRoom().room;
      const {decision,env,witness}=readMenuPosition(graph,task.parent,task.child,room);
      const plan=endingMenu(room,env,decision),proof=await saveOriginalMenu(plan,witness);
      await saveDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),env,decision);
      const inputs=openingAbilityInputs(decision.space.parameterDomains);
      let samples={reactions:[],edgeLocks:[]};
      if(inputs.length){
        cold??=restoreEquippedPolandRoom({reuse:false}).room;samples=sampleOpeningAbilities(graph,room,cold,env,decision,inputs);
      }
      writeJson(openingScanFile(task.parent),{scanVersion:3,...samples,root:graph.data.root,binding:graph.data.binding,...task,
        state:env.stateHash,side:decision.side,legalSpace:witness.legalSpaceHash,
        status:proof?'certified':plan.menu.covered?'open_parameters':'native_scope_open',legal:proof?.actions.length??null,
        finite:decision.space.finiteActions.length,domains:decision.space.parameterDomains.length,proof:proof?.ref??null,trainingTruth:false},{flush:true});
      console.log('Opening',task.hand,decision.side,proof?.actions.length??'open',task.parent);
    }
  }finally{db.close();}
}

async function scanFrontier(budget,{tailsOnly=false,fork=null}={}){
  fs.mkdirSync(scans,{recursive:true});
  const db=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',scans)));
  try{
    try{db.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)===5)return;throw e;}
    let room;
    for(let n=0;n<budget;n++){
      const graph=originalGraph();
      let row;
      if(!tailsOnly&&n===0)row=nextTerminalMenuProbe(graph,{preferAncestors:true});
      row??=nextTerminalTail(graph,fork);
      if(!row&&!tailsOnly&&n>0)row=nextTerminalMenuProbe(graph,{preferAncestors:n%2===0});
      if(!row)break;
      room??=restoreEquippedPolandRoom().room;await probeFrontier(graph,row,room);
    }
  }finally{db.close();}
}

async function certifyLine(values){
  assert(/^[a-f0-9]{64}$/.test(values.line));
  const from=Number(values.from),through=Number(values.through);
  assert(Number.isSafeInteger(from)&&Number.isSafeInteger(through)&&from>0&&through>=from);
  const folder=new URL('equipped-match/original-score-lines/'+values.line+'/',directory);
  const read=name=>JSON.parse(fs.readFileSync(new URL(name,folder)));
  const status=read('status.public.json'),graph=originalGraph();
  assert.equal(status.task,values.line);assert.equal(graph.data.binding,status.binding);
  assert(from>=status.steps[0].revision&&through<status.revision);
  let room;
  for(let revision=through;revision>=from;revision--){
    const previous=read(revision+'.json').receipt,witness=read((revision+1)+'.json').receipt;
    const parent=graph.rows.get(previous.journalHash);
    assert(parent&&parent.revision===revision&&parent.state===previous.postStateHash);
    assert.equal(witness.previousJournalHash,parent.journal);
    assert(indexedOriginalReceipt(graph.data.root,witness.journalHash));
    if(parent.nativeMenuEvidence||readOriginalMenu(parent.journal))continue;
    room??=restoreEquippedPolandRoom().room;
    const env=readVerifiedPosition(room.engine,room.initial,previous,new URL(revision+'.deflate',folder));
    assert(env,'Missing verified original position');
    const decision=room.menu(env);
    assert.equal(decision.side,witness.applyingSeatKey);assert.equal(decision.space.legalSpaceHash,witness.legalSpaceHash);
    const menu=await saveOriginalMenu(endingMenu(room,env,decision),witness);
    if(menu)refreshReactionMenu(parent.journal);
    console.log('Original position',revision,'legal choices',menu?.actions.length??'open',parent.journal);
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const {values}=parseArgs({options:{'reaction-at':{type:'string'},'opening-prefixes':{type:'string'},placement:{type:'string',multiple:true},frontier:{type:'string'},'ending-tails':{type:'string'},fork:{type:'string'},line:{type:'string'},from:{type:'string'},through:{type:'string'}}});
  if(values['reaction-at']!==undefined){
    assert.equal(Object.keys(values).length,1);await sampleRecordedReaction(values['reaction-at']);
  }else if(values['opening-prefixes']!==undefined){
    const budget=Number(values['opening-prefixes']);assert(Number.isSafeInteger(budget)&&budget>0&&Object.keys(values).every(k=>['opening-prefixes','placement'].includes(k)));
    if(values.placement)assert(values.placement.every(p=>/^[a-f0-9]{64}$/.test(p)));
    await scanOpeningMenus(budget,values.placement);
  }else if(values['ending-tails']!==undefined){
    assert(Object.keys(values).every(k=>['ending-tails','fork'].includes(k)));
    const budget=Number(values['ending-tails']);assert(Number.isSafeInteger(budget)&&budget>0);
    if(values.fork)assert(/^[a-f0-9]{64}$/.test(values.fork));
    await scanFrontier(budget,{tailsOnly:true,fork:values.fork});
  }else if(values.fork)throw Error('fork requires --ending-tails');
  else if(values.placement)throw Error('placement requires --opening-prefixes');
  else if(values.frontier!==undefined){
    assert(!values.line&&!values.from&&!values.through&&/^[1-9]\d*$/.test(values.frontier));
    const budget=Number(values.frontier);assert(Number.isSafeInteger(budget));await scanFrontier(budget);
  }else await certifyLine(values);
}
