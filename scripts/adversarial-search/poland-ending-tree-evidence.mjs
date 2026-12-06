import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {directory} from './poland-budget-root.mjs';
import {createPublicKey,verify} from 'node:crypto';
import {endingEntries,endingOptions} from './poland-ending-menu.mjs';
import {canonicalStarcraftTmgJson,hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {evaluateWarmachineExactOwnerChanceDagV1 as evaluate} from '../../../portable-search-kit/reference/src/search/exact-owner-chance-dag-value-v1.mjs';

const dir=new URL('equipped-match/ending-tree/',directory);
const key=/^[a-f0-9]{64}$/;
// Public half of the pinned Polish match referee, whose fingerprint is in the match binding.
const refereeKey=createPublicKey({key:Buffer.from('MCowBQYDK2VwAyEAq3Jg8g7auCCJkDQ/C5lUsgtCsL2ByCVr66sMcNQXUMw=','base64'),format:'der',type:'spki'});
function verifyPolandSigned(content,proof,expectedPurpose){
  if(proof?.schemaVersion!=='starcraft_tmg_referee_signature_v1'||proof.keyId!=='poland-replay-offline'||
    proof.purpose!==expectedPurpose||proof.canonicalization!=='RFC8785'||proof.hashAlgorithm!=='sha256'||
    proof.signatureAlgorithm!=='ed25519'||proof.contentHash!==hash(content)||typeof proof.signature!=='string')return false;
  const {purpose,keyId,canonicalization,hashAlgorithm,contentHash}=proof;
  const bytes=canonicalStarcraftTmgJson({schemaVersion:'starcraft_tmg_referee_signature_payload_v1',purpose,keyId,canonicalization,hashAlgorithm,contentHash});
  return verify(null,Buffer.from(bytes),refereeKey,Buffer.from(proof.signature,'base64url'));
}
export const verifyPolandReceipt=(content,proof)=>verifyPolandSigned(content,proof,'accepted_receipt');
export const verifyPolandCheckpoint=(content,proof)=>verifyPolandSigned(content,proof,'checkpoint');
const one={numerator:'1',denominator:'1'};
const fraction=x=>x.numerator+'/'+x.denominator;
const read=name=>JSON.parse(fs.readFileSync(new URL(name,dir)));
const readSpaces=id=>JSON.parse(gunzipSync(fs.readFileSync(new URL('space-'+id+'.json.gz',dir))));
const edgeKey=(parent,action)=>hash([parent,action]);
export function checkedMenu(menu,spaces){
  const {active,other}=spaces;
  assert.equal(active.stateHash,menu.state);assert.equal(active.matchBindingHash,menu.binding);
  assert.equal(active.sideKey,menu.side);assert.equal(hash(active),menu.legalSpace);
  assert.equal(other.stateHash,menu.state);assert.equal(other.matchBindingHash,menu.binding);
  assert.equal(other.stateRevision,active.stateRevision);assert.equal(other.roomId,active.roomId);
  assert.equal(other.sideKey,menu.side==='player1'?'player2':'player1');assert.equal(hash(other),menu.otherLegalSpace);
  // Earlier original-clock packets left the 3.219.0 payment unclassified.
  const entries=endingEntries(active,{originalPhotonPayment:menu.domains.some(d=>d.fixedPhotonPayment===true),
    originalInfantryPayment:menu.domains.some(d=>d.fixedInfantryPayment===true)});
  assert.equal(hash(entries),hash({finite:menu.finite,domains:menu.domains}));
  if(!menu.covered)return null;
  for(const core of [active,other]){assert.equal(core.rulesRuntimeBinding.legalSpaceComplete,true);assert(!core.unsupportedCount);}
  assert.equal(other.finiteActions.length+other.parameterDomains.length,0);
  const options=endingOptions(menu);
  if(options)assert.equal(new Set(options.map(o=>hash(o.proposal))).size,options.length);
  return options;
}
function checkEdge(receipt,menu,option,active){
  const {refereeSignature,journalHash,audit,...body}=receipt;
  assert(verifyPolandReceipt(body,refereeSignature),'Invalid original referee signature');assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(receipt.roomId,active.roomId);assert.equal(receipt.matchBindingHash,menu.binding);
  assert.equal(receipt.applyingSeatKey,menu.side);assert.equal(receipt.preStateRevision,active.stateRevision);
  assert.equal(receipt.postStateRevision,active.stateRevision+1);
  assert.equal(receipt.previousJournalHash,menu.journal);assert.equal(receipt.preStateHash,menu.state);
  assert.equal(receipt.legalSpaceHash,menu.legalSpace);assert.equal(receipt.proposalHash,hash(receipt.proposal));
  assert.equal(receipt.proposalHash,hash(option.proposal));assert.equal(receipt.action.actionType,option.kind);
  if(option.piece)assert.equal(receipt.action.pieceId,option.piece);
  if(option.ability)assert.equal(receipt.action.abilityName,option.ability);
}
// Reconstruct the complete menu from the authority bytes hashed into each receipt.
// The producer independently replays every edge before saving it.
function bindToOriginal(root,origin){
  const {refereeSignature,journalHash,audit,...original}=origin;
  assert(verifyPolandReceipt(original,refereeSignature));assert.equal(hash({receipt:original,refereeSignature}),journalHash);
  assert.equal(root.binding,origin.matchBindingHash);assert.equal(root.state,origin.preStateHash);
  assert.equal(root.journal,origin.previousJournalHash);assert.equal(root.legalSpace,origin.legalSpaceHash);
  assert.equal(root.side,origin.applyingSeatKey);
}
export function checkEndingTree(origin,root,proof,readEdge,spacesAt){
  bindToOriginal(root,origin);assert.equal(proof.rootMenuHash,hash(root));
  assert.equal(proof.binding,root.binding);assert.equal(proof.state,root.state);assert.equal(proof.journal,root.journal);
  assert.equal(proof.revision,origin.preStateRevision);
  const rootSpaces=spacesAt(root.journal),options=checkedMenu(root,rootSpaces);
  assert(options);const actions=options.map(o=>hash(o.proposal)),option=options[actions.indexOf(proof.action)];assert(option);
  const first=readEdge(root.journal,proof.action);checkEdge(first,root,option,rootSpaces.active);
  assert(!first.chanceReveal&&!first.manualAdjudication&&!first.action.chance);assert.equal(proof.ruleAction,hash(first.action));
  const graph={nodes:[{stateHash:root.journal,decisionKind:'owned_choice',decisionOwnerSideKey:root.side}],
    edges:[{fromStateHash:root.journal,toStateHash:first.journalHash,actionKey:proof.action,probability:one}],
    rootBranches:[{actionKey:proof.action,successors:[{stateHash:root.journal,probability:one}]}]};
  const positions=new Map(),terminal=new Map(),ends=[],responses=[],choices=[];let open=0,edges=1;
  function visit(node,prior,scores,opponentSeen=false){
    const journal=prior.journalHash,state=prior.postStateHash;
    if(node.terminal){
      assert(!node.open&&!node.menu);assert.equal(node.journal,journal);assert.equal(node.state,state);
      const event=prior.events.find(e=>e.type==='mission_end_game_checked');assert(event?.terminal);
      assert(['player1','player2','draw'].includes(node.winner));assert.equal(node.winner,event.winnerSideKey??(event.result==='draw'?'draw':null));
      assert.deepEqual(node.scores,scores);terminal.set(journal,node.winner);ends.push({journal,hand:prior.postStateRevision,winner:node.winner,scores});return;
    }
    if(node.open){assert.equal(node.menu?.journal??node.journal,journal);assert.equal(node.menu?.state??node.state,state);terminal.set(journal,'unknown');open++;return;}
    const m=node.menu;assert.equal(m.journal,journal);assert.equal(m.state,state);assert.equal(m.binding,root.binding);
    const spaces=spacesAt(journal),opts=checkedMenu(m,spaces);assert(opts?.length);
    const remaining=new Set(node.remainingActions??[]);assert.equal(remaining.size,node.remainingActions?.length??0);
    assert.deepEqual([...node.branches.map(b=>b.action),...remaining].sort(),opts.map(o=>hash(o.proposal)).sort());
    const position={journal,state,side:m.side,legal:opts.length,before:{},moves:[]};positions.set(journal,position);
    graph.nodes.push({stateHash:journal,decisionKind:'owned_choice',decisionOwnerSideKey:m.side});
    for(const opt of opts){
      const action=hash(opt.proposal);
      if(remaining.has(action)){
        const untried='untried/'+journal+'/'+action;terminal.set(untried,'unknown');open++;
        graph.edges.push({fromStateHash:journal,toStateHash:untried,actionKey:action,probability:one});continue;
      }
      const entry=node.branches.find(b=>b.action===action),r=readEdge(journal,action);
      checkEdge(r,m,opt,spaces.active);edges++;
      if(r.action.chance||r.chanceReveal||r.manualAdjudication)assert(entry.child.open);
      const summary={side:m.side,kind:opt.kind,ability:opt.ability,unit:opt.piece,action,receipt:r.journalHash,
        hand:r.postStateRevision,alternatives:opts.length,deterministic:!(r.chanceReveal||r.action.chance||r.manualAdjudication)};
      position.moves.push(summary);
      if(journal===first.journalHash)choices.push(summary);
      if(!opponentSeen&&m.side!==root.side)responses.push(Object.assign(summary,{from:journal}));
      graph.edges.push({fromStateHash:journal,toStateHash:r.journalHash,actionKey:action,probability:one});
      const scored=r.events.findLast(e=>e.type==='mission_victory_points_scored')?.resultingScores??scores;
      visit(entry.child,r,scored,opponentSeen||m.side!==root.side);
    }
  }
  visit(proof.tree,first,first.events.findLast(e=>e.type==='mission_victory_points_scored')?.resultingScores??null);
  const bounds={};
  for(const side of ['player1','player2']){
    const leaves=new Map([...terminal].map(([id,w])=>[id,w==='unknown'?{lower:0,upper:1}:{lower:Number(w===side),upper:Number(w===side)}]));
    const result=evaluate(graph,{perspectiveSideKey:side,terminalMetricByStateHash:leaves,objectives:[
      {objectiveKey:'lower',dimensionKeys:['lower']},{objectiveKey:'upper',dimensionKeys:['upper']}]});
    assert(result.exactComplete,result.issues.join(', '));
    bounds[side]=result.objectives.map(o=>fraction(o.bestRootValue[o.objectiveKey]));
    const policies=result.objectives.map(o=>new Map(o.policyRows.map(p=>[p.stateHash,p])));
    for(const position of positions.values()){
      const rows=policies.map(byState=>byState.get(position.journal));
      position.before[side]=rows.map((r,i)=>fraction(r.value[result.objectives[i].objectiveKey]));
      const actions=rows.map((r,i)=>new Map(r.actionRows.map(a=>[a.actionKey,fraction(a.value[result.objectives[i].objectiveKey])])));
      for(const move of position.moves)move[side]=actions.map(values=>values.get(move.action));
    }
  }
  return {actions,positions,summary:{action:proof.action,ruleAction:proof.ruleAction,ability:option.ability,kind:option.kind,
    unit:option.piece,payment:option.proposal.parameters?.paymentCardInstanceIds,firstReceipt:first.journalHash,bounds,edges,open,ends,choices,responses,digest:hash(proof)}};
}
let rootCache;
export function endingMenuPacket(origin){
  if(!origin)return null;
  const stat=fs.statSync(new URL('root-menu.json',dir),{throwIfNoEntry:false});
  if(!stat)return null;
  const stamp=[origin.journalHash,stat.ino,stat.size,stat.mtimeMs].join('/');
  if(rootCache?.stamp===stamp){bindToOriginal(rootCache.packet.root,origin);return rootCache.packet;}
  const root=read('root-menu.json');
  if(root.journal!==origin.previousJournalHash||root.binding!==origin.matchBindingHash)return null;
  bindToOriginal(root,origin);
  const spaces=readSpaces(root.journal),options=checkedMenu(root,spaces);assert(options);
  const moves=options.map(({proposal,...label})=>({...label,action:hash(proposal),proposal}));
  const packet={root,spaces,moves};rootCache={stamp,packet};return packet;
}
const cache=new Map();
export function endingTreePacket(action,origin,pending){
  if(!origin||!key.test(action))return null;
  const name='case-'+action+'.json',hasCase=fs.existsSync(new URL(name,dir));
  if(!hasCase&&!pending)return null;
  const packet=endingMenuPacket(origin);if(!packet)return null;
  const edgeFiles={},spaces={},root=packet.root,proof=hasCase?read(name):pending(origin,packet,action);
  if(!proof)return null;
  assert.equal(proof.action,action);
  const checked=checkEndingTree(origin,root,proof,(p,a)=>{const k=edgeKey(p,a);return edgeFiles[k]??=read('edge-'+k+'.json');},
    j=>spaces[j]??=readSpaces(j));
  return {root,proof,receipts:edgeFiles,spaces,summary:checked.summary,actions:checked.actions,positions:checked.positions};
}
function checkedEndingCase(action,origin,pending){
  if(!origin||!key.test(action))return null;
  const st=fs.statSync(new URL('case-'+action+'.json',dir),{throwIfNoEntry:false});if(!st&&!pending)return null;
  const stamp=st?[origin.journalHash,st.ino,st.size,st.mtimeMs].join('/'):origin.journalHash+'/pending';
  const previous=cache.get(action);
  const keyOf=s=>s?[s.ino,s.size,s.mtimeMs].join('/'):null;
  if(previous?.stamp===stamp&&(st||[...previous.dependencies].every(([href,last])=>
    keyOf(fs.statSync(new URL(href),{throwIfNoEntry:false}))===last)))return previous;
  const dependencies=new Map();
  function observe(file){
    const stat=fs.statSync(file,{throwIfNoEntry:false});dependencies.set(file.href,keyOf(stat));return stat;
  }
  const packet=endingTreePacket(action,origin,pending&&((o,m,a)=>pending(o,m,a,observe)));if(!packet)return null;
  const paths=new Map(Object.entries(packet.receipts).map(([edge,r])=>[r.journalHash,edge]));
  cache.set(action,{stamp,summary:packet.summary,actions:packet.actions,positions:packet.positions,paths,dependencies});
  return cache.get(action);
}
export function endingChoicePath(action,leaf,origin,pending){
  const c=checkedEndingCase(action,origin,pending);if(!c)return null;
  let journal=leaf??c.summary.firstReceipt;
  if(!c.paths.has(journal))return null;
  const receipts=[],refs=[];
  while(journal!==origin.previousJournalHash){
    const edge=c.paths.get(journal);assert(edge&&receipts.length<c.paths.size);
    const name='edge-'+edge+'.json',r=read(name),{refereeSignature,journalHash,audit,...body}=r;
    assert.equal(journalHash,journal);assert.equal(hash({receipt:body,refereeSignature}),journal);
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(r.matchBindingHash,origin.matchBindingHash);
    assert.equal(edgeKey(r.previousJournalHash,r.proposalHash),edge);
    const child=receipts.at(-1);if(child){assert.equal(child.preStateHash,r.postStateHash);assert.equal(child.preStateRevision,r.postStateRevision);}
    receipts.push(r);refs.push('ending-tree/'+name);journal=r.previousJournalHash;
  }
  const first=receipts.at(-1);assert.equal(first.proposalHash,action);assert.equal(first.preStateHash,origin.preStateHash);
  assert.equal(first.preStateRevision,origin.preStateRevision);
  return {parent:origin.previousJournalHash,binding:origin.matchBindingHash,receipts:receipts.reverse(),refs:refs.reverse()};
}
export function endingPositionInCase(action,journal,origin,pending){
  return checkedEndingCase(action,origin,pending)?.positions.get(journal)??null;
}
export function endingChoiceAt(parent,action,origin,pending){
  if(!origin||parent!==origin.previousJournalHash||!key.test(action))return null;
  const packet=endingMenuPacket(origin);if(!packet?.moves.some(m=>m.action===action))return null;
  return {parent,state:origin.preStateHash,binding:origin.matchBindingHash,action,summary:checkedEndingCase(action,origin,pending)?.summary??null};
}
export function endingTreeEvidence(origin){
  const packet=endingMenuPacket(origin);if(!packet)return null;
  const names=fs.readdirSync(dir).filter(n=>/^case-[a-f0-9]{64}\.json$/.test(n)).sort();
  const cases=[],actions=packet.moves.map(m=>m.action);
  for(const name of names){
    const checked=checkedEndingCase(name.slice(5,-5),origin);assert(checked);
    assert.deepEqual(actions,checked.actions);
    cases.push(checked.summary);
  }
  return {total:actions.length,actions,cases};
}
