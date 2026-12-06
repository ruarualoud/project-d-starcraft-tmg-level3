import fs from 'node:fs/promises';import {gzipSync} from 'node:zlib';import assert from 'node:assert/strict';
export async function run(c){const {projectStarcraftTmgFiniteActionV1:finite}=await c.local('packages/authoritative-engine/transition-v1.mjs'),binding=c.env.matchBinding;
 for(const ref of ['A','B']){const row=await c.load(c.D+'/'+ref+'-witness.json');const fromDisk=await c.unpack(c.D+'/state/Gate-'+ref+'-assault.gz').catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
 if(fromDisk){const u=fromDisk.pieces.find(p=>p.id===row.unit);
  const placed=[{modelId:row.params.leadingModelId,...row.params.path.at(-1)},...row.params.placements];
  if(placed.every(t=>{const m=u.models.find(z=>z.id===t.modelId);return Math.round(m.xInches*1000)===t.xMilliInches&&Math.round(m.yInches*1000)===t.yMilliInches;})){console.log('reused retained native window',ref);continue;}}
 let state=c.engine.createEnvelope({...c.env,state:c.arms.Gate.state}).state;const trace=[];
 for(let rev=24;rev<=33;rev++){const side=state.activeSideKey??state.firstPlayerSideKey;
 const menu=c.bound.enumerate(state,{sideKey:side,matchBinding:binding,includeDisabled:true});const ds=menu.parameterDomains||[],cs=menu.candidates.filter(v=>v.isEnabled);
 let d,act;if(rev===24){d=ds.find(x=>x.actionType==='deploy'&&x.pieceId===row.unit);act=c.bound.instantiate(state,d,row.params,{matchBinding:binding}).action;}
 else if(state.phase==='assault'&&ds.some(x=>x.actionType==='charge'&&x.pieceId===row.attacker)){assert.equal(side,'player1');await fs.writeFile(c.D+'/state/Gate-'+ref+'-assault.gz',gzipSync(JSON.stringify(state)),{mode:0o600});await fs.writeFile(c.D+'/'+ref+'-phase-trace.json',JSON.stringify(trace,null,2));console.log('actual assault window verified',ref,trace.map(r=>r.type));break;}
 else if(state.phase==='movement' && state.selectedRosterActivationWindow && (d=ds.find(x=>x.actionType==='finish_activation'&&x.pieceId===state.selectedRosterActivationWindow.pieceId))){act=c.bound.instantiate(state,d,{},{matchBinding:binding}).action;}
 else {const wanted=state.phase==='movement'?'pass':'choose_first_actor';const opts=cs.filter(x=>x.actionType===wanted).map(x=>finite(x,{matchBindingHash:binding.bindingHash,stateHash:c.hash(state),stateRevision:rev-1,sideKey:side})).filter(Boolean);act=opts.find(x=>wanted==='pass'||x.action.chosenFirstActorSideKey==='player1')?.action;
 if(!act){console.log('unexpected menu',ref,rev,state.phase,side,ds.map(x=>x.actionType).slice(0,12),cs.map(x=>x.actionType).slice(0,14));throw Error('phase progression not resolved');}}
 const t=c.bound.apply(state,act,{postRevision:rev,canonicalPath:null,parameterDomain:d??null,matchBinding:binding,chanceReveals:null});assert(t.ok,t.reason);state=t.state;trace.push({rev,side,type:act.actionType,phase:state.phase});console.log('phase trace',ref,rev,act.actionType,state.phase);
 } }
return 'wait';}
