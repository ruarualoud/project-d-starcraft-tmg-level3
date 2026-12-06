import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {context,frame,read} from './poland-runtime.mjs';
import {baselineRoot,directory,writeJson} from './poland-budget-root.mjs';
import {chooseBudgetAction} from './poland-budget-policy.mjs';
import {runBudget,digest} from './fixed-budget-job.mjs';
import {enumerateParameters} from './adapter.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

export const base=fileURLToPath(directory);
export function jobFolder(id){
  assert.match(id,/^[a-z0-9][a-z0-9-]{0,63}$/);
  return path.join(base,id);
}
function check(request){
  assert.equal(request.schema,'fixed-match-search/v1');
  assert.equal(request.matchup,'poland-r1-acropolis');
  assert.ok(['player1','player2'].includes(request.goal));
  assert.ok(Number.isSafeInteger(request.rootRevision)&&request.rootRevision>=0&&request.rootRevision<=240);
  assert.ok(Number.isSafeInteger(request.depth)&&request.depth>=1&&request.depth<=128);
  for(const [list,allowed] of [[request.markers,[2,4]],[request.formations,['screen','wedge']],[request.responses,['contest','hold']]]){
    assert.ok(Array.isArray(list)&&list.length&&new Set(list).size===list.length&&list.every(x=>allowed.includes(x)));
  }
}
function menuSummary(ctx,env,d){
  const native=ctx.runtime.enumerate(env.state,{sideKey:d.side,matchBinding:env.matchBinding});
  const expected=d.space.finiteActions.map(f=>hash({kind:'finite',actionKey:f.actionKey}));
  let bounded=true;
  for(const domain of d.space.parameterDomains){
    const pars=enumerateParameters(domain.parameterSchema);
    if(!pars.complete)bounded=false;
    for(const parameters of pars.values)expected.push(hash({kind:'parameterized',domainId:domain.domainId,parameters}));
  }
  return {side:d.side,finite:d.space.finiteActions.length,domains:d.space.parameterDomains.length,expected:[...new Set(expected)],
    complete:bounded&&native.legalSpaceComplete===true&&!native.unsupportedDiagnostics?.length};
}
export function execute(request,job,budget){
  check(request);assert.equal(process.env.POLAND_REPLAY_SCENARIO??'acropolis','acropolis');
  const ctx=context(),verifier=context({reuse:false}),root=baselineRoot(ctx,request.rootRevision);
  const source=read('match-regression.public.json');
  assert.equal(source.root,ctx.initial.stateHash);
  const candidates=source.scoreRegression.goals.player1.examples.flatMap(e=>e.changes.filter(c=>c.to==='player1').map(c=>c.marker));
  assert.ok(request.markers.every(m=>candidates.includes(m)));
  const code=['poland-budget.mjs','poland-budget-policy.mjs','fixed-budget-job.mjs','poland-budget-root.mjs','poland-runtime.mjs','poland-policy.mjs','adapter.mjs','../support/wave3-two-scale-entries.mjs'].map(f=>digest(fs.readFileSync(new URL(f,import.meta.url))));
  const binding={schema:'fixed-search-job/v1',request,policyVersion:hash(code),root:root.stateHash,rootJournal:root.journalHeadHash,
    opening:ctx.initial.stateHash,matchBinding:root.matchBindingHash,rules:ctx.runtime.descriptor.runtimeHash,regression:hash(source)};
  const lanes=request.markers.flatMap(marker=>request.formations.flatMap(formation=>request.responses.map(response=>({
    id:[marker,formation,response].join('-'),marker,formation,response}))));
  const menus=new Map();
  const adapter={
    choose(env,spec,history){
      if(!menus.has(env.stateHash)){
        const decision=ctx.menu(env);
        menus.set(env.stateHash,{decision,menu:menuSummary(ctx,env,decision)});
        if(menus.size>12)menus.delete(menus.keys().next().value);
      }
      const {decision,menu}=menus.get(env.stateHash);
      const {proposal,why}=chooseBudgetAction(ctx,env,decision,spec,history,request.goal);
      const item=proposal.kind==='finite'?decision.space.finiteActions.find(f=>f.actionKey===proposal.actionKey).action:
        decision.space.parameterDomains.find(d=>d.domainId===proposal.domainId);
      const canonical=proposal.kind==='parameterized'?{...proposal,parameters:ctx.runtime.instantiate(env.state,item,
        proposal.parameters,{matchBinding:env.matchBinding}).canonicalParameters}:proposal;
      return {decision,proposal,why,item,actionHash:hash(canonical),menu};
    },
    apply(env,c){return ctx.commit(env,c.decision,c.proposal,'budget-'+env.journalHeadHash+'-'+c.actionHash);},
    replay(env,r){const v=verifier.engine.replay({initialEnvelope:env,journal:[r]});assert.ok(v.ok,JSON.stringify(v.error));return v.envelope;},
    describe(env,next,r,c,spec){
      const f=frame(next),prior=frame(env),p=c.proposal.parameters??{};
      const actor=c.item.pieceId??r.action.pieceId??null;
      const unit=f.pieces.find(piece=>piece.id===actor);
      const marker=next.state.board.missionMarkers.find(m=>m.number===spec.marker);
      const changed=f.pieces.filter((piece,i)=>JSON.stringify(piece)!==JSON.stringify(prior.pieces[i]));
      const selected=unit?.models.filter(m=>m.field&&!m.dead)??[];
      return {side:c.decision.side,round:env.state.round,phase:env.state.phase,rev:f.r,type:c.item.actionType,actor,
        why:c.why,target:p.targetUnitId??null,point:p.path?.at(-1)??null,first:r.action.chosenFirstActorSideKey??null,
        rolls:r.chanceReveal?.reveals.map(d=>d.outcome)??[],events:r.events.map(e=>e.type),score:f.scores,
        distance:selected.length?Math.min(...selected.map(m=>Math.hypot(m.x-marker.xInches,m.y-marker.yInches))):null,
        controller:marker.controlSideKey??null,terminal:f.terminal,winner:f.winner??null,hash:f.hash,
        change:{pieces:changed,markers:f.markers,round:f.round,phase:f.phase,scores:f.scores,terminal:f.terminal,winner:f.winner,hash:f.hash}};
    }
  };
  const result=runBudget({folder:jobFolder(job),binding,root,lanes,edgeLimit:budget,adapter});
  writeJson(pathToFileURL(path.join(jobFolder(job),'run-'+budget+'.json')),result);
  console.log(JSON.stringify(result));
  return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [file,job,budget]=process.argv.slice(2);
  assert.ok(file&&job&&budget,'Usage: poland-budget.mjs request.json job-id cumulative-edge-limit');
  execute(JSON.parse(fs.readFileSync(file)),job,Number(budget));
}
