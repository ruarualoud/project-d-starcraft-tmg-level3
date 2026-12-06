import assert from 'node:assert/strict';import {get,write,read} from './cases.mjs';
for(const step of [3,16,18]){
 const x=get(step),old=x.judge(x.prevOutput);const dir=x.outDir;write(dir+'/source.json',{source:x.prompt.promptArtifactHash,board:x.c.authority.stateHash,revision:step-1,skill:x.B.receipt.strategySkillSetHash,controls:x.prompt.nodes.filter(n=>n.nodeId!=='reserve-entry-coverage').map(n=>[n.nodeId,n.nodeHash]),archiveDecision:old});write(dir+'/prompt-1.json',x.B);
 console.log(step,old.action,old.unit,old.issue?.code,old.issue?.detail?.slice(0,190),x.B.agentLoop.tools.map(t=>t.function.name));
 if(step===3){assert.equal(old.accepted,false);assert.equal(old.issue.code,'PLANNER_RESERVE_WINDOW_COMPARISON_INVALID');
 const first=x.B.nodes.find(v=>v.nodeId==='reserve-entry-coverage').content.rows.find(r=>r.evidenceRef===old.details.nowRef);
 assert.deepEqual([first.teamGapBefore,first.teamGapAfter,first.teamGapReduction],[null,8313,null]);}
}
