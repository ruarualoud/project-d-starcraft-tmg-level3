import React from 'react'
import {View,Text,useWindowDimensions} from 'react-native'
import type {TacticalCard} from '@/lib/types'
import {Button,ui} from './controls'
import {CardFace} from './CardFace'
import {textById,title,sheetById} from './command-zh'

const slots:Record<string,string>={Core:'核心',Support:'支援',Hero:'英雄',Air:'空中',Elite:'精英'}
const phases:Record<string,string>={'Any':'任意阶段','Movement':'移动','Assault':'突击','Combat':'战斗'}
const kinds:Record<string,string>={Active:'主动',Passive:'被动',Reaction:'反应'}
const palette:Record<string,string>={Protoss:'#fed68a',Zerg:'#e6acff',Terran:'#86d9ff'}
function Effects({card:c,original=false}:{card:TacticalCard;original?:boolean}){
 const zh=textById[c.id]
 return <View style={{gap:6}}>{c.boosts?.map((b,i)=>{
  const timing=b.description.match(/<(Active|Passive|Reaction)>\s*<(\w+) Phase>/)
  const tag=timing?kinds[timing[1]]+' · '+phases[timing[2]]:null
  const row=zh?.[i+1],pos=row?.indexOf('：')??-1
  return <View key={i} style={{gap:3}}>
   <Text style={ui.text} selectable>
    {tag&&<Text style={{fontWeight:'700',color:'#75ddc4'}}>{tag}　</Text>}
    {row&&pos>0?<><Text style={{fontWeight:'700',color:'#f2f7fa'}}>{row.slice(0,pos)}　</Text>{row.slice(pos+1)}</>:row??b.description}
   </Text>
   {original&&row&&<Text selectable style={ui.hint}>{b.description}</Text>}
  </View>
 })}</View>
}
export function CommandCard({card:c,count=0,adjust,virus=false}:{card:TacticalCard;count?:number;adjust?:(delta:number)=>void;virus?:boolean}){
 const {width}=useWindowDimensions()
 const label=title(c.id,c.name),accent=palette[c.faction]??'#79defc'
 const kind=c.isFactionCard?'阵营卡':virus?'病毒卡':c.id.endsWith('_creep')?'菌毯卡':'战术卡'
 const provided=Object.entries(c.slots??{}).filter(([,n])=>Number(n)>0).map(([s,n])=>(slots[s]??s)+' ×'+n)
 const meta=[kind,...(c.isUnique?['唯一']:[]),...(c.resource?['提供 '+c.resource+' '+c.resourceType]:[]),...provided].join(' · ')
 const cost=c.isFactionCard?'':c.cost+' 气'+(count>1?' / 合计 '+count*c.cost+' 气':'')
 return <View testID={'command-'+c.id} style={[ui.block,{width:!adjust||width<800?'100%':width<1180?'49%':width<1550?'32.5%':'24.3%',minWidth:0,padding:11,borderColor:count?'#64d6bc':'#29465e',backgroundColor:count?'#102e35':'#0c2030'}]}>
  <View style={{flexDirection:'row',alignItems:'flex-start',gap:12}}>
   <CardFace id={c.id} label={label} source={sheetById[c.id]} tint={accent}>
    <Text style={ui.label}>{c.name}</Text><Text style={ui.text}>{[cost,meta].filter(Boolean).join(' · ')}</Text>
    <Effects card={c} original/>
   </CardFace>
   <View style={{flex:1,minWidth:0,gap:6}}>
    <View style={[ui.row,{justifyContent:'space-between'}]}>
     <Text style={{fontSize:17,fontWeight:'700',color:accent}}>{label}</Text>
     {!!cost&&<Text style={{color:'#ffce7c',fontWeight:'700'}}>{cost}</Text>}
    </View>
    <Text style={ui.hint}>{meta}</Text>
    <View style={ui.row}>
     {!!count&&<Text style={{fontWeight:'700',color:'#83e6c5'}}>{adjust?'已选':'携带'}{c.isFactionCard?'':' × '+count}</Text>}
     {adjust&&(!count||(!c.isUnique&&!c.isFactionCard))&&<Button id={'include-'+c.id} label={count?'再加一张':'选入'} click={()=>adjust(1)}/>}
     {adjust&&!!count&&<Button id={'remove-'+c.id} label={count>1?'移除一张':'移除'} click={()=>adjust(-1)}/>}
    </View>
   </View>
  </View>
  <Effects card={c}/>
 </View>
}
export function ComparedCards({ids,cards}:{ids:string[];cards?:TacticalCard[]}){
 return <>{[...new Set(ids)].map(key=>{
  const id=key.split(':').pop()!,card=cards?.find(c=>c.id===id)
  return card?<CommandCard key={key} card={card} count={ids.filter(k=>k===key).length}/>:<Text key={key} style={ui.hint}>{title(id,id)}</Text>
 })}{!ids.length&&<Text style={ui.hint}>无差异</Text>}</>
}
