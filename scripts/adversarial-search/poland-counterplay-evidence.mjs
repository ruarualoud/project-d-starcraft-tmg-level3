import assert from 'node:assert/strict';
import fs from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {directory} from './poland-budget-root.mjs';
import {scoringRuns} from './poland-search-score-counterplay.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {readTerminalReplyTrials,terminalReplyBoundary} from './poland-refine-terminal-reply.mjs';
import {signedHitPool} from './poland-hit-pool-evidence.mjs';
import {rollKernel} from './poland-regress.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {originalChoiceRequest,originalChoiceStatus} from './poland-original-choice-requests.mjs';

const match=new URL('equipped-match/',directory),folder=new URL('score-counterplay/',match);
const read=f=>JSON.parse(fs.readFileSync(f));
export function scoreCounterplayEvidence(graph){
  if(!fs.existsSync(folder))return [];
  const nodes=new Map(graph.coverage.map(p=>[p.journal,p])),result=[];
  const parents=new Map();
  for(const p of nodes.values())for(const a of p.actions)for(const edge of a.outcomes)parents.set(edge.child,{p,a,edge});
  const index={data:graph,rows:nodes,parents},trials=readTerminalReplyTrials();
  for(const name of fs.readdirSync(folder).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()){
    const doc=read(new URL(name,folder)),p=nodes.get(doc.parent),w=doc.witness;
    assert.equal(graph.root,doc.root);assert.equal(graph.binding,doc.binding);
    assert.equal(name,doc.parent+'.json');assert.equal(doc.hand,p.revision+1);
    const parent=indexedOriginalReceipt(graph.root,doc.parent),cp=new URL('ending-tree/positions/'+doc.parent+'.deflate',match);
    assert(checkedEndingCheckpoint(parent,cp));
    const state=JSON.parse(inflateRawSync(fs.readFileSync(cp))).state;
    const reference=graph.endings.find(e=>e.journal===w.end);
    assert(reference);assert.equal(reference.outcome,w.winner);assert.deepEqual(reference.scores,w.scores);
    const pass=p.actions.find(a=>a.action===w.pass);assert.equal(pass.kind,'pass');assert.equal(pass.bounds[w.winner][0],'1/1');
    let cursor=w.end,sawControl=false;
    while(cursor!==p.journal){
      const r=indexedOriginalReceipt(graph.root,cursor);assert(r&&r.postStateRevision>p.revision);
      if(cursor===w.control)sawControl=true;
      if(r.previousJournalHash===p.journal)assert.equal(r.proposalHash,w.pass);
      cursor=r.previousJournalHash;
    }
    assert(sawControl);
    const ctrl=indexedOriginalReceipt(graph.root,w.control).events.find(e=>e.type==='mission_marker_control_determined');
    assert.deepEqual(w.markers,ctrl.markerResults.filter(m=>m.isActivated&&m.nextControlSideKey!==p.side).map(m=>({number:m.markerNumber,owner:m.nextControlSideKey})));
    const {space}=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),doc.parent);
    const witness=indexedOriginalReceipt(graph.root,pass.outcomes[0].child);
    assert.equal(space.legalSpaceHash,witness.legalSpaceHash);assert.equal(space.legalSpaceHash,doc.menu);assert.equal(space.stateHash,p.state);
    const plan=scoringRuns(state,space,w),families={};
    for(const d of space.parameterDomains)families[d.actionType]=(families[d.actionType]??0)+1;
    for(const [i,a] of doc.attempts.entries()){
      assert.equal(a.input,plan[i].id);assert.equal(a.marker,plan[i].marker);assert.equal(a.unit,plan[i].unit);assert.deepEqual(a.point,plan[i].point);
    }
    const lines=doc.lines.map(line=>{
      const trial=doc.attempts.find(a=>a.status==='signed'&&a.action===line.action);assert(trial);
      const signed=originalChoiceRequest(line.task).receipt;
      assert.equal(signed.previousJournalHash,p.journal);assert.equal(signed.proposalHash,line.action);assert.equal(signed.journalHash,trial.journal);
      assert.deepEqual(signed.proposal.parameters.path.at(-1),trial.point);
      let cursor=p.journal,count=0,control=null,score=null;
      for(const s of line.steps){
        assert.equal(s.parent,cursor);if(!nodes.has(s.journal))break;
        const r=indexedOriginalReceipt(graph.root,s.journal);assert.equal(r.previousJournalHash,cursor);
        assert.equal(r.proposalHash,s.action);assert.equal(r.postStateRevision,s.hand);assert.equal(r.applyingSeatKey,s.side);
        assert.equal(r.action.actionType,s.kind);cursor=s.journal;count++;
        for(const e of r.events){
          if(e.type==='mission_marker_control_determined')control=e.markerResults.find(m=>m.markerNumber===line.marker);
          if(e.type==='mission_victory_points_scored')score=e.resultingScores;
        }
      }
      const terminal=graph.endings.find(e=>e.journal===cursor)??null;
      if(terminal){assert.equal(terminal.outcome,line.terminal.outcome);assert.deepEqual(terminal.scores,score);}
      const responses=[],rf=doc.parent+'-'+line.action+'.replies.json';
      if(fs.existsSync(new URL(rf,folder))){
        const work=read(new URL(rf,folder));assert.equal(work.root,graph.root);assert.equal(work.run,trial.journal);
        const next=line.steps.find(s=>s.side!==p.side);assert.equal(work.parent,next.parent);assert.equal(work.referenceReply,next.journal);
        for(const a of work.accepted){
          const req=originalChoiceRequest(a.task),r=req.receipt;assert.equal(r.previousJournalHash,work.parent);assert.equal(r.journalHash,a.journal);
          assert.equal(r.legalSpaceHash,work.menu);assert.equal(r.applyingSeatKey,next.side);assert.equal(r.proposalHash,a.action);
          const chance=r.chanceReveal?rollKernel(r):null;assert.deepEqual(a.chance??null,chance);
          if(a.target)assert.equal(r.action.targetId??r.proposal.parameters?.targetUnitId,a.target);
          const row=nodes.get(work.parent)?.actions.find(x=>x.action===a.action),progress=originalChoiceStatus(req);
          const end=progress.status==='terminal'?graph.endings.find(e=>e.journal===progress.journal):null;
          const boundary=end?terminalReplyBoundary(index,req,progress):null;
          const refinements=trials.filter(t=>t.task===req.task).map(t=>{
            const position=nodes.get(t.boundary.parent);
            const exact=b=>['player1','player2'].every(s=>b[s][0]===b[s][1]);
            return {file:t.ref,hand:t.boundary.hand,side:t.boundary.side,declared:t.declared,
              tried:position.actions.length,exact:position.actions.filter(a=>exact(a.bounds)).length,
              alternatives:t.alternatives.map(alt=>{
                const choice=position.actions.find(a=>a.action===alt.action);
                const progress=originalChoiceStatus(originalChoiceRequest(alt.task));
                const end=progress.status==='terminal'?graph.endings.find(e=>e.journal===progress.journal):null;
                return {...alt,progress,bounds:choice?.bounds??null,...(end?{end}:{})};
              })};
          });
          responses.push({...(end?{end}:{}),boundary,refinements,parent:work.parent,hand:a.hand,side:a.side,action:a.action,journal:a.journal,kind:a.kind,
            target:a.target,weapon:a.weapon,chance,hitPool:signedHitPool(r),bounds:row?.bounds??null,task:a.task,status:progress.status,revision:progress.revision??null,file:'score-counterplay/'+rf});
        }
      }
      return {unit:line.unit,kind:trial.kind,marker:line.marker,point:trial.point,action:line.action,journal:trial.journal,task:line.task,
        confirmedSteps:count,lastHand:count?nodes.get(cursor).revision:null,signedSteps:line.steps.length,referenceControl:w.markers.find(m=>m.number===line.marker)?.owner??null,
        control:control?{owner:control.nextControlSideKey,supply:control.supplyTotals}:null,score,terminal,
        bounds:p.actions.find(a=>a.action===line.action)?.bounds??null,responses};
    });
    result.push({file:'score-counterplay/'+name,parent:p.journal,hand:doc.hand,side:p.side,menu:doc.menu,finite:space.finiteActions.length,
      domains:space.parameterDomains.length,families,pass:pass.bounds,reference:reference.journal,referenceScores:reference.scores,before:p.bounds,
      proposed:doc.attempts.length,generated:plan.length,rejected:doc.attempts.filter(a=>a.status==='rejected').length,lines});
  }
  return result;
}
