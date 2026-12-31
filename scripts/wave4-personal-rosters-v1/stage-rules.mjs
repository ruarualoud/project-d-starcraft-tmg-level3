import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import targets from './rules-targets.json' with {type:'json'}

// The pinned host includes several layers of reaction/continuation handlers.
// Keep the checked list explicit. Count only direct copies and whole-state
// digests; never rewrite a seal, a source record, or the contents of a plan.
export function stageRules(root){
 const parts=path.join(root,'packages/authoritative-engine/rules-state-parts-v1.mjs')
 let src=fs.readFileSync(parts,'utf8')
 for(const [before,after] of [
   ['function copyParts(state, copy, normalize) {','function copyParts(state, copy, normalize, releaseOnly = false) {'],
   ['if (Array.isArray(log) && !types.isProxy(log)', 'if (!releaseOnly && Array.isArray(log) && !types.isProxy(log)'],
   ['const knownTerrain = parts.has(terrain);','const knownTerrain = !releaseOnly && parts.has(terrain);'],
   ['export function copyRulesStateV1(state) {',[
     '// Skill handlers can modify terrain and prior event details. Keep both private.',
     '// Share only the same indexed, deeply frozen rules data as the main engine.',
     'export function copySkillStateV1(state) {',
     '  return copyParts(state, structuredClone, false, true);',
     '}',
     '',
     'export function copyRulesStateV1(state) {'
    ].join('\n')]
 ]){
   assert.equal(src.split(before).length,2,before)
   src=src.replace(before,()=>after)
 }
 fs.writeFileSync(parts,src)
 for(const [name,counts] of Object.entries(targets)){
   assert.match(name,/^[a-z0-9-]+-v[0-9]+$/)
   const file=path.join(root,'packages/product-composition/official-'+name+'.mjs')
   const code=fs.readFileSync(file,'utf8')
   const imports=[]
   // Lifecycle already uses the movement-aware copier. It only appends
   // log entries and reads terrain. Keep its geometry indexes intact.
   const lifecycle=name==='unit-lifecycle-family-adapter-v1'
   if(lifecycle)assert.match(code,/import \{ copyRulesStateV1 \}/)
   else if(counts[0])imports.push("import { copySkillStateV1 } from '../authoritative-engine/rules-state-parts-v1.mjs';")
   if(counts[1])imports.push("import { hashRulesStateV1 as skillStateHashV1 } from '../authoritative-engine/referee-crypto-v1.mjs';")
   const found=[0,0]
   const updated=code.replace(/(?<![\w$.])(clone|structuredClone|hashStarcraftTmgContract|hash)\((state|stateInput|baseState|postMovementState|\w+\.state)\)/g,
     (_,fn,arg)=>{
       if(fn==='clone')assert.match(code,/(?:function clone\(value\)\s*{\s*return structuredClone\(value\)|clone\s*=\s*(\w+)\s*=>\s*structuredClone\(\1\))/,name)
       if(fn==='hash')assert.match(code,/hashStarcraftTmgContract\s+as\s+hash\b/,name)
       const digest=fn.startsWith('hash')
       found[Number(digest)]++
       const next=digest?'skillStateHashV1':lifecycle?'copyRulesStateV1':'copySkillStateV1'
       return next+'('+arg+')'
     })
   assert.deepEqual(found,counts,name)
   fs.writeFileSync(file,imports.join('\n')+'\n'+updated)
 }
}
