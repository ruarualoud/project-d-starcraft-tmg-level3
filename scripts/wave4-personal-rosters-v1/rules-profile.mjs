// Local test process only. Aggregate stacks by source location; no prompt or state capture.
import {Session} from 'node:inspector/promises'
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import targets from './rules-targets.json' with {type:'json'}

// Local differential check only. After closing SQLite, use the original
// full copies and reference digests at every changed call site. Re-execute
// the same signed history, including its exact IDs, events and roll results.
export function armReferenceReplay(root){
 const prefix=pathToFileURL(root+'/packages/product-composition/official-').href
 const test=globalThis.__localRulesComparison={reference:false,copies:0,digests:0}
 registerHooks({load(url,context,next){
   const module=next(url,context)
   if(!url.startsWith(prefix)||!Object.hasOwn(targets,url.slice(prefix.length,-4)))return module
   const lifecycle=url.endsWith('official-unit-lifecycle-family-adapter-v1.mjs')
   const source=String(module.source)
     .replace(/\bskillStateHashV1\(/g,'__checkDigest(')
     .replace(lifecycle?/\bcopyRulesStateV1\(/g:/\bcopySkillStateV1\(/g,'__checkCopy(')
   const wrappers=[
     "import {hashStarcraftTmgContract as __fullHash} from '../authoritative-engine/referee-crypto-v1.mjs';",
     "const __local=globalThis.__localRulesComparison;",
     "function __checkDigest(s){if(!__local.reference)return skillStateHashV1(s);__local.digests++;return __fullHash(s)}",
     "function __checkCopy(s){if(!__local.reference)return "+(lifecycle?'copyRulesStateV1':'copySkillStateV1')+"(s);__local.copies++;return structuredClone(s)}"
   ]
   return {...module,source:wrappers.join('\n')+'\n'+source}
 }})
 return {enable(){test.reference=true},verify(){
   assert(test.copies>0&&test.digests>0)
   console.log('Reference replay',test.copies,'copies',test.digests,'digests')
 }}
}
export async function profile(name,run){
 const session=new Session()
 session.connect()
 try{
   await session.post('Profiler.enable')
   await session.post('Profiler.start')
   const value=await run()
   const {profile:{nodes,samples}}=await session.post('Profiler.stop')
   const parents=new Map(),frames=new Map(),inclusive=new Map()
   for(const {id,callFrame:f,children=[]} of nodes){
     for(const c of children)parents.set(c,id)
     frames.set(id,[f.functionName,f.url.split('/').at(-1),f.lineNumber+1].join(':'))
   }
   const stacks=new Map()
   for(let id of samples){
     const stack=[]
     for(;id;id=parents.get(id)){
       const k=frames.get(id)
       if(!stack.includes(k))stack.push(k)
     }
     for(const key of stack)inclusive.set(key,(inclusive.get(key)||0)+1)
     const key=stack.slice(0,8).map(v=>v.split(':')[0]).join('>')
     stacks.set(key,(stacks.get(key)||0)+1)
   }
   const report=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([key,hits])=>Math.round(100*hits/samples.length)+'% '+key).join('\n')
   console.log('PROFILE',name,samples.length,'\n'+report(new Map([...inclusive].filter(([k])=>/\.mjs:/.test(k))),42)+'\n'+report(stacks,12))
   return value
 }finally{session.disconnect()}
}
