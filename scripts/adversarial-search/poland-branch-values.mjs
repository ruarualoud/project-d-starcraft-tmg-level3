import {indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {originalReplyBounds} from './poland-original-reply-replay.mjs';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {folder,solverVersion} from './poland-long-jobs.mjs';
import {valueReport} from './poland-long-value.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {coordinateRefusals} from './poland-coordinate-budget.mjs';
import {authorityCore} from './poland-ending-menu.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const unknown=()=>({player1:['0/1','1/1'],player2:['0/1','1/1']});
const sides=['player1','player2'];
function compare(a,b){
  const [n,d]=a.split('/').map(BigInt),[m,e]=b.split('/').map(BigInt);
  return n*e-m*d;
}
export function rootBounds(reports,owner){
  // A job fixes one opening action. Other unsearched actions remain available.
  const bounds=unknown();
  for(const report of reports)for(const side of sides){
    const interval=side==='player1'?report.interval:report.protossInterval;
    if(side===owner&&compare(interval[0],bounds[side][0])>0n)bounds[side][0]=interval[0];
    if(side!==owner&&compare(interval[1],bounds[side][1])<0n)bounds[side][1]=interval[1];
  }
  return bounds;
}

// Project the job using the same owner/chance solver as the search worker.
// The temporary views only condition the selected decision. Every outcome of
// that action and every later menu remain available, including unknown mass.
export function treePositionBounds(db,head,start,opening,action,openingSide){
  db.exec(`CREATE TEMP TABLE focus(parent TEXT, action TEXT);
    CREATE TEMP VIEW edge AS SELECT e.rowid AS rowid,e.* FROM main.edge e
      WHERE NOT EXISTS(SELECT 1 FROM focus f WHERE f.parent=e.parent AND f.action<>e.action);
    CREATE TEMP VIEW node AS SELECT n.id,n.depth,n.terminal,n.winner,n.round,n.scores,n.owner,n.gaps,
      CASE WHEN f.parent IS NULL THEN n.complete ELSE 1 END AS complete,
      CASE WHEN f.parent IS NULL THEN n.cursor ELSE 1 END AS cursor,
      CASE WHEN f.parent IS NULL THEN n.count ELSE 1 END AS count
      FROM main.node n LEFT JOIN focus f ON f.parent=n.id;`);
  const node=db.prepare('SELECT * FROM node WHERE id=?').get(head);assert(node);
  function evaluate(){
    if(node.terminal)return Object.fromEntries(sides.map(s=>{const v=node.winner===s?'1/1':'0/1';return [s,[v,v]];}));
    if(!node.owner)return unknown();
    const {interval,protossInterval}=valueReport(db,head,{side:node.owner});
    return {player1:interval,player2:protossInterval};
  }
  const rows=db.prepare('SELECT action,total,sum(weight) AS covered FROM main.edge WHERE parent=? GROUP BY action,total').all(head);
  const open=!node.terminal&&(head===start||!node.complete||node.cursor<node.count);
  const result={opening,before:head===start?opening:evaluate(),knownActions:rows.length,menuOpen:open,terminal:!!node.terminal};
  const selectedValues=new Map();
  function after(key){
    if(!selectedValues.has(key)){
      db.exec('DELETE FROM temp.focus');
      db.prepare('INSERT INTO temp.focus VALUES(?,?)').run(head,key);
      selectedValues.set(key,evaluate());
    }
    return selectedValues.get(key);
  }
  if(openingSide&&node.owner&&head!==start&&!node.terminal){
    result.isOpponent=node.owner!==openingSide;
    const outcomes=db.prepare(`SELECT e.action,e.child,e.summary,c.terminal,c.owner
      FROM main.edge e JOIN main.node c ON c.id=e.child WHERE e.parent=? ORDER BY e.rowid`).all(head);
    const groups=Map.groupBy(outcomes,e=>e.action);
    const replies=rows.map(r=>{
      const branches=groups.get(r.action),first=branches[0],description=JSON.parse(first.summary);
      assert.equal(description.side,node.owner);
      assert.equal(description.hash,r.action);
      // All recorded outcomes at an unexpanded frontier have the full interval.
      // Remaining dice mass also has that interval. Otherwise use the same
      // conditional decision and chance solver used by the replay controls.
      if(branches.every(c=>!c.terminal&&!c.owner))selectedValues.set(r.action,unknown());
      const bounds=after(r.action);
      return {...description,parent:head,receipt:first.child,depth:node.depth,action:r.action,
        interval:bounds.player1,protossInterval:bounds.player2,outcomes:branches.length,
        coveredWeight:r.covered,totalWeight:r.total};
    });
    for(const reply of replies)for(const side of sides){
      const key=side==='player1'?'interval':'protossInterval',maximize=node.owner===side;
      const [low,high]=reply[key];
      const dominates=b=>maximize?compare(low,b[1])>=0n:compare(high,b[0])<=0n;
      if((!open||dominates(['0/1','1/1']))&&replies.every(other=>other===reply||dominates(other[key])))
        (reply.provedBestFor??=[]).push(side);
    }
    result.replies=replies;
  }
  if(action){
    const die=rows.find(r=>r.action===action);assert(die);
    result.chosen=after(action);result.action=action;result.owner=node.owner;result.onlyAction=!open&&rows.length===1;
    result.coveredWeight=die.covered;result.totalWeight=die.total;
  }
  return result;
}
function attachActivationMenu(line,result,space,replies,receiptFor){
  const core=authorityCore(space);
  assert.equal(core.roomId,line.sourceRoom);assert.equal(core.stateHash,line.state);
  assert.equal(core.matchBindingHash,line.binding);assert(sides.includes(core.sideKey));
  if(result.isOpponent!==undefined)assert.equal(result.isOpponent,core.sideKey!==line.steps[0].side);
  const domains=new Map(core.parameterDomains.map(d=>[d.domainId,{domain:d.domainId,unit:d.pieceId,
    kind:d.actionType,ability:d.abilityName??null,source:d.sourceInstanceId??null,effect:d.effectKind??null,
    edgeSides:d.parameterSchema?.edgeSide?.enum??null,verifiedEdges:[],verified:0}]));
  assert.equal(domains.size,core.parameterDomains.length);
  const finite=new Map(core.finiteActions.map(a=>[a.actionKey,{key:a.actionKey,kind:a.action.actionType,unit:a.action.pieceId??null,verified:false}]));
  for(const reply of replies){
    const r=receiptFor(reply);
    const {journalHash,refereeSignature,audit,...content}=r;
    assert(verifyPolandReceipt(content,refereeSignature));
    assert.equal(hash({receipt:content,refereeSignature}),journalHash);
    assert.equal(hash(r.events),r.eventsHash);
    assert.equal(r.journalHash,reply.receipt);assert.equal(r.previousJournalHash,line.journal);
    assert.equal(r.preStateHash,line.state);assert.equal(r.legalSpaceHash,space.legalSpaceHash);
    assert.equal(r.matchBindingHash,line.binding);assert.equal(r.applyingSeatKey,core.sideKey);
    assert.equal(r.proposalHash,reply.action);assert.equal(hash(r.proposal),reply.action);
    if(r.proposal.kind==='finite'){const option=finite.get(r.proposal.actionKey);assert(option);option.verified=true;continue;}
    const d=domains.get(r.proposal.domainId);assert(d);d.verified++;
    // The signed domain ID identifies the selected command. Its native resolution can be a separate action, such as rolling the hit pool.
    const resolved=r.action.actionType;assert.equal(typeof resolved,'string');assert(resolved.length);
    if(resolved!==d.kind){
      reply.menuKind=d.kind;
      d.resolvedKinds??=[];if(!d.resolvedKinds.includes(resolved))d.resolvedKinds.push(resolved);
    }
    if(d.unit)assert.equal(d.unit,r.action.pieceId);
    const params=r.proposal.parameters;
    if(d.ability&&!reply.paymentFor)reply.ability=d.ability;
    if(d.source)reply.sourceInstance=d.source;
    if(params.edgeSide){
      reply.edgeSide=params.edgeSide;
      if(d.edgeSides){assert(d.edgeSides.includes(params.edgeSide));if(!d.verifiedEdges.includes(params.edgeSide))d.verifiedEdges.push(params.edgeSide);}
    }
    if(params.coordinate)reply.abilityPoint=[params.coordinate.xMilliInches/1000,params.coordinate.yMilliInches/1000];
    if(params.placements&&params.leadingModelId)reply.members=new Set([params.leadingModelId,...params.placements.map(m=>m.modelId)]).size;
  }
  result.activationMenu={side:core.sideKey,legalSpace:space.legalSpaceHash,finite:finite.size,finiteOptions:[...finite.values()],domains:[...domains.values()]};
}


function attachSampledRefusals(line,result){
  const file=path.join(folder,'activation-menu-'+line.journal+'.public.json');
  if(!fs.existsSync(file))return;
  const packet=JSON.parse(fs.readFileSync(file,'utf8')),menu=result.activationMenu;
  assert.equal(packet.schema,'native-activation-menu/v1');
  assert.equal(packet.parent,line.journal);assert.equal(packet.source,line.state);
  assert.equal(packet.binding,line.binding);assert.equal(packet.side,menu.side);assert.equal(packet.legalSpace,menu.legalSpace);
  const domains=new Map(menu.domains.map(d=>[d.domain,d]));
  for(const sample of packet.domains){
    const domain=domains.get(sample.domain);
    assert(domain&&domain.kind===sample.kind&&domain.source===sample.sourceInstance);
    if(!sample.refusals.length)continue;
    domain.previewRefusals=sample.refusals.map(({parameters,code,reason})=>{
      assert(parameters&&typeof code==='string'&&typeof reason==='string');
      if(parameters.edgeSide)assert(domain.edgeSides?.includes(parameters.edgeSide));
      return {parameters,code,reason};
    });
  }
}

export function searchLineBounds(line){
  if(line.originalClock){
    const verifiedChoices=new Map(),result=originalReplyBounds(line,verifiedChoices),saved=savedDecisionSpace(folder,line.journal);
    if(saved&&!result.terminal){
      assert.equal(saved.state,line.state);
      if(result.owner)assert.equal(result.owner,saved.space.sideKey);
      result.owner=saved.space.sideKey;
      attachActivationMenu(line,result,saved.space,result.choices,r=>
        verifiedChoices.get(r.receipt)??indexedOriginalReceipt(result.graphRoot,r.receipt));
      for(const sample of coordinateRefusals(line.journal,saved.space)){
        const domain=result.activationMenu.domains.find(d=>d.domain===sample.domain);assert(domain);
        (domain.previewRefusals??=[]).push(sample);
      }
    }
    return result;
  }
  assert(/^[a-f0-9]{64}$/.test(line.job));
  const q=new DatabaseSync(path.join(folder,'queue.sqlite'),{readOnly:true});
  let opening,lines;
  try{
    const job=q.prepare('SELECT version,root,status FROM job WHERE id=?').get(line.job);
    assert(job);
    assert.equal(job.root,line.sourceGrid?.studyRoot??hash([line.binding,line.rootState,line.rootJournal]));
    if(job.version!==solverVersion())return {archived:true};
    if(job.status==='repairing')return {repairing:true};
    const reports=q.prepare("SELECT report FROM job WHERE root=? AND version=? AND status<>'repairing' AND report IS NOT NULL").all(job.root,job.version);
    lines=q.prepare("SELECT start,head,depth,round,winner,status,error FROM line_request WHERE job=? AND start<>''").all(line.job);
    opening=rootBounds(reports.map(row=>JSON.parse(row.report)),line.steps[0].side);
  }finally{q.close();}
  if(line.sourceGrid){
    // This line uses the original match journal. Its child never appears as a node of the trial room.
    const result={opening,before:line.step===0?opening:unknown(),menuOpen:true,sourceGrid:true,terminal:false};
    if(line.step===0)Object.assign(result,{chosen:unknown(),owner:line.steps[0].side,coveredWeight:1,totalWeight:1});
    return result;
  }
  const db=new DatabaseSync(path.join(folder,line.job+'.sqlite'),{readOnly:true});
  try{
    db.exec('PRAGMA temp_store=MEMORY; BEGIN');
    const result=treePositionBounds(db,line.journal,line.rootJournal,opening,line.steps[line.step]?.hash,line.steps[0].side);
    if(result.replies?.length){
      const receipts=new Set(result.replies.map(r=>r.receipt));
      result.replyLines=lines.filter(l=>receipts.has(l.start));
      const file=path.join(folder,'units-'+line.job+'-'+line.journal+'.public.json');
      if(fs.existsSync(file)){
        const coverage=JSON.parse(fs.readFileSync(file));
        assert.equal(coverage.job,line.job);assert.equal(coverage.parent,line.journal);
        assert.equal(coverage.source,line.state);assert.equal(coverage.side,result.replies[0].side);
        assert(Number.isInteger(coverage.offered)&&coverage.offered>=coverage.units.length);
        assert.equal(new Set(coverage.units.map(r=>r.domain)).size,coverage.units.length);
        const verified=new Set(result.replies.filter(r=>r.kind==='deploy').map(r=>r.unit));
        result.deployments={offered:coverage.offered,verified:verified.size};
        assert(result.deployments.verified<=coverage.offered);
      }
    }
    const packet=line.journal===line.rootJournal?null:savedDecisionSpace(folder,line.journal);
    if(packet){
      assert.equal(packet.parent,line.journal);assert.equal(packet.state,line.state);
      const receipts=db.prepare('select receipt from main.edge where parent=? and child=?');
      attachActivationMenu(line,result,packet.space,result.replies??[],reply=>JSON.parse(receipts.get(line.journal,reply.receipt).receipt));
      attachSampledRefusals(line,result);
    }
    return result;
  }finally{db.close();}
}
