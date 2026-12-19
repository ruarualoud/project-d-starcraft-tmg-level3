import React, {useRef, useState} from 'react';
import {Platform, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {useLevel3ClientDomain} from '@/lib/level3/client-domain-provider';
import {useTableReader,useLocateInteraction} from '@/lib/level3/table-interactions';
import {phases, missionLesson, ruleLessons} from '../../../../packages/client-domain/teaching-rules-v1.mjs';

export type LessonMode = 'rules' | 'table' | null;
type Step = {id: string; text: string; rule: string; focus: string};
type Props = {
  mode: LessonMode; setMode: (mode: LessonMode) => void; step: Step;
  phase: string; round: number; revision: number; mission?: string;
  pieceId?: string; models: string[]; scope: string;
};

function Tab({text, active, onPress, disabled}: {text:string;active?:boolean;onPress:()=>void;disabled?:boolean}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={text} disabled={disabled}
    accessibilityState={{selected:active,disabled}} onPress={onPress}
    style={[styles.tab,active && styles.active,disabled && {opacity:0.5}]}>
    <Text style={{color:active?'#06232c':'#cdf5ff',fontWeight:'700',fontSize:13}}>{text}</Text>
  </Pressable>;
}

function WaitTime() {
  const [start]=useState(Date.now);
  const [seconds,setSeconds]=useState(0);
  React.useEffect(()=>{
    const timer=setInterval(()=>setSeconds(Math.floor((Date.now()-start)/1000)),1000);
    return ()=>clearInterval(timer);
  },[start]);
  return seconds<3 ? null : <Text style={styles.kicker} testID="teacher-elapsed">
    已等待 {seconds} 秒{seconds>=15?' · 仍在等战桌返回，先别重复操作。':''}
  </Text>;
}

export function FirstRoundTeacher({mode,setMode,step:goal,phase,round,revision,mission,pieceId,models,scope}:Props) {
  const reader=useTableReader();
  const locate=useLocateInteraction();
  const step=reader?.read_current_step() ?? goal;
  const screen=reader?.read_current_ui();
  const {companionProduct} = useLevel3ClientDomain();
  const [question,setQuestion] = useState('');
  const [busy,setBusy] = useState(false);
  const [reply,setReply] = useState<{key:string;text:string}|null>(null);
  const [pending,setPending] = useState<{id:string;key:string}|null>(null);
  const lock = useRef(false);
  const key=JSON.stringify([scope,revision,mode,step.id,step.focus,step.text,screen,reader?.read_interaction_result(),pieceId,models]);
  const currentKey=useRef<string|null>(null);
  React.useLayoutEffect(()=>{
    currentKey.current=key;
    return ()=>{currentKey.current=null;};
  },[key]);
  async function ask() {
    if(!mode || lock.current) return;
    lock.current=true;
    setBusy(true);
    const show=(text:string)=>setReply({key,text});
    try {
      const c=await companionProduct.readActive();
      if(currentKey.current!==key)return;
      const cards=c?.standardCards as {name:string}[]|undefined;
      if(!c.ok || !c.conversationId || cards?.length!==1) {
        show('请先在副官聊天里选择一位角色并开启单聊。下方教学仍可使用。');
        return;
      }
      const id=String(c.conversationId);
      const continuing=pending?.id===id;
      if (continuing && pending?.key!==key) {
        show('上次提问后战桌已变化。请在副官聊天中处理上次回复，再按当前步骤提问。');
        return;
      }
      const prompt=question.trim() || (mode==='rules'?'这一阶段怎么玩？跟我解释一下原因。':'我现在具体该点什么，做完会看到什么？');
      const result=continuing ? await companionProduct.continue({conversationId:id}) :
        await companionProduct.send({conversationId:id, content:(mode==='rules'?'【教游戏】':'【教操作】')+prompt,
          teaching:mode==='rules'?{mode,step:step.id,revision}:{...screen,mode,step:step.id,revision,pieceId,models}});
      if(!result.ok) {
        if (result.reason==='PRODUCT_COMPANION_TRIAL_LIMIT_REACHED') {
          setPending(null);
          show('副官试用次数已用完。无需再提问，跟着「教操作」的高亮继续，想了解原因可切到「教游戏」。');
          return;
        }
        const stopped=result.reason==='COMPANION_RESPONSE_PENDING'||Boolean(result.pendingParticipantId)
          || Boolean((result.details as {pendingParticipantId?:string})?.pendingParticipantId);
        setPending(stopped?{id,key}:null);
        show(stopped?'上条消息仍在等待回复。点「继续上次提问」重试，不会重复发送原问题。':'暂时没有收到副官回复。可继续看教学，或检查副官设置。');
        return;
      }
      setPending(null);
      const rows=result.messages as {content:string}[];
      const meta=(result.replies as {promptLayers?:{teaching?:{fallback?:boolean;revision?:number}}}[])?.[0]?.promptLayers?.teaching;
      if(meta?.revision!==revision) { show('战局已经变化，请按当前指引重新提问。'); return; }
      show((meta.fallback?'教学提示':cards[0].name)+' · '+rows[rows.length-1].content);
      if(!continuing && currentKey.current===key) setQuestion('');
    } catch {
      show('通信中断。请到副官聊天检查上次回复，战桌指引可继续使用。');
    } finally {lock.current=false;setBusy(false);}
  }
  const game=mode==='rules';
  const canLocate=mode==='table' && !!step.focus && Platform.OS==='web';
  const reviewing=['review','complete','retryDetails','readingScores'].includes(step.id);
  return <View style={styles.box} testID="first-round-teacher">
    <View style={styles.line}>
      <Text style={styles.badge}>副官带练</Text>
      <Tab text="教游戏" active={game} onPress={()=>setMode('rules')}/>
      <Tab text="教操作" active={mode==='table'} onPress={()=>setMode('table')}/>
      {canLocate && <Tab text="定位当前操作" onPress={locate}/>}
      {!!mode && <Tab text="退出带练" onPress={()=>setMode(null)}/>}
    </View>
    {!mode && round===1 && <Text style={styles.note}>第一次玩？点「教操作」跟着高亮完成首轮。想知道原因，随时切到「教游戏」。</Text>}
    {!!mode && <>
      <Text style={styles.kicker}>{reviewing?'第一轮回顾':'第 '+round+' 轮 · '+(phases[phase]||'任务结算')} · {game?'规则与理由':'下一步'}</Text>
      <Text accessibilityLiveRegion="polite" style={styles.hint} testID="teacher-instruction">
        {game ? [step.rule,phase==='start_of_round' && !reviewing?ruleLessons.flow:'',missionLesson(mission)].filter(Boolean).join(' ') : step.text}
      </Text>
      {!game && ['loading','previewing','submitting','verifying','readingScores'].includes(step.id)
        && <WaitTime key={JSON.stringify([scope,revision,step.id])}/>}
      {reply?.key===key && <Text selectable style={styles.voice} testID="teacher-reply">{reply.text}</Text>}
      <View style={styles.line}>
        <TextInput value={question} onChangeText={setQuestion} maxLength={300}
          placeholder={game?'追问规则…':'我卡在这一步…'} placeholderTextColor="#8eaabd"
          accessibilityLabel="向当前副官提问" style={styles.input}/>
        <Tab text={busy?'正在请教…':pending?'继续上次提问':'请副官讲解'} disabled={busy} onPress={ask}/>
      </View>
      <Text style={styles.note}>{step.id==='complete'
        ? '核对完双方得分后，点「退出带练」继续对局。'
        : (canLocate?'看不到目标时点「定位当前操作」。':'')+'提问才会调用副官模型，行动由你确认。'}</Text>
    </>}
  </View>;
}
const styles=StyleSheet.create({
  box:{backgroundColor:'#0c2133',borderColor:'#27516a',borderWidth:1,borderRadius:12,padding:10,gap:8},
  line:{flexDirection:'row',flexWrap:'wrap',gap:7,alignItems:'center'},
  tab:{backgroundColor:'#15374b',borderRadius:7,paddingHorizontal:9,paddingVertical:8},
  active:{backgroundColor:'#72ded5'},badge:{color:'#f3fcff',fontWeight:'800',marginRight:3},
  kicker:{color:'#80e6dc',fontSize:12,fontWeight:'700'},hint:{color:'#fff3d6',fontSize:15,lineHeight:22},
  voice:{color:'#c7eaff',lineHeight:21,fontSize:14,borderLeftWidth:2,borderLeftColor:'#68b8f0',paddingLeft:10},
  note:{fontSize:11,color:'#a5c0ce'},input:{flexGrow:1,minWidth:132,padding:8,color:'white',borderRadius:6,backgroundColor:'#081725'},
});
