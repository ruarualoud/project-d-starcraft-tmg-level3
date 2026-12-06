import {requestRevisedAction,revisedInputStatus,revisedPlayerQueueState} from './poland-revised-action-inputs.mjs';
import {revisedPositionReport} from './poland-revised-search-values.mjs';
import {activeOriginalAnchor,reconnectPlayerDraft} from './poland-original-player-draft.mjs';
import {hasOriginalValueAudit,originalGraph,originalPositionChoices} from './poland-original-graph-replay.mjs';
import {originalChoiceRequest,originalChoiceStatus} from './poland-original-choice-requests.mjs';
import {terminalStateValues} from './poland-terminal-outcome.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {Worker,workerData,parentPort} from 'node:worker_threads';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgRoomRuntime} from '../../packages/room-runtime/in-memory-room-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../../packages/room-store/room-store-v1.mjs';
import {createStarcraftTmgLevel3HttpAdapter} from '../../packages/http-adapter/handler-v1.mjs';
import {webSeatSession,PRODUCT_PREFIX} from '../support/starcraft-product-room-host-v1.mjs';
import {baselineRoot,directory} from './poland-budget-root.mjs';
import {context,read} from './poland-runtime.mjs';
import {diceScene,diceIndex,dicePosition,readDiceHead,readDiceReceipt} from './poland-photon-dice-branches.mjs';
import {advanceDiceLine} from './poland-photon-dice-lines.mjs';
import {requestOpeningInput,openingInputStatus,openingQueueReady} from './poland-photon-opening-inputs.mjs';
import {photonSearchEvidence,photonRevisionScene,photonRevisionReceipt,photonRevisionAnchor} from './poland-photon-source-evidence.mjs';
import {restoreEquippedPolandRoom,equippedStudyId,photonRevisionRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader,equippedReplayStatus,endingDecisionRevision,equippedHistoryScene,verifiedEquippedStep,recordedChoicesAt,recordedMenuWitness,recordedValueAt} from './poland-equipped-history.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {defenceScene,defenceRoom,replayDefenceTrial} from './poland-defence-trials.mjs';
import {select} from './poland-policy.mjs';
import {branchScene,branchForRoom,branchDescription,restoreSearchBranch} from './poland-branch-room.mjs';
import {searchReceipt} from './poland-search-receipt.mjs';
import {endingMenuPacket} from './poland-ending-tree-evidence.mjs';
import {previewRecordedChoice} from './poland-recorded-choice.mjs';
import {certifyOnlyAction} from './poland-only-action.mjs';
import {seedDeployments,describe} from './poland-long-policy.mjs';
import {indexEvidence} from './poland-table-search.mjs';
import {openQueue,register,jobsAt,withFormation,requestedDraft,folder as searchFolder} from './poland-long-jobs.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const {port}=workerData,origin='http://127.0.0.1:'+port;
const folder=fileURLToPath(new URL('player-room/',directory));fs.mkdirSync(folder,{recursive:true});
const opening=new Map(),scenes={equipped:{id:equippedStudyId,revision:2},opening:{id:'poland-r1-offline',revision:0},movement:{id:'poland-r1-movement-study',revision:198}};
function sceneAt(name){
 if(Object.hasOwn(scenes,name))return scenes[name];
 if(typeof name==='string'&&name.startsWith('x'))return diceScene(name);
 if(typeof name==='string'&&name.startsWith('q'))return photonRevisionScene(name);
 if(typeof name==='string'&&name.startsWith('a'))return defenceScene(name);
 if(typeof name==='string'&&name.startsWith('b'))return branchScene(name);
 if(typeof name==='string'&&name.startsWith('e'))return defenceRoom('poland-r1-equipped-'+name)??(branchForRoom('poland-r1-equipped-'+name)?null:equippedHistoryScene(name));
 if(!/^r(?:[1-9]\d{0,2})$/.test(name))return null;
 const revision=Number(name.slice(1));
 return revision<=240?{id:'poland-r1-study-'+revision,revision}:null;
}
function sceneForRoom(id){
 const known=Object.values(scenes).find(scene=>scene.id===id);
 if(known)return known;
 if(id?.startsWith('poland-r1-photon-x'))return diceScene(id.slice('poland-r1-photon-'.length));
 if(id?.startsWith('poland-r1-photon-q'))return photonRevisionScene(id.slice('poland-r1-photon-'.length));
 if(id?.startsWith('poland-r1-equipped-e'))return branchForRoom(id)??defenceRoom(id)??equippedHistoryScene(id.slice('poland-r1-equipped-'.length));
 return id?.startsWith('poland-r1-study-')?sceneAt('r'+id.slice('poland-r1-study-'.length)):null;
}
let rules,equipped,historyReader,photonRoom,photonCold;
const boundsUnknown=['0/1','1/1'],ok=x=>{if(!x.ok)throw Error(x.reason+' '+(x.message??''));return x;};
function localSecret(file){if(!fs.existsSync(file))fs.writeFileSync(file,randomBytes(32),{mode:0o600,flag:'wx'});return fs.readFileSync(file);}
const secret=localSecret(path.join(folder,'room.private-key')),codec=createStarcraftTmgPrivatePayloadCodec({key:secret});
const longQueue=openQueue();
const ledger=new DatabaseSync(path.join(folder,'analysis.sqlite'));
ledger.exec('PRAGMA busy_timeout=20000');
ledger.exec('CREATE TABLE IF NOT EXISTS draft(room TEXT,pre TEXT,action TEXT,display TEXT,params TEXT,PRIMARY KEY(room,pre,action));');
ledger.exec('CREATE TABLE IF NOT EXISTS selection(room TEXT PRIMARY KEY,pre TEXT,action TEXT,seq INTEGER)');
ledger.exec('CREATE TABLE IF NOT EXISTS nearby_cursor(room TEXT,pre TEXT,action TEXT,next INTEGER NOT NULL,PRIMARY KEY(room,pre,action))');
ledger.exec('CREATE TABLE IF NOT EXISTS native_draft(room TEXT NOT NULL,parent TEXT NOT NULL,action TEXT NOT NULL,result TEXT NOT NULL,PRIMARY KEY(room,parent,action))');
ledger.exec('CREATE TABLE IF NOT EXISTS photon_draft(room TEXT NOT NULL,parent TEXT NOT NULL,action TEXT NOT NULL,result TEXT NOT NULL,PRIMARY KEY(room,parent,action))');
let openingRunner=null;
function resumeOpeningInputs(){
  if(openingRunner||process.env.POLAND_SEARCH_RELEASE!=='v2')return;
  if(!openingQueueReady())return;
  const worker=new Worker(new URL('./poland-photon-paired-lines.mjs',import.meta.url),{argv:['--queued','--work'],execArgv:[]});
  openingRunner=worker;
  worker.on('error',error=>console.error('部署续算中断',error.message));
  worker.once('exit',code=>{openingRunner=null;if(code===0)resumeOpeningInputs();});
}
let actionRunner=null,actionRetry=null;
function resumePlayerActions(){
  if(actionRunner||actionRetry||process.env.POLAND_SEARCH_RELEASE!=='v2')return;
  const state=revisedPlayerQueueState();
  if(state==='idle')return;
  if(state==='busy'){
    actionRetry=setTimeout(()=>{actionRetry=null;resumePlayerActions();},5000);
    actionRetry.unref();return;
  }
  const worker=new Worker(new URL('./poland-revised-opening-replies.mjs',import.meta.url),{argv:['8','--requested'],execArgv:[]});
  actionRunner=worker;
  worker.on('error',error=>console.error('玩家走法续算中断',error.message));
  worker.once('exit',code=>{actionRunner=null;if(code===0)resumePlayerActions();});
}
const json=(response,status=200,headers)=>({status,response,headers});

async function create(scene){
 const {id,revision}=scene;
 const completeRoom=(scene.photon||scene.dice)?(photonRoom??=photonRevisionRoom()):id===equippedStudyId||scene.equippedHistory||scene.branch||scene.defence?(equipped??=restoreEquippedPolandRoom()):null;
 const ctx=completeRoom?.room??(rules??=context());
 const recordedOpening=id===equippedStudyId&&!!verifiedEquippedStep(revision);
 if(scene.dice){
   const needed=Math.max(8,revision);
   while((readDiceHead(scene.key)?.hand??6)<needed){
     const cold=photonCold??=photonRevisionRoom(false).room;
     const r=advanceDiceLine(scene.key,ctx,cold,{through:needed,steps:needed-6});
     if(r.busy)await new Promise(resolve=>setTimeout(resolve,1000));
   }
 }
 const anchor=scene.dice?dicePosition(ctx,scene.key,revision):scene.photon?photonRevisionAnchor(ctx,scene):scene.defence?replayDefenceTrial(completeRoom,(historyReader??=createEquippedReplayReader(ctx)).at(revision),scene.defence):scene.branch?restoreSearchBranch(scene,ctx):scene.equippedHistory||recordedOpening?(historyReader??=createEquippedReplayReader(ctx)).at(revision):
   completeRoom?.root??baselineRoot(ctx,revision);
 if(recordedOpening&&anchor.stateHash!==completeRoom.root.stateHash)throw Error('Recorded first deployment and roster study have different positions');
 const source=completeRoom?.authority??read('binding/authority.json');
 const {receiptHash:old,...body}=source;
 if(scene.dice){body.state=anchor.state;body.conditionalEngineeringScenario={kind:'poland-photon-armour-outcome',
   faces:scene.key,sourceParent:diceIndex().parent,trialBinding:anchor.matchBindingHash,trialJournal:anchor.journalHeadHash,
   verifiedSourceHash:anchor.stateHash,originRevision:revision,trainingTruth:false};}
 else if(scene.branch){body.state=anchor.state;body.conditionalEngineeringScenario={kind:'poland-search-branch',
   ...scene.branch,verifiedSourceHash:anchor.stateHash,verifiedJournal:anchor.journalHeadHash,trainingTruth:false};}
 else if(scene.defence){body.state=anchor.state;body.conditionalEngineeringScenario={kind:'poland-defence-trial',sourceRevision:revision,
   saves:scene.defence.summary.saves,trialJournal:anchor.journalHeadHash,verifiedSourceHash:anchor.stateHash,trainingTruth:false};}
 else if(revision){body.state=anchor.state;body.conditionalEngineeringScenario={kind:'poland-fixed-position-study',originRevision:revision,verifiedSourceHash:anchor.stateHash,trainingTruth:false};}
 const authority={...body,receiptHash:hash(body)};
 const store=createSqliteStarcraftTmgRoomStore({filename:path.join(folder,id+'.sqlite'),encryption:{key:secret,keyId:'poland-player-local',trustLevel:'development_fixture'}});
 const room=createStarcraftTmgRoomRuntime({authorityEngine:ctx.engine,roomStore:store});
 const seatFile=path.join(folder,id+'.private-seats');let seats;
 if(fs.existsSync(seatFile))seats=JSON.parse(fs.readFileSync(seatFile));
 else{const r=ok(await room.createRoom({roomId:id,matchId:id,title:'波兰首轮 · 双 2000 矿',initialStateAuthority:authority,serverSeatPlan:authority.serverSeatPlan}));
   seats=r.credentials;fs.writeFileSync(seatFile,JSON.stringify(seats),{mode:0o600,flag:'wx'});}
 const aggregate=await store.loadRoom(id);if(!aggregate)throw Error('Missing room aggregate');
 const env=aggregate.envelope;
 if(!scene.branch&&!revision&&!aggregate.stateRevision&&env.stateHash!==ctx.initial.stateHash)throw Error('Opening drift');
 const evidence=env.matchBindingHash===ctx.initial.matchBindingHash?indexEvidence(env.matchBindingHash):{state:()=>boundsUnknown,action:()=>boundsUnknown};
 const http=createStarcraftTmgLevel3HttpAdapter({roomRuntime:room,assetRoot:root});
 const saved=ledger.prepare('SELECT action,seq FROM selection WHERE room=? AND pre=?').get(id,env.stateHash);
 const prior=ledger.prepare("SELECT action FROM draft WHERE room=? AND pre=? AND json_extract(display,'$.requested')=1 ORDER BY rowid DESC LIMIT 1").get(id,env.stateHash);
 const table={id,revision,room,store,seats,ctx,http,evidence,env,branch:scene.branch?branchDescription(scene):null,
   origin:completeRoom&&!scene.branch&&!scene.defence?{revision,stateHash:anchor.stateHash,journal:anchor.journalHeadHash,
     ...(scene.photon?{candidateVersion:scene.version,photonLine:scene.label}: {}),
     ...(scene.dice?{diceKey:scene.key,sourceParent:diceIndex().parent,trialBinding:anchor.matchBindingHash}: {})}:null,
   latest:saved?.action??prior?.action??null,lastPre:env.stateHash,busy:false,seq:saved?.seq??0};
 if(completeRoom&&env.stateRevision===0&&env.stateHash!==anchor.stateHash)throw Error('Equipped replay origin changed');
 if(id===equippedStudyId&&env.stateRevision===0){
   const witnessed=completeRoom.branches.map(branch=>branch.proposal);
   const stored=witnessed.every(p=>requestedDraft(longQueue,env,hash(p))&&
     ledger.prepare('SELECT 1 FROM draft WHERE room=? AND pre=? AND action=?').get(id,env.stateHash,hash(p)));
   if(!stored)seedOpening(table,env,ctx,witnessed);
 }
 if((scene.defence||scene.dice&&readDiceHead(scene.key).hand===revision)&&env.stateRevision===0&&!env.state.gameOver){
   const study=studyFor(env,{},ctx),decision=study.menu(env);
   const proposal=select(study,env,decision,[]);
   const checked=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal});
   if(!checked.ok)throw Error('骰后走法预览失败 '+JSON.stringify(checked.error));
   const core=checked.preview.core;
   remember(table,env,core,false);
   register(longQueue,env,core.proposal,{...describe(decision,core.proposal),ruleActionHash:hash(core.action)});
 }
 if(scene.equippedHistory||recordedOpening)attachRecordedNext(table);
 if(scene.photon)attachPhotonNext(table,scene,()=>anchor);
 if(scene.dice)attachDiceNext(table,scene);
 if(table.branch&&env.stateRevision===0){
  const b=table.branch,next=b.originalClock?b.steps[b.step]:b.next;
  assertBranchOrigin(b,anchor);
  if(b.originalClock&&next){
    // The signed original choice is immediately comparable. A player draft is previewed when the player chooses it.
    b.next={sourceProposal:next.hash,receipt:next.journal,side:next.side};
  }else if(next&&!b.sourceGrid){
    const receipt=searchReceipt(searchFolder,b.job,next.journal);
    if(!receipt)throw Error('该路线的下一手缺少已验证的行动收据');
    attachExpectedNext(table,receipt,next.side,b,()=>anchor);
  }
 }
 return table;
}
function seedOpening(table,env,ctx,witnessed){
   const study=studyFor(env,{},ctx),decision=study.menu(env);
   const domains=new Set(decision.space.parameterDomains.map(domain=>domain.domainId));
   const proposals=witnessed.every(p=>p.kind==='parameterized'&&domains.has(p.domainId))
     ? witnessed : seedDeployments(study,env,decision);
   for(const proposal of proposals){
     const preview=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal});
     if(!preview.ok)throw Error('Equipped deployment preview failed: '+JSON.stringify(preview.error));
     const core=preview.preview.core;
     remember(table,env,core,false);
     register(longQueue,env,core.proposal,describe(decision,core.proposal));
   }
}
function revisedArmourAt(scene){
  if(!scene.photon||scene.revision<5||!scene.label||!['d','r'].includes(scene.label[0]))return null;
  const label=scene.label,opening=photonRevisionReceipt(3,label),ability=photonRevisionReceipt(5,label);
  if(opening.action.pieceId!=='raven-8'||ability.action.abilityName!=='Photon Overcharge')return null;
  const point=opening.proposal.parameters.path.at(-1),result={point:[point.xMilliInches/1000,point.yMilliInches/1000]};
  if(scene.revision>=7){
    const roll=photonRevisionReceipt(7,label);
    if(roll.action.actionType==='roll_automatic_hits_armour_pool')result.dice=roll.chanceReveal.reveals.map(d=>d.outcome);
  }
  if(scene.revision>=8){
    const end=photonRevisionReceipt(8,label),hit=end.events.find(e=>e.type==='automatic_hits_damage'&&e.targetId==='raven-8');
    if(hit){result.damage=hit.stages.totalDamage;result.receipt=end.journalHash;}
  }
  return result;
}

function assertRevisedOrigin(report,origin){
  if(report.position.state!==origin.stateHash||report.position.hand!==origin.revision)throw Error('Revised search position differs from the restored source');
}
function assertBranchOrigin(branch,anchor){
  if(branch.state!==anchor.stateHash||branch.journal!==anchor.journalHeadHash)throw Error('Search branch replay drift');
}
function attachDiceNext(table,scene){
  if(table.env.stateRevision!==0)return;
  const head=readDiceHead(scene.key);
  if(!head||scene.revision>=head.hand||table.origin.next)return;
  const r=readDiceReceipt(scene.key,scene.revision+1);
  attachExpectedNext(table,r,r.applyingSeatKey,table.origin,()=>dicePosition(table.ctx,scene.key,scene.revision));
}
function attachPhotonNext(table,scene,readAnchor){
  if(table.env.stateRevision!==0)return;
  const revision=scene.revision;
  const pos=revisedPositionReport(table.origin.journal,table.ctx.initial.matchBindingHash)?.position;
  const labels=pos?pos.actions.map(a=>{
    const child=photonRevisionScene(a.scene);
    if(!child||child.revision!==revision+1)throw Error('Unbound revised choice at '+a.scene);
    return child.label;
  }):revision===2?[null,'ownentry']:revision===4&&(!scene.label||['pass','overcharge'].includes(scene.label))?['pass','overcharge']:[];
  const receipts=labels.map(label=>({label,r:photonRevisionReceipt(revision+1,label)})).filter(choice=>choice.r);
  if(pos&&receipts.some(({r},i)=>r.journalHash!==pos.actions[i].receipt||r.proposalHash!==pos.actions[i].key))
    throw Error('Revised action or journal differs from the value graph');
  const next=photonRevisionReceipt(revision+1,scene.label);
  const stamp=[...receipts.map(c=>c.r.journalHash),next?.journalHash].join('/');
  if(table.photonStamp===stamp)return;
  const choices=[];
  for(const {label,r} of receipts){
    if(r.journalHash===next?.journalHash)continue;
    const origin={...table.origin};
    attachExpectedNext(table,r,r.applyingSeatKey,origin,readAnchor);
    choices.push({label,scene:'q'+(label??'')+r.postStateRevision,...origin.next});
  }
  if(next){
    attachExpectedNext(table,next,next.applyingSeatKey,table.origin,readAnchor);
    const picked=receipts.find(c=>c.r.journalHash===next.journalHash);
    if(picked)choices.push({label:picked.label,scene:'q'+(picked.label??'')+next.postStateRevision,...table.origin.next});
  }
  table.origin.photonChoices=choices;
  table.photonStamp=stamp;
}
function attachRecordedNext(table){
  const {env,origin,revision}=table;
  if(env.stateRevision!==0||origin.next)return;
  const next=verifiedEquippedStep(revision+1);
  if(!next)return;
  attachExpectedNext(table,next.receipt,next.public.side,origin,()=>historyReader.at(revision));
}
function attachExpectedNext(table,receipt,sourceSide,origin,readAnchor){
  const {env,ctx}=table;
  if(receipt.preStateHash!==env.stateHash||receipt.previousJournalHash!==origin.journal)
    throw Error('Recorded choice does not follow this replay origin');
  const actionHash=hash(receipt.action);
  const known=ledger.prepare("SELECT action,params,display FROM draft WHERE room=? AND pre=? AND json_extract(display,'$.ruleActionHash')=?")
    .all(table.id,env.stateHash,actionHash);
  const compatible=known.filter(r=>{
    const proposal=JSON.parse(r.params),original=receipt.proposal;
    return proposal.kind===original.kind&&hash(proposal.parameters??null)===hash(original.parameters??null);
  });
  const revisedSource=!!table.origin?.candidateVersion;
  const originalMatch=!revisedSource&&!table.origin?.diceKey&&process.env.POLAND_SEARCH_RELEASE==='v2';
  const graph=originalMatch?originalGraph():null;
  const fork=graph?.rows.get(origin.journal);
  const existingValues=originalMatch&&table.origin?recordedValueAt(table.origin,ctx.initial.matchBindingHash):null;
  const priorShortcut=existingValues?.openingSupport?.length>1||existingValues?.payments?.cases?.length>0;
  if(compatible.length===1&&(revisedSource||priorShortcut||fork?.state===env.stateHash&&fork.actions.length>1)){
    const [saved]=compatible,row=JSON.parse(saved.display),proposal=JSON.parse(saved.params);
    const job=requestedDraft(longQueue,env,saved.action);
    if(job&&row.side===sourceSide&&row.rev===0&&row.hash===saved.action&&
      hash(proposal)===saved.action&&hash(JSON.parse(job.params))===saved.action&&
      JSON.parse(job.display).ruleActionHash===actionHash){
      table.onlyChoice=null;
      origin.next={hash:saved.action,sourceProposal:receipt.proposalHash,actionHash,receipt:receipt.journalHash,side:sourceSide};
      return;
    }
  }
  const study=studyFor(env,{},ctx),decision=study.menu(env),side=decision.side;
  if(side!==sourceSide)throw Error('Recorded choice belongs to a different seat');
  const original=receipt.proposal;
  let proposal=original;
  if(original.kind==='finite'){
    const entry=decision.space.finiteActions.find(row=>hash(row.action)===actionHash);
    if(!entry)throw Error('Recorded finite action is missing at its source position');
    proposal={kind:'finite',actionKey:entry.actionKey};
  }else if(!decision.space.parameterDomains.some(row=>row.domainId===original.domainId)){
    const anchor=readAnchor();
    const originalMenu=studyFor(anchor,{},ctx).menu(anchor);
    const source=originalMenu.space.parameterDomains.find(row=>row.domainId===original.domainId);
    const entries=decision.space.parameterDomains.filter(row=>source?.humanConfirmationSourceDomainId&&
      row.humanConfirmationSourceDomainId===source.humanConfirmationSourceDomainId);
    if(entries.length!==1)throw Error('Recorded parameter domain is ambiguous at its source position');
    proposal={...original,domainId:entries[0].domainId};
  }
  const checked=study.engine.preview({envelope:env,seatAuthority:study.auth[side],proposal});
  if(!checked.ok)throw Error('Recorded choice could not be previewed: '+JSON.stringify(checked.error));
  const core=checked.preview.core;
  if(hash(core.action)!==actionHash)throw Error('Replay study and recorded rule action differ');
  remember(table,env,core,false);
  register(longQueue,env,core.proposal,{...describe(decision,core.proposal),ruleActionHash:actionHash});
  table.onlyChoice=certifyOnlyAction(study,env,decision,core);
  origin.next={hash:core.proposalHash,sourceProposal:receipt.proposalHash,actionHash,receipt:receipt.journalHash,side};
}
async function get(scene){if(!opening.has(scene.id))opening.set(scene.id,create(scene).catch(e=>{opening.delete(scene.id);throw e;}));return opening.get(scene.id);}
function remember(t,e,core,requested){
 const p=core.proposal.parameters,dest=p?.path?.at(-1),cash=t.evidence.action(e.stateHash,core.proposalHash);
 const ruleActionHash=hash(core.action);
 const ability=core.action.abilityName??(t.displayMenu?.hash===core.legalSpaceHash?t.displayMenu.names.get(core.proposal.domainId):null);
 const row={hash:core.proposalHash,ruleActionHash,pre:e.stateHash,side:core.seatKey,kind:core.action.actionType,ability:ability??null,unit:core.action.pieceId??null,rev:e.stateRevision,
   point:dest?[dest.xMilliInches/1000,dest.yMilliInches/1000]:null,requested,interval:cash[0]!=='0/1'||cash[1]!=='1/1'?cash:core.result.postStateHash?t.evidence.state(core.result.postStateHash):cash};
 ledger.prepare(`INSERT INTO draft VALUES(?,?,?,?,?) ON CONFLICT(room,pre,action) DO UPDATE SET display=json_set(draft.display,
   '$.ruleActionHash',json_extract(excluded.display,'$.ruleActionHash'),
   '$.ability',coalesce(json_extract(excluded.display,'$.ability'),json_extract(draft.display,'$.ability')),
   '$.requested',json(iif(json_extract(draft.display,'$.requested') OR json_extract(excluded.display,'$.requested'),'true','false')))
   WHERE json_extract(draft.display,'$.ruleActionHash') IS NOT json_extract(excluded.display,'$.ruleActionHash')
      OR (json_extract(excluded.display,'$.ability') IS NOT NULL AND json_extract(excluded.display,'$.ability') IS NOT json_extract(draft.display,'$.ability'))
      OR (json_extract(excluded.display,'$.requested') AND NOT coalesce(json_extract(draft.display,'$.requested'),0))`)
   .run(t.id,e.stateHash,row.hash,JSON.stringify(row),JSON.stringify(core.proposal));
 if(requested){register(longQueue,e,core.proposal,row);if(t.latest!==row.hash)t.seq=0;t.latest=row.hash;t.lastPre=e.stateHash;
   ledger.prepare('INSERT OR REPLACE INTO selection VALUES(?,?,?,?)').run(t.id,e.stateHash,row.hash,t.seq);}
 return row;
}
function expand(t,near,budget,action,expectedState){
 const env=t.env,pre=env.stateHash;
 if(t.busy||expectedState!==pre)return false;
 const rows=ledger.prepare('SELECT action,display,params FROM draft WHERE room=? AND pre=?').all(t.id,pre);
 const source=rows.find(row=>row.action===action)??requestedDraft(longQueue,env,action);
 if(!source)return false;
 const generation=action,base=JSON.parse(source.params);
 if(near&&(!base.parameters?.path?.length||!Array.isArray(base.parameters?.placements)))return false;
 let start=0;
 if(near){
   const record=ledger.prepare('INSERT INTO nearby_cursor VALUES(?,?,?,4) ON CONFLICT(room,pre,action) DO UPDATE SET next=next+4 RETURNING next').get(t.id,pre,action);
   start=record.next-4;
 }
 t.latest=action;t.lastPre=pre;
 ledger.prepare('INSERT OR REPLACE INTO selection VALUES(?,?,?,?)').run(t.id,pre,action,start);
 register(longQueue,env,base,JSON.parse(source.display));
 const previous=Object.fromEntries(rows.map(r=>[r.action,JSON.parse(r.display).budget??0]));
 const worker=new Worker(new URL('./poland-player-analysis.mjs',import.meta.url),{workerData:{id:t.id,env,match:t.ctx.initial.matchBindingHash,budget,base,near,start,previous}});
 t.busy=true;t.note='正在搜索';let error;
 worker.on('message',m=>{
   if(m.rejected){t.rejected=(t.rejected??0)+1;return;}
   if(m.core){const row=remember(t,env,m.core,false);register(longQueue,env,m.core.proposal,row);return;}
   const saved=ledger.prepare('SELECT display FROM draft WHERE room=? AND pre=? AND action=?').get(t.id,pre,m.hash);
   if(saved)ledger.prepare('UPDATE draft SET display=? WHERE room=? AND pre=? AND action=?').run(JSON.stringify({...JSON.parse(saved.display),...m.result,budget:m.budget}),t.id,pre,m.hash);
 });
 worker.on('error',e=>{error=e.message;});
 worker.on('exit',code=>{t.busy=false;if(t.latest===generation&&t.env.stateHash===pre)t.note=error??(code?'本批中断':'已完成本批搜索');});
 return true;
}
const prefix='/starcraft-tmg-level3/api/v1/rooms/';
async function handle(req){
  const {pathname:p,method,query,headers}=req;
  if(headers.host!=='127.0.0.1:'+port)return json({ok:false},403);
  if(p.startsWith('/desk-api/')){
   if(method!=='POST'||headers.origin!==origin)return json({ok:false},403);
   const scene=sceneAt(req.body.scene);if(!scene)return json({ok:false},404);const t=await get(scene);
   if(p==='/desk-api/prepare')return json({ready:true});
   if(p==='/desk-api/seat'){
     const side=req.body.side;if(!t.seats[side])return json({ok:false},404);
     const recovered=ok(await t.room.issueSeatRecovery({roomId:t.id,seatToken:t.seats[side].seatToken}));
     return json({url:'/room/'+t.id+'#recovery='+encodeURIComponent(recovered.recovery.recoveryToken)});
   }
   if(p==='/desk-api/preview-recorded-choice'){
     const {pre,journal,action}=req.body,env=t.env;
     if(!scene.equippedHistory||env.stateRevision!==0||!t.origin||
       pre!==env.stateHash||pre!==t.origin.stateHash||journal!==t.origin.journal)
       return json({error:'这步走法与当前回放位置不符'},409);
     const menu=t.revision===endingDecisionRevision()?endingMenuPacket(recordedMenuWitness(t.revision)):recordedChoicesAt(t.revision);
     if(!menu||!menu.moves.some(m=>m.action===action))return json({error:'原裁判菜单中没有这个走法'},400);
     const anchor=historyReader.at(t.revision);
     const selected=previewRecordedChoice({source:studyFor(anchor,{},t.ctx),study:studyFor(env,{},t.ctx),
       original:anchor,current:env,menu,choice:action});
     const job=register(longQueue,env,selected.core.proposal,selected.description);
     return json({job,action:selected.core.proposalHash,sourceProposal:action,ruleAction:selected.description.ruleActionHash,
       state:env.stateHash,journal:t.origin.journal});
   }
   if(p==='/desk-api/photon-action'){
     const {root,parent,pre,action}=req.body;
     if(!scene.photon||scene.revision<3||t.env.stateRevision!==0||t.env.state.gameOver||parent!==t.origin.journal||
        pre!==t.env.stateHash||root!==photonRevisionReceipt(2).journalHash)
       return json({error:'当前局面与原局收据不一致，请在回放局面重新预览'},409);
     const saved=ledger.prepare('SELECT result FROM photon_draft WHERE room=? AND parent=? AND action=?').get(t.id,parent,action);
     if(saved){resumePlayerActions();return json(revisedInputStatus(JSON.parse(saved.result)));}
     const draft=requestedDraft(longQueue,t.env,action);
     if(!draft)return json({error:'请先在当前战桌预览完整走法'},409);
     const original=photonRevisionAnchor(t.ctx,scene);
     const result=requestRevisedAction({scene,original,env:t.env,room:t.ctx,raw:JSON.parse(draft.params),ruleHash:JSON.parse(draft.display).ruleActionHash});
     if(!['queued','verified'].includes(result.status))return json({error:result.reason},422);
     ledger.prepare('INSERT OR IGNORE INTO photon_draft VALUES(?,?,?,?)').run(t.id,parent,action,JSON.stringify(result));
     resumePlayerActions();return json(result);
   }
   if(p==='/desk-api/photon-opening'){
     const {root,parent,pre,action}=req.body;
     if(!scene.photon||scene.revision!==2||t.env.stateRevision!==0||parent!==t.origin.journal||
        pre!==t.env.stateHash||root!==photonRevisionReceipt(2).journalHash)
       return json({error:'首部署前态已变化，请重新预览'},409);
     const draft=requestedDraft(longQueue,t.env,action);
     if(!draft)return json({error:'请先在原战桌预览完整部署与队形'},409);
     const saved=ledger.prepare('SELECT result FROM photon_draft WHERE room=? AND parent=? AND action=?').get(t.id,parent,action);
     if(saved){
       const r=JSON.parse(saved.result);resumeOpeningInputs();return json(r.label?openingInputStatus(r.label):r);
     }
     const original=photonRevisionAnchor(t.ctx,scene);
     const result=requestOpeningInput({original,env:t.env,room:t.ctx,raw:JSON.parse(draft.params),ruleHash:JSON.parse(draft.display).ruleActionHash});
     if(!['queued','verified'].includes(result.status))return json({error:result.reason},422);
     ledger.prepare('INSERT OR IGNORE INTO photon_draft VALUES(?,?,?,?)').run(t.id,parent,action,JSON.stringify(result));
     resumeOpeningInputs();return json(result);
   }
   if(p==='/desk-api/original-draft'){
     const from=activeOriginalAnchor(t),{pre,parent,root,action}=req.body;
     if(!from||pre!==from.state||parent!==from.parent||root!==from.root)return json({error:'所选原局或动作前态已经变化'},409);
     const draft=requestedDraft(longQueue,t.env,action);
     if(!draft)return json({error:'请先在该战桌预览完整的合法走法'},409);
     const saved=ledger.prepare('SELECT result FROM native_draft WHERE room=? AND parent=? AND action=?').get(t.id,parent,action);
     const previous=saved?JSON.parse(saved.result):null,env=t.env;
     if(previous?.deskWitness===hash([env.matchBindingHash,env.journalHeadHash,action]))return json(previous);
     const raw=JSON.parse(draft.params),ruleHash=JSON.parse(draft.display).ruleActionHash;
     const restored=previous&&reconnectPlayerDraft({previous,from,env,raw,ruleHash});
     const checked=restored??await new Promise((resolve,reject)=>{
       const worker=new Worker(new URL('./poland-player-draft-worker.mjs',import.meta.url),{workerData:{scene,from,env,raw,ruleHash}});
       worker.once('message',resolve);worker.once('error',reject);
       worker.once('exit',code=>reject(Error('原局复验未返回结果，退出码 '+code)));
     });
     if(checked.status!=='verified')return json({error:(checked.status==='rejected'?'原局裁判拒绝该走法，':'原局动作尚无法对应，')+checked.reason},422);
     if(previous&&['root','parent','state','action','receipt','checkpoint'].some(field=>previous[field]!==checked[field]))
       throw Error('重验的玩家输入与原签收据不一致');
     ledger.prepare('INSERT INTO native_draft VALUES(?,?,?,?) ON CONFLICT(room,parent,action) DO UPDATE SET result=excluded.result')
       .run(t.id,parent,action,JSON.stringify(checked));
     if(t.env.journalHeadHash!==env.journalHeadHash)return json({error:'当前战桌已向前操作，原动作的复验结果已保存'},409);
     return json(checked);
   }
   if(p==='/desk-api/search'){if(t.busy)return json({busy:true});const budget=req.body.budget;
     if(!Number.isInteger(budget)||budget<1||budget>32)return json({ok:false},400);
     const started=expand(t,req.body.near===true,budget,req.body.action??t.latest,req.body.pre??t.lastPre);
     return started?json({ok:true}):json({error:'请重新选择当前局面的合法走法'},409);}
   if(p==='/desk-api/state'){
     if(scene.dice)attachDiceNext(t,scene);
     if(scene.equippedHistory)attachRecordedNext(t);
     if(scene.photon)attachPhotonNext(t,scene,()=>photonRevisionAnchor(t.ctx,scene));
     const e=t.env,ending=terminalStateValues(e.state);
     const rows=ledger.prepare('SELECT display,params FROM draft WHERE room=? AND pre=? ORDER BY rowid').all(t.id,e.stateHash).map(withFormation);
     const jobs=jobsAt(longQueue,e);
     const previousRows=e.stateRevision?ledger.prepare("SELECT display,params FROM draft WHERE room=? AND json_extract(display,'$.rev')=? ORDER BY rowid").all(t.id,e.stateRevision-1).map(withFormation):[];
     const originalAnchor=scene.dice||scene.photon?null:activeOriginalAnchor(t),nativeDrafts={};
     if(originalAnchor){
       const graph=originalGraph(),parent=graph.rows.get(originalAnchor.parent);
       if(!t.branch?.originalClock){
         if(t.nativeMenu?.version!==graph.version||t.nativeMenu?.parent!==parent.journal)
           t.nativeMenu={version:graph.version,parent:parent.journal,choices:originalPositionChoices(graph,parent)};
         originalAnchor.choices=t.nativeMenu.choices;
       }
       const drafts=ledger.prepare('SELECT action,result FROM native_draft WHERE room=? AND parent=?').all(t.id,originalAnchor.parent);
       const audited=drafts.length>0&&hasOriginalValueAudit(graph);
       if(audited&&parent)originalAnchor.comparisons={before:parent.bounds,actions:Object.fromEntries(parent.actions.map(a=>
         [a.action,{bounds:a.bounds,bestFor:a.bestFor??[]}]))};
       for(const row of drafts){
         const proof=JSON.parse(row.result);
         if(proof.status!=='verified'||proof.root!==originalAnchor.root||proof.parent!==originalAnchor.parent||proof.state!==originalAnchor.state)continue;
         const a=parent?.actions.find(a=>a.action===proof.action&&a.outcomes.some(o=>o.child===proof.receipt));
         const child=a&&graph.rows.get(proof.receipt);
         const valueStatus=!a?'awaiting_graph':audited?'audited':'awaiting_audit';
         const coverage=child?{hand:child.revision+1,side:child.side,menu:child.menu,tried:child.actions.length,
           weight:a.total-a.missing,total:a.total}:null;
         nativeDrafts[row.action]={...proof,valueStatus,coverage,bounds:audited&&a?a.bounds:null,
           line:proof.line?.task?originalChoiceStatus(originalChoiceRequest(proof.line.task)):proof.line};
       }
     }
     const photonInputs={};
     if(scene.photon&&scene.revision>=2&&!e.stateRevision){
       for(const row of ledger.prepare('SELECT action,result FROM photon_draft WHERE room=? AND parent=?').all(t.id,t.origin.journal)){
         const input=JSON.parse(row.result);photonInputs[row.action]=input.type==='revised_action'?revisedInputStatus(input):input.label?openingInputStatus(input.label):input;
       }
       if(scene.revision===2)resumeOpeningInputs();
       else if(Object.keys(photonInputs).length)resumePlayerActions();
     }
     const revised=scene.photon&&e.stateRevision===0?revisedPositionReport(t.origin.journal,t.ctx.initial.matchBindingHash):null;
     if(revised)assertRevisedOrigin(revised,t.origin);
     return json({revised,entryArmour:!e.stateRevision?revisedArmourAt(scene):null,photonInputs,originalAnchor,nativeDrafts,jobs,previousRows,revision:e.stateRevision,stateHash:e.stateHash,sourceRevision:t.revision,origin:t.origin,branch:t.branch,
       activeEdgeLocks:(e.state.board?.deploymentEdgeLocks??[]).filter(lock=>lock.roundApplied===e.state.round&&lock.expiresAt==='round_end').map(lock=>({edge:lock.edgeSide,target:lock.targetSideKey})),
       onlyChoice:t.onlyChoice?.state===e.stateHash?t.onlyChoice:null,
       diceOutcome:scene.dice?{key:scene.key,actual:diceIndex().actual,damage:diceIndex().rows[scene.key].damage,hp:diceIndex().rows[scene.key].hp,
         head:readDiceHead(scene.key).hand,sourceParent:diceIndex().parent,weight:[1,216]}:null,
       sourceValue:e.stateRevision===0&&!scene.dice?recordedValueAt(t.origin,t.ctx.initial.matchBindingHash):null,
       photonEvidence:scene.photon?photonSearchEvidence():null,
       verifiedThrough:scene.dice?readDiceHead(scene.key).hand:scene.photon?scene.verifiedThrough:t.origin?(equippedReplayStatus()?.revision??0):null,round:e.state.round,scores:e.state.scores,
       seat:e.state.pendingOfficialReactionWindow?.prioritySideKeys[e.state.pendingOfficialReactionWindow.priorityIndex]
         ??(e.state.selectedRosterActivationWindow?.stage==='after_action'?e.state.selectedRosterActivationWindow.sideKey:null)
         ??(e.stateRevision===0?t.branch?.next?.side??t.origin?.next?.side:null)??e.state.activeSideKey??e.state.firstPlayerSideKey,
       outcome:ending?.outcome,interval:ending?.player1??revised?.position.player1??t.evidence.state(e.stateHash),protossInterval:ending?.player2??revised?.position.player2??boundsUnknown,
       previewRefusal:t.previewRefusal?.journal===e.journalHeadHash?t.previewRefusal:null,
       rows,latest:t.latest,busy:t.busy,note:t.note,rejected:t.rejected??0});}
   return json({ok:false},404);
  }
  const roomPrefix=[prefix,PRODUCT_PREFIX+'/rooms/'].find(lead=>p.startsWith(lead));
  const scene=roomPrefix?sceneForRoom(p.slice(roomPrefix.length).split('/')[0]):null;
  if(scene){
   const id=scene.id,api=prefix+id,pr=PRODUCT_PREFIX+'/rooms/'+id;
   const t=await get(scene);
   if(p===pr+'/revision')return json({ok:true,roomId:id,stateRevision:t.env.stateRevision,stateHash:t.env.stateHash});
   if(p===pr+'/provider-key')return json({ok:true,provider:{enabled:false,configured:false,usedFor:[]}});
   if(p.startsWith(pr+'/web-seat/'))return webSeatSession({request:req,roomRuntime:t.room,privatePayloadCodec:codec,roomId:id,tabId:p.split('/').at(-1),origin});
   if(p===api||p.startsWith(api+'/')){
     const before=t.env;
     const result=await t.http.handle(req),v=result.response?.result;
     if(result.status===200&&p===api+'/legal-space'&&v?.legalSpace?.stateHash===t.env.stateHash){
       t.displayMenu={hash:v.legalSpace.legalSpaceHash,names:new Map(v.legalSpace.parameterDomains.map(d=>[d.domainId,d.abilityName]))};
     }
     if(result.status===200&&p===api+'/preview'&&v?.preview?.core){
       const core=v.preview.core;
       if(core.preStateHash===t.env.stateHash){remember(t,t.env,core,true);t.previewRefusal=null;}
     }
     if(p===api+'/preview'&&v?.ok===false&&req.body?.proposal&&before.journalHeadHash===t.env.journalHeadHash&&
       ['PARAMETER_DOMAIN_VIOLATION','PARAMETER_INVALID','PROPOSAL_INVALID'].includes(v.reason)){
       t.previewRefusal={pre:before.stateHash,journal:before.journalHeadHash,proposal:hash(req.body.proposal),reason:v.reason,
         message:typeof v.message==='string'?v.message:null};
     }
     if(result.status===200&&p===api+'/apply'&&v?.ok){const a=await t.store.loadRoom(id);t.env=a.envelope;t.latest=null;t.note='';t.rejected=0;}
     return result;
   }return json({ok:false},404);
  }
  if(p==='/starcraft-tmg-level3/media/v1/release-units'){
    const info=read('input.json'),releaseId=info.manifest.releaseId,datasetHash=info.context.dataset.datasetHash;
    return json({ok:true,releaseId,datasetHash,units:{},gameMedia:{}});
  }
  return null;
}
parentPort.on('message',async ({id,request})=>{
  try{
    const result=await handle({...request,query:new URLSearchParams(request.query),rawBody:Buffer.from(request.rawBody)});
    parentPort.postMessage({id,result});
  }catch(error){
    console.error('Player room request:',error.message);
    parentPort.postMessage({id,result:json({error:error.message},500)});
  }
});
