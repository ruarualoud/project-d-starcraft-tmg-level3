import React,{useRef,useState} from 'react'
import {Text,View} from 'react-native'
import {useLevel3ClientDomain} from '@/lib/level3/client-domain-provider'
import {Button,ui} from './controls'

export function MatchReview({zh}:{zh:boolean}){
  const {view,connection,dispatch}=useLevel3ClientDomain()
  const [busy,setBusy]=useState(false),[error,setError]=useState(false)
  const guard=useRef(false)
  const room=view.roomProjection?.room
  if(!room||room.roomId!==connection.roomId||!view.roomProjection?.viewer?.seatKey)return null
  const checked=!view.integrity?.replayBlocked&&view.replay?.matchesCurrent===true&&view.replay.stateRevision===room.stateRevision
  const ready=view.phase==='ready'&&connection.online&&connection.visible
  if(!ready&&!checked&&!busy&&!error)return null
  const tx=(a:string,b:string)=>zh?a:b
  async function verify(){
    if(guard.current||!ready)return
    guard.current=true;setBusy(true);setError(false)
    try{setError(!(await dispatch({type:'read_replay'})).ok)}
    catch{setError(true)}finally{guard.current=false;setBusy(false)}
  }
  return <View style={ui.block}>
    <Text style={ui.label}>{tx('本局复盘','Match review')}</Text>
    {checked&&<Text style={ui.text}>{tx('已与当前局面核对 · 签收记录 ','Verified receipts · ')}{view.replay?.receiptCount}</Text>}
    {(error||view.integrity?.replayBlocked)&&<Text style={ui.warning}>{tx('回放核验未通过，请刷新房间后重试。','Refresh this room and verify again.')}</Text>}
    {ready&&<Button label={busy?tx('正在核验…','Verifying…'):tx('核验本局回放','Verify this match')} disabled={busy} click={()=>void verify()}/>}
  </View>
}
