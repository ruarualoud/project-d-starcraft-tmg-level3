import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {openVault} from './server/vault.mjs'
import {createPreparation} from './server/preparation.mjs'
import {assertPlan} from './server/generator.mjs'

const army={name:'Test',id:'abc',faction:'Terran',gasLimit:50,mineralsLimit:500,officialDatasetHash:'A',
  factionCardId:'army',tacticalCardIds:['card'],roster:[{unitId:'one',size:'small',activeUpgrades:[],availableUpgrades:[]}]}
test('claim once, separate accounts, cross-device edit, import, share, conflict, rotation',()=>{
  let clock=0
  const vault=openVault(':memory:',()=>clock)
  const claim=(username,ticket)=>vault.execute('claim',{username},'',ticket)
  const a=claim('玩家一','invitation1'),b=claim('玩家二','invitation2')
  assert.equal(claim('玩家三','invitation1').status,409)
  assert.equal(claim('玩家二','invitation3').status,409)
  const login=()=>vault.execute('login',{username:'玩家一',identityKey:a.body.identityKey})
  function client(r){
    const h=r.headers['set-cookie'].split(';')[0]
    const owner=vault.readSession(h).uid
    return (op,x={})=>vault.execute(op,{owner,id:army.id,nonce:randomUUID(),...x},h)
  }
  const one=client(a),two=client(b),mobile=client(login())
  const nonce=randomUUID()
  assert.equal(one('save',{army,revision:0,nonce}).body.rev,1)
  assert.equal(one('save',{army,revision:0,nonce}).body.rev,1)
  assert.equal(two('list').body.armies.length,0)
  assert.equal(two('share').status,404)
  assert.equal(two('delete',{revision:1}).status,409)
  assert.equal(two('list',{owner:one('session').body.user.id}).status,401)
  assert.equal(mobile('list').body.armies[0].name,'Test')
  assert.equal(one('import',{army}).body.duplicate,true)
  assert.equal(one('default',{revision:1}).status,200)
  assert.equal(mobile('list').body.defaults.length,1)
  const link=one('share',{revision:1}).body
  assert.equal(mobile('save',{army:{...army,name:'Edited'},revision:1}).body.rev,2)
  assert.equal(one('save',{army,revision:1}).status,409)
  assert.equal(two('shared',link).body.army.name,'Test')
  assert.equal(one('history').body.history.length,2)
  assert.equal(one('revoke').status,200)
  assert.equal(two('shared',link).status,404)
  const link2=one('share',{revision:2}).body;clock=8*86400000
  assert.equal(two('shared',link2).status,404)
  assert.equal(one('rotate',{identityKey:a.body.identityKey}).status,200)
  assert.equal(login().status,401)
  assert.equal(mobile('list').status,401)
  vault.close()
})

const s={id:'setup',sourceHash:'r1',seedId:'M',minerals:500,scale:'Skirmish',officialDatasetHash:'A',
  mapBinding:{missionRecordKey:'mission:1',deploymentRecordKey:'deployment:1'}}
const cat={cards:[{id:'army',isFactionCard:true,faction:'Terran',name:'test'},{id:'card'}],
  units:[{id:'one',name:'test',smallProfile:{models:2,cost:500},upgrades:[]}],
  eligibleUnitIdsByFactionCard:{army:['one']},eligibleTacticalCardIdsByFactionCard:{army:['card']}}
const request=()=>({id:randomUUID(),setupId:'setup',sourceHash:'r1',mode:'specified',army,opponentArmy:army,apiKey:'fictional-test-credential',ceiling:200000,consent:true})
const plan={objective:'hold',deployment:'screen',priorities:['score'],adaptation:'pivot',roles:[{id:'p2',task:'screen'}]}
function service(failure=false,setup=s,makeArmy,preflight,grant){
  const prompts=[]
  const prep=createPreparation({grant,preflight,file:':memory:',setupFor:()=>setup,catalogueFor:()=>cat,
    compileArmy:(_,side,a)=>{
      if(!a.army?.roster?.length)throw Error('ARMY_INVALID')
      return {race:'Terran',recipe:{factionRecordKey:'tactical_cards:army',units:[{unitInstanceId:side==='player1'?'p1':'p2',unit:a.army.roster[0].unitId}]}}
    },
    starter:()=>army,newRoomId:()=>randomUUID(),launch:async({job})=>({roomId:job.room}),
    send:async(key,r,bill)=>bill(async()=>{
      prompts.push(r.promptNodes)
      if(failure)throw Error('unknown')
      return {usageReceipt:{requestId:r.requestId,status:200,physicalAttempts:1,automaticRetries:0,
        usage:{inputUnits:40,outputUnits:20,totalUnits:60}},
        output:{channels:r.responseContract.allowedChannels[0]==='plan'?{plan}:{army:makeArmy?.(prompts.length)??{units:[{unitId:'one',size:'small',upgrades:[]}],tactics:['card']}}}}
    })})
  return {...prep,prompts,call:(op,b)=>prep.command(op,b,'account-00000000001')}
}
test('AI sees only the player faction, Plan is bound and duplicate calls cannot rebill',async()=>{
  const {call,ledger,command,prompts}=service()
  for(const id of ['private-alpha','private-beta']){
    const b=request()
    b.army={...army,roster:[{unitId:id}]}
    const {job:j}=await call('start',b);assert.equal(j.state,'plan')
    await assert.rejects(command('status',b,'account-00000000002'),/JOB_NOT_FOUND/)
    const next={...b,version:0}
    const {job:k}=await call('next',next)
    assert.equal(k.state,'ready')
    assert.equal(k.usage.total,60)
    assert.ok(!JSON.stringify(k).includes('hold'))
    await assert.rejects(call('next',next),/JOB_CHANGED/)
    const p=ledger.read(b.id,'account-00000000001').payload
    assert.ok(!JSON.stringify(p).includes(b.apiKey))
    const record={recipes:{player1:p.own,player2:p.recipe}}
    assert.equal(assertPlan(p.plan,s,record).body.objective,'hold')
    assert.throws(()=>assertPlan(p.plan,s,{...record,aiSeed:'other'}),/BINDING/)
    const {match}=await call('launch',{...b,version:k.version})
    assert.equal((await call('usage',{roomId:match.roomId})).usage.total,60)
  }
  assert.deepEqual(prompts[0],prompts[1])
  assert.ok(!JSON.stringify(prompts).includes('private-'))
  ledger.close()
})
test('agent builds then plans, personal preview never creates a room',async()=>{
  const {call,ledger,prompts}=service()
  for(const mode of ['personal','agent']){
    const b={...request(),mode,faction:'army'}
    const {job}=await call('start',b);assert.equal(job.state,'army')
    const {job:j}=await call('next',{...b,version:0})
    if(mode==='personal'){
      assert.equal(j.state,'preview');assert.equal(j.army.roster[0].unitId,'one')
      await assert.rejects(call('launch',{...b,version:j.version}),/PLAN_REQUIRED/)
    }else{
      assert.equal(j.state,'plan')
      const {job:k}=await call('next',{...b,version:j.version})
      assert.equal(k.usage.total,120)
    }
  }
  assert.equal(prompts.length,3)
  ledger.close()
})
test('ambiguous dispatch, unauthorized request and cancellation',async()=>{
  const {call,ledger,prompts}=service(true)
  const b=request()
  await assert.rejects(call('start',{...b,consent:false}),/CONSENT/)
  await call('start',b)
  const {job}=await call('next',{...b,version:0})
  assert.equal(job.state,'unknown');assert.equal(job.usage.pending,1)
  await assert.rejects(call('retry',{...b,version:job.version}),/CONFIRM/)
  assert.equal((await call('cancel',{...b,version:job.version})).job.state,'cancelled')
  assert.equal(prompts.length,1)
  ledger.close()
})
test('complementary Standard pair, explicit save and atomic rollback',async()=>{
  const {call,ledger,prompts}=service(false,{...s,scale:'Standard',minerals:2000},n=>({
    units:[{unitId:'one',size:'small',upgrades:[]}],tactics:n<3?['card']:[]}))
  const b={...request(),mode:'personal',dual:true,faction:'army',base:{...army,revision:7}}
  let {job}=await call('start',b)
  for(let i=0;i<3;i++){
    job=(await call('next',{...b,version:job.version})).job
    assert.equal(job.state,i<2?'army':'preview')
    if(i===1)assert.equal(job.problem,'PAIR_INVALID')
  }
  assert.equal(prompts[1][0].content.complement.units[0].unitId,'one')
  assert.equal(job.baseRevision,7);assert.equal(job.baseId,'abc')
  assert.equal(job.usage.total,180)
  const vault=openVault(':memory:')
  const claim=vault.execute('claim',{username:'pair-player'},'','test')
  const header=claim.headers['set-cookie'].split(';')[0]
  const owner=vault.readSession(header).uid
  const list=()=>vault.execute('list',{owner},header).body.armies
  assert.equal(list().length,0)
  const pair={nonce:randomUUID(),owner,armies:[job.first,{...job.army,id:'invalid/'}]}
  assert.equal(vault.execute('pair',pair,header).status,422)
  assert.equal(list().length,0)
  pair.armies[1]=job.army
  assert.equal(vault.execute('pair',pair,header).status,200)
  assert.equal(vault.execute('pair',pair,header).status,200)
  assert.equal(list().length,2)
  vault.close();ledger.close()
})
test('budget checked before sending, request can never become a second owner’s job',async()=>{
  const {call,ledger,prompts,command}=service()
  const b={...request(),ceiling:8192}
  await call('start',b)
  const {job}=await call('next',{...b,version:0})
  assert.equal(job.problem,'TOKEN_LIMIT')
  assert.equal(job.usage.total,0)
  assert.equal(prompts.length,0)
  await assert.rejects(command('start',b,'account-00000000002'),/JOB_NOT_FOUND/)
  ledger.close()
})
test('provider stays locked through continuation, launch, recovery and Plan verification',async()=>{
  const {call,ledger}=service()
  const b={...request(),provider:'luna'}
  await assert.rejects(call('start',{...b,provider:'unspecified-host'}),/MODEL_LOCKED/)
  const {job}=await call('start',b)
  assert.equal(job.provider,'luna')
  assert.equal(job.usage.provider,'luna')
  await assert.rejects(call('next',{...b,version:job.version,provider:'deepseek'}),/MODEL_LOCKED/)
  const pending=ledger.read(job.id,'account-00000000001')
  assert.equal(pending.payload.context.provider,'luna')
  assert.equal((await call('status',b)).job.provider,'luna')
  assert.throws(()=>assertPlan(null,s,{aiProvider:'invalid',recipes:{player1:pending.payload.own}}),/MODEL_LOCKED/)
  const legacy=request()
  const {job:deep}=await call('start',legacy)
  assert.equal(deep.provider,'deepseek')
  const {job:ready}=await call('next',{...legacy,version:deep.version})
  await assert.rejects(call('launch',{...legacy,version:ready.version,provider:'luna'}),/MODEL_LOCKED/)
  const p=ledger.read(ready.id,'account-00000000001').payload
  assert.throws(()=>assertPlan(p.plan,s,{aiProvider:'luna',recipes:{player1:p.own,player2:p.recipe}}),/BINDING/)
  ledger.close()
})
test('strict single channel with optional outer wrapper, including original paid Plan format',async()=>{
  const {valueFor}=await import('./server/generator.mjs')
  assert.equal(valueFor({plan},'plan'),plan)
  assert.equal(valueFor({channels:{plan}},'plan'),plan)
  for(const polluted of [{plan,channels:{plan}},{plan,army:{}},{channels:{plan,action:{}}},{army:plan},null])
    assert.equal(valueFor(polluted,'plan'),null)
})
test('deployment belongs to its scale and cannot change between selection and launch',async()=>{
  const setup={...s,aiDeployments:{'deployment:2':{name:'Alt',releaseHash:'new-release'}}}
  const {call,ledger,prompts}=service(false,setup)
  for(const bad of ['unknown','__proto__',{},['deployment:2']])
    await assert.rejects(call('start',{...request(),deploymentRecordKey:bad}),/DEPLOYMENT_UNAVAILABLE/)
  const b={...request(),deploymentRecordKey:'deployment:2'}
  const {job}=await call('start',b)
  await call('next',{...b,version:job.version,deploymentRecordKey:'deployment:1'})
  const p=ledger.read(b.id,'account-00000000001').payload
  assert.equal(prompts[0][0].content.deploymentCard.name,'Alt')
  assert.equal(p.plan.context.deploymentHash,'new-release')
  const r={recipes:{player1:p.own,player2:p.recipe},aiDeployment:'deployment:2'}
  assert.equal(assertPlan(p.plan,setup,r).hash,p.plan.hash)
  assert.throws(()=>assertPlan(p.plan,setup,{...r,aiDeployment:'deployment:1'}),/PLAN_BINDING/)
  assert.throws(()=>assertPlan(p.plan,{...setup,aiDeployments:{'deployment:2':{releaseHash:'changed'}}},r),/PLAN_BINDING/)
  ledger.close()
})

test('board summary keeps the complete menu and never edits referee geometry',async()=>{
  const {visiblePosition}=await import('./server/battle-facts.mjs')
  const cell=(n,x)=>({id:'rock:profile-cell-'+n,footprint:{shape:'axis_aligned_rectangle',
    minXMilliInches:x,minYMilliInches:1234,maxXMilliInches:x+120,maxYMilliInches:3456}})
  const view={menu:[{id:'f1',action:{actionType:'pass'}}],board:{terrain:[cell(1,89),cell(2,3000),{id:'portal'}]}}
  const copy=structuredClone(view),summary=visiblePosition(view)
  assert.deepEqual(summary.board.terrain[0].approximateBoundsInches,[0.08,1.23,3.12,3.46])
  assert.equal(summary.board.terrain[1].id,'portal')
  assert.deepEqual(view,copy)
  assert.equal(summary.menu,view.menu)
})
test('low wall agreement is specific, required before billing and in the Plan hash',async()=>{
  const key=s.mapBinding.deploymentRecordKey
  const setup={...s,aiDeployments:{[key]:{name:'Power Lines',lowWalls:{M:['southern-wall']}}}}
  const {call,ledger,prompts}=service(false,setup)
  const b=request()
  await assert.rejects(call('start',b),/TERRAIN_AGREEMENT_REQUIRED/)
  assert.equal(prompts.length,0)
  const {job}=await call('start',{...b,acceptLowWalls:true})
  await call('next',{...b,version:job.version})
  const p=ledger.read(b.id,'account-00000000001').payload
  assert.deepEqual(p.plan.context.lowWalls,['southern-wall'])
  assert.throws(()=>assertPlan(p.plan,s,{recipes:{player1:p.own,player2:p.recipe}}),/PLAN_BINDING/)
  ledger.close()
})
test('a stored, paid Plan can be checked again without another dispatch',async()=>{
  const {call,ledger,prompts}=service()
  const b=request()
  const {job}=await call('start',b)
  const row=ledger.read(job.id,'account-00000000001')
  const p=row.payload
  p.phase='plan'; p.request=randomUUID(); p.problem='PLAN_INVALID'
  await ledger.meter(job.id).submit('plan',{requestId:p.request,maxOutputUnits:4096},async()=>({
    usageReceipt:{requestId:p.request,status:200,physicalAttempts:1,automaticRetries:0,usage:{inputUnits:2100,outputUnits:459,totalUnits:2559}},
    output:{plan}
  }))
  const failed=ledger.advance(row,'failed',p)
  const fixed=(await call('recover',{id:job.id,version:failed.version})).job
  assert.equal(fixed.state,'ready')
  assert.equal(fixed.usage.total,2559)
  assert.equal(fixed.usage.phases[0].calls,1)
  assert.equal(prompts.length,0)
  ledger.close()
})
test('a failed Luna handshake never creates a paid job and leaves the user free to switch',async()=>{
  let probes=0
  const {call,ledger,prompts}=service(false,s,null,async provider=>{
    assert.equal(provider,'luna')
    probes++
    throw Error('OFFLINE')
  })
  const b={...request(),provider:'luna'}
  await assert.rejects(call('start',b),/OFFLINE/)
  assert.throws(()=>ledger.read(b.id,'account-00000000001'),/JOB_NOT_FOUND/)
  assert.equal((await call('start',{...b,provider:'deepseek'})).job.state,'plan')
  assert.equal(probes,1)
  assert.equal(prompts.length,0)
  ledger.close()
})
test('select all three fields before recommending, new mission is validated and locked',async()=>{
 const {call,ledger}=service(false,{...s,aiMissions:{'mission:1':'Hold','mission:2':'Fire'}})
 const b={...request(),seedId:'M',deploymentRecordKey:'deployment:1'}
 await assert.rejects(call('recommend',b),/TABLE_REQUIRED/)
 await assert.rejects(call('start',{...b,missionRecordKey:'unauthorized'}),/MISSION_UNAVAILABLE/)
 const {job}=await call('start',{...b,missionRecordKey:'mission:2'})
 assert.equal(job.missionRecordKey,'mission:2')
 assert.equal(ledger.read(job.id,'account-00000000001').payload.context.mission,'mission:2')
 ledger.close()
})
test('account-funded DeepSeek stays scoped by UID through preparation, consent and launch',async()=>{
 const id='account-00000000001',other='account-00000000002'
 const token='mock-never-persisted'
 const {command,call,ledger,prompts}=service(false,s,null,null,{read:uid=>uid===id?token:undefined})
 const b={...request(),accountKey:true,provider:'deepseek',apiKey:undefined}
 assert.deepEqual(await command('benefits',{},other),{deepseek:false})
 assert.deepEqual(await call('benefits',{}),{deepseek:true})
 await assert.rejects(command('start',b,other),/ACCOUNT_KEY_DENIED/)
 for(const v of [{remember:true},{apiKey:token},{consent:false},{provider:'luna'}])await assert.rejects(call('start',{...b,...v}),/ACCOUNT_KEY_DENIED/)
 let {job}=await call('start',b)
 assert.equal(ledger.grantOwner(job.id),id)
 assert(!JSON.stringify([job,ledger.read(job.id,id)]).includes(token))
 await assert.rejects(call('next',{...b,version:job.version,accountKey:false,apiKey:token}),/ACCOUNT_KEY_DENIED/)
 assert.equal(prompts.length,0)
 job=(await call('next',{...b,version:job.version})).job
 assert.equal(job.state,'ready')
 assert(!JSON.stringify([prompts,job,ledger.read(job.id,id)]).includes(token))
 await assert.rejects(call('launch',{...b,version:job.version,consent:false}),/ACCOUNT_KEY_DENIED/)
 assert((await call('launch',{...b,version:job.version})).match)
 ledger.close()
})
