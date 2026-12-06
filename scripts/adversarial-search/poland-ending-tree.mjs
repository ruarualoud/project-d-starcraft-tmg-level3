import fs from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {DatabaseSync} from 'node:sqlite';
import {atomicWrite} from '../lib/development-context.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {releaseVersion} from './poland-release-profile.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {createEquippedReplayReader,endingDecisionRevision,paymentReference,recordedMenuWitness,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {endingMenu} from './poland-ending-menu.mjs';
import {endingSubtreeRoute} from './poland-ending-subtree.mjs';
import {publishEndingSubtreeChoices} from './poland-forced-ending-choice.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {saveOriginalMenu} from './poland-original-menu-proof.mjs';
import {paymentEvidence} from './poland-payment-evidence.mjs';
import {checkedMenu,endingMenuPacket,endingTreePacket,verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {knownOriginalTransition,keepOriginalTransition} from './poland-original-transition.mjs';
import {solverVersion} from './poland-long-jobs.mjs';

const {values:flags}=parseArgs({options:{depth:{type:'string',default:'18'},action:{type:'string',multiple:true},parent:{type:'string'},'retry-open':{type:'boolean'},edges:{type:'string'},remaining:{type:'boolean'},cases:{type:'string'}}});
const depthLimit=Number(flags.depth),caseLimit=flags.cases===undefined?Infinity:Number(flags.cases);
assert(flags.cases===undefined||(Number.isSafeInteger(caseLimit)&&caseLimit>0));
const edgeBudget=flags.edges===undefined?Infinity:Number(flags.edges);
assert(edgeBudget===Infinity||Number.isSafeInteger(edgeBudget)&&edgeBudget>0);
let applied=0,published=0,caseEdgeLimit=edgeBudget;
assert(Number.isSafeInteger(depthLimit)&&depthLimit>=0,'Pass a nonnegative depth budget');
const requestedActions=new Set(flags.action??[]);
for(const action of requestedActions)assert(/^[a-f0-9]{64}$/.test(action),'Pass an original proposal hash');
const targetParent=flags.parent;
if(targetParent!==undefined){
  assert.equal(releaseVersion,'v2');assert(/^[a-f0-9]{64}$/.test(targetParent));
  assert.equal(requestedActions.size,1,'Pass the root action containing this parent');
}
const base=fileURLToPath(new URL('equipped-match/',directory));
const store=path.join(base,'ending-tree');
fs.mkdirSync(store,{recursive:true});
const read=file=>JSON.parse(fs.readFileSync(file));
const save=(name,data)=>atomicWrite(path.join(store,name+'.json'),JSON.stringify(data));
async function runCases(lock){
  const {room}=restoreEquippedPolandRoom(),revision=endingDecisionRevision();
  assert(Number.isSafeInteger(revision));
  const root=createEquippedReplayReader(room).at(revision);
  const origin=recordedMenuWitness(revision);
  assert.equal(root.stateHash,origin.preStateHash);assert.equal(root.journalHeadHash,origin.previousJournalHash);
  function decisionAt(env,menu,spaces){
    if(menu&&spaces){
      assert.equal(menu.journal,env.journalHeadHash);assert.equal(menu.state,env.stateHash);assert.equal(menu.binding,env.matchBindingHash);
      assert.equal(spaces.active.roomId,env.roomId);assert.equal(spaces.active.stateRevision,env.stateRevision);
      const proposals=checkedMenu(menu,spaces);
      return {decision:{side:menu.side,space:{legalSpaceHash:menu.legalSpace}},plan:{menu,spaces,proposals,signature:hash(menu)}};
    }
    const decision=room.menu(env);
    return {decision,plan:endingMenu(room,env,decision)};
  }
  const savedRoot=releaseVersion==='v2'?endingMenuPacket(origin):null;
  const {decision:rootDecision,plan:rootPlan}=decisionAt(root,savedRoot?.root,savedRoot?.spaces);
  async function saveSpaces(plan){
    const target=path.join(store,'space-'+plan.menu.journal+'.json.gz');
    if(!fs.existsSync(target))await atomicWrite(target,gzipSync(JSON.stringify(plan.spaces),{level:1}));
  }
  if(!savedRoot){await saveSpaces(rootPlan);await save('root-menu',rootPlan.menu);}
  if(releaseVersion==='v2')await saveOriginalMenu(rootPlan,origin);
  console.log('Root menu',rootPlan.menu.covered,rootPlan.proposals?.length,JSON.stringify(rootPlan.menu.domains.slice(0,1)));
  assert(rootPlan.menu.covered&&rootPlan.proposals?.length,'Root action space is not certified');
  const cold=studyFor(root,{reuse:false});
  const abilitiesFile=path.join(base,'ending-abilities.public.json');
  const matches=fs.existsSync(abilitiesFile)?read(abilitiesFile):null;
  if(matches){assert.equal(matches.journal,root.journalHeadHash);assert.equal(matches.binding,root.matchBindingHash);}
  const openCard=rootPlan.proposals.find(a=>a.ability==='Path of Shadows'&&
    JSON.stringify(a.proposal.parameters.paymentCardInstanceIds)===JSON.stringify(['player2-tactical-2']));
  const fast=matches?.lines.flatMap(line=>line.receipts)??[];
  const orderFile=path.join(base,'ending-orders.public.json');
  if(fs.existsSync(orderFile)){const orders=read(orderFile);assert.equal(orders.binding,root.matchBindingHash);fast.push(...orders.receipts);}
  if(releaseVersion!=='v2'&&!verifiedEquippedStep(revision+1)&&fs.existsSync(path.join(base,'reconfirmed-291-to-295.json'))){
    const chain=read(path.join(base,'reconfirmed-291-to-295.json'));
    assert.equal(chain.root,root.journalHeadHash);assert.equal(chain.receipts[0].journalHash,origin.journalHash);
    fast.push(...chain.receipts);
  }
  const known=new Map(fast.map(r=>[r.previousJournalHash+':'+r.proposalHash,r]));
  for(let n=revision+1;;n++){const r=verifiedEquippedStep(n)?.receipt;if(!r)break;known.set(r.previousJournalHash+':'+r.proposalHash,r);}
  function knownTransition(env,action){
    const key=env.journalHeadHash+':'+action;
    if(known.has(key))return known.get(key);
    if(env.journalHeadHash===root.journalHeadHash){
      const file=path.join(base,'payment-proofs',action+'.public.json');
      if(fs.existsSync(file)){
        const proof=read(file);
        for(const r of proof.receipts)known.set(r.previousJournalHash+':'+r.proposalHash,r);
        return known.get(key);
      }
    }
  }
  async function transition(env,decision,proposal){
    const action=hash(proposal),key=hash([env.journalHeadHash,action]),name='edge-'+key;
    const old=path.join(store,name+'.json');
    let receipt=fs.existsSync(old)?read(old):knownTransition(env,action)??(releaseVersion==='v2'?knownOriginalTransition(env.journalHeadHash,action):null);
    if(!receipt){
      if(applied>=caseEdgeLimit)return null;
      receipt=room.commit(env,decision,proposal,'ending-tree-'+key).receipt;applied++;
    }
    if(releaseVersion==='v2')receipt=keepOriginalTransition(receipt);
    assert.equal(receipt.previousJournalHash,env.journalHeadHash);assert.equal(receipt.preStateHash,env.stateHash);
    assert.equal(receipt.legalSpaceHash,decision.space.legalSpaceHash);
    assert.equal(receipt.proposalHash,action);assert.equal(receipt.applyingSeatKey,decision.side);
    assert.equal(receipt.matchBindingHash,root.matchBindingHash);
    const checkpoint=pathToFileURL(path.join(store,'positions',receipt.journalHash+'.deflate'));
    let after=null;
    if(fs.existsSync(old)&&fs.existsSync(checkpoint)){
      const {journalHash,refereeSignature,audit,...body}=receipt;
      assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
      after=readVerifiedPosition(cold.engine,root,receipt,checkpoint);
    }
    if(!after){
      const replay=cold.engine.replay({initialEnvelope:env,journal:[receipt]});
      assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);
      after=replay.envelope;assert.equal(after.stateHash,receipt.postStateHash);assert.equal(after.journalHeadHash,receipt.journalHash);
      if(releaseVersion==='v2')saveVerifiedPosition(cold.engine,after,checkpoint);
    }
    if(!fs.existsSync(old))await save(name,receipt);
    console.log(after.stateRevision,receipt.action.abilityName??receipt.action.actionType,receipt.journalHash.slice(0,10));
    return {receipt,env:after};
  }
  function term(e){return {journal:e.journalHeadHash,state:e.stateHash,terminal:true,winner:e.state.winner,scores:e.state.scores};}
  const stillOpen=n=>Boolean(n.open||n.remainingActions?.length||n.branches?.some(b=>stillOpen(b.child)));
  async function explore(env,remainingDepth,prior,spaces){
    if(prior){
      assert.equal(prior.menu?.journal??prior.journal,env.journalHeadHash);
      assert.equal(prior.menu?.state??prior.state,env.stateHash);
      if(!stillOpen(prior)||applied>=caseEdgeLimit)return prior;
    }
    if(env.state.gameOver){assert(['player1','player2','draw'].includes(env.state.winner));return term(env);}
    const {decision,plan}=decisionAt(env,prior?.menu,spaces?.[env.journalHeadHash]);
    await saveSpaces(plan);const {menu,proposals}=plan;
    const node={menu,branches:[]};
    if(!menu.covered||!proposals?.length)return {...node,open:true,reason:'native-menu'};
    if(remainingDepth<=0)return {...node,open:true,reason:'depth-budget'};
    const saved=new Map((prior?.branches??[]).map(b=>[b.action,b]));
    let menuSaved=false;
    for(const {proposal} of proposals){
      const previous=saved.get(hash(proposal));
      if(previous&&(!stillOpen(previous.child)||applied>=caseEdgeLimit)){
        node.branches.push(previous);continue;
      }
      const result=await transition(env,decision,proposal);
      if(!result){(node.remainingActions??=[]).push(hash(proposal));continue;}
      const {receipt,env:after}=result;
      if(releaseVersion==='v2'&&!menuSaved){await saveOriginalMenu(plan,receipt);menuSaved=true;}
      const random=!!(receipt.chanceReveal||receipt.action.chance||receipt.manualAdjudication);
      const child=random?{journal:after.journalHeadHash,state:after.stateHash,open:true}:await explore(after,remainingDepth-1,previous?.child,spaces);
      node.branches.push({action:receipt.proposalHash,child});
    }
    return node;
  }
  const retained=rootPlan.proposals.filter(a=>a.ability==='Quick Strikes');
  const selected=rootPlan.proposals.find(o=>hash(o.proposal)===origin.proposalHash);
  assert(selected);
  const actions=(releaseVersion==='v2'?[...retained,openCard,...rootPlan.proposals]:[selected,openCard,...retained,...rootPlan.proposals]).filter(Boolean);
  const proved=new Set();
  if(flags.remaining&&releaseVersion!=='v2'){
    const ref=paymentReference();
    for(const line of paymentEvidence(ref.witness,ref.observed)?.cases??[])if(line.exact)proved.add(line.action);
  }
  if(flags.remaining&&releaseVersion==='v2'){
    const summaryFile=path.join(base,'source-values.public.json'),summary=fs.existsSync(summaryFile)?read(summaryFile):null;
    const row=summary?.positions[revision];
    if(summary?.binding===root.matchBindingHash&&row?.journal===root.journalHeadHash){
      if(['player1','player2'].every(seat=>row[seat].selected[0]===row[seat].selected[1]))proved.add(origin.proposalHash);
      for(const c of row.endingTrees?.cases??[])if(['player1','player2'].every(seat=>c.bounds[seat][0]===c.bounds[seat][1]))proved.add(c.action);
    }
  }
  const proposalsByHash=new Map(actions.map(o=>[hash(o.proposal),o]));
  for(const action of requestedActions)assert(proposalsByHash.has(action),'Action absent from the native menu');
  const ordered=requestedActions.size?[...requestedActions].map(action=>[action,proposalsByHash.get(action)]):[...proposalsByHash];
  const rotate=releaseVersion==='v2'&&!requestedActions.size&&flags.edges!==undefined;
  const cursor=rotate?lock.prepare('SELECT next FROM cursor WHERE journal=?').get(root.journalHeadHash)?.next:0;
  const offset=Number(cursor??0)%ordered.length;
  const indices=ordered.map((_,i)=>(offset+i)%ordered.length);
  if(rotate){
    const queue=new DatabaseSync(path.join(base,'../deployment-to-outcome/queue.sqlite'),{readOnly:true});
    try{
      const jobs=queue.prepare("SELECT j.room,j.description FROM job j JOIN line_request l ON l.job=j.id AND l.start='' WHERE j.version=? AND j.pre=?").all(solverVersion(),root.stateHash);
      const requested=new Set();
      for(const j of jobs){
        const d=JSON.parse(j.description);
        if(d.sourceJournal?d.sourceJournal!==root.journalHeadHash||d.sourceBinding!==root.matchBindingHash:j.room!=='poland-r1-equipped-e'+revision)continue;
        if(d.sourceProposal&&proposalsByHash.has(d.sourceProposal)&&!fs.existsSync(path.join(store,'case-'+d.sourceProposal+'.json')))requested.add(d.sourceProposal);
      }
      indices.sort((i,j)=>Number(requested.has(ordered[j][0]))-Number(requested.has(ordered[i][0])));
    }finally{queue.close();}
  }
  for(const index of indices){
    const [action,option]=ordered[index];
    if(!requestedActions.size&&proved.has(action))continue;
    const name='case-'+action,file=path.join(store,name+'.json');
    let verifiedPrior,verifiedSpaces;
    let caseDepth=depthLimit;
    if(targetParent)assert(fs.existsSync(file),'Parent requires an existing signed case');
    if(fs.existsSync(file)){
      const previous=read(file);
      const previousDepth=previous.depthLimit??18;
      const resume=flags['retry-open']||targetParent!==undefined;
      if(releaseVersion==='v2'&&resume)caseDepth=Math.max(previousDepth,depthLimit);
      if(!targetParent&&(!stillOpen(previous.tree)||caseDepth<previousDepth||caseDepth===previousDepth&&!resume))continue;
      if(releaseVersion==='v2'){const packet=endingTreePacket(action,origin);assert(packet);verifiedPrior=packet.proof.tree;verifiedSpaces=packet.spaces;}
    }
    if(requestedActions.size>1&&Number.isFinite(edgeBudget)){
      const pendingCases=Math.min(ordered.length-index,caseLimit-published);
      caseEdgeLimit=applied+Math.ceil((edgeBudget-applied)/pendingCases);
    }
    const firstEdge=await transition(root,rootDecision,option.proposal);if(!firstEdge)break;
    const {receipt,env}=firstEdge;
    assert(!receipt.chanceReveal&&!receipt.action.chance&&!receipt.manualAdjudication);
    const publishTree=tree=>save(name,{revision,depthLimit:caseDepth,binding:root.matchBindingHash,state:root.stateHash,journal:root.journalHeadHash,
      rootMenuHash:rootPlan.signature,action,ruleAction:hash(receipt.action),kind:option.kind,unit:option.piece,
      ability:option.ability,payment:option.proposal.parameters?.paymentCardInstanceIds,tree,trainingTruth:false});
    if(targetParent){
      const route=endingSubtreeRoute(verifiedPrior,targetParent);
      assert(route,'Parent is absent from this signed case');
      let at=env,subtree=verifiedPrior;
      for(const branch of route){
        const {decision,plan}=decisionAt(at,subtree.menu,verifiedSpaces[at.journalHeadHash]);
        const candidate=plan.proposals.find(o=>hash(o.proposal)===branch.action);assert(candidate);
        const step=await transition(at,decision,candidate.proposal);assert(step);
        assert(!step.receipt.chanceReveal&&!step.receipt.action.chance&&!step.receipt.manualAdjudication);
        at=step.env;subtree=branch.child;
      }
      assert.equal(at.journalHeadHash,targetParent);assert.equal(subtree.menu.state,at.stateHash);
      const limit=caseEdgeLimit;
      const checked=new Set(),registered=new Set();
      publishEndingSubtreeChoices(originalGraph(),targetParent,subtree,checked,registered);
      while(stillOpen(subtree)&&applied<limit){
        const before=applied;
        // Publish small atomic checkpoints while leaving every sibling attached to its original parent.
        caseEdgeLimit=Math.min(limit,applied+12);
        subtree=await explore(at,caseDepth-route.length,subtree,verifiedSpaces);
        if(route.length)route.at(-1).child=subtree;
        else verifiedPrior=subtree;
        await publishTree(verifiedPrior);
        publishEndingSubtreeChoices(originalGraph(),targetParent,subtree,checked,registered);
        console.log('Focused parent',targetParent,'signed edges',applied,'open',stillOpen(subtree));
        if(applied===before)break;
      }
      caseEdgeLimit=limit;
    }else{
      await publishTree(await explore(env,caseDepth,verifiedPrior,verifiedSpaces));
    }
    if(rotate)lock.prepare('INSERT OR REPLACE INTO cursor VALUES(?,?)').run(root.journalHeadHash,(index+1)%ordered.length);
    console.log('Published tree',option.ability??option.kind,option.piece,action);
    if(++published>=caseLimit)break;
  }
}
const lock=new DatabaseSync(path.join(store,'writer.sqlite'));
try{
  let acquired=true;
  try{lock.exec('BEGIN IMMEDIATE');}
  catch(err){if((err.errcode&255)!==5)throw err;acquired=false;}
  if(acquired){
    lock.exec('CREATE TABLE IF NOT EXISTS cursor(journal TEXT PRIMARY KEY,next INTEGER NOT NULL)');
    await runCases(lock);lock.exec('COMMIT');
  }
  else console.log('Ending search already running for this release');
}finally{lock.close();}
