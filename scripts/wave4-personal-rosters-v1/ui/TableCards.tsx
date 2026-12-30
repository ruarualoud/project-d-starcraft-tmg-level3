import React,{useState} from 'react'
import {Text,View} from 'react-native'
import {CardFace,missionArt} from './CardFace'
import {Button,ui} from './controls'

type Edge=['left'|'right'|'bottom'|'top',number,number]
type Hue='red'|'blue'|'neutral'
export type Deployment={name:string;lowWalls?:Record<string,string[]>;battlefield:{widthInches:number;heightInches:number};red:Edge[];blue:Edge[];
  missionMarkers:{number:number;x:number;y:number;affinityColour:Hue}[]}
export type Mission={scale:string;name:string;family:string;rounds:number;startingSupply:number;extraSupply:number;lead:number|null;missionParams:string;scoringConditions:string;additionalConditions:string}
export type Cards={aiDeployments?:Record<string,Deployment>;aiMissionCards?:Record<string,Mission>}
const palette={red:'#ff6872',blue:'#50bcff',neutral:'#ffdf79'}
export const names:Record<string,string>={hold_position:'坚守阵地',supply_drop:'空投补给',gather_the_resources:'采集资源',fire_in_the_sky:'天火',artefact_hunt:'争夺神器',divide_and_conquer:'分而治之',frontlines:'前线'}
const pct=(v:number):`${number}%`=>`${v*100}%`
export function zone([side,lo,hi]:Edge,w:number,h:number){
 const along=side==='left'||side==='right'
 const x=along?(side==='left'?0:w-6):lo
 const y=along?h-hi:(side==='top'?0:h-6)
 const border={left:'borderLeftWidth',right:'borderRightWidth',top:'borderTopWidth',bottom:'borderBottomWidth'}[side]
 return {left:pct(x/w),top:pct(y/h),width:pct((along?6:hi-lo)/w),height:pct((along?hi-lo:6)/h),[border]:5}
}
export function Overlay({deployment:d,mission:m,flip}:{deployment?:Deployment;mission?:Mission;flip:boolean}){
 const split=m?.family==='divide_and_conquer',drop=m?.family==='supply_drop'
 const w=d?.battlefield.widthInches??1,h=d?.battlefield.heightInches??1
 return <View pointerEvents="none" testID="table-overlay" style={{position:'absolute',inset:0,overflow:'hidden'}}>
   {d&&(['red','blue'] as const).map(side=>d[side].map((e,i)=><View testID={'entry-'+side+'-'+i} key={side+i}
    style={{position:'absolute',...zone(e,w,h),borderColor:palette[side],backgroundColor:palette[side]+'49'}}/>))}
   {split&&<>
    <View testID="quarter-cut" style={{position:'absolute',left:'50%',height:'100%',borderLeftWidth:2,borderColor:'#fff4cb',borderStyle:'dashed'}}/>
    <View style={{position:'absolute',top:'50%',width:'100%',borderTopWidth:2,borderColor:'#fff4cb',borderStyle:'dashed'}}/>
   </>}
   {d?.missionMarkers.map(p=>{
    const highlight=split&&p.number===5
    const hue=palette[p.affinityColour]
    return <View key={p.number} testID={'objective-'+p.number} accessibilityLabel={'任务点 '+p.number+' · '+p.x+'″, '+p.y+'″'}
     style={{position:'absolute',left:pct(p.x/w),top:pct(1-p.y/h),marginLeft:-14,marginTop:-14,width:28,height:28,
      alignItems:'center',justifyContent:'center',borderRadius:14,borderWidth:highlight?3:2,borderColor:hue,
      borderStyle:drop?'dashed':'solid',backgroundColor:drop?'#081322db':hue,transform:[{rotate:flip?'180deg':'0deg'}]}}>
      <Text style={{fontWeight:'900',fontSize:15,lineHeight:20,color:drop?hue:'#061525'}}>{p.number}</Text>
    </View>
   })}
 </View>
}
export function Legend({deployment:d,mission:m,seat}:{deployment:Deployment;mission?:Mission;seat?:string}){
 const assignment=seat==='red'?'我方红 · 对手蓝':seat==='blue'?'我方蓝 · 对手红':'红蓝为双方颜色'
 return <View style={{gap:5}}>
  <View style={[ui.row,{justifyContent:'center'}]}>
   <Text style={{color:palette.red,fontWeight:'700'}}>━ 红方入场边</Text>
   <Text style={{color:palette.blue,fontWeight:'700'}}>━ 蓝方入场边</Text>
   <Text style={{color:palette.neutral}}>● 中立点</Text>
  </View>
  <Text style={ui.hint}>{assignment}。色带为 6″ 影响区，部署距离按单位规则。数字是任务点编号，颜色表示归属色，不代表当前控制。</Text>
  {m?.family==='supply_drop'&&<Text style={ui.warning}>虚线圈为开局未激活的任务点。</Text>}
  {m?.family==='divide_and_conquer'&&<Text style={ui.warning}>虚线划分四个计分区，控制 5 号点另得 2 VP。</Text>}
 </View>
}
export function rules(m:Mission){
 const sk=m.scale==='Skirmish'
 switch(m.family){
 case 'hold_position':return '从第 2 回合起，每控制一个己方或中立点得 1 VP，每个敌方点得 2 VP。'
 case 'frontlines':return '从第 2 回合起，每控制一个点得 1 VP。本回合从对手手里夺下的点再加 2 VP。'
 case 'divide_and_conquer':return '从第 1 回合起，每个补给占优的区域得 1 VP。仅计算完全在该区内的单位，控点单位多算 1 补给。控制 5 号点另得 2 VP。'
 case 'gather_the_resources':return '从第 2 回合起，每控制一个敌方点得 2 VP。突击阶段，未交战单位在己方控制的中立或敌方点 3″ 内可用采集替代标准行动，得 1 VP。'
 case 'fire_in_the_sky':return '破坏等级初始为 1。从第 2 回合起，控制中立或敌方点按其等级得分。突击阶段，未交战单位在己方控制的点 3″ 内可用破坏替代标准行动，将等级加减 1，范围 1–3。'
 case 'artefact_hunt':return '从第 2 回合的计分阶段起，可在控制的中立或敌方点 3″ 内拾取神器，每单位限一个。第 5 回合结束，携带者完全在己方影响区内得 '+(sk?3:4)+' VP，每个未被敌方携带的己方点得 '+(sk?1:2)+' VP。'
 case 'supply_drop':return (sk?'第 2–4 回合开始时，从 1、2、5 号点中随机激活一个未激活点。':'第 1–4 回合开始时，从 1–4 号点中随机激活一个未激活点。第 5 回合自动激活 5 号点。')+'控制已激活点，按其激活回合数得分，然后移除该点。'
 default:return m.scoringConditions
 }
}
export function MissionCard({card:m}:{card:Mission}){
 const [open,toggle]=useState(false)
 return <View testID="mission-card" style={{gap:8,padding:14,backgroundColor:'#10283a',borderRadius:10,borderWidth:1,borderColor:'#356078'}}>
  <View style={ui.row}>
   <CardFace label={names[m.family]} id={missionArt(m)} width={65}>
    <Text style={ui.label}>{m.name}</Text><Text style={ui.text}>{rules(m)}</Text>
    <Text style={ui.hint} selectable>{[m.missionParams,m.scoringConditions,m.additionalConditions].filter(Boolean).join('\n\n')}</Text>
   </CardFace>
   <Text style={ui.label}>任务卡　{names[m.family]}</Text>
  </View>
  <View style={ui.row}>{[m.rounds+' 回合','起始补给 '+m.startingSupply,'每回合 +'+m.extraSupply,...(m.lead?['领先 '+m.lead+' VP 即胜']:[])].map(v=>
    <Text key={v} style={[ui.text,{fontSize:13,paddingHorizontal:8,paddingVertical:3,borderRadius:5,backgroundColor:'#061928'}]}>{v}</Text>)}</View>
  <Text style={ui.text}>{rules(m)}</Text>
  <Text style={ui.hint}>每回合另按摧毁的敌方补给值获得等量 VP。</Text>
  <View style={ui.row}><Button label={open?'收起卡面原文':'查看卡面原文'} click={()=>toggle(!open)}/></View>
  {open&&<Text selectable style={ui.text}>{[m.name,m.missionParams,m.scoringConditions,m.additionalConditions].filter(Boolean).join('\n\n')}</Text>}
 </View>
}
