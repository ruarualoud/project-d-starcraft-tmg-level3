import fs from 'node:fs';import z from 'node:zlib';import path from 'node:path';import assert from 'node:assert/strict';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {searchStarcraftTmgLegalFormationOptionsV1} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1,loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});const read=p=>JSON.parse(z.gunzipSync(fs.readFileSync(p)));
const report={checks:[],modelCalls:0,originalWrites:0,failures:[],progress:[]};const save=()=>fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2));
try{
 const {dataset}=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()})});
 const cached=read('build/systematic-repair-20261110/terminal-engineering/daybreak-385.json.gz');const state=cached.state;
 const runtime=createOfficialCurrentProductMatchRuntimeV1({state:cached.initial.state,dataset});
 const domain=runtime.enumerate(state,{sideKey:'player2'}).parameterDomains.find(d=>d.actionType==='resolve_charge');assert(domain);
 const result=searchStarcraftTmgLegalFormationOptionsV1({state,domain,request:{maximumOptions:1,maximumCandidateAttempts:64},
  instantiate:(s,d,p)=>{try{return runtime.instantiate(s,d,p);}catch(e){if(report.failures.length<5){report.failures.push({message:e.message,parameters:p});save();}throw e;}},
  onProgress:(...args)=>{report.progress.push(args);save();}});
 report.result={optionCount:result.optionCount,failureCounts:result.failureCounts,searchCoverage:result.searchCoverage};save();
 assert(result.formationOptions?.length,'actual r385 rolled charge has a Native legal continuation');
 const option=result.formationOptions[0];fs.writeFileSync(out+'/option.json',JSON.stringify(option,null,2));
 const after=runtime.apply(state,runtime.instantiate(state,domain,option.canonicalParameters).action,{postRevision:386});
 assert.notDeepEqual(after.state.pendingAction,state.pendingAction);fs.writeFileSync(out+'/after.json.gz',z.gzipSync(JSON.stringify(after.state)));
 report.checks.push('original_r385_solver_native_apply_successor');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}save();console.log(JSON.stringify({status:report.status,result:report.result,failures:report.failures.map(f=>f.message),error:report.error}));
