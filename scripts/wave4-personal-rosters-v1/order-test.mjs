import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'

// Only the provider's choice is simulated. Use an isolated, freshly-created
// standard room, the real web adapter, hosted bot supervisor, and persisted log.
export async function verifyOrders({load,native,identity,roomId,legal,read,timed=false}){
 const {createStarcraftTmgLevel3HttpAdapter}=await load('packages/http-adapter/handler-v1')
 const {createStarcraftTmgHostedBotSeatRuntimeV1}=await load('packages/online-agent-session/hosted-bot-seat-runtime-v1')
 const {publicView,choices}=await load('scripts/support/pd-opponent')
 const http=createStarcraftTmgLevel3HttpAdapter({roomRuntime:native.room})
 async function post(path,body,seat='player1'){
   const reply=await http.handle({method:'POST',pathname:'/starcraft-tmg-level3/api/v1/rooms/'+roomId+'/'+path,
     headers:{authorization:'Bearer '+identity[seat].seatToken,'idempotency-key':body.idempotencyKey},body})
   const result=reply.response.result
   if(!result.ok)console.log('refusal',path,result.reason)
   return {...result,firstLease:reply.response.firstLease,headers:reply.headers}
 }
 let lease
 for(const kind of ['resolve_mission_start_of_round','choose_first_actor']){
   const m=await legal(),before=await read()
   const key=m.finiteActions.find(r=>r.action.actionType===kind&&(kind!=='choose_first_actor'||r.action.sourceAction.chosenFirstActorSideKey==='player2')).actionKey
   const proposal={kind:'finite',actionKey:key}
   const dry={checkOnly:true,proposal,expectedStateRevision:m.stateRevision,expectedStateHash:m.stateHash,
     expectedMatchBindingHash:m.matchBindingHash,expectedLegalSpaceHash:m.legalSpaceHash}
   const checked=await post('preview',dry)
   assert(checked.checkedOnly&&!checked.preview)
   assert(!(await post('preview',{...dry,expectedStateRevision:1234})).ok)
   assert(!(await post('preview',{...dry,proposal:{...proposal,actionKey:'invalid'}})).ok)
   assert(!(await post('preview',dry,'player2')).ok)
   const still=await read()
   for(const k of ['stateRevision','roomRevision','privateJournalSequence','previews','leases'])assert.deepEqual(still[k],before[k])
   const send={expectedStateRevision:m.stateRevision,idempotencyKey:randomUUID()}
   if(!lease){
     const sealed=await post('preview',{proposal})
     assert(sealed.reused&&sealed.preview)
     const {previewId,previewToken,previewSeal}=sealed.preview
     const result=await post('commit',{...send,firstSession:'local-order',previewId,previewToken,previewContentHash:previewSeal.contentHash})
     assert(result.ok&&result.firstLease)
     lease=result.firstLease
   }else{
     const result=await post('commit',{...send,leaseId:lease.leaseId,leaseFence:lease.leaseFence,
       listed:{kind:'finite',actionType:kind,key,stateHash:m.stateHash,legalSpaceHash:m.legalSpaceHash,matchBindingHash:m.matchBindingHash,intent:'execute-listed-v1'}})
     assert(result.ok&&result.headers['x-pd-reused']==='1')
   }
   assert.equal((await read()).stateRevision,m.stateRevision+1)
   assert(!(await post('preview',dry)).ok)
   console.log('warm submit',kind)
 }
 for(const kind of timed?['deploy','resolve_unit_lifecycle_ability','finish_activation']:['deploy']){
 const initial=await native.store.loadOwnedRoom(roomId)
 const scope={gameId:'starcraft-tmg',roomId,seatKey:'player2',matchBindingHash:initial.envelope.matchBindingHash}
 const times={},count={}
 const port=Object.create(native.room,{replayRoom:{configurable:true,value:input=>native.room.verifyBotReplay(input)}})
 if(timed&&kind==='resolve_unit_lifecycle_ability'&&process.argv.includes('--profile')){
   const {profile}=await import('./rules-profile.mjs')
   for(const name of ['previewAction','replayRoom']){
     const original=port[name]
     const measure=async input=>profile(name,()=>original(input))
     Object.defineProperty(port,name,{value:measure})
   }
 }
 const bot=createStarcraftTmgHostedBotSeatRuntimeV1({roomPort:port,matchMode:'user_vs_agent',
   projectDecisionRoom:roomProjection=>({state:publicView({roomProjection},[])}),
   observeStage:({operation,elapsedMs})=>{times[operation]=(times[operation]||0)+elapsedMs;count[operation]=(count[operation]||0)+1},
   decisionPort:{async decide(request){
     const t=performance.now()
     const {menu,proposals}=choices(request,initial.envelope.state,native.flameQuery)
     times.options=Math.round(performance.now()-t)
     const picked=menu.find(r=>(r.action?.actionType??r.actionType)===kind&&(!timed||kind!=='deploy'||r.action?.pieceId==='player2-unit-2'))
     assert(picked)
     console.log('AI legal candidates',menu.length,'ms',times.options)
     const p=proposals.get(picked.id)
     const proposal=p.kind==='finite'||p.parameters?p:{...p,parameters:{}}
     return {ok:true,proposal,actionType:kind,
       selectedReason:'本机回归',scoreOrPositionValue:'本席可见局面',risk:'以裁判预览为准',
       providerTrace:{agentVersion:'offline-fixture',providerCalls:0,paidProviderUsed:false}}
   }}})
 const attached=await bot.attach({scope,seatToken:identity.player2.seatToken,autoDrive:false,
   automationConsent:{approved:true,approvedBy:'human',scope:'current_match_bot_seat',approvedAt:new Date().toISOString()}})
 assert(attached.ok,attached.reason)
 const result=await bot.drive({scope})
 console.log('AI offline',result.ok,result.reason,result.projection?.driveStatus,times,count)
 assert(result.ok)
 assert.equal(count.preview_action,1)
 assert.equal(count.apply_action,1)
 assert.equal(count.replay_room,1)
 assert.equal((await read()).stateRevision,initial.stateRevision+1)
 if(timed){
   const v=await native.room.readRoom({roomId,seatToken:identity.player1.seatToken,includeCombatTimeline:true})
   const step=v.extensions.tablePlays.at(-1)
   assert.equal(step.kind,kind)
   if(kind==='resolve_unit_lifecycle_ability')assert.equal(step.skill,'Proxy Pylon')
   console.log('BENCH',JSON.stringify({kind,actor:step.actor,skill:step.skill,to:step.to,events:step.cards,times}))
 }
 }
}
