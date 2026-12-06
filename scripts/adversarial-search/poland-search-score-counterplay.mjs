import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {originalGraph,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {knownOriginalTransition,commitOriginalSample} from './poland-original-transition.mjs';
import {saveVerifiedPosition,readVerifiedPosition} from './poland-verified-positions.mjs';
import {rollKernel} from './poland-regress.mjs';
import {endingMenu} from './poland-ending-menu.mjs';
import {saveOriginalMenu} from './poland-original-menu-proof.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';

const match=new URL('equipped-match/',directory),store=new URL('score-counterplay/',match);
const spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
const read=url=>JSON.parse(fs.readFileSync(url));
const ledger=parent=>new URL(parent+'.json',store);
const checkpoint=journal=>new URL('ending-tree/positions/'+journal+'.deflate',match);
const finite=f=>({kind:'finite',actionKey:f.actionKey});
function lossWitness(graph,p){
  const other=p.side==='player1'?'player2':'player1';
  const losing=p.actions.find(a=>a.kind==='pass'&&a.bounds[other][0]==='1/1'&&a.missing===0);
  if(!losing)return null;
  const starts=new Set(losing.outcomes.map(o=>o.child));
  for(const end of graph.data.endings.filter(t=>t.outcome===other).sort((a,b)=>a.revision-b.revision||a.journal.localeCompare(b.journal))){
    const route=[];let id=end.journal;
    while(graph.rows.get(id).revision>p.revision){route.push(id);id=graph.parents.get(id).p.journal;}
    if(id!==p.journal||!starts.has(route.at(-1)))continue;
    for(const id of route){
      if(graph.parents.get(id).a.kind!=='determine_current_product_mission_marker_control')continue;
      const r=indexedOriginalReceipt(graph.data.root,id);
      const event=r.events.find(e=>e.type==='mission_marker_control_determined'&&e.round===end.round);
      if(!event)continue;
      return {pass:losing.action,end:end.journal,winner:end.outcome,scores:end.scores,control:id,
        markers:event.markerResults.filter(m=>m.isActivated&&m.nextControlSideKey!==p.side).map(m=>({number:m.markerNumber,owner:m.nextControlSideKey}))};
    }
  }
  return null;
}
export function nextScoreResponse(limit=1){
  if(!fs.existsSync(store))return null;
  const graph=originalGraph();let next=null;
  for(const name of fs.readdirSync(store).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()){
    const doc=read(new URL(name,store)),owner=graph.rows.get(doc.parent)?.side;
    for(const line of doc.lines){
      if(!line.terminal||!line.control||!graph.rows.has(line.control.journal))continue;
      const reply=line.steps.find(s=>s.side!==owner);if(!reply||!graph.rows.has(reply.journal))continue;
      const ref=doc.parent+'-'+line.action+'.replies.json',file=new URL(ref,store);
      const work=fs.existsSync(file)?read(file):null;
      if(work?.exhausted||(work?.accepted.length??0)>=limit)continue;
      const attempts=work?.attempts.length??0;
      if(!next||attempts<next.attempts)next={doc,line,reply,file,ref,attempts};
    }
  }
  return next;
}

export function nextScoreCounterplay(limit=Infinity){
  if(fs.existsSync(store))for(const name of fs.readdirSync(store).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()){
    const doc=read(new URL(name,store));
    if(doc.lines.some(l=>l.status==='running'))return doc.parent;
  }
  const graph=originalGraph(),status=new URL('fixed-pair-progress.public.json',match);
  if(!graph||!fs.existsSync(status))return null;
  const report=read(status);assert.equal(report.binding,graph.data.binding);
  for(const fork of report.originalGraph?.finiteForks??[]){
    if(!fork.resolved||!fork.preceding)continue;
    const p=graph.rows.get(fork.preceding.journal);
    if(!p||p.bounds[p.side]?.[0]===p.bounds[p.side]?.[1]||!fs.existsSync(checkpoint(p.journal)))continue;
    const doc=fs.existsSync(ledger(p.journal))?read(ledger(p.journal)):null;
    if(doc?.exhausted||doc?.lines.length>=limit)continue;
    if(lossWitness(graph,p))return p.journal;
  }
  return null;
}
// The geometric ranking only orders preview requests. Control and scoring are read from referee receipts.
export function scoringRuns(state,space,witness){
  const markers=state.officialMissionMarkerPlacement.missionMarkers;
  const targets=witness.markers.map(t=>markers.find(m=>m.number===t.number)).filter(Boolean);
  return formationApproaches(state,space,targets);
}
const radius=model=>model.baseShape==='round'?model.baseWidthInches/2:Math.hypot(model.baseWidthInches,model.baseDepthInches)/2;
export function approachesToOpposingModels(state,space,side){
  const targets=[];
  const opponent=side==='player1'?'player2':'player1';
  for(const piece of state.pieces.filter(p=>p.sideKey===opponent)){
    for(const model of piece.models.filter(m=>m.isOnField&&!m.isDestroyed)){
      targets.push({piece:piece.id,model:model.id,radius:radius(model),coordinate:{x:model.xInches,y:model.yInches}});
    }
  }
  return formationApproaches(state,space,targets,8);
}
function formationApproaches(state,space,targets,limit=Infinity){
  const routes=[],seen=new Set();
  for(const domain of space.parameterDomains.filter(d=>d.actionType==='run'||d.actionType==='move')){
    const piece=state.pieces.find(p=>p.id===domain.pieceId);
    const models=piece.models.filter(m=>m.isOnField&&!m.isDestroyed);
    if(!models.length)continue;
    for(const target of targets){
      const {x,y}=target.coordinate,dist=m=>Math.hypot(x-m.xInches,y-m.yInches);
      const lead=models.reduce((a,b)=>dist(a)<=dist(b)?a:b),distance=dist(lead);
      if(distance===0)continue;
      // Leave space around the two bases when approaching a model. Only the native preview can accept the path.
      const clearance=target.model?radius(lead)+target.radius+1.001:0;
      const max=Math.min(distance-clearance,(domain.constraints.maxDistanceMilliInches-2)/1000);
      if(!(max>0))continue;
      routes.push({domain,models,lead,x,y,distance,max,target});
    }
  }
  routes.sort((a,b)=>(a.distance-a.max)-(b.distance-b.max)||(a.target.number??0)-(b.target.number??0)||a.domain.domainId.localeCompare(b.domain.domainId)||String(a.target.model??'').localeCompare(String(b.target.model??'')));
  const plans=[];
  for(const route of routes){
    const {domain,models,lead,x,y,distance,max,target}=route;
    for(const ratio of [1,0.75,0.5]){
      const dx=(x-lead.xInches)*max*ratio/distance,dy=(y-lead.yInches)*max*ratio/distance;
      const position=m=>({xMilliInches:Math.round((m.xInches+dx)*1000),yMilliInches:Math.round((m.yInches+dy)*1000),
        elevation:m.elevation??'ground',supportTerrainIds:m.supportTerrainIds??[],rotationDegrees:m.baseRotationDegrees??0});
      const proposal={kind:'parameterized',domainId:domain.domainId,parameters:{leadingModelId:lead.id,path:[position(lead)],
        placements:models.filter(m=>m!==lead).map(m=>({modelId:m.id,...position(m)})),elevationTransitions:[]}};
      const id=hash(proposal);if(seen.has(id))continue;seen.add(id);
      const toward=target.model?{pursuit:{unit:target.piece,model:target.model,fromInches:distance,
        toInches:Math.hypot(x-proposal.parameters.path[0].xMilliInches/1000,y-proposal.parameters.path[0].yMilliInches/1000)}}:{marker:target.number};
      plans.push({proposal,id,...toward,unit:domain.pieceId,kind:domain.actionType,point:proposal.parameters.path[0]});
      if(plans.length>=limit)return plans;
    }
  }
  return plans;
}
export function scoringShots(space,preferred,holders=new Set()){
  const attacks=[];
  for(const d of space.parameterDomains.filter(d=>d.actionType==='ranged_attack')){
    for(const t of d.constraints?.targetPlans??[]){
      const target=t.targetUnitId,proposal={kind:'parameterized',domainId:d.domainId,
        parameters:{targetUnitId:target,...(d.attackMode?{attackMode:d.attackMode}:{})}};
      attacks.push({kind:'ranged_attack',unit:d.pieceId,target,weapon:d.weaponName??null,holders:holders.has(target),
        priority:target===preferred?0:holders.has(target)?1:2,dice:t.chance?.count??0,proposal,id:hash(proposal)});
    }
  }
  attacks.sort((a,b)=>a.priority-b.priority||b.dice-a.dice||a.id.localeCompare(b.id));
  return attacks;
}
function followUp(menu){
  const space=menu.space,fs=space.finiteActions,ds=space.parameterDomains;
  const finish=ds.find(d=>d.actionType==='finish_activation'&&d.parameterKind==='official_selected_roster_finish_activation_v1'&&d.parameterSchema?.required?.length===0);
  if(finish)return {kind:'parameterized',domainId:finish.domainId,parameters:{}};
  const f=fs.find(f=>f.action.actionType==='finish_activation')??fs.find(f=>f.action.actionType==='pass')??
    fs.find(f=>f.action.actionType==='choose_first_actor'&&f.action.chosenFirstActorSideKey===menu.side)??(fs.length===1&&!ds.length?fs[0]:null);
  return f?finite(f):null;
}
async function apply(study,cold,env,menu,preview){
  const {core}=preview;
  const r=commitOriginalSample(study,env,menu,core.proposal,'score-counterplay-'+hash([env.journalHeadHash,core.proposal]),preview);
  assert.equal(r.proposalHash,core.proposalHash);assert(!r.manualAdjudication);
  assert.equal(!!r.chanceReveal,!!core.result.chancePending);
  if(!r.chanceReveal)assert.equal(r.postStateHash,core.result.postStateHash);
  const replay=cold.engine.replay({initialEnvelope:env,journal:[r]});
  assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);
  assert.equal(replay.envelope.stateHash,r.postStateHash);assert.equal(replay.envelope.journalHeadHash,r.journalHash);
  saveVerifiedPosition(cold.engine,replay.envelope,checkpoint(r.journalHash));
  const verified=checkedEndingCheckpoint(r);assert(verified);
  const proof=(!menu.space.parameterDomains.length||env.state.phase==='combat')?await saveOriginalMenu(endingMenu(study,env,menu),r):null;
  await saveDecisionSpace(spaces,env,menu);
  return {env:replay.envelope,r,verified,step:{hand:r.postStateRevision,parent:r.previousJournalHash,journal:r.journalHash,action:r.proposalHash,
    kind:r.action.actionType,side:menu.side,legal:proof?.actions.length??null,checkpoint:verified.checkpoint}};
}
async function searchResponse(limit){
  const source=nextScoreResponse(limit);if(!source)return;
  const {doc,line,reply,file}=source,graph=originalGraph(),parent=reply.parent;
  const prior=indexedOriginalReceipt(doc.root,parent),ctrl=indexedOriginalReceipt(doc.root,line.control.journal);
  const e=ctrl.events.find(e=>e.type==='mission_marker_control_determined');assert(e);
  const {room}=restoreEquippedPolandRoom(),cold=restoreEquippedPolandRoom({reuse:false}).room;
  const env=readVerifiedPosition(cold.engine,cold.initial,prior,checkpoint(parent));assert(env);
  const study=studyFor(env,{},room),menu=study.menu(env),holders=new Set();
  assert.equal(menu.side,reply.side);assert.notEqual(menu.side,graph.rows.get(doc.parent).side);
  const targets=e.markerResults.filter(m=>m.isActivated&&m.nextControlSideKey!==menu.side);
  for(const m of targets)for(const u of m.contestingUnitsBySide[graph.rows.get(doc.parent).side]??[])holders.add(u.unitId);
  const work=fs.existsSync(file)?read(file):{root:doc.root,binding:doc.binding,parent,run:line.steps[0].journal,
    referenceReply:reply.journal,referenceTerminal:line.steps.at(-1).journal,menu:menu.space.legalSpaceHash,
    attempts:[],accepted:[],trainingTruth:false};
  assert.equal(work.parent,parent);assert.equal(work.run,line.steps[0].journal);assert.equal(work.menu,menu.space.legalSpaceHash);
  await saveDecisionSpace(spaces,env,menu);
  const attacks=scoringShots(menu.space,line.unit,holders);
  const moves=scoringRuns(env.state,menu.space,{markers:targets.map(m=>({number:m.markerNumber,owner:m.nextControlSideKey}))});
  const candidates=[...attacks,...moves];
  for(const c of candidates.slice(work.attempts.length,work.attempts.length+8)){
    const trial=study.engine.preview({envelope:env,seatAuthority:study.auth[menu.side],proposal:c.proposal});
    const attempt={input:c.id,kind:c.kind,unit:c.unit,target:c.target??null,weapon:c.weapon??null,marker:c.marker??null};
    if(!trial.ok){
      const reason=trial.error?.code??trial.reason;assert(['PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION','PROPOSAL_INVALID'].includes(reason),JSON.stringify(trial.error));
      work.attempts.push({...attempt,status:'rejected',reason});writeJson(file,work);continue;
    }
    const next=await apply(study,cold,env,menu,trial.preview),r=next.r;
    const task=saveOriginalChoice(graph,r).task;assert(task);
    // Only this original referee reveal was replayed. The value graph accounts for all missing roll mass.
    const chance=r.chanceReveal?rollKernel(r):null;
    work.attempts.push({...attempt,status:'signed',action:r.proposalHash,journal:r.journalHash});
    if(!work.accepted.some(a=>a.journal===r.journalHash))work.accepted.push({...next.step,target:c.target??null,weapon:c.weapon??null,chance,task});
    writeJson(file,work);console.log('Counter-response',next.step.hand,r.action.actionType,c.unit,c.target??c.marker,task);break;
  }
  work.exhausted=work.attempts.length===candidates.length;writeJson(file,work);
}

async function run(limit){
  const parent=nextScoreCounterplay(limit);if(!parent)return;
  const graph=originalGraph(),p=graph.rows.get(parent),old=fs.existsSync(ledger(parent))?read(ledger(parent)):null;
  const witness=old?.witness??lossWitness(graph,p);assert(witness);
  const {room}=restoreEquippedPolandRoom(),cold=restoreEquippedPolandRoom({reuse:false}).room;
  const prior=indexedOriginalReceipt(graph.data.root,parent);
  let env=readVerifiedPosition(cold.engine,cold.initial,prior,checkpoint(parent));assert(env);
  const study=studyFor(env,{},room),menu=study.menu(env);
  await saveDecisionSpace(spaces,env,menu);
  assert.equal(menu.side,p.side);
  const doc=old??{root:graph.data.root,binding:env.matchBindingHash,parent,hand:p.revision+1,menu:menu.space.legalSpaceHash,witness,attempts:[],lines:[],trainingTruth:false};
  assert.equal(doc.root,graph.data.root);assert.equal(doc.binding,env.matchBindingHash);assert.equal(doc.menu,menu.space.legalSpaceHash);
  const publish=()=>writeJson(ledger(parent),doc);
  const plans=scoringRuns(env.state,menu.space,witness);
  let line=doc.lines.find(l=>l.status==='running');publish();
  if(!line){
    for(const plan of plans.slice(doc.attempts.length,doc.attempts.length+8)){
      const trial=study.engine.preview({envelope:env,seatAuthority:study.auth[menu.side],proposal:plan.proposal});
      const attempt={input:plan.id,unit:plan.unit,kind:plan.kind,marker:plan.marker,point:plan.point};
      if(!trial.ok){
        const reason=trial.error?.code??trial.reason;
        assert(['PARAMETER_DOMAIN_VIOLATION','PARAMETER_INVALID','PROPOSAL_INVALID'].includes(reason),JSON.stringify(trial.error));
        doc.attempts.push({...attempt,status:'rejected',reason});publish();continue;
      }
      const core=trial.preview.core;
      if(core.result.chancePending){doc.attempts.push({...attempt,status:'chance_open'});publish();continue;}
      const next=await apply(study,cold,env,menu,trial.preview),r=next.r;
      const task=saveOriginalChoice(graph,r).task;
      line={action:r.proposalHash,unit:plan.unit,marker:plan.marker,task,status:'running',steps:[next.step]};
      doc.attempts.push({...attempt,status:'signed',action:r.proposalHash,journal:r.journalHash});doc.lines.push(line);
      env=next.env;publish();console.log(r.postStateRevision,r.action.actionType,r.action.pieceId,plan.point);break;
    }
    if(!line){doc.exhausted=doc.attempts.length===plans.length;publish();return;}
  }else{
    for(const step of line.steps){
      const r=knownOriginalTransition(env.journalHeadHash,step.action);assert.equal(r.journalHash,step.journal);
      env=readVerifiedPosition(cold.engine,cold.initial,r,checkpoint(r.journalHash));assert(env);
    }
  }
  while(line.steps.length<18&&!env.state.gameOver){
    const decision=study.menu(env),proposal=followUp(decision);
    if(!proposal){line.status='open_menu';break;}
    const trial=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal});
    assert(trial.ok,JSON.stringify(trial.error));
    if(trial.preview.core.result.chancePending){line.status='chance_open';break;}
    const next=await apply(study,cold,env,decision,trial.preview);
    line.steps.push(next.step);
    for(const event of next.r.events){
      if(event.type==='mission_marker_control_determined')line.control={journal:next.r.journalHash,
        markers:event.markerResults.map(r=>({number:r.markerNumber,owner:r.nextControlSideKey,supply:r.supplyTotals}))};
      if(event.type==='mission_victory_points_scored')line.score={journal:next.r.journalHash,scores:event.resultingScores,breakdowns:event.breakdowns};
    }
    env=next.env;if(next.verified.terminal){line.terminal=next.verified.terminal;line.status='terminal_witness';}
    publish();console.log(next.step.hand,next.step.kind,line.status);
  }
  if(line.status==='running')line.status='open_depth';publish();
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const arg=process.argv[2]??'--lines=1';
  assert(arg==='--next-line'||arg==='--next-reply'||/^--(?:lines|replies)=[1-9]\d*$/.test(arg));
  const limit=arg.startsWith('--next-')?Infinity:Number(arg.split('=')[1]);
  if(!arg.startsWith('--next-'))assert(Number.isSafeInteger(limit));
  fs.mkdirSync(store,{recursive:true});
  const db=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',store)));
  try{let ready=true;try{db.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)!==5)throw e;ready=false;}if(ready){if(arg.startsWith('--replies=')||arg==='--next-reply')await searchResponse(limit);else await run(limit);}}
  finally{db.close();}
}