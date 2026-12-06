import assert from 'node:assert/strict';
import {read,save,frame} from './poland-runtime.mjs';
const match=read('match.public.json'), replay=read('replay.public.json'), input=read('input.json');
const reverse=read('match-regression.public.json');
assert.equal(reverse.verified,match.steps);assert.equal(reverse.root,match.initialHash);assert.equal(reverse.terminal,match.finalHash);
assert.equal(reverse.windows.reduce((n,w)=>n+w.verified,0),match.steps);
assert.equal(reverse.scoreRegression.patterns,243);
assert.equal(match.finalHash,replay.finalHash);
assert.equal(match.steps,replay.verified);
const opening=read('initial.json'),initial=frame(opening), states=[initial], steps=[];
assert.ok(input.source.sides.player2.deployments.includes('Acropolis')&&input.source.sides.player2.missions.includes('Hold Position'));
assert.equal(opening.state.selectedDeployment.profile.name.toUpperCase(),'ACROPOLIS');
assert.equal(opening.state.selectedMission.profile.name,'Hold Position');
assert.equal(opening.state.officialBalancedTerrainSetupCertificate.balancedTerrainCertified,true);
const casualties={player1:0,player2:0}, deployment={player1:new Set(),player2:new Set()};
for(const [side,a] of Object.entries(input.audit)){
  assert.equal(a.minerals,2000);assert.equal(a.gas,200);
  const army=initial.pieces.filter(p=>p.side===side);
  const cards=opening.state.cardResources[side];
  assert.equal(cards[0].officialCardRecordKey,'tactical_cards:'+input.source.sides[side].faction);
  assert.deepEqual(cards.slice(1).map(c=>c.officialCardRecordKey).sort(),a.cards.map(k=>'tactical_cards:'+k).sort());
  assert.equal(army.length,a.rows.length);
  for(const row of a.rows){
    const p=army.find(p=>p.id===row.id);
    assert.equal(p.models.length,row.count);assert.equal(p.field,false);
    const unit=opening.state.pieces.find(u=>u.id===row.id);
    assert.deepEqual([...unit.selectedUpgradeNames].sort(),[...row.upgrades].sort());
  }
}
for(let i=1;i<=match.steps;i++){
  const s=read('steps/'+i+'.json'),prev=states.at(-1);
  assert.equal(s.receipt.preStateHash,prev.hash);
  assert.equal(s.receipt.postStateHash,s.frame.hash);
  assert.equal(s.public.rev,i);
  assert.equal(s.public.round,prev.round);assert.equal(s.public.phase,prev.phase);
  if(s.public.type==='deploy')deployment[s.public.side].add(s.public.actor);
  for(const p of s.frame.pieces){
    const prior=prev.pieces.find(u=>u.id===p.id);
    for(const m of p.models)if(m.dead && prior?.models.some(old=>old.id===m.id&&!old.dead))casualties[p.side]++;
  }
  steps.push(s.public);states.push(s.frame);
}
const hits=steps.flatMap(s=>s.events.filter(e=>['ranged_attack','melee_attack'].includes(e.type)).map(e=>({
 step:s.rev,round:s.round,side:e.sideKey,actor:e.pieceId,target:e.targetId,weapon:e.weaponName,
 damage:e.stages?.damage?.totalDamage,casualties:e.casualtyModelIds?.length
})));
assert.ok(hits.length>0);assert.equal(hits.length,match.combat);
assert.ok(Object.values(deployment).every(s=>s.size>1));
const scoring=steps.flatMap(s=>s.events.filter(e=>e.type==='mission_victory_points_scored').map(e=>({
 round:e.round,rev:s.rev,scores:e.resultingScores,breakdowns:e.breakdowns
})));
assert.deepEqual(scoring.map(e=>e.round),[1,2,3,4,5]);
assert.equal(states.at(-1).terminal,true);assert.equal(states.at(-1).round,5);
assert.deepEqual(scoring.at(-1).scores,match.scores);
assert.deepEqual(match.scores,replay.scores);assert.equal(match.winner,replay.winner);
const branchCoverage=[];
for(const mode of ['deployment','attack','late']){
  const branch=read(mode+'-analysis.public.json');
  const {rev,hash,options}=branch;
  const kit=read('kit-'+mode+'.public.json');
  assert.equal(kit.root,hash);
  assert.equal(kit.verifiedReceipts,read(mode+'-branch-journal.json').length);
  assert.equal(states[rev].hash,hash);
  assert.ok(options.length>=2 && new Set(options.map(o=>o.hash)).size===options.length);
  assert.ok(options.some(o=>o.hash===states[rev+1].hash),'Main line did not match a candidate at '+mode);
  assert.ok(options.every(o=>o.replies.every(r=>r.side!==branch.side)));
  assert.ok(kit.limits.reverseBudget>0 && kit.reverse);
  if(mode==='deployment')assert.ok(options.some(o=>o.fromScoreGoal&&o.replies.length>=2),'Missing score-directed deployment');
  for(const o of options){
    assert.ok(o.strongest.every(hash=>o.replies.some(r=>r.hash===hash)));
    assert.ok(o.bounds[0]<=o.bounds[1] && o.bounds[0]>=0 && o.bounds[1]<=1);
  }
  branchCoverage.push({mode,rev,candidates:options.length,replies:options.map(o=>o.replies.length),
    provedReplies:options.map(o=>o.strongest.length),bounds:options.map(o=>o.bounds),provedStates:Object.keys(branch.provedStates??{}).length,
    kitBounds:kit.interval,verifiedBranches:kit.verifiedReceipts,kitGaps:kit.missing});
}
const summary={source:input.source.roundUrl,steps:match.steps,scoring,firstCombat:hits[0],attacks:hits.length,
 attacksBySide:Object.fromEntries(Object.keys(deployment).map(s=>[s,hits.filter(h=>h.side===s).length])),
 casualties,deployed:Object.fromEntries(Object.entries(deployment).map(([s,p])=>[s,p.size])),rolls:replay.rolls,
 terminal:match,branchCoverage,matchReverse:{windows:reverse.windows.length,verified:reverse.verified,
 scorePatterns:reverse.scoreRegression.patterns},trainingTruth:false};
save('audit.public.json',summary);console.log(JSON.stringify(summary));
