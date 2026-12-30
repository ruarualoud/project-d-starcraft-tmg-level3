import React,{useState} from 'react'
import {Image,Modal,Pressable,ScrollView,Text,View} from 'react-native'
import {Button,ui} from './controls'

// Original geometric emblems for records without a supplied print panel.
const symbols:Record<string,string>={
 barracks__reactor_:'M20 20H42V80H20Z M58 20H80V80H58Z M20 32H42M58 32H80M20 68H42M58 68H80M12 50H88',
 healing_pathogen:'M40 17H60V40H83V60H60V83H40V60H17V40H40Z M20 25L25 20M75 80L80 75',
 hive:'M17 74L12 35L34 48L50 12L66 48L88 35L83 74L50 87Z M34 48L50 70L66 48',
 hungering_infestation:'M15 22L48 49L85 22L71 61L50 85L28 61Z M30 35L38 65M70 35L62 65M50 50V72',
 infested_barracks:'M20 81V41L50 19L80 41V81Z M35 80V50H65V80M10 20L50 61L90 20M50 61V80',
 infested_command_center:'M14 35L50 14L86 35V71L50 87L14 71Z M50 14V52M14 35L50 52L86 35M50 52V87M12 12L33 33M88 12L67 33',
 robotics_support_bay:'M29 18H71L90 50L71 82H29L10 50Z M36 50H64M50 36V64M26 65L36 74M74 35L64 26',
 stukov_s_forces:'M50 12L83 25V55L50 89L17 55V25Z M34 33L50 52L66 33M34 54L50 73L66 54',
 tal_darim:'M50 9L78 75L50 59L22 75Z M50 9V59 M34 80L50 89L66 80',
 weighted_pustule:'M50 11Q16 46 21 66Q30 88 50 88Q70 88 79 66Q84 46 50 11Z M50 41V74M36 60L50 74L64 60'
}
export const deploymentNames:Record<string,string>={
 GAUNTLET:'重围', 'PROVING GROUNDS':'试炼场', ACROPOLIS:'卫城', BREACH:'突破口', 'ONE BRIDGE TOO CLOSE':'近桥交锋',
 TYPHOON:'台风', 'MEETING ENGAGMENT':'遭遇接战','CHAR PLAINS':'查尔平原', FRONTIER:'边境','POWER LINES':'输电线',
 'AGRIA VALLEY':'阿格瑞亚山谷','ABANDONED CAMP':'废弃营地','DIRT SIDE':'荒地'
}
const missionTitles:Record<string,string>={'HOLD POSITION':'坚守阵地','FIRE IN THE SKY':'天火','ARTEFACT HUNT':'争夺神器','GATHER THE RESOURCES':'采集资源','FRONTLINES':'前线','DIVIDE AND CONQUER':'分而治之','SUPPLY DROP':'空投补给'}
export const scenarioName=(s:string)=>missionTitles[s.toUpperCase()]??depTitle(s)
export const depTitle=(s:string)=>deploymentNames[s.toUpperCase()]??s
export const depArt=(s:string)=>s.toLowerCase().replaceAll(' ','_')
export const missionArt=(m:{family:string;scale:string})=>m.family+(m.scale==='Skirmish'?'_sk':'_std')
export function CardFace({id,label,source,landscape,children,width=86,tint='#82deef'}:{
 id:string;label:string;source?:string;landscape?:boolean;children?:React.ReactNode;width?:number;tint?:string
}){
 const [open,set]=useState(false),[failed,fail]=useState(false)
 const icon=symbols[id]
 const art=(large:boolean)=>{
  const size=large?(landscape?550:320):width
  const ratio=landscape?1.394:(id.endsWith('_std')||id.endsWith('_sk') ? .582 : .717)
  const frame={width:size,maxWidth:'100%' as const,aspectRatio:ratio,backgroundColor:'#091821',borderRadius:6,overflow:'hidden' as const}
  if(icon||failed)return <View testID={'info-face-'+id} style={[frame,{padding:5,alignItems:'center',justifyContent:'space-evenly',borderWidth:1,borderColor:tint}]}>
   {icon&&<Image style={{width:'80%',aspectRatio:1}} source={{uri:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="'+tint+'" opacity=".1"/><path fill="none" stroke="'+tint+'" stroke-linejoin="round" stroke-width="4" d="'+icon+'"/></svg>')}}/>}
   <Text style={{fontSize:large?21:12,textAlign:'center',fontWeight:'700',color:tint}}>{label}</Text>
   {large&&<Text style={ui.hint}>{failed?'卡图未载入':'中文信息卡'}</Text>}
  </View>
  return <Image testID={'card-face-'+id} accessibilityLabel={label+'卡图'} style={frame} resizeMode="contain" onError={()=>fail(true)} source={{uri:'/assets/deck-v1/'+id+'.webp'}}/>
 }
 return <>
  <Pressable testID={'inspect-'+id} accessibilityRole="button" accessibilityLabel={'查看详情 · '+label} onPress={()=>set(true)}
    style={{alignItems:'center',gap:4,maxWidth:'100%'}}>{art(false)}<Text style={{color:tint,fontSize:12}}>{icon?'信息卡':'放大查看'}</Text></Pressable>
  {open&&<Modal transparent visible animationType="fade" onRequestClose={()=>set(false)}>
   <View style={{flex:1,alignItems:'center',justifyContent:'center',padding:12,backgroundColor:'#030d17e8'}}>
    <View testID="card-detail" style={{width:'100%',maxWidth:680,maxHeight:'94%',backgroundColor:'#0c2132',borderColor:'#426179',borderWidth:1,borderRadius:14,padding:14,gap:10}}>
     <View style={[ui.row,{justifyContent:'space-between',alignItems:'center'}]}><Text style={[ui.label,{flexShrink:1}]}>{label}</Text><Button label="关闭" id="dismiss-card" click={()=>set(false)}/></View>
     <ScrollView style={{flexShrink:1}} contentContainerStyle={{gap:12,paddingBottom:10}}>
      <View style={{alignItems:'center'}}>{art(true)}</View>
      <Text style={ui.hint}>{icon?'项目中文信息卡 · 暂无对应印刷图':failed?'卡图加载失败，仍可查阅下方规则':'官方可打印卡表 · '+(source??'场景卡')+'。印刷版本可能较早，请按本场规则结算。'}</Text>
      {children}
     </ScrollView>
    </View>
   </View>
  </Modal>}
 </>
}
