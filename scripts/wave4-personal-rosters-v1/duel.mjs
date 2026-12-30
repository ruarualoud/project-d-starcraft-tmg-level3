import {fork} from 'node:child_process'
import {once} from 'node:events'
import {randomBytes,randomUUID,randomInt} from 'node:crypto'
import {readFileSync,existsSync,mkdtempSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
import {temporaryVault} from './fixture.mjs'
import {createServer} from 'node:net'
import {request} from 'node:http'
const root=resolve(process.argv[2])
assert(root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-'))&&existsSync(join(root,'.personal-staging')))
const provider=process.argv[3]||'deepseek'
assert(['deepseek','luna'].includes(provider))
const replayOnly=process.argv[4]==='--replay-round'
if(replayOnly)assert(process.argv.length===6)
const paid=replayOnly||process.argv[4]==='--paid-round'
if(paid)assert([5,6].includes(process.argv.length)&&process.argv[3]===provider&&process.execArgv.length===0&&!process.env.NODE_OPTIONS)
const input=createInterface({input:process.stdin,terminal:false})[Symbol.asyncIterator]()
const line=async()=>{const row=await input.next();if(row.done)throw Error('INPUT_CLOSED');return row.value.trim()}
const listener=createServer()
listener.listen(0,'127.0.0.1');await once(listener,'listening')
const free=listener.address().port
listener.close()
const origin='http://127.0.0.1:'+free
const resume=paid&&process.argv[5]?(await import('./resume-fixture.mjs')).resumeFixture(root,process.argv[5],provider):null
const env={PATH:process.env.PATH,SC_VAULT:resume?.vault??temporaryVault(root),PD_INVITATION:randomBytes(20).toString('hex'),
  ...(paid?{SC_DIAG:'1'}:{PD_INTERACTIVE_TEST:'offline'}),SC_ORIGIN:origin}
const data=resume?.data??mkdtempSync(join(root,'build/wave4-web/duel-'))
console.log('test folder',data)
const save=(name,x)=>writeFileSync(join(data,name+'.json'),JSON.stringify(x,null,2)+'\n',{mode:0o600,flag:'wx'})
const server=fork(resume?.entry??'scripts/serve-wave4-pvp-engineering-v1.mjs',[data,'build/wave4-web/bench','--current-release-only','--ephemeral-port'],
  {cwd:root,env,execArgv:paid?[]:['--import',resolve(import.meta.dirname,'local-decision-port.mjs')]})
let edge,seat,cookie,room,iteration=0,decision=0,lease
const moves=resume?.moves??[]
const restored=resume?new Promise(ok=>server.on('message',m=>{if(m.kind==='resume')ok(m)})):null
if(!paid)server.on('message',async({kind,phase,requestId,content})=>{
  if(kind!=='decision')return
  const id='turn-'+(++decision)+'-'+phase
  save(id+'-input',content)
  if(phase==='action'){
    const {round,stage,menu}=content
    console.log(id,round,stage,menu.map(({id,action:a,actionType:t})=>[id,a?.actionType||t,a?.pieceId,a?.leader?.xMilliInches,a?.leader?.yMilliInches]).slice(0,25))
  }else console.log(id,content.context,content.ownArmy?.units.map(x=>x.unitInstanceId+' '+x.recordKey))
  for(;;){
    try{
      const raw=await line()
      const value=phase==='action'&&/^[fp]\d+$/.test(raw)?{id:raw,parameters:{},reason:'Follow the bound plan'}:JSON.parse(raw)
      if(phase==='action')assert(content.menu.some(x=>x.id===value.id))
      save(id+'-answer',value)
      server.send({requestId,channels:{[phase]:value}})
      break
    }catch(e){console.log('check response',e.code||e.name)}
  }
})
async function call(url,b){
  const headers={origin,cookie,'content-type':'application/json'}
  if(seat)headers.authorization='Bearer '+seat
  if(b?.idempotencyKey)headers['idempotency-key']=b.idempotencyKey
  // Cold table compilation can exceed the HTTP client's fixed response-header timeout.
  const r=await new Promise((ok,fail)=>{
    const req=request(origin+'/starcraft-tmg-level3/'+url,{headers,method:b?'POST':'GET'},ok)
    req.on('error',fail)
    req.end(b?JSON.stringify(b):undefined)
  })
  const chunks=[]
  for await(const part of r)chunks.push(part)
  const v=JSON.parse(Buffer.concat(chunks).toString()||'{}')
  if(r.statusCode!==200||!v.ok)throw Error([url.split('/').at(-1),r.statusCode,v.reason||v.error||v.result?.reason].join('/'))
  if(r.headers['set-cookie'])cookie=r.headers['set-cookie'][0].split(';')[0]
  return v.result??v
}
const prod=(op,b)=>call('product/v1/'+op,b)
const api=(op='',b)=>call('api/v1/rooms/'+room+op,b)
const used=async()=>resume?resume.usage():(await prod('preparation/usage',{roomId:room})).usage
const bot=b=>prod('rooms/'+room+'/opponent',b)
const auth={apiKey:'offline-test-not-a-provider-key',provider,consent:true,ceiling:1500000}
async function human(current){
  const {legalSpace}=await api('/legal-space',{})
  const finite=legalSpace.finiteActions||[],domains=legalSpace.parameterDomains||[]
  console.log('P1 available',finite.slice(0,6).map(x=>x.action.actionType),domains.slice(0,8).map(d=>d.actionType))
  const proposals=[]
  const deploy=domains.filter(d=>d.actionType==='deploy')
  if(deploy.length){
    const {wave4PvpEntryWitness}=await import(join(root,'scripts/support/wave4-pvp-scoped-table-v1.mjs'))
    for(const d of deploy){
      const picked=wave4PvpEntryWitness(d,()=>true,{xInches:27,yInches:18},{required:false})
      if(picked)proposals.push({kind:'parameterized',domainId:d.domainId,parameters:picked.parameters})
    }
  }
  for(const d of domains)if(d.actionType==='finish_activation'&&!d.parameterSchema.required.length)
    proposals.push({kind:'parameterized',domainId:d.domainId,parameters:{}})
  for(const f of finite)proposals.push({kind:'finite',actionKey:f.actionKey})
  let proof
  for(const proposal of proposals){
    try{proof=(await api('/preview',{proposal})).preview;break}
    catch(e){if(!/preview\/(409|422|400)/.test(e.message))throw e}
  }
  if(!proof){
    save('p1-menu-'+iteration,legalSpace)
    throw Error('P1_CHOICE_REQUIRED')
  }
  const {previewId,previewSeal,previewToken}=proof
  lease=(await api('/control-lease',{sessionId:randomUUID()})).controlLease
  await api('/commit',{expectedStateRevision:current.revision,previewId,previewToken,
    previewContentHash:previewSeal.contentHash,leaseId:lease.leaseId,leaseFence:lease.leaseFence,idempotencyKey:randomUUID()})
  return proof.core.action.actionType
}
async function play(){
  const cur=await bot()
  const p1=cur.acting==='player1'
  const action=p1?await human(cur):(await bot({revision:cur.revision,stateHash:cur.stateHash,consent:true})).action
  const next=await bot()
  assert.equal(next.revision,cur.revision+1)
  assert.notEqual(next.stateHash,cur.stateHash)
  const row={actor:cur.acting,action,round:next.round,stage:next.stage,phase:next.phase,revision:next.revision,stateHash:next.stateHash,next:next.acting}
  save('move-'+row.revision,row);moves.push(row);console.log('accepted',row)
}
try{
  const [{port}]=await Promise.race([once(server,'message'),once(server,'exit').then(()=>{throw Error('ENGINE_STOPPED')})])
  edge=fork('edgeFinal17.mjs',[],{cwd:root,env:{...env,SC_EDGE:String(free),SC_PORT:String(port)},execArgv:[]})
  let gate
  for(let n=0;n<200&&!gate;n++){
    await new Promise(y=>setTimeout(y,100))
    gate=await fetch(origin+'/_join',{method:'POST',headers:{origin},body:env.PD_INVITATION}).catch(()=>null)
  }
  assert.equal(gate.status,204)
  cookie=gate.headers.get('set-cookie').split(';')[0]
  const {setups}=await prod('catalogue')
  const s=setups.find(v=>v.minerals===2000)
  const pool=JSON.parse(readFileSync(join(root,'scripts/personal/presets.json'))).filter(x=>x.setupId===s.id&&x.army.faction==='Protoss'&&x.seedId==='*')
  const fixture=paid?await import('./round-fixture.mjs'):null
  const selected=paid?fixture.roundFixture(root,s,provider):{army:pool[randomInt(pool.length)].army,mode:'agent',faction:'terran_armed_forces'}
  const {army,deploymentRecordKey=s.deploymentRecordKey}=selected
  const seedId='standard-d6-2'
  const base={missionRecordKey:s.missionRecordKey,setupId:s.id,sourceHash:s.sourceHash,seedId,army,deploymentRecordKey}
  const picks=await prod('preparation/recommend',base)
  assert(picks.presets.length)
  if(paid){
    if(selected.preset)assert(picks.presets.some(x=>x.id===selected.preset))
    assert(['specified','preset'].includes(selected.mode))
    if(!replayOnly){
      const bytes=await fixture.readForRound(provider)
      try{auth.apiKey=bytes.toString('utf8')}finally{bytes.fill(0)}
    }
    auth.remember=false
  }
  const deployment=s.aiDeployments?.[deploymentRecordKey]?.name??s.deployment
  let record,job,checkedReplay
  if(resume){
    room=resume.room;record=resume.record;job=resume.job
    const issued=await Promise.race([restored,once(server,'exit').then(()=>{throw Error('RESTORE_STOPPED')})])
    const recovery=await api('/recovery-exchange',{recoveryToken:issued.recovery})
    seat=recovery.credential.seatToken
    const cur=await bot(),prior=moves.at(-1)
    if(cur.revision===prior.revision+1&&issued.last){
      const row={actor:prior.next,action:issued.last,round:cur.round,stage:cur.stage,phase:cur.phase,
        revision:cur.revision,stateHash:cur.stateHash,next:cur.acting}
      save('move-'+cur.revision,row);moves.push(row)
    }
    assert.equal(cur.revision,moves.at(-1).revision)
    assert.equal(cur.stateHash,moves.at(-1).stateHash)
    const replay=await api('/replay')
    assert(replay.matchesCurrent&&replay.receiptCount===cur.revision)
    console.log('Resumed replay',cur.revision,cur.round,cur.stage,await used())
    if(replayOnly){
      assert.equal(cur.round,2)
      checkedReplay=replay
    }else await prod('rooms/'+room+'/provider-key',{providerType:provider,apiKey:auth.apiKey,remember:false})
    auth.apiKey=''
  }else{
  const id=randomUUID()
  save('start',{id,provider,seedId,deploymentRecordKey,mode:selected.mode,paid})
  job=(await prod('preparation/start',{...auth,...base,...selected,id})).job
  if(paid)assert.equal(job.state,'plan')
  console.log('2000',seedId,deployment,provider,selected.mode,job.state)
  while(['army','plan'].includes(job.state)){
    job=(await prod('preparation/next',{...auth,id:job.id,version:job.version})).job
    console.log('progress',job.state,job.problem,job.usage)
    if(paid)save('plan-attempt-'+job.version,{state:job.state,problem:job.problem,usage:job.usage})
  }
  assert.equal(job.state,'ready',job.problem)
  const {match}=await prod('preparation/launch',{...auth,id:job.id,version:job.version})
  auth.apiKey=''
  room=match.roomId
  const url=new URL(match.joinUrl);assert.equal(url.origin,origin)
  const recovery=await api('/recovery-exchange',{recoveryToken:new URLSearchParams(url.hash.slice(1)).get('recovery')})
  seat=recovery.credential.seatToken
  assert(seat)
  record=JSON.parse(readFileSync(join(data,'rooms',room,'lineup-source.json')))
  }
  assert.equal(record.aiSeed,seedId)
  assert.equal(record.aiJob,job.id)
  if(paid)assert.equal(record.aiDeployment,deploymentRecordKey)
  assert.equal(record.aiPlan.body.roles.length,record.recipes.player2.units.length)
  console.log('Bound',record.aiPlan.hash,'P1',army.factionCardId,'P2',record.recipes.player2.factionRecordKey)
  const status=await prod('rooms/'+room+'/provider-key')
  console.log('Room provider',status.provider.providerType,status.provider.model)
  assert.equal(status.provider.providerType,provider)
  if(replayOnly){
    assert(checkedReplay?.matchesCurrent)
  }else if(paid){
    const current=await bot()
    assert.equal(current.round,1)
    console.log('Initial',current.round,current.stage,current.phase)
    let paused=false
    const usage=async()=>console.log('ledger',await used())
    while(++iteration<=100){
      try{
        if(paused){
          await usage()
          console.log('paused at verified head. next / inspect / finish')
          const command=await line()
          if(command==='inspect'){
            const state=await bot()
            console.log(state.round,state.stage,state.phase,state.acting,state.revision)
            if(state.acting==='player1')save('inspect-'+iteration,(await api('/legal-space',{})).legalSpace)
            continue
          }
          if(command==='finish')break
          if(command!=='next')continue
          paused=false
        }
        await play()
        if(moves.at(-1).actor==='player2')await usage()
        if(moves.at(-1).round===2)break
      }catch(e){
        if(e.message==='INPUT_CLOSED')throw e
        console.log('move stopped',e.message.slice(0,120))
        paused=true
      }
    }
  }else while(++iteration<=18){
    let cmd='next'
    try{
      await play()
      if(moves.length<4||new Set(moves.map(m=>m.actor)).size<2)continue
    }catch(e){console.log('paused',e.message.slice(0,150))}
    console.log('enter next / finish / repair')
    cmd=await line()
    if(cmd==='finish')break
    if(cmd==='repair'){
      const {repair}=await import('./duel-repair.mjs?i='+iteration)
      await repair({api,bot,prod,room,root,moves,save})
    }
  }
  const replay=checkedReplay??await api('/replay')
  const head=await bot()
  assert(replay.matchesCurrent)
  assert.equal(replay.receiptCount,head.revision)
  const usage=await used()
  const report={mode:paid?'paid local round':'local interactive decisions, no paid model',provider,model:status.provider.model,seedId,deployment,round:head.round,planHash:record.aiPlan.hash,
    p1:army.factionCardId,p2:record.recipes.player2.factionRecordKey,moves,usage,receiptCount:replay.receiptCount,matchesCurrent:replay.matchesCurrent}
  save('verification',report)
  console.log('Replay verified',replay.receiptCount,usage.phases)
  assert(new Set(moves.map(x=>x.actor)).size===2)
  if(paid){assert.equal(head.round,2);if(usage.pending)console.log('Unconfirmed calls',usage.pending)}
}finally{
  edge?.kill('SIGTERM')
  if(server.connected)server.disconnect()
  server.kill('SIGTERM')
  process.stdin.pause()
}
