import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import onlyReactionPass from './reaction-pass.cjs'
export async function check({roomId,identity,native,prior,load,witness,raw}){
 const seat=side=>({roomId,seatToken:identity[side].seatToken})
 const read=async()=>(await native.store.loadOwnedRoom(roomId)).envelope.state
 const legal=async side=>(await native.room.legalSpace(seat(side))).legalSpace
 const act=(side,select,parameters=()=>({}))=>native.commit({roomId,credential:identity[side],
   operationKey:randomUUID(),kind:'parameterized',select,parameters})
 const deploy=async(side,id)=>{
   const state=await read()
   await act(side,d=>d.actionType==='deploy'&&d.pieceId===side+'-unit-'+id,
     d=>witness(d,(_,p)=>prior.runtime.instantiate(state,d,p)).parameters)
 }
 const a='player1',b='player2'
 await deploy(a,1)
 const {projectStarcraftTmgBattleWorkbenchV1:workbench}=await load('packages/client-domain/battle-workbench-v1')
 const visible=await native.room.readRoom({...seat(b),includeCombatTimeline:true})
 const z=workbench({roomProjection:visible.projection}).units.find(u=>u.id==='player1-unit-1')
 console.log('Zeratul inspected by P2',z.statuses)
 const hidden=z.statuses.includes('hidden')&&z.statuses.includes('Shielded')
 if(!hidden)console.log('Visible markers',visible.projection.state.board.effectMarkers?.map(m=>[m.targetPieceId,m.label]))
 await act(a,d=>d.actionType==='finish_activation')
 await deploy(b,9)
 const state=await read(),p=state.pieces.find(p=>p.id==='player2-unit-9')
 const cast=d=>d.actionType==='request_ancestral_wisdom_payment'&&raw(d).abilityName==='Deploy Auto-Turret'
 const menu=await legal(b)
 console.log('Raven menu',menu.parameterDomains.map(d=>[d.actionType,raw(d).abilityName,raw(d).parameterSchema?.required]))
 const intent=menu.parameterDomains.find(cast)
 assert(intent)
 const errors=new Set()
 let params
 outer:for(const dx of [5,-5,0,4,-4])for(const dy of [0,4,-4,5,-5]){
   const coordinate={xMilliInches:Math.round((p.xInches+dx)*1000),yMilliInches:Math.round((p.yInches+dy)*1000)}
   const sample={activeUnitId:p.id,paymentCardInstanceIds:[],coordinate}
   try{prior.runtime.instantiate(state,intent,sample);params=sample;break outer}catch(e){errors.add(e.message.split(':')[0])}
 }
 assert(params,JSON.stringify([...errors]))
 await act(b,cast,()=>params)
 for(const side of [b,a]){
   const m=await legal(side)
   const skip=onlyReactionPass(m,roomId,m.stateRevision,side)
   console.log('Reaction',side,m.stateRevision,m.finiteActions.length,m.parameterDomains.map(d=>[d.actionType,d.sideKey,d.constraints?.voluntaryPass,d.parameterSchema?.required,!!d.windowHash]),'auto',!!skip)
   const pass=m.parameterDomains.find(d=>d.actionType==='pass_reaction_family_window')
   assert(pass)
   if(side===a)assert.equal(skip,pass.domainId)
   if(m.parameterDomains.length>1)assert(!skip)
   await act(side,d=>d.domainId===pass.domainId)
 }
 const next=await legal(b)
 assert(!onlyReactionPass(next,roomId,next.stateRevision,b))
 assert(next.parameterDomains.some(d=>d.actionType==='finish_activation'))
 const replay=await native.room.replayRoom(seat(b))
 assert(replay.ok&&replay.matchesCurrent)
 assert(hidden)
 console.log('P2 recovered, replay verified',replay.receiptCount)
}
