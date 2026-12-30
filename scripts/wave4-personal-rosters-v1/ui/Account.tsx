import React,{useState} from 'react'
import {Text,View} from 'react-native'
import {useData} from '@/lib/data-context'
import {Button,Field,ui} from './controls'
import {post,explain,type Army} from './library'

export function Account({armies=[],setupId}:{armies?:Army[];setupId?:string}){
  const {library}=useData()
  const {user,action,notice,setNotice}=library
  const [open,toggle]=useState(false),[name,setName]=useState(''),[key,setKey]=useState('')
  const [issued,issue]=useState(''),[busy,setBusy]=useState(false)
  const [local,setLocal]=useState<Army[]>([]),[history,setHistory]=useState<Army[]>([])
  const [share,setShare]=useState(''),[shared,setShared]=useState<Army>()
  const [selected,setSelected]=useState('')
  const army=armies.find(a=>a.id===selected)
  async function run(f:()=>Promise<void>){
    if(busy)return
    setNotice('');setBusy(true)
    try{await f()}catch(e){setNotice(explain(e))}finally{setBusy(false)}
  }
  function reload(){window.location.reload()}
  function auth(mode:string){
    void run(async()=>{
      const r=await post('vault/'+mode,{owner:user?.id,username:name,identityKey:key.trim()})
      setKey('')
      if(r.identityKey)issue(r.identityKey)
      else reload()
    })
  }
  const btn=(label:string,click:()=>void,selected=false)=><Button label={label} click={click} selected={selected} disabled={busy}/>
  if(issued)return <View style={ui.block}>
    <Text style={ui.label}>请先备份身份 Key</Text>
    <Text style={ui.text}>用户名　{user?.name??name}</Text>
    <Text selectable style={ui.warning}>{issued}</Text>
    <Text style={ui.hint}>仅展示一次。换设备时凭用户名和身份 Key 登录。丢失后无法自行找回。</Text>
    <View style={ui.row}>{btn('复制',()=>void run(async()=>{await navigator.clipboard.writeText(issued);setNotice('已复制')}))}
      {btn('下载备份',()=>{const a=document.createElement('a');a.href='data:text/plain;charset=utf-8,'+encodeURIComponent((user?.name??name)+'\n'+issued);a.download='Project-D-账号.txt';a.click()})}
      {btn('已备份，进入军表库',reload,true)}</View>
    {!!notice&&<Text style={ui.hint}>{notice}</Text>}
  </View>
  return <View style={ui.block}>
    <View style={ui.row}>
      <Text style={ui.label}>{!library.ready?'正在读取账号':user?user.name+' · 个人军表库':'游客 · 本机草稿'}</Text>
      {btn(open?'收起':user?'管理账号与军表':'领取身份 Key / 登录',()=>toggle(!open))}
      {user&&btn('刷新',()=>void run(library.read))}
    </View>
    {!!notice&&<Text accessibilityRole="alert" selectable style={ui.warning}>{notice}</Text>}
    {open&&<>
      <Field value={name} set={setName} placeholder={user?'新用户名':'用户名 · 2 至 32 个字符'}/>
      <Field value={key} set={setKey} secret placeholder={user?'更换身份 Key 时输入原 Key':'已有身份 Key？填入后登录'}/>
      {!user?<View style={ui.row}>{btn('领取唯一身份 Key',()=>auth('claim'),true)}{btn('登录',()=>auth('login'))}</View>:
        <>
          <View style={ui.row}>{btn('修改用户名',()=>auth('rename'))}
            {btn('更换身份 Key',()=>{if(window.confirm('更换后原 Key 失效，其他设备将退出。'))auth('rotate')})}
            {btn('退出账号',()=>auth('logout'))}</View>
          <View style={ui.row}>
            {btn('检查本机草稿',()=>void run(async()=>{const rows=await library.readLocal();setLocal(rows);setNotice('发现 '+rows.length+' 份本机草稿，请只导入自己的军表。')}))}
            {!!local.length&&btn('导入全部',()=>void run(async()=>{setNotice(await library.migrate(local));setLocal([])}))}
            {local.map(a=><Button key={a.id} label={'导入 '+a.name} disabled={busy}
              click={()=>void run(async()=>{setNotice(await library.migrate([a]));setLocal(local.filter(i=>i.id!==a.id))})}/>)}
          </View>
          {!!armies.length&&<Text style={ui.hint}>选择当前配置的一份个人军表，可管理默认选择、分享和版本</Text>}
          <View style={ui.row}>{armies.map(a=><Button key={a.id} label={(library.data.defaults.some(v=>v.id===a.id)?'★ ':'')+a.name+' · v'+a.revision}
            selected={army===a} click={()=>{setSelected(a.id);setHistory([])}}/>)}</View>
          {army&&<>
            <View style={ui.row}>{btn('设为默认',()=>void run(async()=>{
              if(!setupId)throw Error('请使用当前版本校验。')
              const valid=await post('armies/validate',{setupId,army})
              if(!valid.valid)throw Error('请先完成校验。')
              await action('default',{id:army.id,revision:army.revision});await library.read()
            }))}
            {btn('生成 7 天只读链接',()=>void run(async()=>{
              const r=await action('share',{id:army.id,revision:army.revision})
              const href=location.origin+'/army#roster='+r.token
              setShare(href);setNotice('已生成，请复制下方链接。旧链接已失效。')
            }))}
            {btn('撤销分享',()=>void run(async()=>{await action('revoke',{id:army.id});setShare('');setNotice('分享已撤销。')}))}
            {btn('历史版本',()=>void run(async()=>setHistory((await action('history',{id:army.id})).history)))}</View>
            {history.filter(a=>a.id===army.id).map(a=><Button key={a.revision} label={'恢复 v'+a.revision+' · '+a.name+' · '+a.roster.length+' 支编队'}
              disabled={busy} click={()=>void run(async()=>{if(window.confirm('将历史版本恢复为最新版本？')){await library.write('save',{...a,revision:army.revision});setHistory([])}})}/>)}
          </>}
        </>}
      <Field value={share} set={setShare} placeholder="粘贴只读分享链接"/>
      {!!share&&<View style={ui.row}>{btn('复制链接',()=>void run(async()=>{await navigator.clipboard.writeText(share);setNotice('链接已复制')}))}
        {btn('预览分享',()=>void run(async()=>setShared((await post('vault/shared',{token:share.split('#roster=').pop()})).army)))}</View>}
    </>}
    <Shared initial={shared} set={setShared} error={setNotice}/>
  </View>
}
function Shared({initial,set,error}:{initial?:Army;set:(a:Army|undefined)=>void;error:(s:string)=>void}){
  const {saveArmy}=useData()
  React.useEffect(()=>{
    const token=location.hash.match(/^#roster=([\w-]{43})$/)?.[1]
    if(!token)return
    void post('vault/shared',{token}).then(r=>set(r.army)).catch(e=>error(explain(e)))
  },[set,error])
  if(!initial)return null
  return <View style={ui.block}><Text style={ui.label}>只读 · {initial.name} · {initial.mineralsLimit}</Text>
    <Text style={ui.text}>{initial.factionCardId}　{initial.tacticalCardIds.join(' / ')}</Text>
    {initial.roster.map((u,i)=><Text style={ui.text} key={i}>{u.name} · {u.size} · {u.activeUpgrades.map(n=>u.availableUpgrades[n]?.name).join('、')}</Text>)}
    <Button label="另存副本" click={()=>void saveArmy({...initial,id:crypto.randomUUID(),createdAt:Date.now(),updatedAt:Date.now()})
      .then(()=>{set(undefined);error('副本已保存，使用前需重新校验。')}).catch(e=>error(explain(e)))}/>
  </View>
}
