import {parentPort} from 'node:worker_threads';
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {deflateSync,inflateSync} from 'node:zlib';
import {context,frame} from './poland-runtime.mjs';
import {baselineRoot,directory} from './poland-budget-root.mjs';
import {analyzeAction,indexEvidence} from './poland-table-search.mjs';
import {fixedParams} from './poland-policy.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const ctx=context(),cold=context({reuse:false}),dbdir=fileURLToPath(new URL('manual-table/',directory));
fs.mkdirSync(dbdir,{recursive:true});
const db=new DatabaseSync(path.join(dbdir,'positions.sqlite'));
db.exec('PRAGMA busy_timeout=15000; CREATE TABLE IF NOT EXISTS node(id TEXT PRIMARY KEY,parent TEXT,actionHash TEXT,env BLOB NOT NULL,receipt TEXT); CREATE UNIQUE INDEX IF NOT EXISTS sibling ON node(parent,actionHash);');
db.exec('CREATE TABLE IF NOT EXISTS study(node TEXT,action TEXT,proposal TEXT NOT NULL,result TEXT NOT NULL,PRIMARY KEY(node,action))');
const seats={},leases={};
for(const side of ['player1','player2']){
  const roomId=ctx.initial.roomId;
  seats[side]=ctx.engine.issueSeatAuthority({roomId,matchBindingHash:ctx.initial.matchBindingHash,seatKey:side,grantId:'table-'+side,roleMode:'player',principalType:'human',capabilities:['read_legal_space','preview','confirm','apply']});
  leases[side]=ctx.engine.issueControlLease({seatAuthority:seats[side],sessionId:'local-human-study',leaseId:'table-'+side,leaseFence:1});
}
const evidence=indexEvidence(ctx.initial.matchBindingHash),drafts=new Map(),cache=new Map();
const pack=e=>deflateSync(JSON.stringify(e),{level:1});
function remember(map,k,v,n){if(map.has(k))map.delete(k);map.set(k,v);if(map.size>n)map.delete(map.keys().next().value);return v;}
function at(id){
  if(cache.has(id))return cache.get(id);
  const row=db.prepare('SELECT parent,env FROM node WHERE id=?').get(id);
  if(!row)throw Error('此局面没有保存在本机');
  const env=JSON.parse(inflateSync(row.env));
  if(env.matchBindingHash!==ctx.initial.matchBindingHash||hash(env.state)!==env.stateHash)throw Error('局面校验失败');
  return remember(cache,id,{env,parent:row.parent},4);
}
function decision(node){if(!node.d&&!node.env.state.gameOver)node.d=ctx.menu(node.env);return node.d;}
function publicMenu(d){
  if(!d)return [];
  return [...d.space.finiteActions.map(f=>({kind:'finite',key:f.actionKey,type:f.action.actionType,piece:f.action.pieceId,first:f.action.chosenFirstActorSideKey,title:f.action.label??f.action.abilityId})),
    ...d.space.parameterDomains.map(a=>{const c=a.constraints??{};
      return {kind:'parameterized',key:a.domainId,type:a.actionType,piece:a.pieceId,title:a.abilityId??a.attackMode,
        schema:a.parameterSchema,defaults:fixedParams(a.parameterSchema),profiles:c.modelProfiles,segments:c.entrySegments,
        maxDistance:c.maxDistanceMilliInches,targets:c.targetPlans?.map(t=>t.targetUnitId),attackMode:a.attackMode};})];
}
function present(id){
  const node=at(id),e=node.env,d=decision(node),value=e.state.gameOver?(e.state.winner==='player1'?'1/1':'0/1'):null;
  const children=db.prepare('SELECT id,receipt FROM node WHERE parent=? ORDER BY rowid').all(id).map(x=>{
    const r=JSON.parse(x.receipt);return {id:x.id,type:r.action.actionType,piece:r.action.pieceId,point:r.proposal.parameters?.path?.at(-1)};});
  const studies=db.prepare('SELECT proposal,result FROM study WHERE node=? ORDER BY rowid').all(id)
    .map(row=>({proposal:JSON.parse(row.proposal),...JSON.parse(row.result)}));
  return {schema:'poland-operable-table/v1',trainingTruth:false,id,parent:node.parent,children,studies,frame:frame(e),seat:d?.side,menu:publicMenu(d),interval:value?[value,value]:evidence.state(e.stateHash)};
}
function check(ok){if(!ok.ok)throw Error([ok.reason,ok.message,ok.rulesReason].filter(Boolean).join(' · ').slice(0,900)||'裁判拒绝该操作');return ok;}
async function run(input){
  if(input.op==='open'){
    const r=input.revision;
    if(!Number.isSafeInteger(r)||r<0||r>240)throw Error('请选择主线的有效步数');
    const id='root-'+ctx.initial.matchBindingHash+'-'+r;
    if(!db.prepare('SELECT id FROM node WHERE id=?').get(id)){
      const e=baselineRoot(ctx,r);db.prepare('INSERT OR IGNORE INTO node VALUES(?,NULL,NULL,?,NULL)').run(id,pack(e));
      remember(cache,id,{env:e,parent:null},4);
    }
    return present(id);
  }
  if(input.op==='state')return present(input.id);
  const node=at(input.id),e=node.env,d=decision(node);
  if(!d)throw Error('此局面已到终局');
  if(input.op==='detail'){
    const domain=d.space.parameterDomains.find(x=>x.domainId===input.key);
    if(!domain)throw Error('该参数域不属于此席位当前的合法菜单');
    return {schema:domain.parameterSchema,constraints:domain.constraints??{},type:domain.actionType};
  }
  if(input.op==='preview'){
    const p=input.proposal,seatAuthority=seats[d.side];
    const v=check(ctx.engine.preview({envelope:e,seatAuthority,proposal:p,expectedStateHash:e.stateHash,expectedStateRevision:e.stateRevision,
      expectedMatchBindingHash:e.matchBindingHash,expectedLegalSpaceHash:d.space.legalSpaceHash})).preview;
    const id=v.previewId,core=v.core,known=evidence.action(e.stateHash,core.proposalHash);
    const interval=known[0]!=='0/1'||known[1]!=='1/1'?known:core.result.postStateHash?evidence.state(core.result.postStateHash):known;
    remember(drafts,id,{nodeId:input.id,preview:v},512);
    const record={interval,hash:core.proposalHash,random:!!core.chanceTicket,kind:core.action.actionType,trainingTruth:false};
    db.prepare('INSERT OR IGNORE INTO study VALUES(?,?,?,?)').run(input.id,core.proposalHash,JSON.stringify(p),JSON.stringify(record));
    const stored=JSON.parse(db.prepare('SELECT result FROM study WHERE node=? AND action=?').get(input.id,core.proposalHash).result);
    return {...stored,token:id,parameters:core.proposal.parameters};
  }
  const draft=drafts.get(input.token);
  if(draft?.nodeId!==input.id)throw Error('预览已过期，请在这个局面重新预览');
  if(input.op==='analyze'){
    const b=input.budget;
    if(!Number.isSafeInteger(b)||b<1||b>32)throw Error('分析预算应为 1 到 32 条边');
    const h=draft.preview.core.proposalHash;
    const old=JSON.parse(db.prepare('SELECT result FROM study WHERE node=? AND action=?').get(input.id,h).result);
    if(old.budget>=b)return old;
    const result={...old,...await analyzeAction(ctx,e,d,draft.preview.core.proposal,evidence,b),budget:b};
    const latest=JSON.parse(db.prepare('SELECT result FROM study WHERE node=? AND action=?').get(input.id,h).result);
    if(latest.budget>=b)return latest;
    db.prepare('UPDATE study SET result=? WHERE node=? AND action=?').run(JSON.stringify(result),input.id,h);
    return result;
  }
  if(input.op!=='apply')throw Error('未知操作');
  const action=draft.preview.core.proposalHash;
  const existing=db.prepare('SELECT id FROM node WHERE parent=? AND actionHash=?').get(input.id,action);
  if(existing)return present(existing.id);
  const seatAuthority=seats[d.side],preview=draft.preview;
  const c=check(ctx.engine.confirmPreview({envelope:e,seatAuthority,preview}));
  const a=check(ctx.engine.apply({envelope:e,seatAuthority,controlLease:leases[d.side],preview,confirmation:c.confirmation,
    expectedStateRevision:e.stateRevision,idempotencyKey:'table-'+hash([input.id,action])}));
  const replay=check(cold.engine.replay({initialEnvelope:e,journal:[a.receipt]}));
  if(replay.envelope.stateHash!==a.envelope.stateHash||replay.envelope.journalHeadHash!==a.receipt.journalHash)throw Error('独立重放不一致');
  const id=randomUUID();
  db.prepare('INSERT INTO node VALUES(?,?,?,?,?)').run(id,input.id,action,pack(replay.envelope),JSON.stringify(a.receipt));
  remember(cache,id,{env:replay.envelope,parent:input.id},4);
  return present(id);
}
parentPort.on('message',async({id,input})=>{try{parentPort.postMessage({id,result:await run(input)});}catch(error){parentPort.postMessage({id,error:error.message});}});
