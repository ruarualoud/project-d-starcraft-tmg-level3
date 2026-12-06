import {hasOpponentBudgets} from './poland-opponent-budgets.mjs';
import {firstOpponentEvidence,requestOpponentBudget} from './poland-first-opponent-turn.mjs';
import {deploymentBoundaryAt,deploymentEndpointAt,deploymentMemberAt} from './poland-original-deployment-coverage.mjs';
import {coordinateReplyComparisons,formationRelocations} from './poland-coordinate-reply-evidence.mjs';
import {originalBoundProof} from './poland-original-bound-proof.mjs';
import {diceIndex,diceScene,diceSceneName,readDiceReceipt,readDiceHead} from './poland-photon-dice-branches.mjs';
import {finiteChoiceMenu,requestFiniteChoice} from './poland-finite-choice-requests.mjs';
import {compareOpeningReactions,openingReactionReport} from './poland-search-opening-reactions.mjs';
import {occupiedFormationEvidence} from './poland-occupied-formation-evidence.mjs';
import {requestSpatialBudget,selectedOpeningMenus} from './poland-original-spatial-budget.mjs';
import {photonRevisionScene,photonRevisionReceipt,verifiedPhotonLine} from './poland-photon-source-evidence.mjs';
import {releaseVersion,releaseId} from './poland-release-profile.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Worker} from 'node:worker_threads';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes} from 'node:crypto';
import {createRosterWorkspaceServerV1} from '../serve-ticket-27-slice-271-roster-workspace-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {paymentReference,endingDecisionRevision,recordedMenuWitness,verifiedEquippedStep,equippedHistoryScene,equippedReplayStatus} from './poland-equipped-history.mjs';
import {searchReceipt,savedOpeningJobs,requestContinuation} from './poland-search-receipt.mjs';
import {compareOriginalReplyLines,requestOriginalReply,requestReplyPairBudget} from './poland-opening-reply-requests.mjs';
import {originalReplyReceipt} from './poland-original-reply-replay.mjs';
import {createBranchScene,branchScene,branchForRoom,branchDescription} from './poland-branch-room.mjs';
import {requestOriginalChoice} from './poland-original-choice-requests.mjs';
import {searchLineBounds} from './poland-branch-values.mjs';
import {openingSegmentCoverage} from './poland-opening-coverage.mjs';
import {matchesRecordedDefence} from './poland-defence-evidence.mjs';
import {defenceTrials} from './poland-defence-trials.mjs';
import {openingHandoff,compareOpeningHandoffs} from './poland-opening-handoff-evidence.mjs';
import {gridBoundaryEvidence,gridReceipt,gridSource,requestOpeningGrid,requestOpeningHandoff} from './poland-opening-grid-store.mjs';
import {folder as searchFolder,solverVersion,openQueue} from './poland-long-jobs.mjs';

import {pendingEndingProof} from './poland-ending-prefix.mjs';
import {endingChoiceAt,endingMenuPacket,endingTreePacket} from './poland-ending-tree-evidence.mjs';
import {paymentReceipt} from './poland-payment-evidence.mjs';
import {openingSupportProof} from './poland-opening-support-evidence.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const webRoot=process.argv[2],port=Number(process.argv[3]??18945);
if(!webRoot||!fs.existsSync(path.join(webRoot,'room/[roomId].html')))throw Error('Pass the existing Expo player Web export');
const folder=fileURLToPath(new URL('player-room/',directory));
const application=new URL('../../apps/starcraft-tmg-battle-lab/',import.meta.url);
const json=(response,status=200)=>({status,response});
const raw=(body,type)=>({status:200,rawBody:Buffer.from(body),headers:{'content-type':type,'cache-control':'no-store'}});
// The three referee workers use the same persisted recovery key. Create it
// before any worker opens a room on a fresh player table.
fs.mkdirSync(folder,{recursive:true});
const keyFile=path.join(folder,'room.private-key');
if(!fs.existsSync(keyFile))fs.writeFileSync(keyFile,randomBytes(32),{mode:0o600,flag:'wx'});
const preparing=new Map(),draftWork=new Map(),backends=new Map();
let sequence=0,draftQueue=Promise.resolve();
function queuedDraft(key,run){
  let job=draftWork.get(key);
  if(!job){
    job={};draftWork.set(key,job);
    draftQueue=draftQueue.then(run).then(
      result=>{job.result=result;job.done=Date.now();},
      error=>{job.result=json({error:error.message},500);job.done=Date.now();});
  }
  for(const [id,other] of draftWork)if(other.done&&Date.now()-other.done>120000)draftWork.delete(id);
  if(!job.result)return json({pending:true},202);
  draftWork.delete(key);return job.result;
}
let opponentWorker=null,opponentWake=false;
function resumeOpponentBudgets(){
  if(opponentWorker){opponentWake=true;return;}
  opponentWake=false;
  opponentWorker=new Worker(new URL('./poland-search-first-opponent.mjs',import.meta.url),{argv:['--requested']});
  opponentWorker.on('error',error=>console.error('Opponent search',error.message));
  opponentWorker.once('exit',()=>{opponentWorker=null;if(opponentWake)resumeOpponentBudgets();});
}
function crossedReply(input){
  const worker=new Worker(new URL('./poland-cross-reply-input.mjs',import.meta.url),{workerData:{kind:'cross_reply_input',input}});
  return new Promise((resolve,reject)=>{
    worker.once('message',result=>resolve(result?json(result):json({error:'两条原局路线缺少同一手、同一行动方的可比较走法'},409)));
    worker.once('error',reject);
    worker.once('exit',code=>reject(Error('交叉复验未返回结果，退出码 '+code)));
  });
}
function serviceGroup(request){
  const room=request.pathname.match(/\/rooms\/(poland-r1-[^/]+)/)?.[1];
  if(room==='poland-r1-equipped-study')return 'opening';
  if(room)return branchForRoom(room)?'branch':'replay';
  const scene=request.body?.scene;
  if(scene==='equipped')return 'opening';
  if(/^b[a-f0-9]{12}$/.test(scene))return 'branch';
  return 'replay';
}
function dispatch(request){
  const group=serviceGroup(request);
  let backend=backends.get(group);
  if(!backend){
    const worker=new Worker(new URL('./poland-player-service.mjs',import.meta.url),{workerData:{port}});
    const pending=new Map();
    backend={worker,pending};backends.set(group,backend);
    worker.on('message',({id,result})=>{
      pending.get(id)?.(result);pending.delete(id);
    });
    worker.on('error',error=>console.error('Player room worker:',error.message));
    worker.on('exit',()=>{
      if(backends.get(group)!==backend)return;
      backends.delete(group);
      for(const [scene,state] of preparing)if(state.group===group)preparing.delete(scene);
      for(const resolve of pending.values())resolve(json({error:'裁判进程已退出，请重新打开已保存的局面'},503));
      pending.clear();
    });
  }
  const id=++sequence;
  return new Promise(resolve=>{
    backend.pending.set(id,resolve);
    try{backend.worker.postMessage({id,request:{...request,query:request.query.toString()}});}
    catch(error){backend.pending.delete(id);resolve(json({error:error.message},500));}
  });
}
function preparation(req){
  const scene=req.body.scene;
  if(typeof scene!=='string'||scene.length>110)return json({error:'无效的战桌局面'},400);
  let state=preparing.get(scene);
  if(!state){
    state={group:serviceGroup(req)};preparing.set(scene,state);
    dispatch(req).then(result=>{state.result=result??json({error:'裁判没有返回局面'},500);});
  }
  if(!state.result)return json({preparing:true},202);
  if(state.result.status!==200)preparing.delete(scene);
  return state.result;
}
function replayTarget(revision,sourceScene){
  if(!Number.isSafeInteger(revision))return json({error:'请输入已复验的步数'},400);
  const conditional=typeof sourceScene==='string'&&sourceScene.startsWith('x');
  const dice=conditional&&diceScene(sourceScene);
  if(conditional&&!dice)return json({error:'该骰面或手号无有效记录'},409);
  if(dice&&revision<7)return replayTarget(revision,'qovercharge6');
  const revised=dice||photonRevisionScene(sourceScene);
  if(typeof sourceScene==='string'&&sourceScene.startsWith('q')&&!revised)return json({error:'这条回应尚无已复验的局面'},409);
  const key=dice?diceSceneName(dice.key,revision):(revised?'q'+(revised.label??''):'e')+revision;
  const scene=dice?diceScene(key):revised?photonRevisionScene(key):equippedHistoryScene(key);
  if(!scene)return json({error:'这一步还在等待独立重放'},409);
  let used=false;
  const dbFile=path.join(folder,scene.id+'.sqlite');
  if(fs.existsSync(path.join(folder,scene.id+'.private-seats'))){
    const db=new DatabaseSync(dbFile,{readOnly:true});
    try{used=db.prepare('SELECT state_revision FROM sc_rooms WHERE room_id=?').get(scene.id)?.state_revision>0;}
    finally{db.close();}
  }
  let name=key;
  if(used)do{name=key+'-'+randomBytes(6).toString('hex');}while(revised?fs.existsSync(path.join(folder,'poland-r1-photon-'+name+'.sqlite')):branchForRoom('poland-r1-equipped-'+name));
  return json({scene:name});
}
function scoringApproaches(proof){
  if(!proof.scoring)return [];
  const match=new URL('equipped-match/',directory),sources=[];
  for(const name of fs.readdirSync(match)){
    const m=/^marker-approaches-(\d+)\.public\.json$/.exec(name);
    if(!m)continue;
    const source=JSON.parse(fs.readFileSync(new URL(name,match)));
    if(source.scoreJournal!==proof.scoring.journal||source.round!==proof.round||source.revision!==Number(m[1]))continue;
    const step=verifiedEquippedStep(source.revision);
    if(step?.receipt.matchBindingHash!==proof.binding||step.receipt.journalHash!==source.sourceJournal||
      step.receipt.postStateHash!==source.source||source.scene!=='e'+source.revision)continue;
    const rows=source.rows.filter(row=>row.status==='replayed'&&row.receipt?.preStateHash===source.source&&
      row.receipt.matchBindingHash===source.studyBinding&&row.receipt.previousJournalHash===source.studyJournal&&
      row.receipt.proposalHash===row.action&&row.receipt.applyingSeatKey===source.side);
    if(rows.length)sources.push({scene:source.scene,revision:source.revision,side:source.side,
      moves:rows.map(({marker,unit,kind,after,job})=>({marker,unit,kind,point:after,job}))});
  }
  return sources.sort((a,b)=>a.revision-b.revision);
}
const server=await createRosterWorkspaceServerV1({root,webRoot,dataDirectory:folder,lazyWorkspace:true,liveEnabled:false,port,
  async productHandler(req){
    const {pathname:p,method,headers}=req;
    if(headers.host!=='127.0.0.1:'+port)return json({ok:false},403);
    if(p==='/desk'||p==='/')return raw(fs.readFileSync(new URL('player-search.html',application),'utf8')
      .replace('data-equipped-replay="false"','data-equipped-replay="true"'),'text/html; charset=utf-8');
    if(p==='/player-search.js'||p==='/player-impact.js'||p==='/player-search.css')
      return raw(fs.readFileSync(new URL(p.slice(1),application)),p.endsWith('js')?'text/javascript':'text/css');
    if(p==='/roster-route-evidence.json')return raw(fs.readFileSync(new URL('roster-route-evidence.public.json',directory)),'application/json; charset=utf-8');
    const compareHandoffs=/^\/equipped-receipts\/opening-handoff\/([a-f0-9]{64})\/([a-f0-9]{64})\.json$/.exec(p);
    if(method==='GET'&&compareHandoffs){const result=compareOpeningHandoffs(compareHandoffs[1],compareHandoffs[2]);
      return result?json(result):json({error:'两个落点均须有独立的换手收据'},404);}
    const handoff=/^\/equipped-receipts\/opening-handoff\/([a-f0-9]{64})\.json$/.exec(p);
    if(method==='GET'&&handoff){const result=openingHandoff(handoff[1]);
      return result?json(result):json({error:'该首部署尚无已核验的换手记录'},404);}
    const boundProof=/^\/equipped-receipts\/opening-grid\/bounds\/([a-f0-9]{64})\.json$/.exec(p);
    if(method==='GET'&&boundProof){
      const packet=gridBoundaryEvidence(boundProof[1],gridSource(verifiedEquippedStep(3)?.receipt));
      return packet?json(packet):json({error:'未找到匹配首部署的坐标边界核验'},404);
    }
    const gridProof=/^\/equipped-receipts\/opening-grid\/([a-f0-9]{64})\.json$/.exec(p);
    if(method==='GET'&&gridProof){
      const receipt=gridReceipt(gridProof[1]),source=gridSource(verifiedEquippedStep(3)?.receipt);
      if(!receipt||!source||receipt.matchBindingHash!==source.matchBindingHash||receipt.previousJournalHash!==source.previousJournalHash
        ||receipt.preStateHash!==source.preStateHash||receipt.legalSpaceHash!==source.legalSpaceHash)
        return json({error:'此首部署没有匹配当前原局的空间重放收据'},404);
      return json(receipt);
    }
    if(p==='/desk-api/opening-handoff'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const request=requestOpeningHandoff(req.body.job);
      return request?json(request):json({error:'请选择原比赛房已签名的首部署落点'},400);
    }
    if(p==='/desk-api/opening-grid'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const task=requestOpeningGrid(req.body.job,req.body.through);
      return task?json(task):json({error:'请选择当前首部署的已登记队形，每批最多追加 32 个坐标'},400);
    }
    if(p==='/desk-api/deployment-member'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const proof=deploymentMemberAt(req.body);
      return proof?json(proof):json({error:'当前所选队员的摆位边界尚无证明'},404);
    }
    if(method==='GET'&&p==='/equipped-receipts/deployment-endpoint.json'&&releaseVersion==='v2'){
      const {query}=req,coords=[query.get('x'),query.get('y')];
      if(!coords.every(c=>typeof c==='string'&&/^-?\d{1,7}$/.test(c)))return json({error:'坐标须以千分之一英寸表示'},400);
      const proof=deploymentEndpointAt(query.get('root'),query.get('unit'),query.get('entry'),coords.map(Number));
      return proof?json(proof):json({error:'当前首部署入场边的覆盖证明尚待核验'},404);
    }
    const boundary=/^\/equipped-receipts\/deployment-boundary\/([a-f0-9]{64})\/([a-f0-9]{64})\.json$/.exec(p);
    if(method==='GET'&&boundary&&releaseVersion==='v2'){
      const proof=deploymentBoundaryAt(boundary[1],boundary[2]);
      return proof?json(proof):json({error:'缺少该原局首部署'},404);
    }
    if(method==='GET'&&p==='/equipped-receipts/original-deployment-coverage.json'&&releaseVersion==='v2'){
      const file=new URL('equipped-match/original-deployment-coverage.public.json',directory);
      return fs.existsSync(file)?raw(fs.readFileSync(file),'application/json; charset=utf-8'):json({error:'原局首部署菜单尚待核验'},404);
    }
    if(method==='GET'&&p==='/equipped-receipts/opening-segments.json'){
      const coverage=openingSegmentCoverage();
      return coverage?json(coverage):json({error:'首部署原始行动菜单尚待归档'},404);
    }
    if(method==='GET'&&p==='/equipped-receipts/roster.json'){
      const read=file=>JSON.parse(fs.readFileSync(new URL(file,directory)));
      const audit=read('equipped-roster-audit.public.json');
      const proof=read('equipped-release/first-deployment.public.json');
      const assembly=audit.equippedContextAssembly;
      const byId=new Map(assembly.rows.map(row=>[row.definitionId,row.registrationStatus]));
      if(audit.registry!==proof.registry||assembly.status!=='inspected'||proof.definitions!==byId.size
        ||audit.definitions.length!==byId.size||audit.definitions.some(row=>!byId.has(row.definitionId)))
        return json({error:'军表核验记录与比赛版本不一致'},409);
      const definitions=audit.definitions.map(({definitionId,name,owners})=>({definitionId,name,owners,status:byId.get(definitionId)}));
      const exact=definitions.filter(row=>row.status==='executable_exact').length;
      if(exact!==assembly.exact||definitions.length-exact!==proof.pending)return json({error:'军表登记计数尚待核对'},409);
      const manifest=read('equipped-release/player-manifest.json');
      if(manifest.releaseId!==releaseId||manifest.manifestHash!==proof.manifest)return json({error:'比赛房发行版本核验失败'},409);
      const examples=[];
      if(releaseVersion==='v2')for(const index of [0,1]){
        const file=new URL('equipped-match/edge-lock-opening-'+index+'.public.json',directory);
        if(!fs.existsSync(file))continue;
        const result=JSON.parse(fs.readFileSync(file,'utf8'));
        if(result.source!==proof.root||result.release!==releaseId||!result.positions?.some(p=>p.lockReceipt))continue;
        const first=searchReceipt(searchFolder,result.job,result.parent);
        if(!first||first.preStateHash!==proof.root||first.matchBindingHash!==result.binding||first.action.pieceId!=='jim_raynor-9')continue;
        const locked=result.positions.filter(p=>p.lockReceipt).filter(p=>{
          const r=searchReceipt(searchFolder,result.job,p.lockReceipt);
          return r?.previousJournalHash===result.parent&&r?.proposal.parameters.edgeSide===p.edge
            &&r.events.some(e=>e.type==='enemy_deployment_edge_locked'&&e.edgeSide===p.edge);
        });
        if(locked.length)examples.push({point:result.point,scene:result.scene,edges:locked.map(p=>p.edge)});
      }
      return json({release:releaseId,releaseVersion,examples,binding:proof.binding,manifest:proof.manifest,registry:proof.registry,sides:audit.sides,
        total:definitions.length,exact,pending:proof.pending,definitions});
    }
    if(method==='GET'&&p==='/equipped-receipts/opening-support.json'){
      const proof=openingSupportProof(verifiedEquippedStep(3)?.receipt);
      return proof?json(proof):json({error:'等待部署支援的距离复验'},404);
    }
    if(method==='GET'&&p==='/equipped-receipts/ending-menu.json'){
      const packet=endingMenuPacket(recordedMenuWitness(endingDecisionRevision()??-1));
      return packet?json(packet):json({error:'收官菜单尚未核准'},404);
    }
    const endingChoice=/^\/equipped-receipts\/ending-choice\/([a-f0-9]{64})\/([a-f0-9]{64})\.json$/.exec(p);
    if(method==='GET'&&endingChoice){
      const choice=endingChoiceAt(endingChoice[1],endingChoice[2],recordedMenuWitness(endingDecisionRevision()??-1),pendingEndingProof);
      return choice?json(choice):json({error:'此走法与当前收官菜单不符'},404);
    }
    const treeProof=/^\/equipped-receipts\/ending-tree\/([a-f0-9]{64})\.json$/.exec(p);
    if(method==='GET'&&treeProof){
      const packet=endingTreePacket(treeProof[1],recordedMenuWitness(endingDecisionRevision()??-1),pendingEndingProof);
      if(!packet)return json({error:'此分支的裁判记录仍在计算'},404);
      const {actions,positions,...proof}=packet;return json(proof);
    }
    const payment=/^\/equipped-receipts\/payment\/([a-f0-9]{64})\.json$/.exec(p);
    if(method==='GET'&&payment){
      const ref=paymentReference(),proof=ref&&paymentReceipt(payment[1],ref.witness,ref.observed);
      return proof?json(proof):json({error:'这项支付还没有已验记录'},404);
    }
    if(p==='/equipped-receipts/values.json'){
      const source=new URL('equipped-match/source-values.public.json',directory);
      return fs.existsSync(source)?raw(fs.readFileSync(source),'application/json; charset=utf-8'):json({error:'等待已复验的行动'},404);
    }
    const regression=/^\/equipped-receipts\/regression(?:\/([1-5]))?\.json$/.exec(p);
    if(method==='GET'&&regression){
      const file=new URL('equipped-match/regression'+(regression[1]?'-round-'+regression[1]:'')+'.public.json',directory);
      if(!fs.existsSync(file))return json({error:'等待本回合的已验计分记录'},404);
      const proof=JSON.parse(fs.readFileSync(file));
      const first=verifiedEquippedStep(proof.opening.revision+1)?.receipt,last=verifiedEquippedStep(proof.revision);
      if(!first||!last||first.matchBindingHash!==proof.binding||last.receipt.matchBindingHash!==proof.binding||
        first.preStateHash!==proof.opening.state||first.previousJournalHash!==proof.opening.journal||first.proposalHash!==proof.opening.action||
        last.receipt.journalHash!==proof.journal||last.receipt.postStateHash!==proof.state||
        proof.revision-proof.opening.revision!==proof.verifiedSteps||Boolean(last.frame.terminal)!==proof.terminal)
        return json({error:'反推路线与当前比赛收据不一致'},409);
      return json({...proof,approaches:scoringApproaches(proof)});
    }
    if(method==='GET'&&p==='/equipped-receipts/photon-source.json'&&releaseVersion==='v2'){
      const proof=verifiedPhotonLine();return proof?json(proof):json({error:'新版结算尚待独立复验'},404);
    }
    if(method==='GET'&&p==='/equipped-receipts/photon-armour.json'&&releaseVersion==='v2'){
      const doc=diceIndex();if(!doc)return json({error:'护甲骰后局面正在编目'},404);
      return json({parent:doc.parent,roll:doc.roll,settlement:doc.settlement,actual:doc.actual,total:doc.total,
        rows:Object.fromEntries(Object.entries(doc.rows).map(([key,r])=>[key,{damage:r.damage,hp:r.hp,
          scene:key===doc.actual?'qovercharge8':diceSceneName(key,8)}]))});
    }
    const dieReceipt=/^\/equipped-receipts\/photon-dice\/([1-6]{3})\/([1-9]\d{0,4})\.json$/.exec(p);
    if(method==='GET'&&dieReceipt&&releaseVersion==='v2'){
      const key=dieReceipt[1],hand=Number(dieReceipt[2]),head=readDiceHead(key);
      if(!head||hand<7||hand>head.hand)return json({error:'此条件对局尚无该手收据'},404);
      return json(readDiceReceipt(key,hand));
    }
    const revisedStep=/^\/equipped-receipts\/photon-source\/(?:(pass|overcharge|ownentry|[dr][a-f0-9]{64}x)\/)?([1-9]\d*)\.json$/.exec(p);
    if(method==='GET'&&revisedStep&&releaseVersion==='v2'){
      const r=photonRevisionReceipt(Number(revisedStep[2]),revisedStep[1]);return r?json(r):json({error:'这一步暂无新版复验收据'},404);
    }
    const recorded=/^\/equipped-receipts\/(\d{1,4})\.json$/.exec(p);
    if(method==='GET'&&recorded){const step=verifiedEquippedStep(Number(recorded[1]));return step?json(step.receipt):json({error:'该步尚未复验'},404);}
    const defence=/^\/equipped-receipts\/defence\/(0|[1-9]\d{0,3})\.json$/.exec(p);
    if(method==='GET'&&defence){
      const revision=Number(defence[1]),file=new URL('equipped-match/defence-outcomes-'+revision+'.public.json',directory);
      if(!fs.existsSync(file))return json({error:'此步尚无条件防御骰记录'},404);
      const roll=JSON.parse(fs.readFileSync(file)),receipt=verifiedEquippedStep(revision+1)?.receipt;
      if(!matchesRecordedDefence(roll,receipt))
        return json({error:'条件防御骰记录与原局有差异'},409);
      const trials=defenceTrials(revision);
      return json({...roll,continuations:trials?[...trials.entries.values()].map(entry=>entry.summary):[]});
    }
    const searched=/^\/equipped-receipts\/search\/([a-f0-9]{64})\/([a-f0-9]{64})\.json$/.exec(p);
    if(method==='GET'&&searched){
      const receipt=searchReceipt(searchFolder,searched[1],searched[2])??originalReplyReceipt(searched[1],searched[2]);
      return receipt?json(receipt):json({error:'该搜索任务没有这份收据'},404);
    }
    const branch=/^\/equipped-receipts\/branches\/(b[a-f0-9]{12})\.json$/.exec(p);
    if(method==='GET'&&branch){
      const scene=branchScene(branch[1]),line=scene&&branchDescription(scene);
      return line?json({...line,bounds:searchLineBounds(line)}):json({error:'该搜索分支不存在'},404);
    }
    const saved=/^\/equipped-receipts\/start\/(equipped|e(?:0|[1-9]\d{0,3})(?:-[a-f0-9]{12})?)\.json$/.exec(p);
    if(method==='GET'&&saved){
      const scene=saved[1]==='equipped'?{id:'poland-r1-equipped-study',revision:2}:equippedHistoryScene(saved[1]);
      if(!scene||branchForRoom(scene.id))return json({error:'原始局面尚未复验'},404);
      const state=scene.revision?verifiedEquippedStep(scene.revision)?.receipt.postStateHash:equippedReplayStatus()?.initialHash;
      if(!state)return json({error:'原始局面尚未复验'},404);
      return json({revision:scene.revision,state,jobs:savedOpeningJobs(searchFolder,scene.id,state,solverVersion())});
    }
    if(['/desk-api/original-draft','/desk-api/photon-opening','/desk-api/photon-action'].includes(p)&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const {scene,root,parent,pre,action}=req.body??{};
      if(typeof scene!=='string'||scene.length>110||![root,parent,pre,action].every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)))
        return json({error:'原局动作标识无效'},400);
      const key=[p,scene,root,parent,pre,action].join('/');
      return queuedDraft(key,()=>dispatch(req));
    }
    if(p==='/desk-api/original-reply-cross'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const {root,tasks,hand}=req.body??{};
      const valid=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
      if(!valid(root)||!Array.isArray(tasks)||tasks.length!==2||!tasks.every(valid)||tasks[0]===tasks[1]||!Number.isSafeInteger(hand)||hand<1)
        return json({error:'交叉复验的路线或手号无效'},400);
      return queuedDraft([p,root,...tasks,hand].join('/'),()=>crossedReply({root,tasks,hand}));
    }
    if(p==='/desk-api/formation-relocations'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const result=formationRelocations(req.body??{});
      return result?json(result):json({error:'请选择同一首部署领队路径下的两套已签队形'},409);
    }
    if(p==='/desk-api/original-coordinate-replies'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const result=coordinateReplyComparisons(req.body??{});
      return result?json(result):json({error:'此首部署尚未进入原局图'},404);
    }
    if(p==='/desk-api/original-bound-proof'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const proof=originalBoundProof(req.body??{});
      return proof?json(proof):json({error:'局面、行动或胜率查询与这场原局不符'},404);
    }
    if(p==='/desk-api/original-choice-opponent-budget'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const result=requestOpponentBudget(req.body??{});
      if(!result)return json({error:'找不到该原局对手局面，或追加范围超出当前预算'},409);
      resumeOpponentBudgets();return json(result);
    }
    if(p==='/desk-api/original-choice-opponent'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const result=firstOpponentEvidence(req.body??{});
      return result?json(result):json({error:'该续算任务与原局部署根不符'},404);
    }
    if(p==='/desk-api/original-choice'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const result=requestOriginalChoice(req.body??{});
      return result?json(result):json({error:'该行动或骰路与原局前态不符'},404);
    }
    if(releaseVersion==='v2'&&['/desk-api/original-finite-menu','/desk-api/original-finite-search'].includes(p)){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const result=p.endsWith('-menu')?finiteChoiceMenu(req.body??{}):requestFiniteChoice(req.body??{});
      return result?json(result):json({error:'该局面或选中的完整走法尚无原裁判菜单凭据'},409);
    }
    if(p==='/desk-api/original-opening-reaction'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const {root,placement,reference}=req.body??{};
      const result=reference===undefined?openingReactionReport(root,placement):compareOpeningReactions(root,placement,reference,true);
      return result?json(result):json({error:'该首部署没有已签的侧边入场反应'},409);
    }
    if(p==='/desk-api/original-opening-menus'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const result=selectedOpeningMenus(req.body??{});
      return result?json(result):json({error:'请从同一原局选择已签收的首部署'},409);
    }
    if(p==='/desk-api/original-spatial-budget'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const budget=requestSpatialBudget(req.body??{});
      return budget?json(budget):json({error:'部署、回应前态或请求的搜索预算无效'},409);
    }
    if(p==='/desk-api/original-reply-pair-budget'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const request=requestReplyPairBudget(req.body??{});
      return request?json(request):json({error:'路线、共同回应或所请求的绝对手数与当前原局不符'},409);
    }
    if(p==='/desk-api/original-reply-comparison'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const comparison=compareOriginalReplyLines(req.body??{});
      if(comparison){const grid=occupiedFormationEvidence(comparison);if(grid)comparison.formationCoverage=grid;}
      return comparison?json(comparison):json({error:'这两条路线缺少同一原局回应的独立收据'},409);
    }
    if(p==='/desk-api/original-reply'&&releaseVersion==='v2'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      const line=requestOriginalReply(req.body??{});
      return line?json(line):json({error:'找不到这次部署在该原局前态的已验回应'},404);
    }
    if(p==='/desk-api/prepare'||p==='/desk-api/replay'||p==='/desk-api/branch'||p==='/desk-api/continue'){
      if(method!=='POST'||headers.origin!=='http://127.0.0.1:'+port)return json({ok:false},403);
      if(p==='/desk-api/continue'){
        const queue=openQueue();
        try{
          const progress=requestContinuation(queue,req.body.job,req.body.receipt);
          return progress?json(progress):json({error:'当前版本找不到这个搜索任务或起点收据'},404);
        }finally{queue.close();}
      }
      if(p==='/desk-api/branch'){
        const scene=createBranchScene(req.body.job,req.body.receipt,req.body.step);
        return scene?json({scene}):json({error:'该任务没有指定步骤的已验路线'},404);
      }
      return p==='/desk-api/prepare'?preparation(req):replayTarget(req.body.revision,req.body.scene);
    }
    if(p.startsWith('/desk-api/')||/^\/starcraft-tmg-level3\/(?:api|product)\/v1\/rooms\/poland-r1-/.test(p)
      ||p==='/starcraft-tmg-level3/media/v1/release-units')return dispatch(req);
    return null;
  }});
console.log('原玩家战桌 '+server.origin+'/desk');
if(releaseVersion==='v2'&&hasOpponentBudgets())resumeOpponentBudgets();
