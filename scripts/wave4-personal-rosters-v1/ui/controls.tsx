import React,{useEffect,useState} from 'react'
import {View,Text,Pressable,TextInput,StyleSheet} from 'react-native'
import {post} from './library'

export const ui=StyleSheet.create({
  block:{backgroundColor:'#0b1d2d',borderWidth:1,borderColor:'#27546a',padding:14,borderRadius:12,gap:10,marginVertical:5},
  row:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8},
  text:{color:'#d6e7f0',fontSize:14,lineHeight:21},
  hint:{color:'#9db7c7',fontSize:13,lineHeight:20},
  label:{color:'#8ae1fc',fontSize:15,fontWeight:'700'},
  warning:{color:'#ffd486',fontSize:14,lineHeight:21},
  input:{backgroundColor:'#061321',color:'#f1f8fe',borderColor:'#34566f',borderWidth:1,borderRadius:8,padding:11,minHeight:42},
  choice:{borderColor:'#38647a',borderWidth:1,paddingHorizontal:13,paddingVertical:9,borderRadius:8},
  selected:{borderColor:'#76e6ff',backgroundColor:'#124759'}
})
export function Button({label,click,selected,disabled,id}:{label:string;click:()=>void;selected?:boolean;disabled?:boolean;id?:string}){
  return <Pressable testID={id} accessibilityRole="button" disabled={disabled}
    accessibilityState={{selected,disabled}} style={[ui.choice,selected&&ui.selected,disabled&&{opacity:.45}]}
    onPress={click}><Text style={ui.text}>{label}</Text></Pressable>
}
export function Field({value,set,placeholder,secret=false}:{value:string;set:(s:string)=>void;placeholder:string;secret?:boolean}){
  return <TextInput accessibilityLabel={placeholder} autoCapitalize="none" autoCorrect={false}
    secureTextEntry={secret} value={value} onChangeText={set} placeholder={placeholder}
    placeholderTextColor="#90aaba" style={ui.input} autoComplete="off"/>
}
export type Usage={provider?:string;total:number;pending:number;ceiling:number;phases:{phase:string;calls:number;input:number;output:number;pending:number}[]}
const titles:Record<string,string>={army:'写表',plan:'Plan',battle:'对战',companion:'副官'}
export function UsagePanel({usage}:{usage?:Usage}){
  const [details,set]=useState(false)
  if(!usage)return null
  return <View style={ui.block}>
    <Pressable onPress={()=>set(!details)} accessibilityRole="button">
      <Text style={ui.label}>{usage.provider==='luna'?'Luna':usage.provider==='deepseek'?'DeepSeek':''}　已确认 {usage.total.toLocaleString()} Tokens　{details?'收起':'查看明细'}</Text>
    </Pressable>
    {!!usage.pending&&<Text style={ui.warning}>{usage.pending} 次用量待确认，暂按预留额度计算</Text>}
    {details&&<><Text style={ui.hint}>授权上限 {usage.ceiling.toLocaleString()} Tokens</Text>
      {usage.phases.map(p=><Text key={p.phase} style={ui.text}>{titles[p.phase]} · {p.calls} 次　输入 {p.input}　输出 {p.output}</Text>)}
      <Text style={ui.hint}>用量来自模型回执，实际费用以服务商账单为准。</Text></>}
  </View>
}
export function RoomUsage({roomId,revision}:{roomId:string;revision?:number}){
  const [usage,set]=useState<Usage>()
  useEffect(()=>{
    let alive=true, timer:ReturnType<typeof setTimeout>
    async function read(){
      try{const v=await post('preparation/usage',{roomId})
        if(alive){set(v.usage);timer=setTimeout(read,12000)}
      }catch{if(alive)set(undefined)}
    }
    void read()
    return ()=>{alive=false;clearTimeout(timer)}
  },[roomId,revision])
  return <UsagePanel usage={usage}/>
}
