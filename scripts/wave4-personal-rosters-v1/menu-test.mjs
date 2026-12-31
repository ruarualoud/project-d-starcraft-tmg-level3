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
if(process.argv.includes('--check-order')){
  // Run the actual client preview branch with a recording transport. The only
  // allowed operations here are preview and discard, never confirm or apply.
  const begin=factory.indexOf('async function We(e){')
  const stop=factory.indexOf('async function Ye(',begin)
  assert(begin>0&&stop>begin)
  assert(factory.includes('if(e.checkOnly===true)o.checkOnly=true;'))
  const calls=[]
  const proof={previewId:'local-check',previewToken:'fixture',previewSeal:{contentHash:'fixture'},
    core:{expectedStateRevision:11,legalSpaceHash:menu.legalSpaceHash}}
  let response={ok:true,preview:proof}
  const state={legalSpace:menu}
  const run=runInNewContext('('+factory.slice(begin,stop)+')',{
    M:state,N:{roomId},J:(code,details)=>({ok:false,code,details}),Ae:()=>null,He:()=>11,
    te:new Set(),Ne:Object,Je:input=>({kind:'parameterized',domainId:input.domainId,parameters:input.parameters}),
    st:()=>true,dt:err=>{throw err},Te:async(operation,body)=>{
      calls.push(operation)
      if(operation==='preview_action'){assert(!Object.hasOwn(body.proposal,'checkOnly'));return response}
      assert.equal(operation,'discard_preview')
      assert.equal(body.previewId,proof.previewId)
      assert.equal(body.previewToken,proof.previewToken)
      assert.equal(body.previewContentHash,proof.previewSeal.contentHash)
      return {ok:true,discarded:true,previewId:body.previewId}
    }
  })
  const intent={type:'preview_parameterized',domainId:domain.actionType,parameters:{},checkOnly:true}
  assert.equal((await run(intent)).checkedOnly,true)
  assert.deepEqual(calls.splice(0),['preview_action','discard_preview'])
  assert(!state.pendingPreview)
  response={ok:true,checkedOnly:true,stateRevision:11,legalSpaceHash:menu.legalSpaceHash}
  for(const type of ['preview_finite','preview_parameterized']){
    assert((await run({...intent,type,silent:true})).ok)
    assert.deepEqual(calls.splice(0),['preview_action'])
  }
  assert((await run(intent)).checkedOnly)
  assert.deepEqual(calls.splice(0),['preview_action'])
  response={...response,stateRevision:12}
  assert(!(await run({...intent,silent:true})).ok)
  assert.equal((await run(intent)).code,'LEGAL_SPACE_STALE')
  assert.deepEqual(calls.splice(0),['preview_action','preview_action'])
  assert(!state.pendingPreview)
  response={ok:false,reason:'PROPOSAL_INVALID',message:'PSIONIC_TRANSFER_EFFECT_BINDING_INVALID'}
  assert.equal((await run(intent)).details.rulesReason,response.message)
  assert.deepEqual(calls.splice(0),['preview_action'])
  state.pendingPreview=proof
  assert.equal((await run(intent)).code,'PREVIEW_ALREADY_PENDING')
  assert.equal(calls.length,0)
  console.log('dry run discarded, preserved refusal, protected pending preview')
  if(factory.includes('pd.order.receipt')){
    const {orderQueue}=await import('./web-screen.cjs')
    const queued=[],queue=orderQueue()
    let resolve
    const wait=()=>new Promise(done=>setTimeout(done,35))
    const dispatch=e=>{
      assert(e.checkOnly&&e.silent)
      queued.push(e.actionKey)
      return new Promise(done=>{resolve=done})
    }
    const schedule=(actionKey,live=()=>true)=>queue.queue({type:'preview_finite',actionKey},actionKey,live,dispatch,3)
    schedule('discarded')()
    await wait()
    schedule('old-revision',()=>false)
    await wait()
    schedule('one')
    await wait()
    schedule('two')
    schedule('three')
    await wait()
    assert.deepEqual(queued,['one'])
    resolve({ok:true})
    await wait()
    assert.deepEqual(queued,['one','three'])
    resolve({ok:true})
    await wait()
    schedule('three')
    await wait()
    schedule('cancel')
    queue.clear()
    await wait()
    assert.deepEqual(queued,['one','three'])
    // An old coordinate may still be in flight when the player clicks after
    // moving it. The new action must not wait on the queue or be sent twice.
    const pending=[]
    const point=x=>({type:'preview_parameterized',domainId:'landing',parameters:{x}})
    const preflight=e=>{
      assert(e.checkOnly&&e.silent)
      pending.push(e.parameters.x)
      return new Promise(done=>{resolve=done})
    }
    queue.queue(point(5),'x5',()=>true,preflight,1)
    await wait()
    queue.queue(point(7),'x7',()=>true,preflight,1)
    await wait()
    queue.clear()
    resolve({ok:true})
    await wait()
    assert.deepEqual(pending,[5])
    assert(factory.includes('pd.order.board'))
    console.log('cancel, stale revision, coalescing, latest-only, changed point and repeat guard OK')
  }
}
