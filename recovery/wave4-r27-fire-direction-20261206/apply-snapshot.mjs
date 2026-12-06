import 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/first-movement-model-validation/loader.mjs';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {isMainThread,setEnvironmentData} from 'node:worker_threads';
const loaded = new Map();
export function loadedPlanner(commit) {
 const actual = loaded.get(commit);
 if (!actual) throw Error('No actual planner loads recorded');
 return {commit,lab:actual.lab,files:Object.fromEntries(actual.files)};
}
export function usePlanner(commit,entry,{lab=false}={}) {
 if(!/^[0-9a-f]{40}$/.test(commit))throw Error('Expected immutable Git commit');
 const directory=new URL('./snapshots/'+commit+'/',import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL('manifest.json',directory)));
 if((manifest.commit??manifest.snapshot)!==commit)throw Error('Snapshot identity mismatch');
 const code=new URL('../wave4-offline-resume-20261204/code/',import.meta.url);
 const files=new Map(Object.entries(manifest.files).map(([p,sha])=>[new URL(p,code).href,{p,sha}]));
 const actual={lab,files:new Map()};loaded.set(commit,actual);
 if(isMainThread)setEnvironmentData('starcraft-tmg.frozen-source-loader',entry);
 registerHooks({
  resolve(spec,ctx,next){
   if(spec.startsWith('/')||(spec.startsWith('.')&&ctx.parentURL?.startsWith('file:'))||spec.startsWith('file:')){
    const url=spec.startsWith('/')?pathToFileURL(spec).href:new URL(spec,ctx.parentURL).href;
    if(files.has(url))return {url,shortCircuit:true};
   }return next(spec,ctx);
  },
  load(url,ctx,next){const row=files.get(url);if(!row)return next(url,ctx);
   let source=readFileSync(new URL(row.p,directory),'utf8');
   if(createHash('sha256').update(source).digest('hex')!==row.sha)throw Error('Planner blob mismatch '+row.p);
   actual.files.set(row.p,row.sha);
   if(lab&&row.p.endsWith('/live-flash-decision-port-v1.mjs'))source+='\nexport {localEditFromFullSubmission as labRetainedEdit,normalizePlannerOutput as labNormalize,responseParts as labParts,decisionInputForChoice as labInput,retrieveStrategySkill as labSkill};';
   return {format:'module',source,shortCircuit:true};
  }
 });
}
