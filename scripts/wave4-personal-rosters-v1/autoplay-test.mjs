import assert from 'node:assert/strict'
import {admission} from './stage-autoplay.mjs'
import web from './web-autoplay.cjs'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {setImmediate as tick} from 'node:timers/promises'

const rooms=new Map(),q=admission(rooms),log=[]
function open(id,create=true){
  return q.admit(id,async()=>{
    if(!rooms.has(id)){
      assert(rooms.size<=(create?0:1))
      rooms.set(id,{active:0,native:{close(park){assert(park);log.push('close '+id)}}})
    }
    const entry=rooms.get(id)
    entry.active++;log.push('start '+id)
    try{await tick()}finally{entry.active--;log.push('end '+id);q.drain()}
  },create)
}
await Promise.all([open('a'),open('b'),open('a'),open('c')])
assert.deepEqual(log,['start a','start a','end a','end a','close a','start b','end b','close b','start c','end c'])
await open('b',false)
assert.equal(rooms.size,2)
const closed=()=>log.filter(x=>x.startsWith('close')).length
for(let n=0;n<4;n++)await Promise.all([open('b',false),open('c',false)])
assert.equal(closed(),2)
await open('d',false)
assert.equal(closed(),3)
assert.equal(rooms.size,2)
await open('e')
assert.equal(closed(),5)
assert.equal(rooms.size,1)
console.log('Room queue pins active tables, permits same-table pause and retires before allocation')

globalThis.document={hidden:false,querySelector:()=>({getClientRects:()=>[{}]}),addEventListener(){},removeEventListener(){}}
globalThis.requestAnimationFrame=setImmediate
globalThis.cancelAnimationFrame=clearImmediate
const storage=new Map()
globalThis.sessionStorage={getItem:key=>storage.get(key),setItem:(k,v)=>storage.set(k,v)}
const status=()=>{},render=()=>{},read=()=>{}
const create=()=>web.turns({status,render,read})
const p={room:{roomId:'A',stateRevision:2},viewer:{grantId:'seat',seatKey:'player1'},state:{activeSideKey:'player2'}}
const s={roomProjection:p,recovery:{source:'authoritative_transport'},phase:'ready'}
const provider={configured:true,autoTurns:true,ownerSeat:'player1',usedFor:['opponent','companion']}
let calls=0,ack='WAITING_HUMAN'
const client={view:()=>s,key:async()=>({ok:true,provider}),async go(v){
  assert(v.continuous);calls++
  await tick()
  return {ok:ack!=='error',reason:ack}
}}
const settle=async()=>{for(let i=0;i<4;i++)await tick()}
for(const config of [{configured:false},{autoTurns:false},{usedFor:['companion']},{ownerSeat:'player2'}]){
  const c=create()
  c.observe({...client,key:async()=>({ok:true,provider:{...provider,...config}})})
  await settle()
}
for(const config of [{phase:'applying'},{pendingPreview:{}},{integrity:{replayBlocked:true}},{recovery:{source:'offline'}},{recovery:{source:'authoritative_transport',authoritativeOutcomeUncertain:true}}]){
  const c=create()
  c.observe({...client,view:()=>({...s,...config})});await settle()
}
const c=create()
document.hidden=true;c.observe(client);await settle()
document.hidden=false;p.state.activeSideKey='player1';c.observe(client);await settle()
assert.equal(calls,0)
p.state.activeSideKey='player2'
c.observe(client);c.observe(client);await settle()
assert.equal(calls,1)
c.observe(client);create().observe(client);await settle()
assert.equal(calls,1)
for(const outcome of ['PAUSED','STEP','LIMIT','error']){
  ack=outcome
  p.state.activeSideKey='player1';p.room.stateRevision++;c.observe(client);await settle()
  const n=calls
  p.state.activeSideKey='player2';p.room.stateRevision++;c.observe(client);await settle()
  assert.equal(calls,n+1)
  c.observe(client);await settle()
  assert.equal(calls,n+1)
  c.retry();await settle()
  assert.equal(calls,n+2)
}
p.state.terminal=true
const n=calls
p.room.stateRevision++;c.observe(client);await settle()
assert.equal(calls,n)
console.log('No PvP, hidden tab, missing consent, stale view, replay block, duplicate revision or terminal move. Pause, limit, step, failed request require explicit resume.')

// Run the built public journal and the actual bundled watch in an isolated,
// offline DOM. Do not pay a provider just to force a particular attack or skill.
if(process.argv[2]&&process.argv[3]){
  const server=process.argv[2],release=process.argv[3]
  const js=readFileSync(join(server,'packages/room-runtime/in-memory-room-v1.mjs'),'utf8')
  const journal=js.indexOf('const pdJournal=(()=>')
  assert(journal>0)
  const project=new Function(js.slice(journal)+'\nreturn pdJournal')()
  const id='player2-unit-2',enemy='player1-unit-1',model=id+'-model-2'
  const action={sideKey:'player2',pieceId:id}
  const steps=[
    {...action,actionType:'move',spatialPlan:{leadingModelId:model,canonicalPath:{points:[
      {xMilliInches:1000,yMilliInches:1000},{xMilliInches:6000,yMilliInches:1000}]},
      finalModelPositions:[{modelId:model,xMilliInches:6000,yMilliInches:1000}],distanceTravelledInches:5}},
    {...action,actionType:'ranged_attack',targetId:enemy,weaponName:'Left Phase Disruptor'},
    {...action,actionType:'resolve_relocation_ability',abilityName:'Blink'},
    {...action,actionType:'hidden',abilityName:'NEVER_DISPLAY'}
  ]
  const rows=steps.map((a,i)=>({payload:{visibility:i===3?'private':'public',type:'accepted_transition',payload:{action:a,postStateRevision:i+1,events:[]}}}))
  const plays=project(rows,{stateRevision:4,entries:[{revision:2,damage:2}]},{})
  assert.equal(plays.length,3)
  const definitionId='card:tal_darim/proxy-pylon-any@1'
  const build={...action,actionType:'resolve_unit_lifecycle_ability',definitionId,
    unitLifecyclePlan:{definitionId,sourceRouteHash:'tested',canonicalParameters:{
      coordinate:{xMilliInches:9500,yMilliInches:17500},privateText:'NEVER_DISPLAY'}}}
  const skillRow={payload:{visibility:'public',type:'accepted_transition',payload:{action:build,postStateRevision:4,events:[]}}}
  const route={definitionId,abilityName:'Proxy Pylon',routeHash:'tested'}
  const ofRoute=route=>project([skillRow],{stateRevision:4,entries:[]},{officialUnitLifecycleFamilySourceBundle:{routes:[route]}})[0]
  const skill=ofRoute(route)
  assert.equal(skill.skill,'Proxy Pylon')
  assert.equal(ofRoute({...route,routeHash:'different'}).skill,null)
  assert.deepEqual(skill.to,[[9500,17500,null]])
  assert(!JSON.stringify(skill).includes('NEVER_DISPLAY'))
  const entry=JSON.parse(readFileSync(join(release,'release.json'))).entry
  const bundle=readFileSync(join(release,'served/_expo/static/js/web',entry),'utf8')
  const start=bundle.indexOf('const Watch=function()'),end=bundle.indexOf('async function y({snapshot:',start)
  assert(start>0&&end>start)
  const b=await chromium.launch({headless:true})
  try{
    const page=await b.newPage({offline:true})
    await page.setContent('<div data-testid="pd-board"><div><div data-testid="table-ready"><svg viewBox="0 0 54000 36000"></svg></div></div></div>')
    await page.addScriptTag({content:bundle.slice(start,end)+'window.qa=Watch;'})
    const result=await page.evaluate(({plays,id,enemy,model,skill})=>{
      const pieces=[{id,officialUnitRecordKey:'army_units:stalker',models:[{id:model,xInches:6,yInches:1}]},
        {id:enemy,officialUnitRecordKey:'army_units:jim_raynor',models:[{id:enemy+'-model-1',xInches:12,yInches:1}]}]
      const view={viewer:{seatKey:'player1',grantId:'test'},room:{roomId:'test',stateRevision:3},state:{pieces,activeSideKey:'player1'}}
      qa.read(view,plays)
      const el=document.querySelector('#pd-watch')
      const output=()=>[el.innerText,document.querySelectorAll('svg .pd-mapmark circle').length,document.querySelectorAll('svg .pd-mapmark polyline').length]
      const current=output()
      el.querySelectorAll('.pd-steps button')[1].click()
      const attack=output()
      el.querySelectorAll('.pd-steps button')[0].click()
      const movement=output()
      view.room.stateRevision=4
      qa.read(view,[...plays,skill])
      return [current,attack,movement,output()]
    },{plays,id,enemy,model,skill})
    assert(!JSON.stringify(result).includes('NEVER_DISPLAY'))
    assert.match(result[0][0],/追猎者 2.*发动 闪现/)
    assert.match(result[1][0],/追猎者 2.*射击.*左侧相位干扰炮.*→ 吉姆·雷诺 1/)
    assert.match(result[1][0],/伤害 2/)
    assert(result[1][1]>=2&&result[1][2]===1)
    assert.match(result[2][0],/领队 #2.*移动/)
    assert(result[2][1]>=2&&result[2][2]===1)
    assert.match(result[3][0],/发动 前置水晶塔/)
    assert.equal(result[3][1],1)
    console.log('Compiled timeline: leader, path, weapon, target, damage, skill, step selection, private event exclusion OK')
  }finally{await b.close()}
}
