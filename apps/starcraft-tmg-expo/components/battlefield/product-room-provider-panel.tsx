import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {useLevel3ClientDomain} from '@/lib/level3/client-domain-provider';
import {useI18n} from '@/lib/i18n';

export function ProductRoomProviderPanel() {
  const {productRoomKey}=useLevel3ClientDomain();
  const {lang}=useI18n();const zh=lang==='zh';
  const [status,setStatus]=useState<any>(null),[key,setKey]=useState('');
  const [editing,setEditing]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{let mounted=true;void productRoomKey.read().then(r=>{
    if(mounted&&r.ok){setStatus(r.provider);setEditing(!r.provider.configured);}
    else if(mounted)setError(zh?'无法读取本席 AI 设置，请重新连接房间。':'Reconnect to read your AI settings.');
  }).catch(()=>{if(mounted)setError(zh?'连接失败，请稍后重试。':'Connection failed. Try again.');});
  return()=>{mounted=false;};},[productRoomKey,zh]);
  async function operate(remove=false) {
    if(busy)return;setBusy(true);setError('');
    const entered=key;setKey('');
    try {
      const r=remove?await productRoomKey.revoke({providerType:status?.providerType||undefined}):await productRoomKey.replace(entered,{remember:status?.canPersistCredentials===true,providerType:status?.providerType||undefined});
      if(!r.ok)throw Error(r.reason||'rejected');
      setStatus(r.provider);setEditing(!r.provider.configured);
    }catch(e){setError(e instanceof Error&&e.message==='PRODUCT_OPENAI_API_KEY_REQUIRED'
      ?(zh?'请输入完整的 OpenAI API 密钥；tracking ID 不能用于调用。':'Enter the full OpenAI API key; a tracking ID cannot authenticate requests.')
      :(zh?'保存失败，请确认 Key 和房间连接后重试。':'Could not save. Check your key and room connection.'));}
    finally{setBusy(false);}
  }
  async function chooseProvider(providerType:string) {
    if(busy||providerType===status?.providerType)return;
    setBusy(true);setError('');setKey('');
    try{const r=await productRoomKey.selectProvider(providerType);if(!r.ok)throw Error(r.reason||'rejected');setStatus(r.provider);setEditing(!r.provider.configured);}
    catch{setError(zh?'服务商切换失败，请稍后重试。':'Could not switch provider. Try again.');}
    finally{setBusy(false);}
  }
  const button=(label:string,action:()=>void,disabled=false)=><Pressable accessibilityRole="button"
    disabled={disabled||busy} accessibilityState={{disabled:disabled||busy}} onPress={action}
    style={[styles.button,(disabled||busy)&&{opacity:.45}]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
  const providerName=status?.providerId==='openai-api-direct'?'OpenAI':status?.providerId==='deepseek-openai-compatible-direct'?'DeepSeek':'…';
  return <View style={styles.panel} testID="product-room-provider-panel">
    <View style={styles.row}><Text style={styles.title}>{(zh?'本席副官 AI · ':'My adjutant AI · ')+providerName}</Text>
      <Text style={styles.detail}>{status?.configured?(status.persisted?(zh?'已加密保存 · 重启自动恢复':'Saved encrypted · restored on restart'):(zh?'已设置你的 Key':'Your key is set')):(zh?'等待你的 Key':'Your key is needed')}</Text>
      {status?.configured&&button(zh?'更换':'Change',()=>setEditing(!editing))}
      {status?.configured&&button(zh?'移除':'Remove',()=>void operate(true))}</View>
    {status?.availableProviders?.length>1&&<View style={styles.row}><Text style={styles.detail}>{zh?'服务商：':'Provider: '}</Text>{status.availableProviders.map((p:any)=><View key={p.type}>{button((p.type===status.providerType?'✓ ':'')+p.label,()=>void chooseProvider(p.type),p.type===status.providerType)}</View>)}</View>}
    {!!status?.savedProviderError&&<Text accessibilityRole="alert" style={styles.error}>{zh?'保存的服务商选择不可读，请重新选择。':'Select a provider again; the saved choice could not be read.'}</Text>}
    {['player1','player2'].includes(status?.ownerSeat)&&<Text style={styles.detail}>{zh?'当前席位：':'Your seat: '}{status.ownerSeat==='player1'?'P1':'P2'}{zh?' · Key 与聊天仅用于本席':' · Key and chat belong to this seat'}</Text>}
    {!!status?.model&&<Text style={styles.detail}>{status.model}{Number.isSafeInteger(status.remainingDispatches)
      ?(zh?` · 剩余 ${status.remainingDispatches} 次（累计已用 ${status.usedDispatches}/${status.maxDispatches}）`:` · ${status.remainingDispatches} requests left (${status.usedDispatches}/${status.maxDispatches} used)`):''}</Text>}
    {status?.remainingDispatches===0&&<Text style={styles.detail}>{zh?'本轮试用次数已用完，聊天历史仍保留。':'This trial is used up; your chat history is preserved.'}</Text>}
    {(editing||!status?.configured)&&<><Text style={styles.detail}>{status?.usedFor?.includes('opponent')
      ?(zh?'你的副官和机器对手使用这份 Key。':'Your adjutant and AI opponent use this key.')
      :(zh?'仅供你自己的副官使用，对方使用自己的 Key。':'Only your adjutant uses this key. Your opponent uses their own.')}
      {status?.canPersistCredentials
        ?(zh?' 启用后在本机、本房间的本席加密保存，重启自动恢复；点「移除」会删除保存的 Key。':' Enabling saves this room key encrypted on this machine and restores it after restart. Remove deletes the saved key.')
        :(zh?' 仅在本次服务运行期间保留；关闭服务后需重新输入。':' Kept for this server session only.')}</Text>
      {!!status?.savedCredentialError&&<Text accessibilityRole="alert" style={styles.error}>{zh?'保存的 Key 无法解密，请重新填写并保存。':'The saved key could not be read. Enter and save it again.'}</Text>}
      {!!status?.model&&<Text style={styles.detail}>{status.model}{status.maxDispatches
        ?(zh?` · 本席本次实验最多 ${status.maxDispatches} 次请求，无自动重试`:` · Up to ${status.maxDispatches} requests for this seat's experiment; no automatic retry`):''}</Text>}
      <View style={styles.row}><TextInput secureTextEntry autoCapitalize="none" autoCorrect={false}
        value={key} onChangeText={setKey} editable={!busy} placeholder={(zh?'输入你的 ':'Enter your ')+providerName+' API Key'}
        accessibilityLabel={providerName+' API Key'} placeholderTextColor="#71899d" style={styles.input}/>
        {button(busy?(zh?'正在保存…':'Saving…'):(status?.canPersistCredentials?(zh?'启用并保存本席副官 AI':'Enable and remember my adjutant AI'):(zh?'启用本席副官 AI':'Enable my adjutant AI')),()=>void operate(),!key.trim()||!status?.enabled)}</View></>}
    {status?.enabled===false&&<Text style={styles.detail}>{zh?'本服务的模型调用尚未开启。':'Model requests are disabled on this service.'}</Text>}
    {busy&&<Text style={styles.detail}>{zh?'已开始的请求结束后会应用更改。':'Changes apply after any current request finishes.'}</Text>}
    {!!error&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </View>;
}
const styles=StyleSheet.create({panel:{margin:12,padding:14,backgroundColor:'#091c2b',borderColor:'#23546a',borderWidth:1,borderRadius:10,gap:10},
  row:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:10},title:{color:'#89deef',fontWeight:'700',fontSize:15},detail:{color:'#b2c5d3',fontSize:12,flexShrink:1},
  input:{flexGrow:1,minWidth:180,color:'#e1f3fc',backgroundColor:'#06131f',borderColor:'#2b5269',borderWidth:1,borderRadius:6,padding:10},
  button:{paddingHorizontal:14,paddingVertical:10,borderRadius:6,backgroundColor:'#154b62'},buttonText:{color:'#d8f4ff',fontSize:13},error:{color:'#fca5a5',fontSize:12}});
