import {replyMenuCoverage} from './poland-opening-entry-coverage.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {directory} from './poland-budget-root.mjs';
import {checkGroup,openingReplyInput,signedEdge} from './poland-original-opening-replies.mjs';
import {originalGraph,hasOriginalValueAudit} from './poland-original-graph-replay.mjs';
import {knownOriginalTransition} from './poland-original-transition.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const match=new URL('equipped-match/',directory),dbFile=new URL('opening-spatial-budget.sqlite',match);
const read=f=>JSON.parse(fs.readFileSync(new URL(f,match)));
export function openingReplyRoots(placements=null){
  const head=read('steps/2.json').receipt,opening=read('score-opening-comparison.public.json');
  assert.equal(opening.binding,head.matchBindingHash);assert.equal(opening.sourceJournal,head.journalHash);
  const result=[];
  function add(g,deploy,finish,route){
    if(!g)return;
    signedEdge(deploy,head);if(finish)signedEdge(finish,deploy);
    const before=finish??deploy;
    assert.equal(g.placement,deploy.journalHash);assert.equal(g.parent,before.journalHash);assert.equal(g.state,before.postStateHash);
    assert.notEqual(g.side,deploy.applyingSeatKey);assert.equal(deploy.action.actionType,'deploy');
    const b=g.spatialWidening;if(b){assert.equal(b.parent,g.parent);assert.equal(b.menu,g.menuHash);}
    result.push({binding:head.matchBindingHash,root:head.journalHash,placement:g.placement,parent:g.parent,route,
      action:deploy.proposalHash,prefix:finish?[deploy,finish]:[deploy],group:g,checked:b?.attempts.length??0});
  }
  if(fs.existsSync(new URL('original-opening-replies.public.json',match))){
    const old=read('original-opening-replies.public.json');assert.equal(old.binding,opening.binding);
    for(const [route,g] of Object.entries(old.groups)){
      assert(['observed','alternative'].includes(route));
      const [deploy,finish]=opening[route].receipts;
      if(!placements||placements.has(deploy.journalHash))add(g,deploy,finish,route);
    }
  }
  if(fs.existsSync(new URL('original-table-deployment/index.public.json',match))){
    const ix=read('original-table-deployment/index.public.json');assert.equal(ix.binding,opening.binding);
    for(const [key,meta] of Object.entries(ix.actions)){
      if(placements&&!placements.has(meta.journal)||result.some(row=>row.placement===meta.journal))continue;
      const prefix='original-table-deployment/'+key;
      if(!fs.existsSync(new URL(prefix+'.replies.json',match)))continue;
      const doc=read(prefix+'.replies.json');assert.equal(doc.action,key);assert.equal(doc.root,head.journalHash);
      const deploy=read(prefix+'.json');assert.equal(deploy.proposalHash,key);assert.equal(deploy.journalHash,meta.journal);
      add(doc.group,deploy,doc.finish,'table');
    }
  }
  return result;
}
export function signedOpeningReply(root,placement,reply){
  const c=openingReplyRoots(new Set([placement])).find(s=>s.root===root&&s.placement===placement);
  const r=c?.group.receipts.find(row=>row.journalHash===reply);
  if(!r)return null;
  signedEdge(r,c.prefix.at(-1));assert.equal(r.applyingSeatKey,c.group.side);assert.equal(r.legalSpaceHash,c.group.menuHash);
  return {root,placement,reply,binding:c.binding,seed:[...c.prefix,r]};
}
// Read only the requested original deployments. A freshly replayed response may precede the next graph publication.
export function selectedOpeningMenus({root,placements}){
  const valid=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  if(!valid(root)||!Array.isArray(placements)||placements.length<1||placements.length>2||
    placements.some(p=>!p||!valid(p.receipt)||!valid(p.action))||new Set(placements.map(p=>p.receipt)).size!==placements.length)return null;
  const graph=originalGraph(),head=read('steps/2.json').receipt;
  if(root!==head.journalHash||root!==graph?.data.root||graph.data.binding!==head.matchBindingHash)return null;
  const deployments=[];
  for(const p of placements){
    const r=knownOriginalTransition(root,p.action);
    if(!r||r.journalHash!==p.receipt||r.action.actionType!=='deploy')return null;
    signedEdge(r,head);deployments.push(r);
  }
  const available=openingReplyRoots(new Set(placements.map(p=>p.receipt))),audited=hasOriginalValueAudit(graph);
  const lines=deployments.map(deploy=>{
    const source=available.find(c=>c.placement===deploy.journalHash),placement=deploy.journalHash,action=deploy.proposalHash;
    if(!source)return {placement,action,menu:null};
    const parent=source.prefix.at(-1),node=graph.rows.get(parent.journalHash);
    if(node){assert.equal(node.state,parent.postStateHash);assert.equal(node.revision,parent.postStateRevision);
      if(node.side)assert.equal(node.side,source.group.side);
    }
    const {group}=source;
    const checked=checkGroup({receipts:source.prefix},group,source.prefix.length===1);
    const archived=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),source.parent);
    if(archived){
      const {space}=archived;assert.equal(archived.state,parent.postStateHash);
      assert.equal(space.legalSpaceHash,group.menuHash);assert.equal(space.matchBindingHash,source.binding);assert.equal(space.sideKey,group.side);
      assert.equal(space.finiteActions.length,group.finite);assert.equal(space.parameterDomains.length,group.domains);
    }
    const replies=checked.replies.map(({receipt:r,kind,unit,point})=>{
      const a=node?.actions.find(move=>move.action===r.proposalHash&&move.outcomes.some(e=>e.weight>0&&e.child===r.journalHash));
      return {receipt:r.journalHash,action:r.proposalHash,kind,unit,point,
        match:hash([openingReplyInput(r),r.preGameClock,r.postGameClock]),parameters:kind==='deploy'?r.proposal.parameters:null,
        valueStatus:!a?'awaiting_graph':audited?'audited':'awaiting_audit',bounds:a&&audited?a.bounds:null,bestFor:a&&audited?a.bestFor??[]:[]};
    });
    return {placement,action,menu:{placement,parent:source.parent,side:group.side,hand:parent.postStateRevision+1,
      finish:source.prefix.length===2,finite:archived?group.finite:null,domains:archived?group.domains:null,
      coverage:archived?replyMenuCoverage(archived.space,checked.replies,group.automatic,source.parent):null,before:audited&&node?node.bounds:null,replies}};
  });
  return {root,graph:graph.sha256,lines};
}
function open(){
  const db=new DatabaseSync(fileURLToPath(dbFile));db.exec('PRAGMA busy_timeout=2000');
  db.exec('CREATE TABLE IF NOT EXISTS request (binding TEXT,root TEXT,placement TEXT,parent TEXT,wanted INTEGER NOT NULL,PRIMARY KEY(binding,root,placement,parent))');
  return db;
}
export function requestSpatialBudget({root,placement,parent,through}){
  if(![root,placement,parent].every(s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s))||!Number.isSafeInteger(through)||through<1)return null;
  const source=openingReplyRoots(new Set([placement])).find(s=>s.root===root&&s.placement===placement&&s.parent===parent);
  if(!source||through>source.checked+32)return null;
  const db=open(),key=[source.binding,root,placement,parent];
  try{
    db.prepare('INSERT INTO request VALUES (?,?,?,?,?) ON CONFLICT(binding,root,placement,parent) DO UPDATE SET wanted=max(wanted,excluded.wanted)').run(...key,through);
    const {wanted}=db.prepare('SELECT wanted FROM request WHERE binding=? AND root=? AND placement=? AND parent=?').get(...key);
    return {root,placement,parent,checked:source.checked,wanted,status:wanted>source.checked?'queued':'complete'};
  }finally{db.close();}
}
export function nextSpatialBudget(){
  const candidates=openingReplyRoots();if(!candidates.length)return null;
  let requests=[];
  if(fs.existsSync(dbFile)){
    const db=open();try{requests=db.prepare('SELECT * FROM request').all();}finally{db.close();}
  }
  for(const c of candidates)c.wanted=requests.find(q=>q.binding===c.binding&&q.root===c.root&&q.parent===c.parent&&q.placement===c.placement)?.wanted??0;
  candidates.sort((a,b)=>Number(b.wanted>b.checked)-Number(a.wanted>a.checked)||a.checked-b.checked||a.parent.localeCompare(b.parent));
  const c=candidates[0],through=c.wanted>c.checked?Math.min(c.checked+4,c.wanted):c.checked+2;
  return c.route==='table'?{script:'table-opening-replies',args:['--placement='+c.action,'--replies=4','--spatial='+through]}:
    {script:'original-opening-replies',args:['--opening='+c.route,'--per-opening=4','--spatial='+through]};
}
