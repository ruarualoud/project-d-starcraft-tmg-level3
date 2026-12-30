import {useState,useCallback,useEffect} from 'react'
import type {ArmyList} from '@/lib/types'
import * as local from '@/lib/storage'

export type Army = ArmyList & {revision?:number}
type User={id:string;name:string}
type Snapshot={armies:Army[];defaults:{config:string;id:string}[]}
export const api='/starcraft-tmg-level3/product/v1/'
export const messages:Record<string,string>={
  TABLE_REQUIRED:'请先选择地图、任务和部署。',MISSION_UNAVAILABLE:'该任务不可用，请重新选择。',
  ACCOUNT_KEY_DENIED:'无法使用该账号的模型授权，请核对登录账号和本次计费确认。',
  TERRAIN_AGREEMENT_REQUIRED:'请确认本场地形约定或更换地图、部署。',
  DEPLOYMENT_UNAVAILABLE:'本场不支持该部署，请重新选择。',MAP_UNAVAILABLE:'本场不支持该地图，请重新选择。',PRESET_UNAVAILABLE:'请重新选择军表。',
  MODEL_LOCKED:'本次任务已锁定模型，请使用对应的 API Key。',MODEL_UNAVAILABLE:'模型暂不可用，请核对所选模型和密钥权限。',
  PAIR_INVALID:'两份军表需要同族且编制不同。',
  NAME_TAKEN:'用户名已使用，请换一个。',INVALID_USERNAME:'用户名须为 2–32 个中文、字母、数字、下划线或短横线。',
  LOGIN_FAILED:'请核对用户名及身份 Key。',SESSION_CHANGED:'当前账号已改变，请重新打开军表库。',
  INVITE_CLAIMED:'此邀请资格已经领取过身份 Key，请直接登录。',INVITATION_REQUIRED:'请先用邀请码进入。',
  SHARE_MISSING:'分享已过期或已撤销。',REVISION_CONFLICT:'另一台设备更新了这份军表，原稿尚未覆盖。',
  TOKEN_LIMIT:'本次请求可能超出已授权额度，未发出模型请求。',USAGE_UNCONFIRMED:'上次调用费用待确认，不会自动重复发送。',
  RELEASE_CHANGED:'对战版本有变化，请重新选择。',ARMY_INVALID:'军表未通过本场校验，请检查编队和卡牌。',
  JOB_CHANGED:'任务状态已变，请读取最新进度。',MODEL_CONSENT_REQUIRED:'请填写模型 API Key 并确认计费。',
  JOB_NOT_FOUND:'当前账号没有这项任务。',CONSTRAINTS_UNMET:'候选未满足全部指定条件。',PLAN_INVALID:'计划内容不完整，已保留军表。'
}
export async function post(route:string,body:object={}) {
  const res=await fetch(api+route,{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',
    cache:'no-store',body:JSON.stringify(body)})
  const result=await res.json().catch(()=>null)
  if(!res.ok||!result?.ok)throw Error(result?.reason||(res.status===429?'操作过于频繁，请稍后重试。':'尚未收到确认，请刷新核对。'))
  return result
}
export function explain(err:unknown){const s=err instanceof Error?err.message:String(err);return messages[s]||s}
export function useLibrary(){
  const [user,setUser]=useState<User|null>(null)
  const [ready,setReady]=useState(false)
  const [data,setData]=useState<Snapshot>({armies:[],defaults:[]})
  const [notice,setNotice]=useState('')
  const read=useCallback(async()=>{
    if(typeof document==='undefined'){setReady(true);return}
    try{
      const session=await post('vault/session')
      const u:User|null=session.user
      if(u)setData(await post('vault/list',{owner:u.id}))
      else setData({armies:[],defaults:[]})
      setUser(u);setReady(true)
    }catch(e){setNotice(explain(e))}
  },[])
  useEffect(()=>{void read()},[read])
  const action=useCallback(async(route:string,body:object={})=>{
    if(!user)throw Error('SESSION_CHANGED')
    return post('vault/'+route,{...body,owner:user.id,nonce:crypto.randomUUID()})
  },[user])
  const write=useCallback(async(route:string,army:Army)=>{
    if(!ready)throw Error('请等候账号载入。')
    const payload={id:army.id,revision:army.revision??0,army}
    try{await action(route,payload)}
    catch(e){
      if(!(e instanceof Error && e.message==='REVISION_CONFLICT' && route==='save'))throw e
      const latest:Snapshot=await action('list')
      const other=latest.armies.find(a=>a.id===army.id)
      const lines=(a:Army)=>[a.name,a.factionCardId,a.tacticalCardIds.join(', '),
        ...a.roster.map(u=>u.unitId+' '+u.size+' '+u.activeUpgrades.map(i=>u.availableUpgrades[i]?.name).join(', '))].join('\n')
      if(window.confirm('其他设备已更新。是否将当前修改另存一份？\n\n当前\n'+lines(army)+'\n\n云端\n'+(other?lines(other):'已删除'))){
        await action('save',{...payload,id:crypto.randomUUID(),revision:0,army:{...army,name:army.name+' · 副本'}})
      }else if(other&&window.confirm('确定覆盖刚才显示的云端版本？原版可在历史中恢复。')){
        await action('save',{...payload,revision:other.revision})
      }else throw e
    }
    await read()
  },[action,read,ready])
  async function migrate(selected:Army[]){
    let saved=0,duplicates=0
    for(const army of selected){
      const r=await action('import',{army,id:crypto.randomUUID()})
      if(r.duplicate)duplicates++;else saved++
    }
    await read()
    return '已导入 '+saved+' 份，跳过重复 '+duplicates+' 份，本机原件已保留。'
  }
  return {user,ready,data,notice,setNotice,read,action,write,migrate,readLocal:local.getArmyLists}
}
export type Library=ReturnType<typeof useLibrary>
