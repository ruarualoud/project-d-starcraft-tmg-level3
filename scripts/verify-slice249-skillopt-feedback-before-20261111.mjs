import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {execFile} from 'node:child_process';import {promisify} from 'node:util';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSkillOptProductRolloutPortV1} from '../packages/strategy-skills/postgame-skillopt-product-adapter-v1.mjs';
const root=path.resolve(process.argv[2]),out=root+'/skillopt-feedback-before';await fs.mkdir(out,{recursive:true});
const oldRoot=path.resolve('build/ticket-23-slice-249-skillopt-integrated-engineering-v1'),input=JSON.parse(await fs.readFile(oldRoot+'/input.json'));
const manifest=JSON.parse(await fs.readFile(oldRoot+'/runtime/manifest.json'));
const calls=await Promise.all((await fs.readdir(oldRoot+'/runtime/calls')).filter(x=>x.endsWith('.json')).map(x=>fs.readFile(oldRoot+'/runtime/calls/'+x,'utf8').then(JSON.parse)));
const call=calls.find(c=>c.request.operation==='rollout');assert(call);
const old=open({filename:oldRoot+'/review.sqlite',readOnly:true}),overlay=open({filename:out+'/review.sqlite'});
const store={load:async id=>await overlay.load(id)||await old.load(id),commit:(...args)=>overlay.commit(...args)};
try{
 const registry=Object.fromEntries(input.cases.map(c=>[c.id,{split:c.split,source:c.source,horizon:{kind:'action_window',maxActions:1},metric:{kind:'window_target',field:'livingModels',relativeToInitial:true,direction:'increase',threshold:1,softLower:0,softUpper:1},taskDescription:'One-action integration proof on audited real scene; injected decisions are not strategy results.'}]));
 const port=createSkillOptProductRolloutPortV1({store,executor:createPostgameProductBranchExecutorV1({store,openBranch(){throw Error('NO_NATIVE_RERUN');}}),caseRegistry:registry,baselineBundle:input.bundles.baseline,opponentBundle:input.bundles.opponent,scope:manifest.scope,targetSkillId:input.bundles.baseline.entries[0].skill.skillId,controls:input.controls});
 const result=await port({...call.request.payload,manifest,requestKey:'readonly-red-proof'});
 await fs.writeFile(out+'/actual-rollout.json',JSON.stringify(result));
 const python='import sys,json,runpy\nfrom pathlib import Path\np=Path.cwd()\nsource=p/"docs/research/learning-flow-review-2026-11-10/original-sources/SkillOpt"\nsys.path.insert(0,str(source))\nbridge=runpy.run_path(str(p/"packages/strategy-skills/skillopt-original-bridge-v1.py"))\nbridge["install_provider"](source)\nfrom skillopt.gradient.reflect import fmt_trajectory\nr=json.loads(Path(sys.argv[1]).read_text())\nprint(fmt_trajectory(r["results"][0]["conversation"]))';
 const formatted=await promisify(execFile)('python3',['-B','-c',python,out+'/actual-rollout.json'],{cwd:process.cwd(),maxBuffer:1024*1024});await fs.writeFile(out+'/actual-original-analysis-input.txt',formatted.stdout);
 assert(result.results[0].metricDefinition);assert(!formatted.stdout.includes('metricDefinition'));assert(!formatted.stdout.includes('beforeMetrics'));
 await fs.writeFile(out+'/result.json',JSON.stringify({status:'reproduced',defect:'Actual product rollout stores goal/metrics outside conversation; pinned original formatter does not deliver them to analyst.',realModelCalls:0,nativeActions:0,oldNativeReused:true},null,2));
 console.log('reproduced');
}finally{overlay.close();old.close();}
