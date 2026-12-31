import React,{useEffect,useRef,useState} from 'react'
import {Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native'
import {useI18n} from '@/lib/i18n'
import {printed,startKey,effect,labels,timing} from './UnitRules'

function useStart(menu:any,state:any,room:any,seat:string,ready:boolean,submit:(key:string)=>void){
  const key=ready&&startKey(menu,state,room,seat)
  const stamp=key&&[menu.roomId,seat,menu.stateRevision,key].join('/')
  const last=useRef(''),run=useRef(submit)
  useEffect(()=>{run.current=submit})
  useEffect(()=>{
    if(!stamp||last.current===stamp)return
    const timer=setTimeout(()=>{
      if(document.visibilityState!=='visible'||!navigator.onLine)return
      last.current=stamp
      run.current(key)
    },450)
    return ()=>clearTimeout(timer)
  },[stamp,key])
}

function Pylon({state,seat,rows}:any){
  if(!state.cardResources?.[seat]?.some((c:any)=>c.cardName==="Tal'darim")||
    state.pieces?.some((p:any)=>p.sideKey===seat&&p.unitId==='tal_darim_pylon'&&p.isOnField&&!p.isDestroyed))return null
  const ready=rows.some((r:any)=>(r.raw?.sourceAction??r.raw)?.abilityName==='Proxy Pylon')
  const first=rows.some((r:any)=>r.isDeployment)
  if(!ready&&!first)return null
  return <Text testID="pylon-guide" style={s.tip}>{ready?'现在可以使用「前置水晶塔」，请在结束激活前发动。':'前置水晶塔是阵营技能。先部署或激活一个单位，再在结束该单位激活前选择「前置水晶塔」。'}落点必须在地面层，离每个敌方模型都超过 10″。本轮该塔只能使用「建筑」。</Text>
}

type Props={room:string,seat:string,piece:any,zh:boolean}
function button(text:string,press:()=>void){
  return <Pressable accessibilityRole="button" onPress={press} style={s.button}><Text style={s.link}>{text}</Text></Pressable>
}
function Note({room,seat,piece}:Props){
  const id=JSON.stringify(['pd.unit-note.v1',room,seat,piece.id])
  const [saved,save]=useState(()=>{try{return localStorage.getItem(id)||''}catch{return ''}})
  const [draft,edit]=useState(saved),[open,toggle]=useState(false),[failed,fail]=useState(false)
  if(!room||!seat||seat!==piece.sideKey)return null
  function commit(){
    const value=draft.trim()
    try{
      if(value)localStorage.setItem(id,value)
      else localStorage.removeItem(id)
      save(value);edit(value);toggle(false);fail(false)
    }catch{fail(true)}
  }
  if(!open)return <View style={s.line}>{!!saved&&<Text style={s.alias}>{saved}</Text>}{button(saved?'改备注':'加备注',()=>toggle(true))}</View>
  return <View style={s.card}>
    <Text style={s.muted}>本机本局备注 · 仅自己可见，清空后保存即可移除</Text>
    <TextInput accessibilityLabel="单位备注" testID="piece-note" style={s.input} maxLength={48} value={draft} onChangeText={edit} placeholder="如 右路突击队" placeholderTextColor="#8aa4bd"/>
    <View style={s.line}>{button('保存备注',commit)}{button('取消',()=>{edit(saved);toggle(false)})}</View>
    {failed&&<Text style={s.tip}>浏览器无法保存，请允许本站使用本地存储。</Text>}
  </View>
}

function Entry({row,paid,zh}:any){
  const [raw,set]=useState(false)
  const text=zh?effect(row):row.description
  return <View style={s.entry}>
    <Text style={s.name}>{zh&&labels[row.name]?labels[row.name]+' · ':''}{row.name}{paid&&row.weapon?' · 升级武器':''}</Text>
    <Text style={s.muted}>{zh?timing(row):[row.phase,row.activation].join(' ')}{paid&&row.linkedTo&&row.linkedTo!=='-'?' · 替换 '+row.linkedTo:''}</Text>
    <Text selectable style={s.body}>{text}</Text>
    {!!row.description&&text!==row.description&&button(raw?'收起原文':'查看原文',()=>set(!raw))}
    {raw&&<Text selectable style={s.muted}>{row.description}</Text>}
  </View>
}

function Details(props:Props){
  const {piece,zh}=props,card=printed(piece)
  const [extra,show]=useState(false)
  if(!card)return <Text style={s.muted}>当前棋子未匹配到同版本的公开单位数据。{piece.selectedUpgradeNames?.join(' · ')}</Text>
  const stats=card.printedStats
  return <>
    {stats&&<Text style={s.muted}>基础值 · 速度 {stats.speed} · 闪避 {stats.evade} · 护甲 {stats.armor} · 生命 {stats.hp} · 护盾 {stats.shield}</Text>}
    {['paid','skills','weapons'].map(group=>{
      const rows=card[group]
      const name=group==='paid'?'已带升级':group==='skills'?'固有技能':'已装备的基础武器'
      if(!rows.length)return group==='paid'?<Text key={group} style={s.muted}>未带付费升级</Text>:null
      return <View key={group} testID={'unit-'+group}>
        <Text style={s.section}>{name} · {rows.length}</Text>
        {rows.map((row:any,i:number)=><Entry key={i+row.name} row={row} paid={group==='paid'} zh={zh}/>)}
      </View>
    })}
    {!!card.reference.length&&button(extra?'收起其他武器':'其他武器资料（未列入当前装备）',()=>show(!extra))}
    {extra&&card.reference.map((row:any,i:number)=><Entry key={i+row.name} row={row} zh={zh}/>)}
  </>
}

function Summary({piece}:Props){
  const {unitName}=useI18n()
  return <Text style={s.name}>{unitName(piece.unitName||piece.name)} · {piece.currentModels??'—'} 模 · 人口 {piece.currentSupply??'—'}{piece.compositionKind==='small'?' · 小队':piece.compositionKind==='large'?' · 大队':''}</Text>
}

function UnitPanel({children,enabled,model,...props}:Props&{children:any,enabled:boolean,model:string}){
  if(!enabled||!props.piece)return children
  return <ScrollView key={[props.room,props.seat,props.piece.id].join('/')} nestedScrollEnabled style={{maxHeight:630}} testID="unit-inspector">
    <View style={s.card}>
      <Summary {...props}/>
      <Note {...props}/>
      <Details {...props}/>
    </View>
    {children}
  </ScrollView>
}

function Row({piece,drag,renderPick,active,...props}:any){
  const [detail,show]=useState(false)
  const {unitName}=useI18n()
  const label=unitName(piece.unitName||piece.name)
  const selected:string[]=piece.selectedUpgradeNames??[]
  return <View style={[s.card,active===piece.id&&s.active]} testID={'unit-row-'+piece.id}>
    <View style={s.line}>
      <View style={{flex:1}}>{renderPick(piece.id,label&&label!==piece.unitName?' · '+label:'')}</View>
      {drag&&<View {...({onPointerDown:(e:any)=>drag(piece.id,e)} as any)} style={s.handle}><Text style={s.link}>⠿ 拖动</Text></View>}
    </View>
    <Text style={s.muted}>{piece.currentModels} 模 · 人口 {piece.currentSupply??'—'} · {piece.compositionKind==='large'?'大队':'小队'}</Text>
    <Text style={s.body}>{selected.length?'已带 · '+selected.map(n=>labels[n]||n).join('、'):'未带付费升级'}</Text>
    <View style={s.line}>{button(detail?'收起资料':'升级效果与技能',()=>show(!detail))}<Note piece={piece} {...props}/></View>
    {detail&&<Details piece={piece} {...props}/>}
  </View>
}

function Roster({list,...props}:any){
  return <ScrollView nestedScrollEnabled style={{maxHeight:330}} testID="reserve-rows">
    {list.map((p:any)=><Row piece={p} {...props} key={[props.room,props.seat,p.id].join('/')}/>)}
  </ScrollView>
}
function Selected(props:Props){
  const [open,set]=useState(false)
  if(!props.piece)return null
  return <View style={s.card}><Summary {...props}/><Note {...props}/>
    {!!props.piece.selectedUpgradeNames?.length&&<Text style={s.body}>已带 · {props.piece.selectedUpgradeNames.map((n:string)=>labels[n]||n).join('、')}</Text>}
    {button(open?'收起资料':'升级效果与技能',()=>set(!open))}{open&&<Details {...props}/>}</View>
}

const s=StyleSheet.create({
  line:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:6,maxWidth:'100%'},
  handle:{padding:8,backgroundColor:'#162d40',borderRadius:6,touchAction:'none'} as any,
  card:{padding:10,marginBottom:6,borderWidth:1,borderColor:'#2a4259',borderRadius:9,backgroundColor:'#101e30',gap:5},
  active:{borderColor:'#59cddc',backgroundColor:'#142d40'},
  button:{paddingVertical:5,paddingHorizontal:7,borderRadius:6,backgroundColor:'#19334b',alignSelf:'flex-start'},
  entry:{paddingVertical:8,borderTopWidth:1,borderColor:'#2a4259',gap:3},
  tip:{fontSize:13,lineHeight:20,color:'#ffe3a4',padding:9,borderRadius:8,backgroundColor:'#322c22'},
  link:{fontSize:12,fontWeight:'700',color:'#96e2ff'},
  muted:{fontSize:12,lineHeight:18,color:'#acc2d7'},
  body:{fontSize:13,lineHeight:20,color:'#ddebf5'},
  section:{fontSize:14,fontWeight:'800',color:'#5edcd4',paddingVertical:7},
  name:{fontSize:14,fontWeight:'700',color:'#ecf7ff',lineHeight:20},
  input:{color:'#fff',borderWidth:1,borderColor:'#4a7ba1',borderRadius:6,padding:8},
  alias:{fontSize:13,color:'#ffe3a4',flexShrink:1}
})
;(globalThis as any).__pdSeatUI={useStart,Pylon,UnitPanel,Roster,Selected,printed}
