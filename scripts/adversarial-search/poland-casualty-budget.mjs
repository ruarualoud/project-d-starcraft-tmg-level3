import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {originalChoiceRequest,originalChoiceStatus} from './poland-original-choice-requests.mjs';
import {directory} from './poland-budget-root.mjs';
import {graphReceipt,originalGraph} from './poland-original-graph-replay.mjs';

const match=new URL('equipped-match/',directory);
export function nextCasualtyReply(graph=originalGraph()){
  if(!graph)return null;
  const candidates=graph.data.coverage.filter(p=>p.actions.some(a=>a.kind==='ranged_attack')&&
    !Object.values(p.bounds).every(([lo,hi])=>lo===hi)).sort((a,b)=>b.revision-a.revision||a.journal.localeCompare(b.journal));
  for(const p of candidates){
    if(fs.existsSync(new URL('casualty-replies/'+p.journal+'/choices.public.json',match)))continue;
    const prior=graph.parents.get(p.journal);
    if(!prior)continue;
    for(const a of p.actions.filter(v=>v.kind==='ranged_attack')){
      const edge=a.outcomes.find(e=>/^original-score-lines\/[a-f0-9]{64}\/[1-9]\d*\.json$/.test(e.ref));
      if(!edge)continue;
      const line=edge.ref.split('/')[1],hand=p.revision+1;
      if(edge.ref!=='original-score-lines/'+line+'/'+hand+'.json'||
        !fs.existsSync(new URL('original-score-lines/'+line+'/'+(hand-1)+'.deflate',match))||
        !fs.existsSync(new URL('original-score-lines/'+line+'/'+(hand-1)+'.json',match)))continue;
      const r=graphReceipt(graph,{p,a,edge});if(!r.proposal.parameters?.casualtySelectionHash)continue;
      const before=graphReceipt(graph,prior);
      const count=before.events.find(e=>e.type==='ranged_attack_roll_resolved_pending_defender_casualty')?.legalSelectionCount;
      if(Number.isSafeInteger(count)&&count>1&&count<=8&&p.actions.length<count)return {line,hand};
    }
  }
  return null;
}

export function nextCasualtyContinuation(graph=originalGraph()){
  const folder=new URL('casualty-replies/',match);
  if(!graph||!fs.existsSync(folder))return null;
  const ready=[];
  for(const id of fs.readdirSync(folder).filter(s=>/^[a-f0-9]{64}$/.test(s))){
    const file=new URL(id+'/choices.public.json',folder);
    if(!fs.existsSync(file))continue;
    const group=JSON.parse(fs.readFileSync(file));
    assert.equal(group.root,graph.data.root);assert.equal(group.binding,graph.data.binding);assert.equal(group.parent,id);
    for(const row of group.rows){
      if(row.recorded)continue;
      const indexed=graph.rows.get(id)?.actions.find(a=>a.action===row.action);
      if(indexed&&Object.values(indexed.bounds).every(([lo,hi])=>lo===hi))continue;
      const req=originalChoiceRequest(row.task),r=req.receipt;
      assert.equal(r.journalHash,row.receipt);assert.equal(r.previousJournalHash,id);assert.equal(r.proposalHash,row.action);
      const st=originalChoiceStatus(req);
      if(['queued','waiting_for_budget'].includes(st.status))ready.push({hand:group.hand,task:row.task,parent:id,removed:row.removed,
        steps:Math.max(0,(st.revision??group.hand)-group.hand),started:st.revision!=null});
    }
  }
  ready.sort((a,b)=>a.steps-b.steps||Number(a.started)-Number(b.started)||a.task.localeCompare(b.task));
  return ready[0]??null;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const [n,h]=process.argv.slice(2);assert(process.argv.length===4&&/^[1-9]\d*$/.test(n)&&/^[1-9]\d*$/.test(h));
  for(let i=0;i<Number(n);i++){
    const task=nextCasualtyContinuation();if(!task)break;
    console.log('Casualty continuation',JSON.stringify(task));
    const run=spawnSync(process.execPath,[fileURLToPath(new URL('poland-score-original-line.mjs',import.meta.url)),'--choice='+task.task,'--steps='+h],{stdio:'inherit'});
    if(run.error)throw run.error;assert.equal(run.status,0,'Original continuation failed '+(run.signal??run.status));
  }
}
