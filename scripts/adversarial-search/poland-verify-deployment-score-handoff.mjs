import assert from 'node:assert/strict';
import fs from 'node:fs';
import {directory} from './poland-budget-root.mjs';
import {originalChoiceRequest,originalChoicesAt,choiceParentReceipts} from './poland-original-choice-requests.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {originalReplyLine,restoreOriginalReply} from './poland-original-reply-replay.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {scoreOriginalEvidence} from './poland-score-original-line.mjs';

const args=process.argv.slice(2);
assert(args.every(a=>a==='--replay'||/^--hand=[1-9]\d*$/.test(a)));
const hands=new Set(args.filter(a=>a.startsWith('--hand=')).map(a=>Number(a.slice(7))));
const folder=new URL('equipped-match/',directory);
const read=f=>JSON.parse(fs.readFileSync(new URL(f,folder)));
const report=read('fixed-pair-progress.public.json'),plan=read('score-tasks-round-2.public.json');
const graph=originalGraph(),root=graph.data.root;
assert.equal(plan.binding,graph.data.binding);assert.equal(plan.binding,report.binding);
const round=report.reverse.find(r=>r.goalRound===2);assert.equal(plan.goalJournal,round.goalJournal);
const found=new Set();
let room;
for(const c of round.deploymentComparisons){
  if(hands.size&&!hands.has(c.revision))continue;
  const source=plan.deploymentSources.find(s=>s.actionRevision===c.revision);
  const evidence=scoreOriginalEvidence(plan,source,c);
  if(evidence?.status!=='scored'||evidence.terminalReceipt)continue;
  const lineDir='original-score-lines/'+c.task+'/';
  const status=read(lineDir+'status.public.json'),r=read(lineDir+evidence.revision+'.json').receipt;
  const req=originalChoicesAt(root,r.previousJournalHash).find(q=>q.receipt.journalHash===evidence.scoreReceipt);
  assert(req,'Missing terminal continuation for deployment '+c.revision);
  assert.equal(req.deploymentScoreLine,c.task);
  const expected=originalReplyLine(req.task,r.journalHash);
  // Only the graph cached by this verifier loses these edges. The source journals and the published graph on disk stay intact.
  const removed=[];
  for(const {journal} of status.steps){
    if(!graph.rows.has(journal))continue;
    removed.push([journal,graph.rows.get(journal),graph.parents.get(journal)]);
    graph.rows.delete(journal);graph.parents.delete(journal);
  }
  try{
    const checked=originalChoiceRequest(req.task),parents=choiceParentReceipts(checked);
    assert.deepEqual(parents.map(p=>p.journalHash),status.steps.slice(0,-1).map(s=>s.journal));
    const line=originalReplyLine(req.task,r.journalHash);
    assert.equal(line.rootJournal,root);assert.deepEqual(line.steps,expected.steps);
    if(args.includes('--replay')){
      room??=restoreEquippedPolandRoom({reuse:false}).room;
      const scene=step=>({branch:{job:req.task,leaf:r.journalHash,step}});
      const before=restoreOriginalReply(scene(line.steps.length-1),room),after=restoreOriginalReply(scene(line.steps.length),room);
      assert.equal(before.journalHeadHash,r.previousJournalHash);assert.equal(after.journalHeadHash,r.journalHash);
      const replay=room.engine.replay({initialEnvelope:before,journal:[r]});
      assert(replay.ok);assert.equal(replay.appliedCount,1);assert.equal(replay.envelope.stateHash,after.stateHash);
      assert.deepEqual(after.state.scores,evidence.scores);
    }
    console.log(JSON.stringify({deployment:c.revision,scoreHand:r.postStateRevision,root,receipt:r.journalHash,
      scores:evidence.scores,signedSuffix:parents.length+1,replayed:args.includes('--replay')}));
    found.add(c.revision);
  }finally{
    for(const [journal,node,edge] of removed){graph.rows.set(journal,node);graph.parents.set(journal,edge);}
  }
}
assert(found.size>0,'No deployment score was verified');
for(const hand of hands)assert(found.has(hand),'Requested deployment has no verified score: '+hand);
