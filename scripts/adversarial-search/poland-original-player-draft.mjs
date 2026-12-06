import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {unpublishedChoiceParents} from './poland-original-reply-replay.mjs';
import {saveOriginalChoice,requestOriginalChoice} from './poland-original-choice-requests.mjs';
import {mapChoiceToMenu} from './poland-recorded-choice.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {knownOriginalTransition,keepOriginalTransition} from './poland-original-transition.mjs';
import {saveVerifiedPosition} from './poland-verified-positions.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';

export function activeOriginalAnchor(table){
  if(table.env.stateRevision!==0||process.env.POLAND_SEARCH_RELEASE!=='v2')return null;
  const source=table.branch?.originalClock?table.branch:table.origin;
  if(!source)return null;
  const g=originalGraph(),p=g?.rows.get(source.journal);
  if(!g||table.env.state.gameOver||p?.menu==='terminal')return null;
  if(table.branch&&(g.data.binding!==source.binding||g.data.root!==source.rootJournal))return null;
  let state=p?.state,revision=p?.revision;
  if(!p&&table.branch?.originalClock){
    const chain=unpublishedChoiceParents(g.data.root,source.job,source.journal),tip=chain?.at(-1);
    if(!tip)return null;
    state=tip.postStateHash;revision=tip.postStateRevision;
  }
  if(!state||state!==table.env.stateHash||state!==(source.state??source.stateHash))return null;
  return {root:g.data.root,parent:source.journal,state,revision,before:p?.bounds??{player1:['0/1','1/1'],player2:['0/1','1/1']},opening:{player1:g.data.player1,player2:g.data.player2}};
}
export function mapVerifiedPlayerDraft({original,env,room,raw,ruleHash}){
  assert.equal(env.stateHash,original.stateHash);assert.equal(env.stateRevision,0);
  const desk=studyFor(env,{},room),native=studyFor(original,{},room),display=desk.menu(env),target=native.menu(original);
  assert.equal(display.side,target.side);
  const checked=desk.engine.preview({envelope:env,seatAuthority:desk.auth[display.side],proposal:raw});
  assert(checked.ok,JSON.stringify(checked.error));
  const resolved=hash(checked.preview.core.action);
  if(ruleHash)assert.equal(resolved,ruleHash);
  ruleHash=resolved;
  const sameId=raw.kind==='parameterized'&&target.space.parameterDomains.some(d=>d.domainId===raw.domainId);
  let proposal;
  try{proposal=sameId?raw:mapChoiceToMenu(display.space,raw,target.space);}
  catch(error){return {status:'unmapped',reason:error.message};}
  assert.deepEqual(proposal.parameters,raw.parameters);
  const trial=native.engine.preview({envelope:original,seatAuthority:native.auth[target.side],proposal});
  if(!trial.ok)return {status:'rejected',reason:trial.error?.code??trial.reason};
  const core=trial.preview.core;
  if(hash(core.action)!==ruleHash||core.result.chancePending!==checked.preview.core.result.chancePending)
    return {status:'unmapped',reason:'原局与战桌裁判解析出的动作不同'};
  const action=hash(core.proposal);assert.equal(core.proposalHash,action);
  assert.deepEqual(core.proposal.parameters,raw.parameters);
  return {status:'mapped',native,target,core,action,ruleHash};
}
export function provePlayerDraft({original,env,room,cold,raw,ruleHash,root,parents=[]}){
  const graph=originalGraph(),tip=parents.at(-1);
  const parent=graph.rows.get(original.journalHeadHash)??(tip&&{journal:tip.journalHash,state:tip.postStateHash,revision:tip.postStateRevision});
  assert.equal(parent?.journal,original.journalHeadHash);
  assert.equal(root,graph.data.root);assert.equal(original.matchBindingHash,graph.data.binding);
  assert.equal(original.stateHash,parent.state);assert.equal(original.stateRevision,parent.revision);
  assert.equal(env.stateHash,parent.state);assert.equal(env.stateRevision,0);
  const mapped=mapVerifiedPlayerDraft({original,env,room,raw,ruleHash});
  if(mapped.status!=='mapped')return mapped;
  const {native,target,core,action}=mapped;ruleHash=mapped.ruleHash;
  const known=knownOriginalTransition(parent.journal,action);
  const receipt=known??keepOriginalTransition(native.commit(original,target,core.proposal,'native-player-'+hash([parent.journal,action])).receipt);
  assert.equal(receipt.preStateHash,parent.state);assert.equal(receipt.previousJournalHash,parent.journal);
  assert.equal(receipt.applyingSeatKey,target.side);assert.equal(receipt.legalSpaceHash,target.space.legalSpaceHash);
  assert.equal(hash(receipt.action),ruleHash);assert.equal(receipt.proposalHash,action);assert(!receipt.manualAdjudication);
  if(!core.result.chancePending&&core.result.postStateHash)assert.equal(receipt.postStateHash,core.result.postStateHash);
  const replay=cold.engine.replay({initialEnvelope:original,journal:[receipt]});
  assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);
  assert.equal(replay.envelope.journalHeadHash,receipt.journalHash);assert.equal(replay.envelope.stateHash,receipt.postStateHash);
  const file=new URL('equipped-match/ending-tree/positions/'+receipt.journalHash+'.deflate',directory);
  saveVerifiedPosition(cold.engine,replay.envelope,file);const verified=checkedEndingCheckpoint(receipt);assert(verified);
  return recordVerifiedDraft(graph,parent,receipt,verified,env,raw,ruleHash,parents);
}

export function reconnectPlayerDraft({previous,from,env,raw,ruleHash}){
  if(previous?.status!=='verified'||previous.root!==from.root||previous.parent!==from.parent||previous.state!==env.stateHash)return null;
  const graph=originalGraph(),parent=graph.rows.get(from.parent);
  if(graph.data.root!==from.root||!parent||parent.state!==env.stateHash||parent.revision!==from.revision||env.stateRevision!==0)return null;
  const receipt=knownOriginalTransition(parent.journal,previous.action);
  if(!receipt||receipt.journalHash!==previous.receipt||receipt.preStateHash!==parent.state||
    receipt.matchBindingHash!==graph.data.binding||receipt.postStateRevision!==previous.hand||
    hash(receipt.action)!==ruleHash||receipt.proposal.kind!==raw.kind||hash(receipt.proposal.parameters??null)!==hash(raw.parameters??null))return null;
  const verified=checkedEndingCheckpoint(receipt);
  if(!verified||verified.checkpoint!==previous.checkpoint)return null;
  return recordVerifiedDraft(graph,parent,receipt,verified,env,raw,ruleHash,[]);
}
function recordVerifiedDraft(graph,parent,receipt,verified,env,raw,ruleHash,parents){
  const root=graph.data.root,action=receipt.proposalHash;
  const draft={room:env.roomId,deskBinding:env.matchBindingHash,
    deskJournal:env.journalHeadHash,deskState:env.stateHash,deskRevision:env.stateRevision,deskProposal:hash(raw),proposal:raw,
    ruleAction:ruleHash,checkpoint:verified.checkpoint};
  const line=graph.rows.has(receipt.journalHash)?requestOriginalChoice({root,parent:parent.journal,action,receipt:receipt.journalHash},draft):
    saveOriginalChoice(graph,receipt,draft,parents);
  assert(line,'Verified player input has no search result or continuation');
  return {status:'verified',root,parent:parent.journal,state:parent.state,action,receipt:receipt.journalHash,
    hand:receipt.postStateRevision,terminal:verified.terminal,checkpoint:verified.checkpoint,
    deskWitness:hash([draft.deskBinding,draft.deskJournal,draft.deskProposal]),line};
}
