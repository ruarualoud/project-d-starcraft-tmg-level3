// Run the shipped Metro response validator, including its menu hash projection, offline.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {runInNewContext} from 'node:vm'

const out=resolve(process.argv[2])
const {entry}=JSON.parse(readFileSync(join(out,'release.json')))
const d=await import(join(out,'../../packages/client-domain/portable-contract-hash-v1.mjs'))
const hash=d.hashStarcraftTmgClientContract
const chunks=readFileSync(join(out,'served/_expo/static/js/web',entry),'utf8').split('__d(')
const factories=chunks.filter(f=>f.includes('function tt(e,t,r){')&&f.includes('unsupportedDiagnosticsHash'))
assert.equal(factories.length,1)
const [factory]=factories
const start=factory.indexOf('ge=/^[a-f0-9]{64}')
const end=factory.indexOf('function rt(e,t){',factory.indexOf('function tt(e,t,r){'))
assert(start>0&&end>start)
const fields=factory.slice(start,factory.indexOf('let we=0;',start))
const functions=['Ne','Oe','De','Be'].map(name=>{
  const i=factory.indexOf('function '+name+'(',start)
  assert(i>start&&i<end)
  return factory.slice(i,factory.indexOf('function ',i+9))
})
const validators=factory.slice(factory.indexOf('function Ge(e){',start),end)
const validate=runInNewContext(['const '+fields,...functions,validators,'tt'].join('\n'),{d})
const roomId='product-wave4-pvp-menu-fixture'
const rulesRuntimeBinding={mode:'official_release',runtimeHash:hash('base')}
const room={roomId,gameId:'starcraft',matchBindingHash:hash('match'),stateRevision:11,stateHash:hash('state'),rulesRuntimeBinding}
const view={schemaVersion:'starcraft_tmg_viewer_room_projection_v3',authorityVersion:'fixture',
  room:{...room,journalHeadHash:hash('journal')},viewer:{seatKey:'blue'},state:{phase:'movement'},
  matchBinding:{bindingHash:room.matchBindingHash,refereeKeyId:'fixture',refereePublicKeyFingerprint:hash('referee')}}
const domain={sideKey:'blue',actionType:'warp_conduit',constraints:{}}
const core={...room,schemaVersion:'fixture.legal-space',revision:11,phase:'movement',sideKey:'blue',terminal:null,
  finiteActions:[],parameterDomains:[{...domain,domainId:'sc-domain-'+hash(domain)}]}
const supplement={fromRevision:11,scope:'wave4_roster_v8',sourceRuntimeHash:rulesRuntimeBinding.runtimeHash,
  runtimeHash:hash('runtime'),manifestHash:hash('manifest')}
const response=(extra={})=>({...core,...extra,legalSpaceHash:hash({...core,...extra}),
  searchSuggestions:[],candidates:[],disabledCount:0,disabledDiagnostics:[],searchAndStrategyExcludedFromAuthority:true})
const menu=response({rulesSupplement:supplement})
const check=(m,expected)=>assert.equal(validate(m,view,roomId),expected)
check(response(),true)
check(menu,true)
check({...menu,legalSpaceHash:response().legalSpaceHash},false)
check({...menu,rulesSupplement:{...supplement,manifestHash:hash('other')}},false)
check(response({sideKey:'red',rulesSupplement:supplement}),false)
check(response({unknown:true}),false)
for(const change of [{scope:'unknown'},{fromRevision:12},{fromRevision:0},{sourceRuntimeHash:hash('other')},
  {runtimeHash:'invalid'},{extra:true}]){
  check(response({rulesSupplement:{...supplement,...change}}),false)
}
const {manifestHash,...partial}=supplement
check(response({rulesSupplement:partial}),false)
check(response({rulesSupplement:null}),false)
console.log(entry,'accepted original and continued menus, rejected 12 invalid variants')
