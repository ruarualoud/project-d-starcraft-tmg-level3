// Exercise the exact emitted files and verify copy isolation with live mutations.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import targets from './rules-targets.json' with {type:'json'}
const root=resolve(process.argv[2])
assert(root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-')))
assert.equal(readFileSync(join(root,'.personal-staging'),'utf8'),'local')
const engine=n=>import(join(root,'packages/authoritative-engine/'+n+'-v1.mjs'))
const {copySkillStateV1:copy,indexFrozenStateV1:index,canReusePartV1:known}=await engine('rules-state-parts')
const {hashStarcraftTmgContract:reference,hashRulesStateV1:current}=await engine('referee-crypto')
const dir=join(root,'packages/product-composition')
const totals=[0,0]
for(const file of readdirSync(dir).filter(n=>/^official-.*\.mjs$/.test(n))){
 const code=readFileSync(join(dir,file),'utf8')
 const n=file.slice(9,-4)
 assert.doesNotMatch(code,/(?<![\w$.])(clone|structuredClone|hashStarcraftTmgContract|hash)\((state|stateInput|baseState|postMovementState|\w+\.state)\)/,n)
 if(!Object.hasOwn(targets,n))continue
 const [copies,hashes]=targets[n]
 const used=code.match(/\bcopySkillStateV1\(/g)?.length||0
 if(n==='unit-lifecycle-family-adapter-v1')assert.equal(code.match(/\bcopyRulesStateV1\(/g).length,copies+1)
 else assert.equal(used,copies,n)
 assert.equal(code.match(/\bskillStateHashV1\(/g)?.length||0,hashes,n)
 totals[0]+=copies
 totals[1]+=hashes
 await import(join(dir,file))
}
assert.deepEqual(totals,Object.values(targets).reduce(([a,b],[c,d])=>[a+c,b+d],[0,0]))
function freeze(o){
 if(o&&typeof o==='object'){for(const v of Object.values(o))freeze(v);Object.freeze(o)}
 return o
}
const release='officialUnitLifecycleFamilySourceBundle'
const fixture=()=>({[release]:{schema:'fixture',definitions:[{id:'测试',text:'试'.repeat(36000)}]},
 pieces:[{id:'a',hp:3}],board:{terrain:[{id:'grass',isRemoved:false}]},
 log:[{logicalSequence:1,events:[{x:2}]},{logicalSequence:2,events:[]}],
 cardResources:{player1:[{ready:true}]},pendingAction:{choice:[1]},score:[1,0]})
const unknown=fixture()
Object.freeze(unknown[release])
index(Object.freeze(unknown))
const privateCopy=copy(unknown)
privateCopy[release].definitions[0].id='changed'
assert.equal(unknown[release].definitions[0].id,'测试')
const state=index(freeze(fixture()))
assert(known(state[release]))
const trial=copy(state),replay=copy(state)
assert.deepEqual(trial,structuredClone(state))
assert.equal(trial[release],state[release])
assert.throws(()=>{trial[release].definitions[0].id='changed'},TypeError)
for(const edit of [s=>s.pieces[0].hp--,s=>s.board.terrain[0].isRemoved=true,
 s=>s.log[0].events[0].x++,s=>s.log.at(-1).events.push({x:3}),
 s=>s.cardResources.player1[0].ready=false,s=>s.pendingAction.choice.push(2),s=>s.score[1]++,
 s=>s[release]={schema:'replacement'}]){
 const before=current(trial)
 edit(trial)
 assert.notEqual(current(trial),before)
 assert.equal(current(trial),reference(structuredClone(trial)))
 assert.deepEqual(replay,state)
}
assert.deepEqual(state,fixture())
console.log('Skill copies, digests and isolation OK',Object.keys(targets).length,...totals)
