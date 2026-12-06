'use strict';
const by=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const names={player1:'人族',player2:'神族',move:'移动',run:'奔跑',charge:'冲锋',ranged_attack:'射击',declare_ranged_attack_before_target_reaction:'宣告射击',resolve_characteristic_status_ability:'能力',deploy:'部署',pass:'让过',choose_first_actor:'选先手',finish_activation:'结束激活',roll_ranged_attack_hit_pool:'射击'};
Object.assign(names,{score_mission:'结算任务分数',determine_current_product_mission_marker_control:'判定任务点归属',
  check_mission_end_game:'检查对局胜负',resolve_mission_start_of_round:'结算回合开始',resolve_current_product_end_of_round_effects:'结算回合末效果',
  resolve_current_product_cleanup_refresh:'刷新回合资源',resolve_current_product_next_round_initiative:'决定下回合先手',
  ranged_attack:'远程攻击',melee_attack:'近战攻击',pass_reaction_family_window:'放弃本次反应',
  roll_ranged_attack_hit_pool:'掷射击命中骰',choose_ranged_precision_hits:'选择精准命中',
  choose_ranged_tough_armour:'坚韧护甲',resolve_ranged_attack_defence_pool:'结算射击防御骰',resolve_ranged_attack_evade_pool:'结算射击闪避与伤害',
  finish_ranged_attack_sequence:'结束射击序列'});
let generation=0,pending=false,preparingRoom=false;
by('search').disabled=true;by('near').disabled=true;
const historyAvailable=document.documentElement.dataset.equippedReplay==='true';
const receiptLink=historyAvailable&&!params.has('scene')&&params.has('receipt');
const sceneName=params.get('scene')??(historyAvailable&&!receiptLink?'equipped':null);
const historyName=/^e(0|[1-9]\d{0,3})(?:-[a-f0-9]{12})?$/.exec(sceneName);
const diceSceneMatch=/^x([1-6]{3})h([1-9]\d{0,4})(?:-[a-f0-9]{12})?$/.exec(sceneName);
const armourName=/^a(0|[1-9]\d{0,3})-(0|[1-9]\d{0,2})$/.exec(sceneName);
const photonName=/^q(pass|overcharge|ownentry|[dr][a-f0-9]{64}x)?(0|[1-9]\d*)(?:-[a-f0-9]{12})?$/.exec(sceneName);
const branchName=/^b[a-f0-9]{12}$/.test(sceneName);
let searchLine=null,lineValues=null,nativeSelection=null;
const pendingNativeDrafts=new Set();
function draftKey(anchor,action){return [anchor.root,anchor.parent,action].join('/');}
if(historyAvailable||sceneName==='equipped')by('scene').add(new Option('实装双表 · 第一手部署','equipped',sceneName==='equipped',sceneName==='equipped'),0);
if(historyName&&historyAvailable)by('scene').add(new Option('实装双表 · 实跑第 '+historyName[1]+' 步',sceneName,true,true));
if(photonName&&historyAvailable)by('scene').add(new Option(sceneName==='q2'?'新版固定双表 · 第一手部署前':(photonName[1]?.startsWith('r')?'首部署后的对手回应':photonName[1]?.startsWith('d')?'自选部署':photonName[1]==='ownentry'?'渡鸦从己方桌边入场':photonName[1]==='pass'?'放弃入场反应':'光子过载')+' · 新版复验第 '+photonName[2]+' 手',sceneName,true,true));
if(diceSceneMatch&&historyAvailable)by('scene').add(new Option('光子过载骰面 '+[...diceSceneMatch[1]].join('、')+' · 第 '+diceSceneMatch[2]+' 手',sceneName,true,true));
if(armourName&&historyAvailable)by('scene').add(new Option('第 '+armourName[1]+' 步护甲 · '+armourName[2]+' 次豁免后',sceneName,true,true));
if(branchName&&historyAvailable){
  by('scene').add(new Option('实装双表 · 搜索分支',sceneName,true,true));
  by('revision').parentElement.firstChild.textContent='搜索路线第 ';
  loadLine();
}
if(sceneName!=='r2'&&/^r[1-9]\d{0,2}$/.test(sceneName)&&Number(sceneName.slice(1))<=240){
 const item=new Option('从主线第 '+sceneName.slice(1)+' 步试走',sceneName,true,true);by('scene').add(item);
}
if(['r2','movement','opening'].includes(sceneName))by('scene').value=sceneName;
if(params.get('seat')==='player2')by('seat').value='player2';
const unknown=['0/1','1/1'];
const defenceReads=new Map();
const reverseReads=new Map();
let supportRead;
const supportBranches=new Map();
if(historyAvailable&&(historyName||branchName||armourName||photonName||diceSceneMatch||sceneName==='equipped')){
  const coverage=by('coverage');
  by('effect').before(coverage);
  coverage.textContent='正在读取参赛军表的能力登记…';
  fetch('/equipped-receipts/roster.json').then(async response=>{
    if(!response.ok)throw Error();
    const roster=await response.json();
    const evidence=document.createElement('a');evidence.href='/equipped-receipts/roster.json';
    evidence.target='_blank';evidence.rel='noreferrer';evidence.textContent='逐项查看单位、装备和卡牌的登记';
    coverage.replaceChildren(names.player1+' '+roster.sides.player1.units+' 个分队，'+names.player2+' '+roster.sides.player2.units+
      ' 个分队。已绑定执行器的能力定义 '+roster.exact+'/'+roster.total+' 项。',evidence);
    if(roster.releaseVersion){
      coverage.append(photonName||diceSceneMatch?' · 固定双表裁判 2.99.13':roster.releaseVersion==='v2'?' · 固定双表规则 v2（封边修订）':' · 固定双表规则 v1');
      if(roster.releaseVersion==='v2'&&!photonName&&!diceSceneMatch){
        const choice=document.createElement('a');choice.href='/desk?scene=q2';choice.textContent='从部署前选择实际落点与队形（裁判 2.99.13）';coverage.append(' · ',choice);
      }
      if(sceneName==='equipped'&&['127.0.0.1','localhost'].includes(location.hostname)
        &&location.port===(roster.releaseVersion==='v2'?'18947':'18946')){
        const alternate=new URL('/desk',location.href),link=document.createElement('a');
        alternate.port=roster.releaseVersion==='v2'?'18946':'18947';alternate.searchParams.set('scene','equipped');
        link.href=alternate.href;link.textContent=roster.releaseVersion==='v2'?'回看 v1 五回合实跑':'打开 v2 封边修订版首部署';
        coverage.append(' · ',link);
      }
      if(sceneName==='equipped'&&roster.releaseVersion==='v2'){
        const link=document.createElement('a');link.href='/desk?scene=e2&seat=player1';link.textContent='在原局比较首部署的落点、队形与对手回应';coverage.append(' · ',link);
      }
      if(sceneName==='equipped')for(const e of roster.examples??[]){
        const link=document.createElement('a'),url=new URL(location.href);
        url.searchParams.set('scene',e.scene);url.searchParams.set('seat','player1');
        link.href=url.href;link.textContent='比较雷诺 ('+e.point.join(', ')+') 后的封边选择';
        coverage.append(' · ',link);
      }
    }
  }).catch(()=>{coverage.textContent='军表能力登记暂时无法读取。';});
}else{
  by('coverage').textContent='本页使用原五回合回放的裁判配置。实装双表的搜索结果按各自的房间和局面保存。';
}
let inspecting=null,latestState=null,lastPreview=null,openedLinkedPair=false;
const perspective=document.createElement('select');
perspective.setAttribute('aria-label','胜率视角');
perspective.add(new Option('人族独胜','player1'));perspective.add(new Option('神族独胜','player2'));
by('compare').parentElement.before(perspective);
const recordedValue=document.createElement('p');
by('effect').after(recordedValue);
let renderedBranchValue;
const branchValue=document.createElement('section');branchValue.hidden=true;recordedValue.after(branchValue);
const savedOpening=document.createElement('section');
savedOpening.hidden=true;recordedValue.after(savedOpening);
const endingPicker=createEndingPicker();recordedValue.before(endingPicker.panel);
let openingRecord=null,recordedEnding=null;
let savedSearch=null;
const openingCoverage=setupOpeningCoverage();
perspective.onchange=()=>{openingCoverage.draw();if(latestState)render(latestState);else{showRecorded(openingRecord,perspective.value);showSavedOpening();showBranchValue();}};
if(historyAvailable&&(historyName||sceneName==='equipped')){
  const revision=historyName?Number(historyName[1]):2;
  fetch('/equipped-receipts/start/'+sceneName+'.json').then(async response=>{
    if(!response.ok)return;
    const saved=await response.json();
    if(saved.revision!==revision)return;
    savedSearch=saved;showSavedOpening();
    if(!latestState&&openingRecord)showRecorded(openingRecord,perspective.value);
  }).catch(()=>{});
  fetch('/equipped-receipts/values.json').then(async response=>{
    if(!response.ok)return;
    const report=await response.json(),row=report.positions[revision];
    if(report.terminal&&report.verified===revision){
      recordedEnding={revision,journal:report.journal,winner:report.winner};
      if(latestState)render(latestState);
    }
    if(!row||row.revision!==revision)return;
    openingRecord={...row,verifiedThrough:report.verified};
    if(!latestState){showRecorded(openingRecord,perspective.value);showSavedOpening();}
  }).catch(()=>{});
}
async function api(route,input={}){const response=await fetch('/desk-api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({scene:by('scene').value,...input})});const data=await response.json();if(!response.ok)throw Error(data.error||data.reason||'本机服务未就绪');return data;}
function cardInstanceName(id){
  const slot=/^player([12])-tactical-(\d+)$/.exec(id);
  if(slot)return (slot[1]==='1'?'人族':'神族')+'战术卡 '+slot[2];
  if(id==='faction:player1'||id==='faction:player2')return names[id.slice(8)]+'阵营卡';
  return id;
}
const edgeNames={left:'左边',right:'右边',top:'上边',bottom:'下边'};
function entryDescription(input){
  if(!input?.entrySegmentId||!Number.isFinite(input.entryAlongEdgeMilliInches))return null;
  return '沿 '+input.entrySegmentId+' 入场边 '+input.entryAlongEdgeMilliInches/1000+' 英寸';
}
function description(r){
  const first=r.first?(names[r.first]??r.first)+'先行动':null;
  const converted=r.convertedArmour??r.parameters?.convertedFailedArmourDieIndices;
  const armourChoice=Array.isArray(converted)?(converted.length?'转化第 '+converted.map(i=>i+1).join('、')+' 枚护甲骰':'不转化失败骰'):null;
  const moving=r.kind==='resolve_relocation_ability'&&r.path?.length>0;
  const travel=moving?'路径 '+r.path.map(p=>'('+p.join(', ')+')').join(' → ')+' 英寸':null;
  const teammates=r.formation?.filter(p=>!moving||p.model!==r.leader).map(p=>'('+p.x+', '+p.y+')'+(p.rotation?' '+p.rotation+'°':'')).join(' ');
  const payment=r.payment?.length?r.payment.map(c=>/^player[12]-tactical-/.test(c)?c.replace(/^player[12]-tactical-/,'战术卡 '):cardInstanceName(c)).join('、'):null;
  const sourceName=r.sourceInstance?cardInstanceName(r.sourceInstance):null;
  return [r.ability??names[r.kind]??r.kind,r.paymentFor?'为 '+r.paymentFor+' 申请费用减免':null,r.unit,sourceName===r.unit?null:sourceName,travel,
    armourChoice,r.selfDamage?'自身伤害标记 '+r.selfDamage.before+' → '+r.selfDamage.after:null,r.removed?.length?'移除 '+r.removed.join('、'):null,r.edgeSide?'封锁'+(edgeNames[r.edgeSide]??r.edgeSide):null,
    r.abilityPoint&&!r.supportPoint?'落点 ('+r.abilityPoint.join(', ')+') 英寸':null,payment?'支付栏选牌 '+payment:null,r.exhaustedCards?.length?'实际耗竭 '+r.exhaustedCards.map(cardInstanceName).join('、'):null,first,r.target,entryDescription(r.revisedMove?.placement?.input),r.point&&!moving?'('+r.point.join(', ')+') 英寸':r.supportPoint?'支援落点 ('+r.supportPoint.join(', ')+') 英寸':null,teammates?'队员 '+teammates:null].filter(Boolean).join(' · ');
}
function recordedEvidenceForStudy(s){
  const source=s.sourceValue,origin=s.origin,next=origin?.next;
  if(s.revision!==0||!source||!next||source.revision!==origin.revision||source.before!==s.stateHash||
    origin.stateHash!==s.stateHash||source.journal!==origin.journal||source.nextJournal!==next.receipt||
    source.proposal!==next.sourceProposal||source.side!==next.side)return null;
  return source;
}
// These comparisons use original-journal receipts. Forking the same board at
// revision zero can change later rule clocks. Keep the two full-game bounds
// separate until their continuations have a value-preserving correspondence.
function useOriginalClock(source){
  return Boolean(source?.originalClock||source?.deploymentScoreTargets?.length);
}
function originalRows(rows,source,side,recordedHash){
  const fork=source.originalActionFork;
  const atSource=fork?.journal===source.journal&&fork.state===source.before&&fork.side===source.side?fork:null;
  return rows.map(row=>{
    const key=row.hash===recordedHash||row.hash==='@recorded'?source.proposal:
      row.nativeChoice?.parent===source.journal?row.nativeChoice.action:
      row.originalDraft?.parent===source.journal&&row.originalDraft.state===source.before?row.originalDraft.action:
      row.sourceJournal===source.journal&&row.sourceProposal?row.sourceProposal:row.hash;
    const move=atSource?.choices.find(c=>c.action===key||c.sourceJobs?.some(j=>j.job===row.job&&j.proposal===key));
    const native=row.nativeChoice?.parent===source.journal?row.nativeChoice:null;
    const value=native?(side==='player1'?native.interval:native.protossInterval):unknown;
    const actual=key===source.proposal?overlap(value,source[side].selected):value;
    const saved=row.originalDraft?.parent===source.journal&&row.originalDraft.state===source.before?row.originalDraft.bounds?.[side]:null;
    return {...row,originalChoice:move,interval:move?overlap(actual,move[side]):saved??actual};
  });
}
const queuedOriginalReplies=new Map(),openingSpatialBudgets=new Map();
const chancePanel=document.createElement('details');chancePanel.hidden=true;by('note').after(chancePanel);
const reachedPanel=document.createElement('details');reachedPanel.hidden=true;chancePanel.after(reachedPanel);
function boundProofControls(root,row,before,side){
  const controls=document.createElement('div');
  const chosen=side==='player1'?row.interval:row.protossInterval;
  for(const [label,action,interval] of [['行动前',null,before?.[side]],['选中走法',row.action,chosen]]){
    if(!interval)continue;
    const pending=interval[0]!==interval[1]?['lower','upper'].filter(d=>d==='lower'?interval[0]==='0/1':interval[1]==='1/1'):[];
    if(pending.length){
      const button=document.createElement('button'),status=document.createElement('div');
      button.textContent='查看'+label+names[side]+'独胜的待算项';
      button.onclick=async()=>{
        button.disabled=true;
        try{
          const queries=await Promise.all(pending.map(direction=>api('original-bound-proof',{root,parent:row.parent,action,side,direction})));
          status.replaceChildren();
          for(const q of queries){
            const part=document.createElement('div'),f=q.frontier,word=q.direction==='lower'?'下界':'上界';
            if(!f){part.textContent=q.status==='awaiting_audit'?'本版行动图正在独立复核。':'当前界限已有更新，请重新选择走法。';status.append(part);continue;}
            const forced=f.chain.filter(s=>s.mode==='forced');
            if(forced.length)part.append('已越过'+forced.map(s=>'第 '+s.hand+' 手').join('、')+'的唯一走法。');
            part.append('要收紧'+names[side]+'独胜'+word+'，先看第 '+f.hand+' 手。');
            if(f.mode==='one_action'||f.mode==='all_actions'){
              part.append(names[f.owner]+'选择。'+(f.mode==='one_action'?'至少一种合法走法需给出更紧的界限。':'每一种合法走法都需满足同一个更紧界限。')+
                ' 已签 '+f.listed+' 项，合法总数'+(f.legal==null?'未知':'为 '+f.legal)+'；其中 '+f.unresolved+' 项的这侧界限仍开放。');
              for(const a of f.choices)if(a.receipt)part.append(' ',branchButton(a.input?description(a.input):names[a.kind]??a.kind,root,a.receipt));
            }else if(f.mode==='one_outcome'){
              part.append('至少一个有正权重的结果需给出更紧界限。已签权重 '+f.covered+'/'+f.total+'，待验 '+f.missing+'/'+f.total+'。');
              if(f.armourDemand)part.append(armourDemandDetails(f.armourDemand));
              for(const e of f.outcomes)part.append(' ',branchButton('骰路 '+e.weight+'/'+f.total,root,e.receipt));
            }else part.append(f.mode==='terminal_ruling'?'等待原裁判终判。':'等待原裁判行动菜单。');
            status.append(part);
          }
        }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
      };
      controls.append(button,status);
    }
    for(const [direction,index,limit,word] of [['lower',0,'0/1','下界'],['upper',1,'1/1','上界']]){
      if(interval[index]===limit)continue;
      const slot=document.createElement('div'),button=document.createElement('button');
      button.textContent='查看'+label+names[side]+'独胜'+word+'的证明';
      button.onclick=async()=>{
        button.disabled=true;
        try{
          const proof=await api('original-bound-proof',{root,parent:row.parent,action,side,direction});
          if(proof.status!=='verified'){
            slot.textContent=proof.status==='awaiting_audit'?'本版行动图正在独立复核。':'这一方向只有概率的通用界限。';
            return;
          }
          const title=document.createElement('p');
          title.textContent=label+'，'+names[side]+'独胜'+word+'为 '+proof.value+'。独立核对的行动图 '+proof.graph.slice(0,12)+'，证明 '+proof.digest.slice(0,12)+'。';
          slot.replaceChildren(title);
          for(const step of proof.rows){
            const item=document.createElement('div');
            if(step.mode==='terminal'){
              const e=step.ending,verdict=e.outcome==='draw'?'平局':names[e.outcome]?names[e.outcome]+'胜':'待裁定';
              item.append('第 '+step.revision+' 手终判 '+e.scores.player1+'∶'+e.scores.player2+'，'+verdict+' ',branchButton('回放终判',root,step.parent));
            }else if(step.mode==='universal'){
              item.append('第 '+step.revision+' 手后，此处按通用界限 '+step.bound+' 计入。');
            }else{
              const total=step.available;
              const why=step.mode==='selected'?'固定所选走法':step.mode==='all'?'需覆盖全部 '+step.actions.length+' 项选择':
                total===1?'唯一走法':total?'此界限只需 '+total+' 项中的 1 项':'此界限只需一项已验走法';
              item.append('第 '+(step.revision+1)+' 手，'+names[step.owner]+'，'+why+'。');
              for(const a of step.actions){
                const line=document.createElement('div');
                line.append(a.input?description(a.input):[a.unit,a.ability??names[a.kind]??a.kind].filter(Boolean).join(' · '));
                for(const e of a.outcomes)line.append(' ',branchButton(a.total===1?'回放走法':'回放骰路 '+e.weight+'/'+a.total,root,e.child));
                if(a.missing)line.append(' 待验骰路权重 '+a.missing+'/'+a.total+' 已按通用界限计入。');
                item.append(line);
              }
            }
            slot.append(item);
          }
        }catch(error){slot.textContent=error.message;}finally{button.disabled=false;}
      };
      controls.append(button,slot);
    }
  }
  return controls;
}
function showReachedEndings(root,row,before,side){
  const reached=row?.reached??[],classes=row?.terminalClasses;
  if(!root||(!reached.length&&!classes)){reachedPanel.hidden=true;return;}
  const key=root+'/'+row.parent+'/'+row.action,stamp=JSON.stringify([key,reached,classes,side,before,row.interval,row.protossInterval]);
  if(!reachedPanel.hidden&&reachedPanel.dataset.stamp===stamp)return;
  const expanded=!reachedPanel.hidden&&reachedPanel.dataset.key===key&&reachedPanel.open;
  reachedPanel.dataset.key=key;reachedPanel.dataset.stamp=stamp;reachedPanel.hidden=false;reachedPanel.open=expanded;
  const title=document.createElement('summary'),parts=[];
  const proofs=side?boundProofControls(root,row,before,side):null;
  title.textContent=(proofs?.childElementCount?'胜率依据与已到达的终局':'所选走法已到达的终局')+' · '+reached.reduce((n,x)=>n+x.count,0)+' 条原局记录';
  if(classes){
    const namesOfClasses=classes.reached.map(g=>{
      const result=g.outcome==='draw'?'平局':names[g.outcome]+'胜';
      if(g.reason==='army_elimination')return '全灭对方 · '+result;
      if(g.reason==='mission_scheduled_round_limit')return '第五回合正常结算 · '+result;
      return (g.when==='before_limit'?'第五回合前':'第五回合')+'领先至少 10 分 · '+result;
    });
    const scope=document.createElement('p');
    scope.textContent=(namesOfClasses.length?'已达 '+namesOfClasses.join('、')+'。':'尚无可分类的终局收据。')+
      (classes.closed?'这手之后所有合法选择和有概率的骰路均已核齐，其余 '+(classes.classCount-namesOfClasses.length)+' 类在此不可达。':
        '这手之后仍有走法或骰路待核验，其他类型的可达性未知。');
    parts.push(scope);
  }
  for(const e of reached){
    const label=e.outcome==='draw'?'平局':names[e.outcome]?names[e.outcome]+'胜':'裁定未知';
    const item=document.createElement('div');item.append(label+' '+e.count+' 条。第 '+e.hand+' 手 '+e.scores.player1+'∶'+e.scores.player2+' ',
      branchButton('回放这条终局',root,e.journal));
    const weight=document.createElement('details'),what=document.createElement('summary');
    what.textContent='这条路线的骰路权重';weight.append(what,'从所选走法起，按记录执行 '+e.steps+' 手，其中 '+e.diceSteps+' 手含随机结果。按独立公平骰计算，这组骰面依次出现的联合权重为 '+(e.routeWeight??'未知')+'。');
    item.append(weight);parts.push(item);
  }
  if(proofs?.childElementCount)parts.unshift(proofs);
  reachedPanel.replaceChildren(title,...parts);
}
const goalPanel=document.createElement('details');goalPanel.hidden=true;reachedPanel.after(goalPanel);
function showDeploymentGoals(root,row){
  const guides=row?.deploymentGoals??[];
  if(!root||!guides.length){goalPanel.hidden=true;return;}
  const key=JSON.stringify([root,row.action,row.interval,row.protossInterval,guides]);
  if(!goalPanel.hidden&&goalPanel.dataset.key===key)return;
  goalPanel.hidden=false;goalPanel.dataset.key=key;
  const heading=document.createElement('summary');heading.textContent='这套部署的据点与终局依据';goalPanel.replaceChildren(heading);
  for(const g of guides){
    const geometry=document.createElement('p'),evidence=document.createElement('p'),value=document.createElement('p');
    geometry.textContent=row.unit+' 的队形保持一致。从基准领队位置 ('+g.basePoint.join(', ')+') 改到 ('+row.point.join(', ')+
      ') 英寸，最近模型中心到 '+g.marker+' 号点的距离由 '+g.baseDistance.toFixed(3)+' 变为 '+g.distance.toFixed(3)+' 英寸。';
    const a=g.referenceScores,b=g.scores;
    evidence.append('第五回合第 '+g.moveHand+' 手发生争点。让过路线最终为 '+a.player1+'∶'+a.player2+'，改变走法的路线最终为 '+b.player1+'∶'+b.player2+'。 ',
      branchButton('查看得分收据',root,g.score),branchButton('回放这条终局',root,g.end));
    const diff=side=>row.action===g.baseAction?'0 个百分点':impactLabel(side==='player1'?row.interval:row.protossInterval,g.baseBounds[side],null);
    value.append('所选首部署相对该基准的最优对抗独胜率变化。人族 '+diff('player1')+'，神族 '+diff('player2')+'。 ',
      branchButton('查看基准部署',root,g.baseReceipt));
    goalPanel.append(geometry,evidence,value);
  }
}
const commonPanel=document.createElement('details');commonPanel.hidden=true;goalPanel.after(commonPanel);
function formationDeskUrl(root,receipt,opening,against,seat){
  const url=new URL('/desk',location.href);
  url.search=new URLSearchParams({job:root,receipt,step:'0',seat,opening,against});
  return url.href;
}
function gridProbeComparison(root,data,attempt,other,member=false){
  const view=document.createElement('details'),heading=document.createElement('summary');
  heading.textContent='胜率与对手回应';view.append(heading);
  const possible=['0/1','1/1'];
  const base=data.reference??data.rows.flatMap(group=>group.actions).find(a=>a.action===attempt.base);
  const compared=other??base;
  for(const side of ['player1','player2']){
    const value=attempt.bounds?.[side]??possible,line=document.createElement('div');
    const relative=impactLabel(value,data.before[side],side===data.side?'player1':'player2');
    line.textContent=names[side]+'独胜 '+boundsLabel(value)+'，相对部署前 '+relative+
      (compared?(member==='pair'?(other?'，相对所选双队员队形 ':'，相对两名队员原位 '):member?(other?'，相对队员落点 ('+other.point.map(n=>n/1000).join(', ')+') ':'，相对该队员原位 '):
        other?'，相对同落点另一队形 ':'，相对本队形原落点 ')+(attempt.action===compared.action?'0 个百分点':impactLabel(value,compared.bounds?.[side]??possible,null)):'')+'。';
    view.append(line);
  }
  if(attempt.bounds){
    const link=document.createElement('a'),against=other?.bounds?other.action:attempt.base;
    link.href=formationDeskUrl(root,attempt.receipt,attempt.action,against,data.side);
    link.textContent=member?'在战桌比较两套队员摆位':against===attempt.base?'在战桌与原领队落点比较':'在战桌比较这个落点的两套队形';view.append(link);
  }
  const menu=attempt.opponent;
  if(menu?.own)view.append(' 部署后第 '+menu.own.hand+' 手轮到'+names[menu.own.side]+'，有 '+menu.own.finite+' 个固定动作、'+menu.own.domains+' 个参数域。');
  if(!menu||menu.pending){view.append(' 对手回应菜单待核验。');return view;}
  view.append(' '+(menu.finish?'己方结束激活后，':'')+'第 '+menu.hand+' 手轮到'+names[menu.side]+'。'+
    menu.finite+' 个固定动作、'+menu.domains+' 个参数域；已签并登记续算 '+menu.responses.length+' 个具体回应。');
  if(menu.coverage)view.append(replyCoverageDetails('对手',menu.coverage));
  const first=menu.responses[0];
  if(first&&Number.isSafeInteger(menu.beforeStep))view.append(branchButton('在原战桌自选对手回应',first.task,first.journal,menu.beforeStep,menu.side));
  for(const reply of menu.responses){
    const row=document.createElement('div');
    const label=(names[reply.kind]??reply.kind)+(reply.unit?' '+reply.unit:'')+(reply.point?' ('+reply.point.join(', ')+')':'');
    row.append(branchButton('回放'+label,reply.task,reply.journal,undefined,menu.side));
    const peerMenu=other?.opponent;
    const peer=!peerMenu?.pending&&peerMenu?.side===menu.side&&peerMenu.hand===menu.hand&&Boolean(peerMenu.finish)===Boolean(menu.finish)
      ?peerMenu.responses.find(p=>p.input===reply.input):null;
    for(const side of ['player1','player2']){
      const value=reply.bounds?.[side]??possible;
      row.append(' '+names[side]+'独胜 '+boundsLabel(value)+(peer?'，相同回应下相对另一队形 '+impactLabel(value,peer.bounds?.[side]??possible,null):'')+'。');
    }
    if(reply.bestFor.includes(menu.side))row.append(' 已证这一回应使'+names[menu.side]+'独胜率最高。');
    const opposed=menu.side==='player1'?'player2':'player1';
    if(reply.bestFor.includes(opposed))row.append(' 已证这一回应使'+names[opposed]+'独胜率最低。');
    const entries=[['本队形',{placement:attempt.receipt,hand:menu.hand,side:menu.side},{receipt:reply.journal}]];
    if(peer)entries.push([member?'比较队形':'同落点另一队形',{placement:other.receipt,hand:peerMenu.hand,side:peerMenu.side},{receipt:peer.journal}]);
    row.append(liveOpeningReplies(root,entries));
    view.append(row);
  }
  if(!menu.responses.some(r=>r.bestFor.includes(menu.side)))view.append(' '+names[menu.side]+'独胜率最高的回应仍未知。');
  return view;
}
function endpointText(view){
  const {region:r,classification,point}=view,count=n=>n.toLocaleString('zh-CN');
  const result={needs_referee:'在保留区内，具体路径和全队摆位仍须由原裁判核验',out_of_range:'超出从这条入场边出发的最大路程',base_outside_board:'圆形底座越出桌边'};
  return '所选领队落点 ('+point.map(n=>n/1000).join(', ')+') 英寸，'+(result[classification]??'超出本表覆盖的桌面坐标')+'。'+
    '这条入场边的 '+r.leaders.length+' 名可选领队共用此边界，适用于任意路径、朝向和队形。全桌 '+count(r.total)+' 个领队中心格点中，已排除 '+count(r.excluded)+' 个，保留 '+count(r.retained)+' 个。'+
    '核验快照中有 '+view.witnesses+' 份已签部署收据。';
}
function memberBoundaryDetails(layout){
  const box=document.createElement('details'),label=document.createElement('summary'),choose=document.createElement('select'),body=document.createElement('div');
  label.textContent='查看队员落点、联合队形与已搜走法';choose.setAttribute('aria-label','要查看的队员');
  for(const {model} of layout.placements)choose.add(new Option(model,model));
  const partner=document.createElement('select');partner.setAttribute('aria-label','同时移动的另一名队员');
  function partners(){
    const saved=partner.value;partner.replaceChildren();partner.add(new Option('仅移动所选队员',''));
    for(const {model} of layout.placements)if(model!==choose.value)partner.add(new Option('同时移动 '+model,model));
    if(saved&&saved!==choose.value)partner.value=saved;
  }
  const query=new URLSearchParams(location.search),requested=query.get('opening')===layout.action?query.get('members')?.split(','):null;
  const pair=requested?.length===2&&requested[0]!==requested[1]&&requested.every(id=>layout.placements.some(p=>p.model===id))?requested:layout.changedMembers;
  if(pair)choose.value=pair[0];
  partners();if(pair)partner.value=pair[1];
  box.append(label,choose);if(layout.placements.length>1)box.append(partner);box.append(body);
  async function load(){
    if(!box.open)return;
    const member=choose.value,second=partner.value;
    const current=()=>member===choose.value&&second===partner.value;
    body.textContent='正在按当前队形核对所选队员的落点。';
    try{
      const r=await api('deployment-member',{...layout,member,...(second?{partner:second}:{})});
      if(!current())return;
      const fmt=n=>n.toLocaleString('zh-CN');
      const labels={outside_board:'底座越出桌边',base_overlap:'底座与其他模型重叠',outside_coherency:'超出领队连贯范围',moving_bases_overlap:'两名所选队员的底座重叠',needs_referee:'在保留区内，仍须核对地形和连贯路线'};
      const pointText=p=>'('+p.map(v=>v/1000).join(', ')+')';
      const sampleLabel=s=>second?s.points.map(pointText).join(' 与 '):pointText(s.point);
      if(second){
        const count=s=>BigInt(s).toLocaleString('zh-CN');
        body.textContent=r.members.map((name,i)=>name+' '+pointText(r.points[i])).join('，')+' 英寸。'+
          (labels[r.verdict]??'超出桌面坐标范围')+'。固定其余 '+r.fixed+' 个模型后，两名队员共有 '+count(r.total)+
          ' 组有序格点。桌边、领队连贯范围和固定底座已排除 '+count(r.excluded)+' 组，余下 '+count(r.beforeMutualOverlap)+' 组还要检查两者是否重叠及地形。';
      }else body.textContent=member+' 当前位于 ('+r.point.map(v=>v/1000).join(', ')+') 英寸，'+(labels[r.verdict]??'超出桌面坐标范围')+'。'+
        '固定领队和其余模型（共 '+r.fixed+' 个），按桌边、底座重叠和 '+(r.range/1000)+' 英寸连贯范围，'+fmt(r.total)+' 个桌面格点中保留 '+fmt(r.retained)+' 个，排除 '+fmt(r.excluded)+' 个。';
      if(r.nativeChecks?.length){
        const details=document.createElement('details'),head=document.createElement('summary');
        head.textContent='原裁判实查的 '+r.nativeChecks.length+' 种摆位';details.append(head);
        for(const c of r.nativeChecks){
          const line=document.createElement('div');line.textContent=sampleLabel(c)+' 英寸 · '+(c.accepted?'原裁判通过':'原裁判拒绝')+' · '+(labels[c.verdict]??'超出桌面坐标范围');
          details.append(line);
        }
        body.append(details);
      }
      const signed=r.samples.filter(s=>s.receipt);
      const reference=document.createElement('select'),results=document.createElement('div');
      reference.add(new Option(second?'两名队员原位':'该队员原位',''));
      for(const s of signed)reference.add(new Option(sampleLabel(s)+' 英寸',s.action));
      if(second&&query.get('opening')===layout.action&&signed.some(s=>s.action===query.get('memberAgainst')))reference.value=query.get('memberAgainst');
      if(signed.length){const control=document.createElement('label');control.append('比较基准 ',reference);body.append(control);}
      function compare(){
        results.replaceChildren();
        for(const s of r.samples){
          const row=document.createElement('div');row.append('队员到 '+sampleLabel(s)+' 英寸 · ');
          if(s.receipt){
            row.append(branchButton('回放此摆位',s.task,s.receipt));
            if(reference.value===s.action)row.append(' 已设为基准，与自身相差 0 个百分点。');
            row.append(gridProbeComparison(r.root,r,s,signed.find(q=>q.action===reference.value),second?'pair':true));
          }else row.append(s.status==='rejected'?'原裁判拒绝':'待原裁判核对');
          results.append(row);
        }
      }
      body.append(results);reference.onchange=compare;compare();
    }catch(error){if(current())body.textContent=error.message;}
  }
  box.ontoggle=load;choose.onchange=()=>{partners();return load()};partner.onchange=load;if(pair)box.open=true;return box;
}
function deploymentBoundaryDetails(root,action){
  const box=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('div');
  title.textContent='查看领队落点、入场距离和队形边界';box.append(title,body);
  box.ontoggle=async()=>{
    if(!box.open)return;
    body.textContent='正在核对原局边界。';
    try{
      const response=await fetch('/equipped-receipts/deployment-boundary/'+root+'/'+action+'.json',{cache:'no-store'});
      if(response.status===404){body.textContent='这套部署的位置边界资料尚待同步。';return;}
      if(!response.ok)throw Error('原局边界读取失败。');
      const r=await response.json();
      body.replaceChildren();
      if(r.allFormations){const line=document.createElement('p');line.textContent=endpointText(r.allFormations);body.append(line);}
      if(r.memberLayout?.placements.length)body.append(memberBoundaryDetails(r.memberLayout));
      if(!r.verified){body.append('当前固定队形的平移边界尚待独立复验。');return;}
      const count=n=>n.toLocaleString('zh-CN');
      body.append('固定入场边、队形、朝向和单段路径，领队可继续试走的范围为 X '+r.x.join(' 至 ')+'、Y '+r.y.join(' 至 ')+' 英寸。'+
        '当前网格共 '+count(r.total)+' 个平移坐标，几何条件已排除 '+count(r.excluded)+' 个。余下 '+count(r.remaining)+' 个仍需检查地形等条件。');
      const checks=document.createElement('details'),summary=document.createElement('summary');
      summary.textContent='原裁判实查的 '+r.checks.length+' 个边界点';checks.append(summary);
      for(const check of r.checks){
        const line=document.createElement('div');line.textContent='('+check.point.join(', ')+') 英寸 · '+(check.accepted?'原裁判通过':'原裁判拒绝')+
          (check.inside?' · 在保留区域内':' · 在排除区域内');checks.append(line);
      }
      body.append(checks);
    }catch(error){body.textContent=error.message;}
  };
  const query=new URLSearchParams(location.search);
  if(query.get('opening')===action&&query.has('members'))box.open=true;
  return box;
}
const draftEndpoint=document.createElement('details'),draftTitle=document.createElement('summary'),draftInfo=document.createElement('p');
draftTitle.textContent='核对拖动所选落点的入场距离';draftEndpoint.hidden=true;
draftEndpoint.append(draftTitle,draftInfo);commonPanel.after(draftEndpoint);
function showDraftEndpoint(root,draft){
  const point=draft?.deploymentCenter;
  const key=root&&draft?.kind==='deploy'&&draft.entry&&point?.every(Number.isSafeInteger)
    ?new URLSearchParams({root,unit:draft.unit,entry:draft.entry,x:point[0],y:point[1]}).toString():'';
  const layout=key&&draft.deploymentLeader&&draft.formation?.length?{root,unit:draft.unit,entry:draft.entry,leader:draft.deploymentLeader,
    center:point,placements:draft.formation.map(m=>({model:m.model,point:[Math.round(m.x*1000),Math.round(m.y*1000)]}))}:null;
  const identity=JSON.stringify([key,layout]);
  if(draftEndpoint.dataset.key===identity)return;
  draftEndpoint.dataset.key=identity;draftEndpoint.hidden=!key;draftInfo.textContent='';
  draftEndpoint.replaceChildren(draftTitle,draftInfo);if(layout)draftEndpoint.append(memberBoundaryDetails(layout));
  async function load(){
    if(!key||!draftEndpoint.open)return;
    draftInfo.textContent='正在核对原局入场边界。';
    try{
      const response=await fetch('/equipped-receipts/deployment-endpoint.json?'+key,{cache:'no-store'});
      if(!response.ok)throw Error(response.status===404?'这一入场边的覆盖证明待核验。':'落点核验读取失败。');
      const view=await response.json();if(draftEndpoint.dataset.key===identity)draftInfo.textContent=endpointText(view);
    }catch(error){if(draftEndpoint.dataset.key===identity)draftInfo.textContent=error.message;}
  }
  draftEndpoint.ontoggle=load;if(draftEndpoint.open)load();
}
function formationGridDetails(root,selected,reference){
  const box=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('div');
  title.textContent='两套队形平移后，哪些领队坐标还可试走';box.append(title,body);
  box.ontoggle=async()=>{
    if(!box.open)return;
    body.textContent='正在读取原局边界。';
    try{
      const response=await fetch('/equipped-receipts/original-deployment-coverage.json',{cache:'no-store'});
      if(!response.ok)throw Error('范围资料读取失败');
      const data=await response.json();
      const pair=data.root===root&&data.formationPairs?.find(p=>
        (p.selected===selected.action&&p.reference===reference.action)||(p.reference===selected.action&&p.selected===reference.action));
      if(!pair?.grid){body.textContent='这两套队形的边界还在核验。';return;}
      const {total,counts,bases,attempts}=pair.grid,own=bases[0]===selected.action;
      const count=n=>n.toLocaleString('zh-CN');
      body.textContent='固定入场边、队形和朝向，共 '+count(total)+' 个平移坐标。底座、入场点和路程检查后，两套都保留 '+count(counts.both)+' 个，仅所选队形保留 '+count(own?counts.leftOnly:counts.rightOnly)+' 个，仅比较队形保留 '+count(own?counts.rightOnly:counts.leftOnly)+' 个，两套都排除 '+count(counts.neither)+' 个。保留区域内还需由原裁判核对地形等条件。';
      for(const r of attempts){
        const row=document.createElement('div');row.append((r.base===selected.action?'所选队形':'比较队形')+' · 领队 ('+r.point.join(', ')+') 英寸 · ');
        if(r.receipt){
          const other=attempts.find(p=>p.receipt&&p.base!==r.base&&p.point[0]===r.point[0]&&p.point[1]===r.point[1]);
          row.append(branchButton('回放已签部署',r.task,r.receipt),gridProbeComparison(root,data,r,other));
        }
        else row.append(r.status==='rejected'?'原裁判拒绝':'等待骰路裁定');
        body.append(row);
      }
    }catch(error){body.textContent=error.message;}
  };
  return box;
}
function compareFormationRelocations(root,selected,reference){
  const box=document.createElement('div'),load=document.createElement('button'),body=document.createElement('div');
  load.type='button';load.textContent='比较两套队形部署后的移动';body.setAttribute('aria-live','polite');box.append(load,body);
  load.onclick=async()=>{
    load.disabled=true;
    try{
      const v=await api('formation-relocations',{root,placements:[selected.receipt,reference.receipt]});
      const labels=['所选队形','比较队形'];body.replaceChildren();
      for(const [i,c] of v.counts.entries()){
        const line=document.createElement('div');
        line.append(labels[i]+'已试 '+c.attempted+' 次，第 4 手获签 '+c.distinct+' 种。 ',
          branchButton('查看走法及被拒的完整输入',root,v.placements[i],undefined,selected.side));
        body.append(line);
      }
      if(!v.matches.length)body.append('尚无两边都签收、领队路径和各模型位移均相同的走法。');
      for(const m of v.matches){
        const row=document.createElement('div'),path=m.path.map(p=>'('+p.xMilliInches/1000+', '+p.yMilliInches/1000+')').join(' → ');
        row.append(m.ability+' · '+cardInstanceName(m.source)+' · 领队 '+path+' 英寸。两边每个模型的位移和最终朝向均已核对。');
        for(const side of ['player1','player2']){
          const [a,b]=m.options.map(o=>o.bounds[side]);
          row.append(' '+names[side]+'独胜，所选队形 '+boundsLabel(a)+'，比较队形 '+boundsLabel(b)+'，相对变化 '+impactLabel(a,b,null)+'。');
        }
        m.options.forEach((o,i)=>row.append(' ',branchButton('回放'+labels[i]+'的移动',o.task,o.receipt,undefined,selected.side)));
        body.append(row);
      }
      load.textContent='刷新两套队形的移动对照';
    }catch(error){body.textContent='读取移动对照失败。'+error.message;}
    finally{load.disabled=false;}
  };
  return box;
}
function formationComparison(root,selected,reference,choices,before){
  const own=selected.formationKeys;
  if(!own)return null;
  const same=c=>c?.parent===root&&c.unit===selected.unit&&c.formationKeys?.path===own.path&&c.formationKeys.shape!==own.shape;
  const peers=choices.filter(same);
  if(!same(reference)&&!peers.length)return null;
  const box=document.createElement('div');
  for(const peer of peers.filter(p=>p.action!==reference?.action)){
    const link=document.createElement('a');
    link.href=formationDeskUrl(root,selected.receipt,selected.action,peer.action,selected.side);
    link.textContent='比较同一领队路径下的队形 · '+peer.formationKeys.members.map(m=>m.modelId+' ('+m.xMilliInches/1000+', '+m.yMilliInches/1000+')').join('、');
    const row=document.createElement('div');row.append(link);box.append(row);
  }
  if(!same(reference))return box;
  const describe=m=>'('+m.xMilliInches/1000+', '+m.yMilliInches/1000+') 英寸，'+(m.rotationDegrees??0)+'°'+
    (m.elevation&&m.elevation!=='ground'?'，'+m.elevation:'')+(m.supportTerrainIds?.length?'，'+m.supportTerrainIds.join('、'):'');
  const prior=new Map(reference.formationKeys.members.map(m=>[m.modelId,m]));
  const heading=document.createElement('strong');
  heading.textContent='固定领队路径，只改变队员部署';box.append(heading);
  for(const m of own.members){
    const b=prior.get(m.modelId);
    if(describe(m)===describe(b))continue;
    const row=document.createElement('div');
    row.textContent=m.modelId+' 从比较队形的 '+describe(b)+' 改为所选队形的 '+describe(m);box.append(row);
  }
  for(const [side,field] of [['player1','interval'],['player2','protossInterval']]){
    const row=document.createElement('div'),value=selected[field];
    row.textContent=names[side]+'独胜 '+boundsLabel(value)+'，相对另一队形 '+impactLabel(value,reference[field],null)+
      (before?'，相对部署前 '+impactLabel(value,before[side],side===selected.side?'player1':'player2'):'')+'。';box.append(row);
  }
  box.append(formationGridDetails(root,selected,reference),compareFormationRelocations(root,selected,reference));
  return box;
}
function crossedReplyButton(root,tasks,hand,label,source,side,saved){
  const box=document.createElement('div'),button=document.createElement('button'),out=document.createElement('span');
  button.type='button';button.textContent='在'+label+'的棋面试走另一条路线的'+description(source);
  out.setAttribute('aria-live','polite');box.append(button,' ',out);
  function show(r){
    button.disabled=true;
    if(r.status==='rejected'){
      const reason=r.detail?.startsWith('MODEL_BASE_GEOMETRY_PLACEMENT_OVERLAP:')?'模型底座重叠。':(r.detail??r.reason);
      out.textContent='该棋面的原裁判两次拒绝这套完整走法。'+reason;
      for(const pair of r.overlaps??[])out.append(' '+pair.model+' ('+pair.point.join(', ')+') 与 '+pair.other+' ('+pair.otherPoint.join(', ')+') 的圆形底座中心距为 '+pair.distance.toFixed(3)+' 英寸，半径之和为 '+pair.radii.toFixed(3)+' 英寸。');
      out.append(' ',branchButton('回看第 '+(hand-1)+' 手后的模型位置',tasks[0],r.parent,undefined,side));
      return;
    }
    out.textContent='第 '+hand+' 手已取得原裁判收据并独立重放。';
    for(const seat of ['player1','player2']){
      const after=r.bounds?.[seat]??unknown,original=r.originalBounds?.[seat]??unknown;
      out.append(' '+names[seat]+'独胜 '+boundsLabel(after)+'，相对这步行动前 '+impactLabel(after,r.before?.[seat]??unknown,seat===side?'player1':'player2')+'，相对原走法 '+impactLabel(after,original,null)+'。');
    }
    if(r.sampledChance)out.append(' 本次重放采用一组已签骰面。');
    if(r.line.task)out.append(' ',branchButton('回放交叉走法并查看续算',r.line.task,r.journal,undefined,side),' ',firstOpponentButton(root,r.line.task));
    else out.append(' ',branchButton('回放交叉走法',root,r.journal,undefined,side));
  }
  if(saved){show(saved);return box;}
  button.onclick=async()=>{
    button.disabled=true;out.textContent='正在原棋面复验完整输入。';
    try{
      const request={root,tasks,hand};let r=await api('original-reply-cross',request);
      while(r.pending){
        await new Promise(resolve=>setTimeout(resolve,1500));r=await api('original-reply-cross',request);
      }
      if(!['verified','rejected'].includes(r.status)){
        const reason={unmapped:'这张棋面的原菜单未找到可对应的完整走法。',same_local_input:'两项在本菜单对应同一走法。',awaiting_graph:'行动前态等待纳入原局搜索图。'};
        out.textContent=(reason[r.status]??'原局复验待完成。')+(r.reason?' '+r.reason:'');button.disabled=false;return;
      }
      show(r);
    }catch(error){button.disabled=false;out.textContent='复验失败。'+error.message;}
  };
  return box;
}

function occupiedFormationPanel(v,side,root){
  const box=document.createElement('details'),title=document.createElement('summary'),labels=['所选部署','比较部署'];
  const count=n=>n.toLocaleString('zh-CN'),inches=n=>String(n/1000);
  const intervals=s=>s.map(([a,b])=>'['+inches(a)+', '+inches(b)+']').join('、')||'无';
  title.textContent='第 '+v.hand+' 手 · 固定队形平移的可选位置';box.append(title);
  for(const [i,l] of v.lines.entries()){
    const p=document.createElement('p');
    p.textContent=labels[i]+' · '+l.unit+' 从 '+l.entry+' 入场。固定领队、路线形状、朝向和队员间距，有 '+count(l.window)+
      ' 个平移坐标。按桌界、入场和距离排除 '+count(l.boardExcluded)+' 个，再按在场圆形底座重叠排除 '+count(l.collisionExcluded)+
      ' 个。余下 '+count(l.remaining)+' 个还需原裁判逐项核验。';
    box.append(p);
  }
  const slice=document.createElement('p');slice.textContent='向内深度 '+inches(v.depth)+' 英寸时，两张棋面均通过上述几何检查的入场边坐标（英寸）为 '+intervals(v.common)+'。';
  box.append(slice);
  for(const p of v.probes){
    const row=document.createElement('div'),heading=document.createElement('strong');
    heading.textContent='入场边坐标 '+inches(p.along)+' 英寸，深度 '+inches(p.depth)+' 英寸';row.append(heading);
    for(const [i,r] of p.results.entries()){
      const line=document.createElement('p');line.append(labels[i]+'。');
      if(!r)line.append('等待原裁判。');
      else if(r.status==='rejected')line.append('两次原裁判核验均拒绝。'+(r.detail??r.reason)+'。');
      else{
        line.append('原裁判已签，已登记至终局。当前到第 '+(r.progress.revision??v.hand)+' 手。');
        for(const seat of ['player1','player2']){
          const value=r.bounds?.[seat]??unknown,delta=r.bestFor.includes(seat)?'0 个百分点':impactLabel(value,r.before?.[seat]??unknown,seat===side?'player1':'player2');
          line.append(names[seat]+'独胜 '+boundsLabel(value)+'，相对行动前 '+delta+'，相对本路线原走法 '+impactLabel(value,r.originalBounds?.[seat]??unknown,null)+'。');
        }
        line.append(' ',branchButton('回放第 '+v.hand+' 手的这套队形',r.task,r.receipt,undefined,side),' ',firstOpponentButton(root,r.task));
      }
      row.append(line);
    }
    if(p.results.every(r=>r?.status==='verified'))for(const seat of ['player1','player2'])
      row.append('固定这个落点，所选部署相对比较部署的'+names[seat]+'独胜率变化 '+impactLabel(p.results[0].bounds?.[seat]??unknown,p.results[1].bounds?.[seat]??unknown,null)+'。');
    box.append(row);
  }
  return box;
}
function firstOpponentButton(root,task){
  const box=document.createElement('span'),button=document.createElement('button'),body=document.createElement('div');
  button.type='button';button.textContent='查看对手的首次行动、其他走法和胜率';body.setAttribute('aria-live','polite');
  box.append(button,body);
  button.onclick=async()=>{
    button.disabled=true;
    try{
      const report=await api('original-choice-opponent',{root,task}),r=report.reply;
      body.replaceChildren();
      for(const step of report.intervening??[]){
        const line=document.createElement('div');
        line.append('第 '+step.hand+' 手仍由'+names[step.side]+'行动，这条路线选择'+(names[step.kind]??step.kind)+'。');
        if(step.domains!==null)line.append(' 该局面有 '+step.finite+' 项有限走法和 '+step.domains+' 个参数类型。'+step.abilities.join('、')+'。');
        for(const d of step.abilityDomains)line.append(' '+d.ability+' 的完整输入已签 '+d.accepted+'/'+d.total+'。');
        for(const side of ['player1','player2']){
          const value=step.observed?.[side]??unknown;
          line.append(' '+names[side]+'独胜 '+boundsLabel(value)+'，相对该手之前 '+(step.bestFor?.includes(side)?'0 个百分点':impactLabel(value,step.before?.[side]??unknown,side===step.side?'player1':'player2'))+'。');
        }
        for(const a of step.alternatives){
          const option=document.createElement('div');option.append(branchButton('回放 '+(a.ability==='Stimpack'?'兴奋剂':a.ability)+' · '+a.payment.map(k=>k.replace(/^player[12]-tactical-/,'战术卡 ')).join('、'),a.task,a.receipt,undefined,step.side));
          for(const side of ['player1','player2']){
            const value=a.bounds?.[side]??unknown;
            option.append(' '+names[side]+'独胜 '+boundsLabel(value)+'，相对这条路线的'+(names[step.kind]??step.kind)+' '+impactLabel(value,step.observed?.[side]??unknown,null)+'。');
          }
          line.append(option);
        }
        line.append(' ',branchButton('回到第 '+step.hand+' 手前自选操作',task,step.parent,undefined,step.side));body.append(line);
      }
      if(!r){
        body.append(['terminal','terminal_pending_ruling'].includes(report.status)?'这条路线在对手下一次行动前已结束。':'这条路线已验到第 '+report.through+' 手，还没有对手下一手的收据。');
        return;
      }
      const observed=r.options.find(o=>o.observed);
      body.append('选定第 '+report.selected+' 手后，第 '+r.hand+' 手首次由'+names[r.side]+'行动。');
      if(r.finiteTotal===null)body.append(' 这一步的完整原局菜单待核验。');
      else body.append(' 有限走法已签 '+r.finiteTried+'/'+r.finiteTotal+'。带参数的操作类型已有签名 '+r.domainsTried+'/'+r.domainsTotal+'；每种操作的不同走法分别计算。');
      if(r.grid){
        const g=r.grid;
        body.append(' 固定'+g.unit+'这套队形，'+g.entry+' 入场的 '+g.total.toLocaleString('zh-CN')+' 个平移坐标中，几何边界排除 '+g.excluded.toLocaleString('zh-CN')+' 个。保留 '+g.retained.toLocaleString('zh-CN')+' 个。本轮枚举已核对原走法及 '+g.through+' 个新坐标，尚有 '+((g.capacity??g.retained-1)-g.through).toLocaleString('zh-CN')+' 个待查。其中新坐标签收 '+(g.counts.verified??0)+' 个，拒绝 '+(g.counts.rejected??0)+' 个。');
      }
      if(r.grid?.samples?.length){
        const details=document.createElement('details'),title=document.createElement('summary');title.textContent='最近核验的具体坐标';details.append(title);
        for(const p of r.grid.samples){
          const line=document.createElement('div');
          line.append('第 '+p.rank+' 个 · 入场边 '+p.along/1000+' 英寸，向内 '+p.depth/1000+' 英寸。');
          if(p.status==='verified')line.append(' ',branchButton('回放这个位置',p.task,p.receipt,undefined,r.side));
          else line.append(p.status==='rejected'?'两次原裁判拒绝。'+(p.detail??p.code):'待查。');
          details.append(line);
        }
        body.append(details);
      }
      const spatial=observed.kind==='deploy',current=r.grid?.through??0;
      const target=spatial?Math.min(current+8,r.grid?(r.grid.capacity??r.grid.retained-1):Infinity):0;
      if(report.requestedThrough!==null&&report.requestedThrough!==undefined)
        body.append(' 已登记'+(spatial?'搜索到第 '+report.requestedThrough+' 个新坐标。':'核验有限走法。'));
      if((spatial&&target>current)||(!spatial&&(r.finiteTotal===null||r.finiteTried<r.finiteTotal))){
        const more=document.createElement('button');
        more.type='button';more.textContent=spatial?'将对手位置搜索推进到第 '+target+' 个新坐标':'核验对手菜单里的有限走法';
        more.onclick=async()=>{
          more.disabled=true;
          try{const b=await api('original-choice-opponent-budget',{root,task,parent:r.parent,through:target});
            more.textContent=spatial?'已登记到第 '+b.through+' 个新坐标':'已登记有限走法核验';
          }catch(error){more.disabled=false;more.textContent=error.message;}
        };
        body.append(' ',more);
      }
      if(!r.options.some(o=>o.bestFor.includes(r.side)))body.append(' 对手最强回应未知。');
      body.append(' ',branchButton('到第 '+(r.hand-1)+' 手后的原桌自选对手走法',task,r.parent,undefined,r.side));
      let reference=observed;
      const optionRows=document.createElement('div');
      if(r.options.length>1){
        const label=document.createElement('label'),select=document.createElement('select');
        label.append(' 对照走法 ',select);
        for(const o of r.options){
          const item=document.createElement('option');item.value=o.journal;item.textContent=description(o)+' · '+o.journal.slice(0,8);
          select.append(item);
        }
        select.value=reference.journal;
        select.onchange=()=>{reference=r.options.find(o=>o.journal===select.value);renderOptions();};
        body.append(label);
      }
      body.append(optionRows);
      function renderOptions(){
        optionRows.replaceChildren();
        for(const o of r.options){
          const line=document.createElement('div');
          line.append((o.observed?'这条续算实际走了':'同一棋面的另一走法')+' · '+description(o)+'。');
          if(o.bestFor.includes(r.side))line.append(' 对手独胜目标下已证明最优。');
          if(o.sampledChance)line.append(' 回放包含一组实际骰面。');
          for(const seat of ['player1','player2']){
            const value=o.bounds?.[seat]??unknown;
            const before=o.bestFor.includes(seat)?'0 个百分点':impactLabel(value,r.before?.[seat]??unknown,seat===r.side?'player1':'player2');
            const relative=o.hash===reference.hash?'0 个百分点':impactLabel(value,reference.bounds?.[seat]??unknown,null);
            line.append(' '+names[seat]+'独胜 '+boundsLabel(value)+'，相对行动前 '+before+'，相对所选基准 '+relative+'。');
          }
          line.append(' ',branchButton('回放第 '+r.hand+' 手的这项回应',o.task,o.journal,undefined,r.side));optionRows.append(line);
        }
      }
      renderOptions();
    }catch(error){body.textContent='读取对手行动失败。'+error.message;}
    finally{button.disabled=false;}
  };
  return box;
}

function liveOpeningReplies(root,entries){
  const box=document.createElement('div'),button=document.createElement('button'),rows=document.createElement('div');
  const paired=entries.length===2;
  button.type='button';button.textContent=paired?'查看两条路线并比较逐手记录':'查看这条路线的续算与回放';
  rows.setAttribute('aria-live','polite');box.append(button,rows);
  button.onclick=async()=>{
    button.disabled=true;rows.textContent='正在读取已签路线。';
    const results=await Promise.allSettled(entries.map(([,menu,r])=>api('original-reply',{root,placement:menu.placement,reply:r.receipt})));
    rows.replaceChildren();
    for(const [i,result] of results.entries()){
      const [label,menu,r]=entries[i],line=document.createElement('div');line.append(label+' ');
      if(result.status==='fulfilled'){
        line.append(branchButton('回放第 '+menu.hand+' 手的对手回应',result.value.task,r.receipt,undefined,menu.side),' ');
        renderReplyContinuation(line,menu,{journal:r.receipt,originalLine:result.value},root);
      }else line.append('读取失败。'+result.reason.message);
      rows.append(line);
    }
    if(paired&&results.every(r=>r.status==='fulfilled')){
      try{
        const tasks=results.map(r=>r.value.task),c=await api('original-reply-comparison',{root,tasks});
        const summary=document.createElement('p');
        summary.textContent='第 '+c.first+' 手固定同一对手回应，已逐手核对到第 '+c.matchedThrough+' 手。两条路线在这段的行动输入、回合时钟和已揭骰面一致。';
        rows.append(summary);
        if(c.localMenuKeys?.length){
          const first=c.localMenuKeys[0];
          rows.append(' 其中 '+c.localMenuKeys.length+' 手使用各自局面的菜单键，原裁判执行的固定动作相同（第 '+first.hand+' 手'+names[first.side]+(names[first.kind]??first.kind)+'）。');
        }
        if(c.difference){
          const d=c.difference,why={input:'行动输入不同',roll:'已揭骰面不同',chance_space:'骰路无法配对',clock:'回合时钟不同'};
          rows.append('第 '+d.hand+' 手'+why[d.reason]+'。');
          for(const [i,a] of d.actions.entries()){
            const clock=d.reason==='clock'?' · 第 '+a.clock.round+' 回合 '+a.clock.phase:'',dice=a.dice?' · 骰面 '+a.dice.join('、'):'';
            rows.append(' ',branchButton(entries[i][0]+' · '+description(a)+clock+dice,tasks[i],a.journal,undefined,a.side));
            if(a.path?.length||a.formation?.length){
              const geometry=document.createElement('details'),title=document.createElement('summary');
              title.textContent=entries[i][0]+'的路径和模型位置';geometry.append(title);
              if(a.entry)geometry.append('入场边 '+a.entry+'。');
              if(a.lead)geometry.append('领队 '+a.lead+'。');
              if(a.path?.length)geometry.append('路径 '+a.path.map(p=>'('+p.join(', ')+')').join(' → ')+' 英寸。');
              for(const model of a.formation??[])geometry.append(' '+model.model+' ('+model.x+', '+model.y+') 英寸，朝向 '+model.rotation+'°。');
              rows.append(geometry);
            }
            if(d.comparable){
              const other=d.actions[1-i];
              rows.append(crossedReplyButton(root,[tasks[i],tasks[1-i]],d.hand,entries[i][0],other,a.side,d.crossed?.[i]));
            }
          }
        }else rows.append(' 两条路线当前分别到第 '+c.heads.join('、')+' 手。');
        if(c.formationCoverage)rows.append(occupiedFormationPanel(c.formationCoverage,c.difference.actions[0].side,root));
        for(const [i,end] of (c.endings??[]).entries()){
          if(!end)continue;
          const winner=end.outcome==='draw'?'平局':names[end.outcome]?names[end.outcome]+'胜':'裁定未知';
          rows.append(' ',branchButton(entries[i][0]+' · 第 '+end.hand+' 手终判 · 人族 '+end.scores.player1+'∶'+end.scores.player2+' 神族 · '+winner,tasks[i],end.journal));
        }
        const eligible=results.map(r=>['queued','initializing','waiting_for_budget','running'].includes(r.value.status)&&!(r.value.recovery?.latestReceipt>r.value.recovery?.verifiedThrough));
        if(eligible.some(Boolean)){
          const targets=c.heads.map((h,i)=>h+(eligible[i]?8:0)),more=document.createElement('button');
          more.type='button';more.textContent='追加预算，分别搜至第 '+targets.join('、')+' 手';
          more.onclick=async()=>{
            more.disabled=true;
            try{const saved=await api('original-reply-pair-budget',{root,tasks,through:targets});more.textContent='已登记，目标分别为第 '+saved.through.join('、')+' 手';}
            catch(error){more.disabled=false;rows.append(' 预算登记失败。'+error.message);}
          };
          if(c.untilTerminal)rows.append(' 两条路线已登记分别续算至裁判判终。');
          else{
            const end=document.createElement('button');end.type='button';end.textContent='两条路线分别续算至裁判判终';
            end.onclick=async()=>{
              end.disabled=true;
              try{const saved=await api('original-reply-pair-budget',{root,tasks,untilTerminal:true});
                if(!saved.untilTerminal)throw Error('原局终局目标未登记');end.textContent='已登记分别续算至判终';more.hidden=true;
              }catch(error){end.disabled=false;rows.append(' 终局续算登记失败。'+error.message);}
            };rows.append(more,' ',end);
          }
        }
      }catch(error){rows.append(' 两条已签路线尚无法逐手比较。'+error.message);}
    }
    button.disabled=false;button.textContent=paired?'刷新两条路线的进度':'刷新这条路线的进度';
  };
  return box;
}

function openingReactionPanel(root,move,label,parentJournal){
  const box=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('div');
  const refresh=document.createElement('button');refresh.type='button';refresh.textContent='更新反应与续算';
  title.textContent=parentJournal?'查看第 '+move.hand+' 手的原裁判菜单与续算':label+' · '+move.unit+' ('+move.point.join(', ')+') 的入场反应';
  box.append(title,body,refresh);
  async function load(){
    refresh.disabled=true;
    try{
      const v=await api('original-opening-reaction',{root,placement:move.receipt});body.replaceChildren();
      if(!v.menus.length){body.append('已签入场反应，等待后台读取原裁判菜单。');return;}
      const branchLabel=new Map();
      for(const m of v.menus){
        if(parentJournal&&m.parent!==parentJournal)continue;
        const row=document.createElement('div'),heading=document.createElement('strong');
        const reached=branchLabel.get(m.parent);
        heading.textContent=(reached?'在'+reached+'之后，':'')+'第 '+m.hand+' 手 · '+names[m.side];
        row.append(heading,'。原菜单有 '+m.finite+' 个固定动作、'+m.domains+' 个参数域。');
        row.append(m.legal==null?' 合法输入总数待核，已执行 '+m.options.length+' 项。':' 已执行 '+m.options.length+'/'+m.legal+' 项。');
        if(m.scope==='successor'&&m.domainDetails?.length){
          const choices=document.createElement('ul');
          for(const d of m.domainDetails){
            const item=document.createElement('li'),ability=d.ability??names[d.kind]??d.kind;
            const extra=d.kind==='request_ancestral_wisdom_payment'?'（先申请费用减免）':'';
            item.textContent=ability+extra+(d.point?' · 自选桌面坐标':'')+(d.edge?' · 选择桌边':'')+
              (d.paymentChoices===null?'':' · 支付栏列出 '+d.paymentChoices+' 种组合');
            choices.append(item);
          }
          row.append(choices);
        }
        if(m.coordinates?.attempted)row.append(' 后台已检验 '+m.coordinates.attempted+' 个坐标与支付输入，取得 '+m.coordinates.distinct+' 种走法收据。');
        if(m.refusal){
          const reasons=[...new Set(m.refusal.failures.map(f=>f.detail))];
          row.append(' 两份原裁判均拒绝本局面列出的 '+m.refusal.failures.length+' 项输入。原因 '+reasons.join('、')+'。终局仍未知。');
        }
        const parent=m.bounds??{};
        for(const o of m.options){
          const name=o.ability??names[o.kind]??o.kind;
          const kind=name+(o.point?' ('+o.point.join(', ')+') 英寸':''),action=document.createElement('div');
          branchLabel.set(o.journal,names[m.side]+kind);
          action.append(branchButton('回放'+kind,o.replayJob??move.receipt,o.journal,undefined,m.side));
          if(o.paymentFor)action.append(' 为 '+o.paymentFor+' 申请费用减免。');
          if(o.paymentPriority)action.append(' '+names[o.paymentPriority]+' 首先取得支付反应权。');
          if(o.payment)action.append(o.payment.length?' 支付栏选牌 '+o.payment.map(cardInstanceName).join('、')+'。':' 支付栏选牌 0 张。');
          if(o.exhaustedCards?.length)action.append(' 实际耗竭 '+o.exhaustedCards.map(cardInstanceName).join('、')+'。');
          for(const seat of ['player1','player2']){
            const value=o.bounds?.[seat]??unknown;
            const change=m.legal===1?'0 个百分点':impactLabel(value,parent[seat]??unknown,m.side===seat?'player1':'player2');
            action.append(' '+names[seat]+'独胜 '+boundsLabel(value)+'，相对这手行动前 '+change+'。');
          }
          if(o.roll.total>1||!o.roll.outcomes.length){
            const mass=o.roll.outcomes.reduce((n,f)=>n+f.weight,0);
            action.append(o.roll.outcomes.length?' 该收据的骰面权重 '+mass+'/'+o.roll.total+'。':' 该骰路的概率质量待核。');
          }
          if(o.line?.task)action.append(' ',branchButton(m.scope==='successor'?'查看这步的终局续算':'查看这项回应的终局续算',o.line.task,o.line.journal??o.journal,undefined,m.side));
          if(o.bestFor?.length)action.append(' 在'+o.bestFor.map(s=>names[s]+'独胜').join('、')+'目标下已证最优。');
          row.append(action);
        }
        if(m.side!==move.side&&m.scope==='reaction'){
          if(!m.options.some(o=>o.bestFor?.includes(m.side)))row.append(' '+names[m.side]+'争取自身独胜的最强回应仍未知。');
          if(m.options.some(o=>!o.line?.task))row.append(' 已签回应正在登记终局续算。');
        }
        body.append(row);
      }
    }catch(error){body.textContent='读取原局反应失败。'+error.message;}
    finally{refresh.disabled=false;}
  }
  box.ontoggle=()=>{if(box.open&&!refresh.disabled&&!body.children.length&&!body.textContent)load();};
  refresh.onclick=load;
  return box;
}

function actionBoundText(q){
  const bound=q.direction==='lower'?'下界':'上界',aim=names[q.side]+'独胜率的'+bound;
  if(q.mode==='all_actions'||q.mode==='one_action'){
    const amount=q.openMenu||q.legal==null?'合法输入总数待核，已入图 '+q.listed+' 项。':'已核合法输入 '+q.legal+' 项。';
    return '第 '+q.hand+' 手由'+names[q.owner]+'选择。收紧'+aim+(q.mode==='all_actions'?'需要覆盖全部走法。':'需要找到一项能达到该界限的走法。')+amount;
  }
  if(q.mode==='one_outcome')return '收紧'+aim+'需核对第 '+q.hand+' 手各骰路的终局值。目前已记录的权重为 '+(q.total-q.missing)+'/'+q.total+'。';
  if(q.mode==='menu_pending')return '反推图在第 '+q.hand+' 手尚无可用的后继，'+aim+'仍待定。';
  if(q.mode==='terminal_ruling')return '该终局等待裁定，'+aim+'仍待定。';
  return null;
}

function entryReplyComparison(menu,side){
  const box=document.createElement('div'),select=document.createElement('select'),list=document.createElement('ul');
  const label=document.createElement('label');label.append('第 5 手比较基准 ',select);box.append(label,list);
  const name=action=>action.ability??names[action.kind]??action.kind;
  for(const action of menu.actions){
    const option=document.createElement('option');option.value=action.action;option.textContent=name(action);select.append(option);
  }
  const pass=menu.actions.find(action=>action.kind==='pass_reaction_family_window');
  if(pass)select.value=pass.action;
  function render(){
    const base=menu.actions.find(action=>action.action===select.value);
    list.replaceChildren();
    if(!base)return;
    for(const action of menu.actions){
      const item=document.createElement('li');
      const change=action.action===base.action?'0 个百分点':impactLabel(action.bounds[side],base.bounds[side],null);
      item.append(photonLink(name(action),action.scene,5),' · '+names[side]+'独胜 '+boundsLabel(action.bounds[side])+'，相对基准 '+change+'。');
      if(action.bestFor.includes(side))item.append(side==='player2'?' 已证此回应使神族独胜率最高。':' 已证此回应使人族独胜率最低。');
      if(action.line?.hand>5)item.append(' ',photonLink('查看第 '+action.line.hand+' 手',action.line.scene,action.line.hand));
      const next=action.next;
      if(next?.coordinateDomains||next?.coordinates.length){
        const details=document.createElement('details'),summary=document.createElement('summary');
        summary.textContent='第 '+next.hand+' 手'+(names[next.side]??'')+'的落点 · 已签 '+next.coordinates.length+' 项';
        details.append(summary);
        if(next.coordinateDomains)details.append('裁判有 '+next.domains+' 个参数域，其中 '+next.coordinateDomains+' 个可自选坐标。');
        if(next.legal==null)details.append('具体合法走法总数未知。');
        for(const candidate of next.coordinates){
          const p=document.createElement('p'),cost=candidate.payment?.length?' · 付牌 '+candidate.payment.map(cardInstanceName).join('、'):'';
          p.append(photonLink((candidate.ability??names[candidate.kind]??candidate.kind)+' ('+candidate.point.join(', ')+') 英寸'+cost,candidate.scene,next.hand),
            ' · '+names[side]+'独胜 '+boundsLabel(candidate.bounds[side])+'。');
          if(candidate.placed){
            const asset=candidate.placed;
            p.append(' 裁判在 ('+asset.point.join(', ')+') 英寸创建'+(asset.kind==='detection_aura'?'侦测标记':asset.kind)+'。');
            if(asset.exhausted.length)p.append(' 实际耗竭 '+asset.exhausted.map(cardInstanceName).join('、')+'。');
          }
          details.append(p);
        }
        details.append(photonLink('在此局面自选或比较落点',action.scene,5));item.append(details);
      }
      list.append(item);
    }
  }
  select.addEventListener('change',render);render();return box;
}

function entryBoundEvidence(pair){
  const box=document.createElement('details'),title=document.createElement('summary');
  title.textContent='这两个部署的独胜区间算到了哪一步';box.append(title);
  for(const [location,label] of [[pair.selected,'所选部署'],[pair.reference,'比较部署']]){
    const proof=location.proof;if(!proof)continue;
    const row=document.createElement('div');
    row.append(label+' ('+location.point.join(', ')+') 英寸。入场反应已签 '+proof.signed+' 条，进入反推图 '+proof.published+' 条，同版独立复算 '+proof.audited+' 条。');
    const menu=location.revisedMenu;
    if(menu){
      const coverage=menu.legal==null?menu.signed+' 项，合法总数待核':menu.signed+'/'+menu.legal+' 项';
      row.append(' 修订裁判 '+menu.version+' 第 5 手神族回应已签 '+coverage+'。 ',
        photonLink('回到修订局选择回应',menu.scene,4));
      if(menu.forcedHandoff)row.append(' 第 4 手只有让过，无须掷骰。走过这一步，双方最终独胜率各变化 0 个百分点。');
      if(menu.actions.length)row.append(entryReplyComparison(menu,perspective.value));
    }
    const side=perspective.value,queries=proof.queries.filter(q=>q.side===side);
    if(queries.length){
      const list=document.createElement('ul');
      for(const q of queries){
        const item=document.createElement('li');item.textContent=actionBoundText(q);
        list.append(item);
      }
      row.append(list);
      for(const q of new Map(queries.map(q=>[q.parent,q])).values())
        row.append(branchButton('在原桌选择第 '+q.hand+' 手'+names[q.owner]+'回应',location.placement,q.parent,undefined,q.owner));
    }
    box.append(row);
  }
  return box;
}

function matchedEntryReactions(root,selected,reference){
  const box=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('div');
  const refresh=document.createElement('button');
  title.textContent='比较两个部署下的同一入场反应';
  refresh.type='button';refresh.textContent='更新回应比较';
  async function load(){
    refresh.disabled=true;
    try{
      const v=await api('original-opening-reaction',{root,placement:selected.receipt,reference:reference.receipt});
      body.replaceChildren(entryBoundEvidence(v));
      if(v.status==='awaiting_menus'){body.append('等待两处部署的原裁判菜单与交权收据。');return;}
      if(v.status==='different_handoff'){body.append('两处部署在对手取得反应权之前经过了不同的行动。');return;}
      body.append('第 '+v.hand+' 手由'+names[v.side]+'回应。两处合法输入分别为 '+v.legal.join('、')+' 项，已核对共同输入 '+v.choices.length+' 项。');
      if(!v.complete)body.append(' 其余输入仍在核对。');
      for(const choice of v.choices){
        const line=document.createElement('div'),label=document.createElement('strong');
        label.textContent=choice.ability??names[choice.kind]??choice.kind;
        line.append(label);
        if(choice.source)line.append(' · '+cardInstanceName(choice.source));
        const cards=choice.parameters.paymentCardInstanceIds;
        if(cards)line.append(cards.length?' · 付牌 '+cards.map(cardInstanceName).join('、'):' · 支付栏选牌 0 张');
        for(const [slot,caption] of [['selected','所选部署'],['reference','比较部署']]){
          const location=v[slot],branch=choice[slot],row=document.createElement('div');
          row.append(branchButton(caption+' ('+location.point.join(', ')+') 英寸 · 回放回应',location.placement,branch.journal,undefined,v.side));
          for(const seat of ['player1','player2'])row.append(' '+names[seat]+'独胜 '+boundsLabel(branch.bounds?.[seat]??unknown)+'。');
          row.append(branch.bestFor.includes(v.side)?' 已证为对手争取独胜的最优回应。':' 该回应对对手是否最优仍未知。');
          const nextMenu=branch.nativeNext;
          if(nextMenu?.coordinates.length){
            const space=document.createElement('details'),heading=document.createElement('summary');
            heading.textContent='第 '+nextMenu.hand+' 手 · '+nextMenu.domains+' 个原裁判参数域，其中 '+nextMenu.coordinates.length+' 个允许自选坐标';
            space.append(heading);
            for(const d of nextMenu.coordinates){
              const line=document.createElement('div');
              line.textContent=(d.ability??names[d.kind]??d.kind)+(d.kind==='request_ancestral_wisdom_payment'?'（申请费用减免）':'')+
                (d.paymentChoices==null?'':' · 支付栏 '+d.paymentChoices+' 种组合');
              space.append(line);
            }
            const budget=nextMenu.budget;
            space.append(' 后台已试 '+budget.attempted+' 组坐标及支付输入，原裁判签收 '+budget.accepted+' 组。');
            if(nextMenu.rejected?.length){
              const rejected=document.createElement('details'),why=document.createElement('summary');
              why.textContent='查看最近 '+nextMenu.rejected.length+' 组被拒的输入';rejected.append(why);
              for(const sample of nextMenu.rejected){
                const item=document.createElement('div'),ability=sample.ability??names[sample.kind]??sample.kind;
                const reason=sample.reason==='MODEL_BASE_GEOMETRY_PLACEMENT_OUTSIDE_BATTLEFIELD'?'模型底座超出战场边界':sample.reason;
                const route=sample.kind==='request_ancestral_wisdom_payment'?'（申请费用减免）':'';
                item.textContent=ability+route+' ('+sample.point.join(', ')+') 英寸 · '+reason;rejected.append(item);
              }
              space.append(rejected);
            }
            space.append(branchButton('在此棋面自选走法',location.placement,branch.journal,undefined,nextMenu.side));
            if(nextMenu.samples?.length){
              const label=document.createElement('label'),select=document.createElement('select'),value=document.createElement('div');
              label.append('已签坐标走法 ',select);
              for(const [i,s] of nextMenu.samples.entries()){
                const cost=s.payment?.length?' · '+s.payment.map(cardInstanceName).join('、'):'';
                const ability=s.paymentFor?s.paymentFor+'（申请费用减免）':s.ability??names[s.kind]??s.kind;
                select.append(new Option(ability+' ('+s.point.join(', ')+') 英寸'+cost,String(i)));
              }
              function showSample(){
                const s=nextMenu.samples[Number(select.value)];
                value.replaceChildren(branchButton('回放所选坐标走法',s.job,s.journal,undefined,nextMenu.side));
                for(const side of ['player1','player2'])value.append(' '+names[side]+'独胜 '+boundsLabel(s.bounds?.[side]??unknown)+'。');
              }
              select.onchange=showSample;showSample();space.append(label,value);
            }
            row.append(space);
          }
          if(branch.queries){
            const side=perspective.value,q=branch.queries.filter(input=>input.side===side);
            const proof=document.createElement('details'),heading=document.createElement('summary');
            heading.textContent=names[side]+'独胜率相对此次回应前的变化 · '+impactLabel(branch.bounds[side],branch.before[side],side===v.side?'player1':'player2');
            proof.append(heading);
            for(const input of q){
              const note=actionBoundText(input);if(note){const p=document.createElement('div');p.textContent=note;proof.append(p);}
            }
            for(const next of new Map(q.filter(r=>r.parent).map(r=>[r.parent,r])).values())
              proof.append(branchButton('打开第 '+next.hand+' 手待算局面',root,next.parent,undefined,next.owner));
            row.append(proof);
          }
          const progress=branch.line;
          if(branch.refusal&&progress?.status!=='referee_rejected'){
            row.append(' 第 '+(v.hand+1)+' 手原裁判拒绝全部菜单输入（'+branch.refusal.join('、')+'）。后续胜负未知。');
          }else{
            row.append(' ',nativeContinuation(root,{parent:branch.parent,action:branch.action},branch));
            const next=branch.first;
            if(next){
              const move=(next.unit?next.unit+' ':'')+(next.ability??names[next.kind]??next.kind);
              const point=next.point?' ('+next.point.join(', ')+') 英寸':'';
              row.append(' ',branchButton('第 '+next.hand+' 手 · '+names[next.side]+' · '+move+point,progress.task,next.journal,undefined,next.side));
            }
            if(progress?.scores)row.append(' 这条路线第 '+progress.round+' 回合，人族 '+progress.scores.player1+'∶'+progress.scores.player2+' 神族。');
            if(progress?.status==='terminal')row.append(' 本线'+(progress.winner==='draw'?'判平':names[progress.winner]+'胜')+'。');
          }
          if(branch.revisedReply&&!branch.revised){
            const reply=branch.revisedReply,seat=perspective.value,detail=document.createElement('div');
            detail.append('裁判 '+reply.version+' 同一前态已签出此回应。'+names[seat]+'独胜 '+boundsLabel(reply.bounds[seat])+
              '，相对回应前 '+impactLabel(reply.bounds[seat],reply.before[seat],seat===v.side?'player1':'player2')+'。 ',
              photonLink('回看修订局第 5 手',reply.scene,5));
            if(reply.line?.hand>5)detail.append(' · ',photonLink('续算至第 '+reply.line.hand+' 手',reply.line.scene,reply.line.hand));
            row.append(detail);
          }
          if(branch.revised){
            const r=branch.revised;
            const detail=document.createElement('div');
            detail.append('裁判 '+r.version+' 复验同一部署和回应。第 7 手护甲骰为 '+r.dice.join('、')+
              '，这一有序骰面的权重为 '+r.weight+'/'+r.total+'。第 8 手渡鸦受到 '+r.damage+' 点伤害。 ',
              photonLink('回看修订局第 5 手',r.reactionScene,5),' · ',photonLink('查看第 8 手结算',r.scene,8));
            if(r.bounds){
              const seat=perspective.value;
              for(const [title,step] of [['首部署',r.bounds.deployment],['神族回应',r.bounds.response]]){
                const p=document.createElement('div');p.textContent='修订局 · '+title+'后'+names[seat]+'独胜 '+boundsLabel(step.after[seat])+
                  '，相对这步之前 '+impactLabel(step.after[seat],step.before[seat],seat===step.owner?'player1':'player2')+'。';
                if(title==='神族回应')p.append(step.bestFor?.includes(seat)?' 此回应对该席独胜目标已证最优。':' 最强回应仍待证。');
                detail.append(p);
              }
            }else detail.append(' 修订局终局独胜率未知，等待同版复算。');
            if(r.line?.hand>8)detail.append(' ',photonLink('查看修订分支第 '+r.line.hand+' 手',r.line.scene,r.line.hand),
              ' · 第 '+r.line.round+' 回合，人族 '+r.line.scores.player1+'∶'+r.line.scores.player2+' 神族。'+(r.line.terminal?'这一条分支已判终。':''));
            if(r.armour)detail.append(' 已按本部署实算 '+r.armour.covered+'/'+r.armour.total+' 组骰面。');
            row.append(detail);
          }
          line.append(row);
        }
        const leftArmour=choice.selected.revised?.armour,rightArmour=choice.reference.revised?.armour;
        if(leftArmour&&rightArmour){
          const rightRows=new Map(rightArmour.rows.map(row=>[row[0],row]));
          const shared=leftArmour.rows.filter(row=>rightRows.has(row[0])).sort((a,b)=>a[0].localeCompare(b[0]));
          if(shared.length){
            const label=document.createElement('label'),select=document.createElement('select'),outcome=document.createElement('span');
            let less=0,equal=0,more=0;
            for(const left of shared){
              const right=rightRows.get(left[0]);
              if(left[1]<right[1])less++;else if(left[1]>right[1])more++;else equal++;
            }
            const summary=document.createElement('p');
            summary.textContent='逐面比较渡鸦本次所受伤害。所选部署受伤较少 '+less+'/216，相同 '+equal+'/216，较多 '+more+'/216，待算 '+(216-shared.length)+'/216。';
            line.append(summary);label.textContent='选择同一组护甲骰（已核 '+shared.length+'/216） ';
            for(const row of shared){const option=document.createElement('option');option.value=row[0];option.textContent=[...row[0]].join('、');select.append(option);}
            const show=()=>{const left=shared[select.selectedIndex],right=rightRows.get(left[0]);
              outcome.textContent=' 所选部署受 '+left[1]+' 伤、剩 '+left[2]+' 生命。比较部署受 '+right[1]+' 伤、剩 '+right[2]+' 生命。';};
            const recorded=choice.selected.revised.dice.join('');if(rightRows.has(recorded)&&shared.some(r=>r[0]===recorded))select.value=recorded;
            select.onchange=show;show();label.append(select,outcome);line.append(label);
          }
        }
        for(const seat of ['player1','player2']){
          const change=impactLabel(choice.selected.bounds?.[seat]??unknown,choice.reference.bounds?.[seat]??unknown,null);
          line.append(' 同一回应下，所选部署相对比较部署的'+names[seat]+'独胜率变化为'+change+'。');
        }
        body.append(line);
      }
    }catch(error){body.textContent='读取回应比较失败。'+error.message;}
    finally{refresh.disabled=false;}
  }
  box.append(title,body,refresh);
  box.ontoggle=()=>{if(box.open&&!refresh.disabled&&!body.textContent)load();};
  refresh.onclick=load;
  return box;
}

function openingReplyOptions(lines){
  const groups=new Map(),labels=['所选部署','比较部署'];
  for(const [i,line] of lines.entries())for(const r of line.menu?.replies??[]){
    if(!groups.has(r.match))groups.set(r.match,[[],[]]);
    groups.get(r.match)[i].push([labels[i],line.menu,r]);
  }
  const options=[];
  for(const [key,[left,right]] of groups){
    if(left.length===1&&right.length===1)options.push({key,entries:[left[0],right[0]]});
    else for(const entry of [...left,...right])options.push({key:entry[2].receipt,entries:[entry]});
  }
  return options;
}
function replyCoverageDetails(label,coverage){
  const box=document.createElement('details'),title=document.createElement('summary');
  const edges=coverage.domains.flatMap(d=>d.edges),covered=edges.filter(e=>e.signed>0).length;
  title.textContent=label+'的原裁判菜单覆盖'+(edges.length?' · '+coverage.witnessedDeployDomains+'/'+coverage.totalDeployDomains+
    ' 个分队、'+covered+'/'+edges.length+' 组分队与入场边已有签收':'');
  box.append(title);
  for(const f of coverage.finite){
    const p=document.createElement('p');
    p.textContent=(names[f.kind]??f.kind)+(f.unit?' · '+f.unit:'')+(f.signed?'，已有动作收据':'，待取得动作收据');
    box.append(p);
  }
  for(const d of coverage.domains){
    const p=document.createElement('p');
    p.textContent=[d.unit,d.ability??names[d.kind]??d.kind].filter(Boolean).join(' · ')+'。';
    if(d.edges.length){
      for(const e of d.edges){
        const state=e.signed?'已签 '+e.signed+' 个具体输入':e.attempted?'尚无已签落点':'尚无尝试记录';
        p.append(' '+e.entry+' '+state+'，自动尝试 '+e.attempted+' 次，其中裁判拒绝 '+e.rejected+' 次'+
          (e.chancePending?'、等待骰子 '+e.chancePending+' 次':'')+'。');
      }
    }else p.append(' 已签 '+d.signed+' 个具体输入。');
    box.append(p);
  }
  if(edges.length)box.append('同一入场边的其他落点、路径与队形仍待核验。');
  return box;
}
function signedOpeningReplyPicker(root,selected,reference){
  const box=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('div');
  const refresh=document.createElement('button');
  title.textContent='选择已签的对手回应，查看胜率和回放';refresh.type='button';refresh.textContent='刷新对手回应';
  box.append(title,body,refresh);
  const placements=[selected];
  if(reference?.parent===root&&reference.kind==='deploy'&&reference.receipt!==selected.receipt)placements.push(reference);
  const query=new URLSearchParams(location.search),hint=query.get('reply');
  const linked=query.get('opening')===selected.action&&(!query.has('against')||query.get('against')===reference?.action)&&
    /^[a-f0-9]{64}$/.test(hint??'')?hint:null;
  let chosen=null,baseline=null,loaded=false;
  async function load(){
    if(refresh.disabled)return;
    refresh.disabled=true;
    try{
      const data=await api('original-opening-menus',{root,placements:placements.map(({action,receipt})=>({action,receipt}))});
      body.replaceChildren();loaded=true;
      for(const [i,line] of data.lines.entries()){
        const menu=line.menu,label=i?'比较部署':'所选部署',p=document.createElement('p');
        if(!menu)p.textContent=label+'尚无已签的对手回应菜单。';
        else{
          p.textContent=label+(menu.finish?'在第 '+(menu.hand-1)+' 手选择结束激活，':'后，')+'第 '+menu.hand+' 手由'+names[menu.side]+'回应。已签 '+menu.replies.length+' 个具体输入。';
          if(menu.finite!=null)p.append('原裁判菜单含 '+menu.finite+' 项固定动作、'+menu.domains+' 个参数域。');
        }
        body.append(p);
        if(menu?.coverage)body.append(replyCoverageDetails(label,menu.coverage));
      }
      const options=openingReplyOptions(data.lines);
      if(linked&&!chosen){
        const requested=options.find(o=>o.entries.some(e=>e[2].receipt===linked));
        if(requested)chosen=requested.key;
        else body.append('指定的回应收据尚未出现在这组部署的已签菜单中。');
      }
      if(!options.length)return;
      const primary=document.createElement('select'),against=document.createElement('select'),result=document.createElement('div');
      const first=document.createElement('label'),second=document.createElement('label');
      first.append('对手走法 ',primary);second.append('同一局面的回应基准 ',against);against.add(new Option('行动前',''));
      const captions=options.map(({entries})=>(entries.length===1&&placements.length===2?entries[0][0]+' · ':'')+description(entries[0][2]));
      for(const [i,o] of options.entries()){
        const label=captions.indexOf(captions[i])!==captions.lastIndexOf(captions[i])?captions[i]+' · '+o.key.slice(0,8):captions[i];
        primary.add(new Option(label,o.key));against.add(new Option(label,o.key));
      }
      primary.value=options.some(o=>o.key===chosen)?chosen:options[0].key;
      against.value=options.some(o=>o.key===baseline)?baseline:'';
      body.append(first,' ',second,result);
      function show(){
        chosen=primary.value;baseline=against.value;result.replaceChildren();
        const {entries}=options.find(o=>o.key===chosen),alt=options.find(o=>o.key===baseline);
        const params=entries[0][2].parameters;
        if(params){
          const geometry=document.createElement('p'),point=m=>'('+(m.xMilliInches/1000)+', '+(m.yMilliInches/1000)+') '+(m.rotationDegrees??0)+'°';
          geometry.textContent=entryDescription(params)+'。领队 '+params.leadingModelId+' 路径 '+params.path.map(point).join(' → ')+'。';
          for(const m of params.placements)geometry.append(' '+m.modelId+' '+point(m)+'。');
          result.append(geometry);
        }
        for(const [label,menu,r] of entries){
          const other=alt?.entries.find(e=>e[1].parent===menu.parent)?.[2],row=document.createElement('p');row.append(label+'。');
          for(const side of ['player1','player2']){
            const value=r.bounds?.[side]??unknown;
            const change=r.bestFor.includes(side)?'0 个百分点':impactLabel(value,menu.before?.[side]??unknown,side===menu.side?'player1':'player2');
            row.append(names[side]+'独胜 '+boundsLabel(value)+'，相对回应前 '+change+'。');
            if(alt)row.append('相对回应基准 '+(!other?'该基准在此局面尚无收据':other.receipt===r.receipt?'0 个百分点':impactLabel(value,other.bounds?.[side]??unknown,null))+'。');
            if(r.bestFor.includes(side))row.append('已证为该独胜目标下的最优回应。');
          }
          if(!r.bestFor.length)row.append('最强回应未知。');
          if(r.valueStatus!=='audited')row.append(r.valueStatus==='awaiting_audit'?'等待同版独立复算。':'这项已签回应等待纳入整图。');
          result.append(row);
        }
        if(entries.length===2)for(const side of ['player1','player2']){
          result.append('固定此回应，所选部署相对比较部署的'+names[side]+'独胜率变化 '+
            impactLabel(entries[0][2].bounds?.[side]??unknown,entries[1][2].bounds?.[side]??unknown,null)+'。');
        }
        result.append(liveOpeningReplies(root,entries));
      }
      primary.onchange=against.onchange=show;show();
    }catch(error){body.textContent='读取对手回应失败。'+error.message;loaded=false;}
    finally{refresh.disabled=false;}
  }
  box.ontoggle=()=>{if(box.open&&!loaded)load();};refresh.onclick=load;
  if(linked)box.open=true;
  return box;
}
function deskOpeningChoice(root,row){
  const proof=row?.originalDraft,choice=row?.nativeChoice;
  if(root&&proof?.parent===root&&row.kind==='deploy'&&proof.receipt){
    if(choice?.action===proof.action&&choice.receipt===proof.receipt)return choice;
    return {parent:root,action:proof.action,receipt:proof.receipt,kind:row.kind,unit:row.unit,side:row.side,point:row.point};
  }
  return choice;
}

function showCommonOpeningReplies(root,selected,reference,choices=[],before=null){
  if(!root||selected?.parent!==root||selected.kind!=='deploy'){commonPanel.hidden=true;return;}
  const menus=selected.opponentMenus??[],others=reference?.opponentMenus??[];
  const key=JSON.stringify([root,perspective.value,selected.action,reference?.action,menus,others,selected.ownFollowup,reference?.ownFollowup,selected.forcedOpening,reference?.forcedOpening,selected.openingDecision,reference?.openingDecision,selected.formationKeys,reference?.formationKeys,choices.map(c=>c.action),before]);
  if(!commonPanel.hidden&&commonPanel.dataset.key===key)return;
  commonPanel.hidden=false;commonPanel.dataset.key=key;
  const heading=document.createElement('summary');heading.textContent='部署后的对手回应与胜率比较';
  commonPanel.replaceChildren(heading,signedOpeningReplyPicker(root,selected,reference),deploymentBoundaryDetails(root,selected.action));
  for(const [label,move] of [['所选部署',selected],['比较部署',reference]]){
    if(move?.entryReaction==='reserve_entered_non_entry'&&(move===selected||move.action!==selected.action))
      commonPanel.append(openingReactionPanel(root,move,label));
  }
  if(selected.entryReaction==='reserve_entered_non_entry'&&reference?.entryReaction===selected.entryReaction&&
    reference.parent===root&&selected.unit===reference.unit&&selected.side===reference.side&&selected.action!==reference.action)
    commonPanel.append(matchedEntryReactions(root,selected,reference));
  const formations=formationComparison(root,selected,reference,choices,before);
  if(formations)commonPanel.append(formations);
  for(const [label,move] of [['所选部署',selected],['比较部署',reference]]){
    const path=move?.forcedOpening??move?.openingDecision;
    if(!path||label==='比较部署'&&selected.action===reference?.action)continue;
    const line=document.createElement('details'),title=document.createElement('summary');
    const position=label+' · '+move.unit+' ('+move.point.join(', ')+') 英寸';
    title.textContent=path.steps.length?position+'后连续 '+path.steps.length+' 手只有一种走法，双方独胜率变化均为 0 个百分点':
      position+'后第 '+path.hand+' 手由'+names[path.side]+'选择';
    line.append(title);
    if(move.entryReaction==='reserve_entered_non_entry')line.append(' 从非己方入场边进场，裁判开启预备队入场反应窗口。');
    for(const s of path.steps)line.append(' ',branchButton('第 '+s.hand+' 手 · '+names[s.side]+' · '+(names[s.kind]??s.kind),root,s.receipt));
    const next=path.menu==='terminal'?'查看终判':'查看第 '+path.hand+' 手'+(names[path.side]??'')+'菜单';
    line.append(' ',branchButton(next,root,path.through,undefined,path.side));
    if(path.menu!=='terminal')line.append(' 该局面合法输入 '+(path.legal??'未知')+'，已执行 '+path.tried+' 项。');
    if(path.openingMenu){
      const menu=path.openingMenu,domains=menu.domains.map(d=>d.ability??names[d.kind]??d.kind);
      line.append(' 原裁判列出 '+menu.finite+' 个固定动作、'+domains.length+' 个参数域'+(domains.length?'（'+domains.join('、')+'）':'')+'。');
      for(const r of path.responses){
        const choice=document.createElement('div');
        const edge=r.edgeSide?' · 对手本回合禁从'+({left:'左',right:'右',top:'上',bottom:'下'}[r.edgeSide]??r.edgeSide)+'边入场':'';
        choice.append(branchButton('回放'+(r.ability??names[r.kind]??r.kind)+edge,root,r.receipt),
          ' 人族独胜 '+boundsLabel(r.bounds.player1)+'，神族独胜 '+boundsLabel(r.bounds.player2)+'。');
        if(r.totalWeight>1)choice.append(' 该骰路权重 '+r.weight+'/'+r.totalWeight+'。');
        choice.append(' ',nativeContinuation(root,{parent:path.through,action:r.action},{journal:r.receipt,line:r.line}));
        line.append(choice);
      }
    }
    line.append(' 此处人族独胜 '+boundsLabel(path.bounds.player1)+'，神族独胜 '+boundsLabel(path.bounds.player2)+'。');
    commonPanel.append(line);
  }
  for(const [label,move] of [['所选部署',selected],['比较部署',reference]]){
    const own=move?.ownFollowup;if(!own)continue;
    commonPanel.append(label+'后仍由'+names[own.menu.side]+'处理自己的选择。该手有 '+own.menu.finite+' 个固定动作、'+own.menu.domains+' 个参数域，后台已登记原局续算。 ',
      branchButton('打开'+label+'后的己方菜单',root,own.menuParent,undefined,own.menu.side));
  }
  if(reference?.parent!==root||reference.kind!=='deploy'){
    commonPanel.append('在上方比较框选择另一项已核验的首部署。');return;
  }
  if(!menus.length||!others.length){
    return;
  }
  commonPanel.append('所选 '+selected.unit+' ('+selected.point.join(', ')+') 英寸，比较 '+reference.unit+' ('+reference.point.join(', ')+') 英寸。');
  function describe(menu){
    return '第 '+menu.hand+' 手回应前'+(menu.finish?'己方结束了本次激活':'直接轮到对手')+'。该菜单有 '+menu.finite+' 个离散动作、'+menu.domains+' 个参数域，当前已验 '+menu.replies.length+' 个具体输入。';
  }
  function showLine(label,menu,r){
    const line=document.createElement('div');
    line.append(label+'。'+describe(menu)+' 人族独胜 '+boundsLabel(r.player1)+'，神族独胜 '+boundsLabel(r.player2)+'。 ',
      branchButton('回放该回应',root,r.receipt,undefined,menu.side));
    const best=r.bestFor??[],responding=menu.side,other=responding==='player1'?'player2':'player1';
    function standing(side){
      if(best.includes(side))return '这手已证最优';
      const beaten=menu.replies.some(p=>p!==r&&(side===responding?order(p[side][0],r[side][1])>0:order(p[side][1],r[side][0])<0));
      return beaten?'已有更优回应':'这手最优性待证';
    }
    line.append(' '+names[responding]+'压低'+names[other]+'独胜率时，'+standing(other)+'。争取自身独胜时，'+standing(responding)+'。');
    for(const s of r.roundScores)line.append(' ',branchButton('第 '+s.round+' 回合 · 第 '+s.hand+' 手 '+s.scores.player1+'∶'+s.scores.player2,root,s.journal));
    if(r.line){
      const head=r.line,verdict=head.terminal?names[head.outcome]?names[head.outcome]+'胜':head.outcome==='draw'?'平局':'胜负未知':'已验至';
      line.append(' ',branchButton((head.terminal?'已验终局 · ':'')+verdict+' · 第 '+head.hand+' 手 '+head.scores.player1+'∶'+head.scores.player2,root,head.journal));
      if(head.frontier){
        const f=head.frontier;
        line.append(' 从终场回查，第 '+f.hand+' 手由'+names[f.side]+'选择。完整合法输入 '+(f.legal??'未知')+'，已走 '+f.tried+' 项，双方独胜率均确定 '+f.exact+' 项。 ',
          branchButton('比较第 '+f.hand+' 手',root,f.child,f.step,f.side));
      }
    }else if(r.continuation)line.append(' 后台已登记续算，本批搜索图尚无这项回应的后继收据。');
    if(r.deepest&&r.deepest.hand>(r.line?.hand??menu.hand)){
      line.append(' 同一回应的另一条已签后续可达第 '+r.deepest.hand+' 手。 ',
        branchButton('从部署回放这条后续',root,r.deepest.journal));
    }
    return line;
  }
  let count=0;
  for(const a of menus)for(const b of others)for(const r of a.replies){
    const peers=b.replies.filter(p=>p.input===r.input);
    if(peers.length!==1||a.replies.filter(p=>p.input===r.input).length!==1)continue;
    const peer=peers[0],detail=document.createElement('details'),title=document.createElement('summary');
    title.textContent=r.kind==='pass'?'对手让过':r.kind==='deploy'?'对手部署 '+r.unit+' ('+r.point.join(', ')+') 英寸':r.kind;
    detail.append(title);
    if(r.parameters){
      const p=r.parameters,geometry=document.createElement('p');
      const location=m=>'('+(m.xMilliInches/1000)+', '+(m.yMilliInches/1000)+') '+(m.rotationDegrees??0)+'°';
      const team=p.placements.filter(m=>m.modelId!==p.leadingModelId).map(m=>m.modelId+' '+location(m));
      title.textContent+=' · '+p.leadingModelId+(team.length?' · '+team[0]:'');
      geometry.textContent='入口 '+p.entrySegmentId+'，沿边 '+(p.entryAlongEdgeMilliInches/1000)+' 英寸。领队路径 '+
        p.path.map(location).join(' → ')+(team.length?'。队员 '+team.join('、'):'')+'。坐标单位为英寸。';
      detail.append(geometry);
    }
    const verified=(menu,reply,other)=>(menu.sharedDeployments??[]).some(t=>t.status==='verified'&&t.reply===reply.receipt&&t.sourceReply===other.receipt&&t.input===reply.input);
    if(verified(a,r,peer)||verified(b,peer,r))detail.append('后台已把这一套神族走法放到另一首部署重新执行，两个局面的原裁判收据可分别回放。');
    detail.append(showLine('所选部署',a,r),showLine('比较部署',b,peer),
      '固定此回应后，所选部署相对比较部署的独胜率变化。人族 '+impactLabel(r.player1,peer.player1,null)+'，神族 '+impactLabel(r.player2,peer.player2,null)+'。');
    detail.append(liveOpeningReplies(root,[['所选部署',a,r],['比较部署',b,peer]]));
    commonPanel.append(detail);count++;
  }
  if(!count)commonPanel.append('这两个首部署尚无可成对核验的相同回应。');
  else commonPanel.append('已匹配 '+count+' 对具体回应。各回合比分来自对应路线。首部署整体独胜率还取决于其他合法走法和骰路。');
}
const finitePanel=document.createElement('details');finitePanel.hidden=true;commonPanel.after(finitePanel);
function finiteCoverage(legal,tried,exact){
  return '原裁判共 '+legal+' 种合法走法，已执行 '+tried+'/'+legal+'，未试 '+(legal-tried)+' 种。'+
    (exact==null?'':'双方独胜率已确定 '+exact+'/'+legal+'。');
}
function appendCoordinateReplies(box,v,side){
  const details=document.createElement('details'),label=document.createElement('summary'),content=document.createElement('div');
  label.textContent='比较不同落点后的对手回应';details.append(label,content);box.append(details);
  let loaded=false;
  details.ontoggle=async()=>{
    if(!details.open||loaded)return;
    loaded=true;content.textContent='正在读取两条路线的裁判收据…';
    try{
      const data=await api('original-coordinate-replies',{root:v.graphRoot,parent:v.journal});
      content.replaceChildren();
      if(!data.pairs.length)content.textContent='这个局面还没有已对照的回应。';
      for(const p of data.pairs){
        const note=document.createElement('p'),table=document.createElement('table'),header=document.createElement('tr');
        note.textContent='固定第 '+(p.lines[0].hand-1)+' 手结束激活，第 '+p.lines[0].hand+' 手由'+names[p.lines[0].side]+'选择。两处落点已核对 '+p.common+' 种均能执行的相同回应。';
        const b=p.budget;if(b)note.append(' 本批 '+b.candidates+' 组完整输入在两边各试一次，已试 '+b.attempted+'/'+b.total+'。原菜单有 '+b.units.length+' 个可部署分队，其中 '+b.commonUnits.length+' 个已有两边都合法的部署。完整落点与队形总数未知。');
        const first=document.createElement('th');first.textContent='对手的完整输入';header.append(first);
        for(const line of p.lines){
          const th=document.createElement('th');th.append(branchButton((line.ability??'落点')+' ('+line.point.join(', ')+')',line.job,line.parent,undefined,line.side));
          header.append(th);
        }
        const change=document.createElement('th');change.textContent='相同回应下右侧比左侧的独胜率变化';header.append(change);
        table.append(header);
        for(const input of p.inputs){
          const tr=document.createElement('tr'),key=document.createElement('td'),par=input.parameters??{},end=par.path?.at(-1);
          key.textContent=[names[input.kind]??input.kind,input.unit,par.entrySegmentId,end?'('+end.xMilliInches/1000+', '+end.yMilliInches/1000+')':null].filter(Boolean).join(' · ');
          if(par.placements?.length)key.append(' · '+par.placements.map(m=>m.modelId+' ('+m.xMilliInches/1000+', '+m.yMilliInches/1000+')').join('、'));
          tr.append(key);
          for(const outcome of input.outcomes){
            const td=document.createElement('td');
            if(outcome?.receipt){
              td.append(branchButton(names[side]+'独胜 '+boundsLabel(outcome.bounds[side]),outcome.task,outcome.receipt,undefined,side));
              if(v.opening?.[side])td.append(' 相对首部署前 '+impactLabel(outcome.bounds[side],v.opening[side],null));
              const head=outcome.continuation;if(head?.journal)td.append(' ',branchButton('续算至第 '+head.hand+' 手',outcome.task,head.journal,undefined,side));
            }
            else td.textContent=outcome?({source_input_absent:'菜单未提供该输入',rejected:'裁判拒绝',chance_pending:'骰路待算'}[outcome.status]??outcome.status):'待试';
            tr.append(td);
          }
          const delta=document.createElement('td'),[left,right]=input.outcomes;
          delta.textContent=left?.bounds&&right?.bounds?impactLabel(right.bounds[side],left.bounds[side],null):'等待两边的回应收据';
          tr.append(delta);table.append(tr);
        }
        content.append(note,table);
      }
    }catch(error){loaded=false;content.textContent=error.message;}
  };
}

function appendFiniteSearch(box,v,coverageText){
  const root=v.graphRoot,parent=v.journal,open=document.createElement('button'),content=document.createElement('div');
  let selected=null,reference=null;
  open.textContent='查看全部 '+v.legalCount+' 项合法走法';box.append(' ',open,content);
  open.onclick=async()=>{
    open.disabled=true;
    try{
      const menu=await api('original-finite-menu',{root,parent});
      const visited=menu.options.filter(o=>o.receipt),exact=visited.filter(o=>Object.values(o.bounds).every(([lo,hi])=>lo===hi));
      coverageText.textContent=finiteCoverage(menu.options.length,visited.length,exact.length);
      const select=document.createElement('select'),status=document.createElement('div'),submit=document.createElement('button');
      select.setAttribute('aria-label','选择完整走法和付牌组合');
      for(const x of menu.options){
        const option=document.createElement('option');option.value=x.action;
        const params=x.parameters??{},label=description({...x,payment:params.paymentCardInstanceIds});
        option.textContent=label+(x.casualty?' · 移除 '+x.casualty.removed.join('、'):params.casualtySelectionHash?' · 伤亡选择 '+params.casualtySelectionHash:'')+
          (x.status==='visited'?' · 已走':x.status==='untried'?' · 未试':' · 已登记搜索');
        select.append(option);
      }
      if(selected&&menu.options.some(x=>x.action===selected))select.value=selected;
      const compare=document.createElement('button'),reset=document.createElement('button');
      compare.textContent='以所选走法为比较基准';reset.textContent='改与行动前比较';
      const at=()=>menu.options[select.selectedIndex];
      const render=()=>{
        const x=at(),baseline=menu.options.find(o=>o.action===reference);selected=x.action;
        compare.disabled=x.action===reference;reset.hidden=!baseline;
        status.replaceChildren(baseline?'与 '+select.options[menu.options.indexOf(baseline)].textContent+' 比较。':'与'+(menu.round==null?'':'第 '+menu.round+' 回合')+'第 '+menu.hand+' 手行动前比较（'+names[menu.side]+'选择）。');
        for(const side of ['player1','player2']){
          const owner=side===menu.side?'player1':'player2',effect=x.action===reference?'0 个百分点':
            impactLabel(x.bounds[side],baseline?.bounds[side]??menu.before[side],baseline?null:owner);
          status.append(' '+names[side]+'独胜 '+boundsLabel(x.bounds[side])+'，变化 '+effect+'。');
          if(x.bestFor.includes(side))status.append(side===menu.side?' 该走法已证能使本席独胜率达到最高。':' 该走法已证能把对手独胜率压到最低。');
        }
        function endings(title,choice){
          for(const e of choice.reached??[]){
            const result=e.outcome==='draw'?'平局':names[e.outcome]?names[e.outcome]+'胜':'胜负待裁定';
            status.append(' ',branchButton(title+' · 第 '+e.hand+' 手 '+e.scores.player1+'∶'+e.scores.player2+' '+result,root,e.journal));
          }
        }
        if(menu.tough){
          const t=menu.tough,selected=t.abilityAction===x.action?1:0;
          status.append(' 固定这次命中，在相同的 '+t.total+' 种护甲骰面上，所选走法有 '+t.conversionOpportunity[selected]+'/'+t.total+' 的结果可以用坚韧转化失败骰。'+(selected?'让过':'使用 '+t.ability)+'时为 '+t.conversionOpportunity[1-selected]+'/'+t.total+'。');
          if(selected&&t.settled){
            const s=t.settled;
            status.append(' 实走护甲骰为 '+s.faces.join('、')+'。第 '+s.hand+' 手可选');
            for(const move of s.rows){
              const label=move.converted.length?'转化第 '+move.converted.map(i=>i+1).join('、')+' 枚':'不转化';
              status.append(' ',branchButton(label+' · '+move.damage+' 伤 · 损失 '+move.casualties+' 个模型',move.job,move.receipt));
            }
          }
        }
        if(x.forcedProof){
          const {steps,terminal}=x.forcedProof,details=document.createElement('details'),summary=document.createElement('summary');
          const result=terminal.outcome==='draw'?'平局':names[terminal.outcome]+'胜';
          summary.textContent='逐手证明 · 第 '+steps.at(-1).hand+' 手终判，'+terminal.scores.player1+'∶'+terminal.scores.player2+'，'+result;
          const list=document.createElement('ol'),job=x.forcedProof.replayTask;
          if(job)details.append(summary,branchButton('从首部署回放',job,steps.at(-1).journal,0));
          else details.append(summary);
          for(const step of steps){
            const line=document.createElement('li');
            line.textContent='第 '+step.hand+' 手 · '+names[step.side]+' · '+(names[step.kind]??step.kind)+' · 合法选择 '+step.legal+' 项';
            if(job)line.append(' ',branchButton('回放本手',job,step.journal));
            list.append(line);
          }
          details.append(list);status.append(details);
        }
        if(x.casualty)status.append(' 留场模型及位置（英寸） '+x.casualty.remaining.map(m=>m.x==null?m.id:m.id+' ('+m.x+', '+m.y+')').join('、')+'。');
        if(x.progress)status.append(' 后台实走至第 '+x.progress.hand+' 手，'+
          (x.progress.published?'已进入原局图。':'等待原局图复算。')+(x.progress.continuationTask?'后续选择已交给续算队列。':''));
        if(x.totalWeight>1)status.append(' 本手已验骰路权重 '+x.coveredWeight+'/'+x.totalWeight+'。');
        if(x.receipt)status.append(' ',branchButton('回放所选走法',x.replayJob??root,x.receipt));
        endings('所选走法的可达终局',x);
        for(const f of x.frontiers??[]){
          status.append(' 沿这手回查，第 '+f.hand+' 手由'+names[f.side]+'选择。完整合法输入 '+(f.legal??'未知')+'，已走 '+f.tried+' 项，双方条件值已定 '+f.exact+' 项。 ',
            branchButton('打开第 '+f.hand+' 手回应',root,f.child,f.step,f.side));
        }
        if(baseline&&baseline!==x)endings('比较走法的可达终局',baseline);
        submit.hidden=!!x.receipt;submit.disabled=x.status!=='untried';
        submit.textContent=x.status==='untried'?'从此局面搜索所选走法':'已登记，等待搜索结果';
      };
      select.onchange=render;compare.onclick=()=>{reference=at().action;render();};reset.onclick=()=>{reference=null;render();};
      submit.onclick=async()=>{
        const x=at();submit.disabled=true;
        try{const result=await api('original-finite-search',{root,parent,action:x.action});
          Object.assign(x,{status:result.status,receipt:result.receipt,bounds:result.bounds});
          select.options[menu.options.indexOf(x)].textContent=select.options[menu.options.indexOf(x)].textContent.replace(/ · 未试$/,' · '+(x.receipt?'已走':'已登记搜索'));
          render();
        }catch(error){render();status.append(' '+error.message);}
      };
      content.replaceChildren(select,' ',compare,' ',reset,' ',submit,status);
      if(menu.valuesVerified===false){
        const note=document.createElement('p');
        note.textContent='已签走法可回放。该局面的独胜区间与最强走法待同版独立复算。';
        content.append(note);
      }
      render();open.textContent='刷新全部合法走法';
    }catch(error){content.textContent=error.message;}finally{open.disabled=false;}
  };
}

function showFiniteComparisons(root,row){
  const paths=row?.endingComparisons??[];
  if(!root||!paths.length){finitePanel.hidden=true;return;}
  const key=JSON.stringify([root,row.parent,row.action,paths]);
  if(!finitePanel.hidden&&finitePanel.dataset.key===key)return;
  finitePanel.hidden=false;finitePanel.dataset.key=key;
  const summary=document.createElement('summary');summary.textContent='沿这手回放收官走法比较';finitePanel.replaceChildren(summary);
  for(const c of paths){
    const detail=document.createElement('details'),label=document.createElement('summary');
    label.textContent='第 '+c.hand+' 手 · '+names[c.side]+' · '+description(c.alternative.choice);
    detail.append(label,'这条路线走到第 '+c.hand+' 手时，原裁判列出 '+c.legal+' 项，已执行 '+c.tried+' 项。 ',
      branchButton('在该手比较走法',root,c.alternative.choice.journal,c.parentStep,c.side));
    for(const [title,x] of [['原走法',c.source],['补搜走法',c.alternative]]){
      const p=document.createElement('p'),e=x.end;
      p.append(title+' '+description(x.choice)+'。从第 '+c.hand+' 手选此动作后，人族独胜 '+boundsLabel(x.bounds.player1)+'，神族独胜 '+boundsLabel(x.bounds.player2)+'。 ');
      for(const side of x.bestFor??[]){
        p.append(side===c.side?'已证明该走法能使'+names[side]+'的独胜率达到这一手的最优值。 ':'已证明该走法能把'+names[side]+'的独胜率压到这一手的最低值。 ');
      }
      if(e)p.append(branchButton('第 '+e.hand+' 手终判 · '+(e.outcome==='draw'?'平局':names[e.outcome]+'胜')+' '+e.scores.player1+'∶'+e.scores.player2,root,e.journal));
      else p.append(branchButton('查看已实走的后续',root,c.head));
      detail.append(p);
    }
    const delta=document.createElement('p');
    delta.textContent='在该收官局面，补搜走法相对原走法的独胜率变化。人族 '+impactLabel(c.alternative.bounds.player1,c.source.bounds.player1,null)+'，神族 '+impactLabel(c.alternative.bounds.player2,c.source.bounds.player2,null)+'。';
    if(!c.strongestKnown)delta.append(' '+names[c.side]+'为自己争取独胜的最优走法仍待证。');
    detail.append(delta);finitePanel.append(detail);
  }
}
function photonLink(text,scene,hand){
  const a=document.createElement('a');
  a.href='/desk?scene='+scene;a.textContent=text;
  a.onclick=async event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    try{visitScene((await api('replay',{scene,revision:hand})).scene);}
    catch(error){by('verified').append(' · '+error.message);}
  };
  return a;
}
const dicePanel=document.createElement('details');
const diceTitle=document.createElement('summary'),diceNote=document.createElement('p'),diceAction=document.createElement('span');
diceTitle.textContent='查看三枚护甲骰的随机分支';
const diceSelects=[1,2,3].map(n=>{
  const select=document.createElement('select');
  select.setAttribute('aria-label','第 '+n+' 枚护甲骰');
  for(let face=1;face<=6;face++)select.add(new Option(String(face),String(face)));
  return select;
});
dicePanel.hidden=true;dicePanel.append(diceTitle,...diceSelects,diceNote,diceAction);by('replay').append(dicePanel);
let diceData=null,diceLoading=false;
function showDieChoice(){
  if(!diceData)return;
  const key=diceSelects.map(s=>s.value).join(''),row=diceData.rows[key];if(!row)return;
  diceNote.textContent='裁判掷出 '+[...key].join('、')+' 的概率为 1/216 · 第 8 手造成 '+row.damage+' 点伤害，渡鸦剩 '+row.hp+' 点生命。双方最优终局独胜率未知。';
  const text=key===diceData.actual?'打开原局这个骰面的第 8 手':'打开这个骰面的第 8 手';
  diceAction.replaceChildren(photonLink(text,row.scene,8));
}
diceSelects.forEach(s=>s.onchange=showDieChoice);
async function readDieChoices(){
  if(diceLoading||diceData||!dicePanel.open)return;
  diceLoading=true;diceNote.textContent='正在读取三枚骰子的裁判结果…';
  try{
    const res=await fetch('/equipped-receipts/photon-armour.json');
    if(!res.ok)throw Error('护甲骰面索引尚未就绪');
    diceData=await res.json();const start=diceSceneMatch?.[1]??diceData.actual;
    diceSelects.forEach((s,i)=>{s.value=start[i];});showDieChoice();
  }catch(error){diceNote.textContent=error.message;}
  finally{diceLoading=false;}
}
dicePanel.ontoggle=readDieChoices;

const photonCompare=document.createElement('details');photonCompare.className='revised-values';
const photonTitle=document.createElement('summary'),photonBody=document.createElement('div');
photonTitle.textContent='比较首部署与队形';photonCompare.append(photonTitle,photonBody);
photonCompare.hidden=true;by('replay').append(photonCompare);
let lastPhotonComparison='';
const revisedReferences=new Map();
function revisedCoverage(position){
  const n=position.actions.length,m=position.menu;
  if(position.terminal)return '本线已终判';
  if(!m)return '已签 '+n+' 项走法，完整菜单待核';
  if(m.concrete!==null)return '已签 '+n+'/'+m.concrete+' 项合法走法';
  const locations=m.domains.filter(d=>d.coordinate).length;
  return '已签 '+n+' 项走法。裁判列出 '+m.finite+' 项固定动作、'+m.domains.length+' 个参数域'+
    (locations?'，其中 '+locations+' 个可自选坐标':'')+'，具体合法输入总数未知';
}
function revisedMoveName(move){
  const coords=move.placement?.point??move.detail?.point;
  const parts=[names[move.kind]??move.kind,move.unit,move.detail?.ability,move.detail?.target,
    coords?'('+coords.join(', ')+') 英寸':null,entryDescription(move.placement?.input),move.detail?.payment?.join('、')];
  return parts.filter(Boolean).join(' · ');
}
function revisedMoveText(move,position,reference){
  return ['player1','player2'].map(side=>{
    const base=reference??position,owner=reference?null:side===position.side?'player1':'player2';
    const delta=reference?.key===move.key||(!reference&&move.provedBestFor?.includes(side))?'0 个百分点':impactLabel(move[side],base[side],owner);
    return names[side]+'独胜 '+boundsLabel(move[side])+'，变化 '+delta;
  }).join('；');
}
function renderRevisedValues(s,selected){
  const r=s.revised,pos=r.position,isRoot=!!r.openings;
  photonTitle.textContent=isRoot?'按落点和队形比较首部署':'本手的走法、最强回应与未算范围';
  const active=s.origin.photonChoices?.find(c=>c.hash===selected?.hash)??(selected?.hash&&s.origin.next?.hash===selected.hash?s.origin.next:null);
  const picked=active?.receipt??s.photonInputs?.[selected?.hash]?.receipt;
  const queued=Object.entries(s.photonInputs??{}).map(([id,p])=>id+'/'+p.status+'/'+(p.receipt??''));
  const comparisonKey=revisedReferences.get(r.journal)??'';
  const key=[r.digest,r.journal,picked,comparisonKey,...queued].join('/');
  if(lastPhotonComparison===key)return;lastPhotonComparison=key;
  const intro=document.createElement('p');
  intro.textContent='第 '+pos.hand+' 手结束 · 人族独胜 '+boundsLabel(pos.player1)+'，神族独胜 '+boundsLabel(pos.player2)+'。'+revisedCoverage(pos)+'。';
  if(!pos.terminal&&pos.side)intro.append(' 下一手由'+names[pos.side]+'选择。');
  const items=[intro];let reference=null;
  if(isRoot||pos.actions.length>1){
    const control=document.createElement('label'),select=document.createElement('select');
    control.append('变化的比较基准 ',select);select.add(new Option(isRoot?'部署前，双方从此局面最优应对':'行动前，双方从此局面最优应对',''));
    for(const o of r.openings??[]){
      const formation=o.formation.map(p=>p.modelId+' ('+p.xMilliInches/1000+', '+p.yMilliInches/1000+')').join('、');
      select.add(new Option(o.unit+' ('+o.point.join(', ')+')'+(formation?' · '+formation:''),o.action));
    }
    if(!isRoot)for(const a of pos.actions)select.add(new Option(revisedMoveName(a),a.key));
    select.value=comparisonKey;reference=pos.actions.find(a=>a.key===select.value);
    select.onchange=()=>{revisedReferences.set(r.journal,select.value);lastPhotonComparison='';renderRevisedValues(s,selected);};
    items.push(control);
  }
  for(const move of pos.actions){
    const o=r.openings?.find(o=>o.action===move.key),p=document.createElement('p');
    const text=o?o.unit+' ('+o.point.join(', ')+') 英寸':revisedMoveName(move);
    p.append(photonLink(text,move.scene,pos.hand+1));
    if(move.receipt===picked)p.append('（当前选中）');
    if(o?.formation.length)p.append(' · 队员 '+o.formation.map(m=>m.modelId+' ('+m.xMilliInches/1000+', '+m.yMilliInches/1000+') '+(m.rotationDegrees??0)+'°').join('、'));
    p.append('。'+revisedMoveText(move,pos,reference)+'。');
    if(move.pendingHistories?.length)p.append(' 同一骰路出现多个签名后继，其续局一致性待核，这部分权重保留未知。');
    if(move.totalWeight>1||move.knownWeight===0)p.append(' 已接入回算的骰路权重 '+move.knownWeight+'/'+move.totalWeight+'，其余按未知回算。');
    if(o){
      if(o.next.side)p.append(' 部署后'+names[o.next.side]+'行动，'+revisedCoverage(o.next)+'。');
      for(const reply of o.opponents){
        p.append(' ',photonLink('沿已走前缀查看第 '+(reply.hand+1)+' 手的对手回应',reply.scene,reply.hand),'（'+revisedCoverage(reply)+'）。');
        const refOpening=r.openings.find(candidate=>candidate.action===reference?.key);
        if(!refOpening||refOpening===o)continue;
        for(const response of reply.actions.filter(a=>a.placement)){
          const match=refOpening.opponents.flatMap(opp=>opp.actions).find(other=>other.placement?.geometry===response.placement.geometry);
          if(!match)continue;
          p.append(' 固定'+response.unit+' ('+response.placement.point.join(', ')+') 英寸的相同入场路径和队形。');
          p.append(photonLink('本部署下的回应',response.scene,reply.hand+1),' / ',
            photonLink('基准下的回应',match.scene,Number(match.scene.match(/(\d+)$/)[1])));
          for(const side of ['player1','player2'])p.append(' '+names[side]+'独胜变化 '+impactLabel(response[side],match[side],null)+'。');
        }
      }
    }
    if(move.provedBestFor?.includes(pos.side))p.append(' 这项走法已证对行动方最优。');
    items.push(p);
  }
  for(const [action,input] of Object.entries(s.photonInputs??{})){
    if(pos.actions.some(a=>a.receipt===input.receipt))continue;
    const p=document.createElement('p'),draft=(s.jobs??[]).find(j=>j.hash===action);
    const row=(s.rows??[]).find(x=>x.hash===action)??draft;
    p.append((row?description(row):input.unit??'所选走法')+' · '+(input.receipt?'已复验，待回算':'已入队，待原裁判执行')+'。');
    if(input.scene)p.append(photonLink('回放所选走法',input.scene,input.first??3));items.push(p);
  }
  if(!pos.terminal&&pos.actions.length&&!pos.actions.some(a=>a.provedBestFor?.includes(pos.side))){
    const note=document.createElement('p');note.textContent=names[pos.side]+'的最强走法仍未知。';items.push(note);
  }
  photonBody.replaceChildren(...items);
}
function renderPhotonOpenings(s,selected){
  if(s.revised&&s.revision===0){photonCompare.hidden=false;renderRevisedValues(s,selected);return;}
  const doc=s.photonEvidence?.opening;
  photonCompare.hidden=!doc||s.revision!==0;
  if(photonCompare.hidden)return;
  const selectedChoice=s.origin.photonChoices?.find(c=>c.hash===selected?.hash);
  const submitted=Object.entries(s.photonInputs??{}).map(([key,input])=>key+'/'+(input.hand??input.status));
  const stamp=[s.origin.journal,s.photonEvidence.ownEntry?.hand,selected?.hash,...submitted].join('/');
  if(stamp===lastPhotonComparison)return;
  lastPhotonComparison=stamp;
  const rows=doc.placements.map(row=>{
    const own=row.label==='ownentry',p=document.createElement('p'),model=row.models[0];
    const point='('+model.x+', '+model.y+') 英寸';
    p.append(photonLink((own?'己方边 ':'左侧中立边 ')+point,row.scene,3));
    if(selectedChoice?.receipt===row.journal)p.append('（当前选中）');
    if(own){
      p.append(' · 人族继续激活，下一手有 '+row.nextMenu.domains.length+' 组带参数动作。');
      const head=s.photonEvidence.ownEntry;
      if(head)p.append(' ',photonLink('查看第 '+head.hand+' 手','qownentry'+head.hand,head.hand));
    }else{
      p.append(' · 人族第 4 手只有放弃反应，两席独胜率经过这一步均变化 0 个百分点。');
      p.append(' ',photonLink('比较神族入场反应','q4',4));
      if(s.photonEvidence.armour?.complete)p.append(' · ',photonLink('查看光子过载的 216 种骰面','qovercharge6',6));
    }
    return p;
  });
  for(const [action,input] of Object.entries(s.photonInputs??{})){
    if(!input.label)continue;
    const draft=(s.jobs??[]).find(j=>j.hash===action);if(!draft?.point)continue;
    const p=document.createElement('p');
    const xy=Array.isArray(draft.point)?draft.point:[draft.point.x,draft.point.y];
    const text=input.unit+' ('+xy.join(', ')+') 英寸';
    if(input.scene)p.append(photonLink(text,input.scene,3));else p.append(text);
    if(selected?.hash===action)p.append('（当前选中）');
    const members=(draft.formation??[]).map(m=>m.model+' ('+m.x+', '+m.y+')');
    if(members.length)p.append(' · 队员 '+members.join('、')+' 英寸');
    if(input.latestScene)p.append(' · ',photonLink('续算第 '+input.hand+' 手',input.latestScene,input.hand));
    else p.append(' · 已入队，等候原裁判复验');
    rows.push(p);
  }
  const value=document.createElement('p');
  value.textContent='已列部署的人族、神族最终独胜率均未知（0%–100%）。相对部署前及不同落点间的胜率差未知。';
  photonBody.replaceChildren(...rows,value);
}

function appendRevisedReplay(container,progress){
  const revised=progress.rejection?.revised;
  if(!revised)return;
  const link=document.createElement('a');link.href='/desk?scene='+revised.scene;
  link.textContent='在裁判 '+revised.version+' 战桌重放第 '+revised.from+'–'+revised.through+' 手';
  container.append(' 新版已独立复验光子过载结算。',link,'。');
}
function renderReplyContinuation(line,g,r,rootJournal){
  const progress=r.originalLine??queuedOriginalReplies.get(r.journal);
  if(progress){
    const label=progress.status==='referee_rejected'?'第 '+progress.rejection.hand+' 手的全部输入均被原裁判拒绝（'+progress.rejection.reasons.join('、')+'），胜负未知。':progress.status==='terminal'?'这条路线已正式判终。':progress.status==='terminal_pending_ruling'?'该路线已结束，胜负待裁定。':
      progress.status==='initializing'?'正在恢复原局，尚无新手。':progress.status==='waiting_for_budget'?'已验至第 '+progress.revision+' 手，等待下一批预算。':progress.revision?'原局续算到第 '+progress.revision+' 手，第 '+progress.round+' 回合。':'已登记原局续算。';
    line.append('　'+label+' ',branchButton('在战桌逐手回放这条原局路线',progress.task,progress.journal??r.journal));
    appendRevisedReplay(line,progress);
    return;
  }
  const button=document.createElement('button');
  button.type='button';button.textContent='从这项原局回应续算到终场';
  button.onclick=async()=>{
    button.disabled=true;
    try{
      const next=await api('original-reply',{root:rootJournal,placement:g.placement,reply:r.journal});
      queuedOriginalReplies.set(r.journal,next);button.remove();renderReplyContinuation(line,g,r,rootJournal);
    }catch(error){button.disabled=false;button.textContent=error.message;}
  };
  line.append(' ',button);
}
function appendOriginalReplies(panel,g,rootJournal){
  if(!g.replies.length)return;
  const choices=document.createElement('div'),labelFor=r=>r.point?r.unit+' ('+r.point.join(', ')+') 英寸':(names[r.kind]??r.kind);
  const teamFor=r=>(r.formation??[]).filter(m=>m.modelId!==r.lead).map(m=>m.modelId+' ('+(m.xMilliInches/1000)+', '+(m.yMilliInches/1000)+')'+(m.rotationDegrees?' '+m.rotationDegrees+'°':''));
  const key=rootJournal+'/'+g.parent;
  let reference=g.replies.find(r=>r.action===replyReferences.get(key))??g.replies[0];
  if(g.replies.length>1){
    const label=document.createElement('label'),select=document.createElement('select');label.append('回应比较基准 ',select);
    for(const r of g.replies){
      let text=labelFor(r);
      if(g.replies.some(other=>other!==r&&labelFor(other)===text)){
        const team=teamFor(r);text+=(team.length?' · '+team.join('、'):'')+' · '+r.journal.slice(0,8);
      }
      select.add(new Option(text,r.action,false,r===reference));
    }
    select.onchange=()=>{reference=g.replies.find(r=>r.action===select.value);replyReferences.set(key,reference.action);fill();};
    panel.append(label);
  }
  if(g.spatial)panel.append(' 原局空间搜索已尝试 '+g.spatial.attempted+' 个提案，新增 '+g.spatial.added+' 项已验回应。合法落点与队形总数未知。');
  function fill(){
    choices.replaceChildren();
    for(const r of g.replies){
      const line=document.createElement('div'),team=teamFor(r);
      line.textContent=labelFor(r)+(team.length?'，队员 '+team.join('、'):'')+' · 人族独胜 '+boundsLabel(r.player1)+'，神族独胜 '+boundsLabel(r.player2)+'。';
      if(g.replies.length>1)line.append(r===reference?' 比较基准。':' 相对该基准：人族 '+impactLabel(r.player1,reference.player1,null)+'，神族 '+impactLabel(r.player2,reference.player2,null)+'。');
      if(r.sameReplyAt){
        const other=r.sameReplyAt,details=document.createElement('details'),title=document.createElement('summary');
        title.textContent='保持神族整套部署，比较人族另一首部署 ('+other.firstPoint.join(', ')+')';
        details.append(title,'人族改为 '+other.firstUnit+' ('+other.firstPoint.join(', ')+') 英寸后，人族独胜 '+boundsLabel(other.player1)+
          '，神族独胜 '+boundsLabel(other.player2)+'。相对当前首部署：人族 '+impactLabel(other.player1,r.player1,null)+'，神族 '+impactLabel(other.player2,r.player2,null)+'。 ',
          branchButton('查看另一部署下的同一回应',rootJournal,other.receipt,undefined,g.side));
        const local=r.originalLine?.roundScores??[],peer=other.roundScores??[];
        const common=local.map(a=>[a,peer.find(b=>b.round===a.round)]).filter(([,b])=>b);
        for(const [a,b] of common){
          const scores=document.createElement('div');
          scores.textContent='第 '+a.round+' 回合实际计分。当前首部署第 '+a.hand+' 手 '+a.scores.player1+'∶'+a.scores.player2+
            '，另一首部署第 '+b.hand+' 手 '+b.scores.player1+'∶'+b.scores.player2+'。';
          details.append(scores);
        }
        line.append(details);
      }
      if(r.bestFor?.length)line.append(' 该回应对'+r.bestFor.map(s=>names[s]+'独胜目标').join('、')+'已证明最优。');
      if(r.receipt&&g.prefix?.length){
        const range=g.prefix[0].postStateRevision+'–'+r.receipt.postStateRevision;
        const get=document.createElement('button');
        get.type='button';get.textContent='保存第 '+range+' 手原局收据';
        get.onclick=()=>{
          const packet={binding:r.receipt.matchBindingHash,root:rootJournal,receipts:[...g.prefix,r.receipt]};
          const url=URL.createObjectURL(new Blob([JSON.stringify(packet,null,2)],{type:'application/json'}));
          const a=document.createElement('a');a.href=url;a.download='原局第'+range+'手-'+r.journal.slice(0,12)+'.json';
          a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
        };
        line.append(' ',branchButton('在战桌查看这项回应',rootJournal,r.journal,undefined,g.side),' ',get);
        renderReplyContinuation(line,g,r,rootJournal);
      }
      choices.append(line);
    }
  }
  panel.append(choices);fill();
}
const selectedReplyPanel=document.createElement('div');
selectedReplyPanel.hidden=true;
by('effect').after(selectedReplyPanel);
function selectedOpeningReplies(source,move){
  if(!move)return null;
  const children=new Set(move.receipts.map(r=>r.child));
  const groups=(source.tableOpeningResponses??[]).filter(x=>x.action===move.action&&x.group).map(x=>x.group);
  for(const trial of source.scoreTrials??[]){
    if(trial.sourceJournal===source.journal&&trial.sourceState===source.before)groups.push(...Object.values(trial.originalResponses??{}));
  }
  return groups.find(g=>children.has(g.placement)&&g.prefix?.[0]?.previousJournalHash===source.journal&&
    g.prefix[0].preStateHash===source.before&&g.prefix[0].journalHash===g.placement&&g.prefix.at(-1).journalHash===g.parent)??null;
}
function actualScoreText(line){
  const change=(line.markerComparison??[]).filter(m=>m.baseline!==m.actual).map(m=>m.marker+' 号点由'+
    (names[m.baseline]??'无人控制')+'变为'+(names[m.actual]??'无人控制')).join('，');
  return '第 '+line.revision+' 手实际计为 '+line.scores.player1+'∶'+line.scores.player2+'。'+(change?'与主线相比，'+change+'。':'');
}
function compareOriginalPosition(rows,selected,source,side,recordedHash,initialReference){
  const options=originalRows(rows,source,side,recordedHash),before=source[side].before;
  const current=options.find(row=>row.hash===selected?.hash);
  const opening=Boolean(current&&source.kind==='deploy'&&source.revision===2);
  comparison(options,current,before,source.side===side?'player1':'player2',source.onlyAction,source.kind==='deploy'?'原局部署 · ':'原局走法 · ',opening,initialReference);
  if(!opening)return;
  const group=selectedOpeningReplies(source,current.originalChoice);
  const verified=source.scoreTrials?.find(t=>t.sourceJournal===source.journal&&t.sourceState===source.before&&
    current.originalChoice?.receipts.some(r=>r.child===t.alternative.receipt)&&t.originalLine?.scoreReceipt);
  const own=source.tableOpeningResponses?.find(x=>x.action===current.originalChoice?.action)?.own;
  const key=JSON.stringify([source.journal,current.originalChoice?.action??current.hash,side,group?.parent,group?.spatial?.attempted,own?.menuHash,verified?.originalLine?.scoreReceipt,
    current.originalDraft?.receipt,group?.replies.map(r=>[r.journal,r.player1,r.player2,r.bestFor,r.originalLine?.status,r.originalLine?.revision,r.sameReplyAt])]);
  if(selectedReplyPanel.dataset.selection===key)return;
  const wasOpen=group&&selectedReplyPanel.dataset.parent===group.parent&&selectedReplyPanel.querySelector('details[data-opponent]')?.open;
  const ownOpen=own&&selectedReplyPanel.dataset.own===own.menuHash&&selectedReplyPanel.querySelector('details[data-own]')?.open;
  selectedReplyPanel.dataset.own=own?.menuHash??'';
  selectedReplyPanel.dataset.selection=key;
  selectedReplyPanel.dataset.parent=group?.parent??'';
  selectedReplyPanel.replaceChildren();
  if(verified){
    const line=verified.originalLine,p=document.createElement('p');
    p.append('该首部署的一条已验路线在第 '+verified.goalRound+' 回合'+actualScoreText(line),
      ' ',branchButton('回放到该次计分',source.journal,line.scoreReceipt));
    selectedReplyPanel.append(p);
  }
  if(own?.actions?.length){
    const details=document.createElement('details'),summary=document.createElement('summary');
    details.dataset.own='';details.open=Boolean(ownOpen);
    summary.textContent='部署后第 '+own.hand+' 手'+names[own.side]+'可以选择什么';
    details.append(summary);
    const fields={leadingModelId:'领队',placements:'全队站位',path:'路径',activeUnitId:'使用单位',paymentCardInstanceIds:'付牌',coordinate:'坐标',edgeSide:'战场边'};
    for(const option of own.actions){
      const row=document.createElement('div');
      row.textContent=[option.ability??names[option.kind]??option.kind,option.sourceInstance?cardInstanceName(option.sourceInstance):null,
        option.fields.map(k=>fields[k]??k).join('、')].filter(Boolean).join(' · ');
      details.append(row);
    }
    selectedReplyPanel.append(details);
  }
  if(!group){
    selectedReplyPanel.append(current.originalChoice||current.originalDraft?'　这套部署已在原局复验，可展开已签的对手回应。':'　这套部署等待原局回执。','最强回应未知。');
    return;
  }
  const replies=document.createElement('details'),title=document.createElement('summary');
  const parent=group.prefix.at(-1);
  title.textContent='所选部署'+(group.prefix.length>1?'在第 '+parent.postStateRevision+' 手结束激活':'')+'后，第 '+(parent.postStateRevision+1)+' 手'+names[group.side]+'的回应（已验 '+group.replies.length+' 项）';
  replies.append(title,'裁判菜单有 '+group.finite+' 个固定动作、'+group.domains+' 组带参数动作。');
  const checked=group.spatial?.attempted??0,budgetKey=source.journal+'/'+group.parent;
  const more=document.createElement('button'),status=document.createElement('span');
  more.type='button';more.textContent='扩搜该部署的对手落点与队形';
  function showBudget(){
    const wanted=openingSpatialBudgets.get(budgetKey)??0;
    more.disabled=wanted>checked;
    status.textContent=wanted>checked?' 已登记至第 '+wanted+' 个空间提案，当前已验 '+checked+' 个。':'';
  }
  more.onclick=async()=>{
    more.disabled=true;
    try{
      const result=await api('original-spatial-budget',{root:source.journal,placement:group.placement,parent:group.parent,through:checked+4});
      openingSpatialBudgets.set(budgetKey,result.wanted);showBudget();
    }catch(error){more.disabled=false;status.textContent=error.message;}
  };
  showBudget();replies.append(' ',more,status);
  appendOriginalReplies(replies,group,source.journal);
  if(!group.replies.some(r=>r.bestFor?.includes(side)))replies.append('该前态的最强回应仍未知。');
  replies.dataset.opponent='';replies.open=Boolean(wasOpen);
  selectedReplyPanel.append(replies);
}
function inputSourceLabel(choice){
  const labels={search_status_payment:'后台逐项执行原裁判付牌组合',search_coordinate:'后台按坐标与支付预算试走',search_relocation:'后台从所选部署试走移动路径',search_opening_reaction:'后台从首部署后的原裁判反应菜单生成',search_finite_ending:'后台从已签收官局面补搜有限菜单',search_deployment:'后台从部署菜单生成',search_scoring_move:'后台从终局计分反查并生成',search_counter_response:'后台从对手菜单生成',search_terminal_scenario:'按指定终局条件试走的原局动作',search_terminal_alternative:'后台从已判终路线倒查到此处，试走另一项合法行动',search_continuation:'后台按这条分支的续走策略执行',search_replayed_choice:'后台复用原记录中的合法动作',search_policy:'后台按对局策略选取',search_marker_trial:'后台尝试争夺指定据点',search_score_pass:'据点对照中由该席让过',player_draft:'玩家在战桌指定'};
  return [...new Set((choice?.sources??[]).map(s=>labels[s.kind]).filter(Boolean))].join('、');
}
function originalBranchValues(s){
  const b=s.branch,v=lineValues;
  if(s.revision!==0||!b?.originalClock||b.state!==s.stateHash||!v?.originalClock||
    v.state!==b.state||v.journal!==b.journal||v.binding!==b.binding||v.graphRoot!==b.rootJournal)return null;
  return v;
}
function originalBranchRows(rows,s,v,side){
  const choices=v?.choices??[];
  const projected=rows.map(row=>{
    const next=s.branch?.next??s.origin?.next;
    const mapped=next&&next.hash===row.hash&&next.side===row.side?next.sourceProposal:null;
    const matches=choices.filter(c=>c.side===row.side&&(mapped?c.action===mapped:row.choiceKey&&row.choiceKey===c.choiceKey));
    const choice=matches.length===1?matches[0]:null;
    return {...row,nativeView:true,originalAction:choice?.action,nativeChoice:choice,interval:choice?(side==='player1'?choice.interval:choice.protossInterval):unknown};
  });
  for(const choice of choices)if(!projected.some(r=>r.originalAction===choice.action)){
    projected.push({...choice,hash:'original-'+choice.action,nativeView:true,nativeOnly:true,originalAction:choice.action,nativeChoice:choice,
      interval:side==='player1'?choice.interval:choice.protossInterval});
  }
  return projected;
}
function combinedRows(s,source){
  const rows=new Map(s.rows.map(r=>[r.hash,{...r,interval:r.interval??unknown}]));
  for(const j of s.jobs??[]){
    const prior=rows.get(j.hash)??{};
    rows.set(j.hash,{...j,...prior,job:j.job,status:j.status,search:j.search,
      interval:overlap(prior.interval??unknown,j.search?.interval??unknown)});
  }
  const side=perspective.value;
  if(s.revised&&s.revision===0){
    const actions=new Map(s.revised.position.actions.map(a=>[a.receipt,a]));
    const mapped=new Map((s.origin.photonChoices??[]).map(c=>[c.hash,c.receipt]));
    return [...rows.values()].map(row=>{
      const receipt=mapped.get(row.hash)??s.photonInputs?.[row.hash]?.receipt;
      const revisedMove=actions.get(receipt);
      return {...row,revisedMove,interval:revisedMove?.[side]??unknown};
    });
  }
  if(s.revision===0&&s.branch?.originalClock)return originalBranchRows([...rows.values()],s,originalBranchValues(s),side);
  if(useOriginalClock(source)){
    const onSameClock=s.originalAnchor?.parent===source.journal&&s.originalAnchor.state===source.before;
    const candidates=onSameClock?originalBranchRows([...rows.values()],s,s.originalAnchor,side):[...rows.values()];
    return originalRows(candidates,source,side,s.origin?.next?.hash).map(r=>({...r,nativeView:!!r.nativeOnly}));
  }
  if(s.originalAnchor?.choices)return originalBranchRows([...rows.values()],s,s.originalAnchor,side);
  return [...rows.values()].map(r=>{
    const searched=side==='player2'?(r.search?.protossInterval??unknown):r.interval;
    const recorded=source&&!useOriginalClock(source)&&r.hash===s.origin.next.hash?source[side].selected:unknown;
    return {...r,interval:provedPayment(r,source,side,overlap(searched,recorded))};
  });
}
function provedPayment(row,source,side,interval){
  const proof=source?.payments?.cases.find(c=>c.exact&&c.ruleAction===row.ruleActionHash);
  const tree=source?.endingTrees?.cases.find(c=>c.ruleAction===row.ruleActionHash);
  if(tree)interval=overlap(interval,tree.bounds[side]);
  if(!proof)return interval;
  const result=proof.winner===side?'1/1':'0/1';
  return overlap(interval,[result,result]);
}
const openReplies=new Set(),replyReferences=new Map(),receiptReads=new Map();
function readFormation(url){
  if(!receiptReads.has(url))receiptReads.set(url,fetch(url).then(async response=>{
    if(!response.ok)throw Error();
    const p=(await response.json()).proposal.parameters??{},lead=p.path?.at(-1);
    return (lead?[{...lead,modelId:p.leadingModelId},...(p.placements??[]).filter(pt=>pt.modelId!==p.leadingModelId)]:[]).map(pt=>pt.modelId+
      ' ('+(pt.xMilliInches/1000)+', '+(pt.yMilliInches/1000)+')'+(pt.rotationDegrees?' '+pt.rotationDegrees+'°':'')).join(' · ');
  }).catch(()=>{receiptReads.delete(url);throw Error();}));
  return receiptReads.get(url);
}
function continuationControls(job,start,progress,choice='回应'){
  const controls=document.createElement('span');
  if(progress){
    const text=progress.status==='terminal'?'此路线已走到终局':progress.status==='error'?'续搜停在裁判检查处':
      progress.head?'本路线正在续搜':'本路线已排队';
    controls.append(text+(progress.head?' · 第 '+progress.round+' 回合，路线第 '+progress.depth+' 步':''));
    if(progress.error)controls.append(' · '+progress.error);
    if(progress.head)controls.append(' ',branchButton('回放已验路线',job,progress.head));
    if(progress.status!=='error')return controls;
  }
  const button=document.createElement('button');
  button.textContent=progress?'重试续搜':start?'从此'+choice+'续搜至终局':'沿这手续搜至终局';
  button.onclick=async()=>{
    button.disabled=true;
    try{
      const saved=await api('continue',{job,receipt:start});
      controls.replaceWith(continuationControls(job,start,saved,choice));
      await refresh();
    }catch(error){button.disabled=false;button.title=error.message;by('note').textContent=error.message;}
  };
  controls.append(' ',button);
  return controls;
}
function chanceSelection(row){
  return row&&(!(row.totalWeight===1&&row.coveredWeight===1)||row.outcomeReceipts.length>1);
}
function armourDemandDetails(demand){
  const details=document.createElement('details'),title=document.createElement('summary');
  title.textContent='命中结算后需要几枚护甲骰';details.append(title);
  for(const [dice,weight] of demand.weights.entries()){
    if(!weight)continue;
    const line=document.createElement('div');line.textContent=dice+' 枚护甲骰 · '+weight+'/'+demand.total;details.append(line);
  }
  if(demand.reaction){
    const line=document.createElement('p');
    line.textContent='开启护甲前反应窗口 '+demand.reaction.opens+'/'+demand.total+'，跳过 '+demand.reaction.skips+'/'+demand.total+'。本次实走'+(demand.reaction.observed?'开启':'跳过')+'。';
    const abilities=demand.reaction.abilities.map(a=>(names[a.side]??a.side)+' '+(a.ability??a.source??'反应')).join('、');
    if(abilities)line.append(' 可用反应 '+abilities+'。');
    details.append(line);
  }
  details.append('已逐面计算命中与穿甲。后续伤亡选择及终局胜率继续按各自分支计算。');
  return details;
}
function showOriginalChance(root,row){
  const stamp=JSON.stringify([root,row.parent,row.action,row.totalWeight,row.coveredWeight,row.hitPool??null,row.armourCasualties??null,row.outcomeReceipts.map(o=>{
    const line=o.line??queuedOriginalReplies.get(o.journal);return [o.journal,o.outcome,o.weight,line?.status,line?.revision];
  })]);
  if(!chancePanel.hidden&&chancePanel.dataset.proof===stamp)return;
  chancePanel.dataset.proof=stamp;
  const expanded=chancePanel.open&&chancePanel.dataset.key===row.parent+'/'+row.action;
  chancePanel.dataset.key=row.parent+'/'+row.action;
  chancePanel.hidden=false;chancePanel.open=expanded;
  const summary=document.createElement('summary'),list=document.createElement('div');
  const unknownWeight=row.outcomeReceipts.some(o=>o.outcome==='unknown');
  summary.textContent=unknownWeight?'原局骰路 · 权重未知':
    '原局骰路 · 已验权重 '+row.coveredWeight+'/'+row.totalWeight+'，待验 '+(row.totalWeight-row.coveredWeight)+'/'+row.totalWeight;
  if(row.hitPool){
    const p=row.hitPool,info=document.createElement('p');
    info.textContent=p.hit+' 枚命中骰（'+p.hitFaces.join('、')+'），'+p.surge+' 枚涌能骰'+(p.surge?'（'+p.surgeFaces.join('、')+'）':'')+'。初始命中 '+p.observedHits+' 次。';
    list.append(info);
    if(p.weights){
      const dist=document.createElement('details'),title=document.createElement('summary');title.textContent='初始命中数的规则概率';dist.append(title);
      for(const [n,w] of p.weights.entries()){
        const line=document.createElement('div');line.textContent=n+' 次命中 · '+w+'/'+p.total;dist.append(line);
      }
      dist.append('后续反应、伤害与整场胜率另行续算。');list.append(dist);
      if(p.armourDemand)list.append(armourDemandDetails(p.armourDemand));
    }
  }
  if(row.armourCasualties){
    const data=row.armourCasualties;
    const detail=document.createElement('details'),title=document.createElement('summary');
    title.textContent='这些护甲骰怎样影响伤亡';detail.append(title);
    for(const o of data.outcomes){
      const line=document.createElement('p');
      line.textContent=o.weight+'/'+data.total+' 的骰面使 '+data.target+' 受到 '+o.damage+' 点伤害，移除 '+o.removedCount+' 个模型，留有 '+o.remainingMarker+' 点伤害标记。守方有 '+o.legal+' 种选择。';
      detail.append(line);
    }
    detail.append('终局价值仍取决于守方选中哪个模型及后续走法。');list.append(detail);
  }
  for(const o of row.outcomeReceipts){
    const line=document.createElement('div'),link=document.createElement('a');
    const faces=o.outcome.startsWith('d6-')?o.outcome.slice(3).split('-').join('、'):o.outcome;
    link.href='/equipped-receipts/search/'+root+'/'+o.journal+'.json';link.target='_blank';link.rel='noreferrer';link.textContent='签名收据';
    line.append('已掷结果 '+faces+(unknownWeight?'':' · 权重 '+o.weight+'/'+row.totalWeight)+' ',link,' ',
      branchButton('查看此结果后的战桌',root,o.journal),' ',nativeContinuation(root,row,o));
    list.append(line);
  }
  chancePanel.replaceChildren(summary,list);
}
function nativeContinuation(root,row,outcome){
  const controls=document.createElement('span'),progress=outcome.line??queuedOriginalReplies.get(outcome.journal);
  if(outcome.terminal){controls.append(outcome.winner==='unknown'?'已结束，胜负待裁定':'已取得正式终局收据');return controls;}
  if(progress){
    const note=progress.status==='referee_rejected'?'第 '+progress.rejection.hand+' 手的全部输入均被原裁判拒绝（'+progress.rejection.reasons.join('、')+'），胜负未知。':progress.status==='queued'?'已登记原局续算':progress.status==='initializing'?'正在恢复原局，尚无新手':progress.status==='waiting_for_budget'?'已验至第 '+progress.revision+' 手，等待下一批预算':progress.status==='terminal'?'已正式判终':
      progress.status==='terminal_pending_ruling'?'终局待裁定':'已续算到原局第 '+progress.revision+' 手';
    controls.append(note,' ',branchButton('逐手回放续算路线',progress.task??root,progress.journal??outcome.journal));appendRevisedReplay(controls,progress);
    if(progress.task)controls.append(' ',firstOpponentButton(root,progress.task));
    return controls;
  }
  const button=document.createElement('button');button.textContent='从此走法沿原局续算到终场';
  button.onclick=async()=>{
    button.disabled=true;
    try{
      const saved=await api('original-choice',{root,parent:row.parent,action:row.action,receipt:outcome.journal});
      outcome.line=saved;queuedOriginalReplies.set(outcome.journal,saved);controls.replaceWith(nativeContinuation(root,row,outcome));
    }catch(error){button.disabled=false;button.textContent=error.message;}
  };
  controls.append(button);return controls;
}
function appendReplyGroups(container,job,replies,lines=[],choice='回应',nativeOpening=null,position=null){
  const groups=new Map(),side=perspective.value;
  for(const reply of replies){
    if(!groups.has(reply.parent))groups.set(reply.parent,[]);
    const group=groups.get(reply.parent);
    if(!group.some(row=>row.action===reply.action))group.push(reply);
  }
  const valueFor=(row,seat)=>(seat==='player2'?row.protossInterval:row.interval)??unknown;
  const interval=row=>valueFor(row,side);
  for(const [parent,group] of groups){
    const key=job+'/'+parent,details=document.createElement('details'),title=document.createElement('summary');
    const urlFor=row=>'/equipped-receipts/search/'+(row.replayJob??job)+'/'+row.receipt+'.json';
    const labelFor=row=>{
      const label=description(row),same=group.filter(other=>description(other)===label);
      return same.length>1?label+' · 方案 '+(same.indexOf(row)+1):label;
    };
    details.className='reply-group';title.textContent=names[group[0].side]+choice+' · 从比较起点已走 '+group[0].depth+' 步 · 同一局面已验 '+group.length+' 种';
    details.append(title);details.open=openReplies.has(key);
    const options=document.createElement('div');details.append(options);
    function fill(){
      options.replaceChildren();
      const reference=group.find(row=>row.action===replyReferences.get(key))??group[0];
      options.append(branchButton('从'+choice+'前试走',reference.replayJob??job,reference.receipt,reference.depth,reference.side));
      if(group.length>1){
        const label=document.createElement('label'),select=document.createElement('select');
        label.append('比较基准 ',select);
        for(const row of group){
          const label=labelFor(row),option=new Option(label,row.action,false,row===reference);select.add(option);
          if(label!==description(row)&&row.point)readFormation(urlFor(row)).then(formation=>{
            if(formation)option.textContent=label+' · '+formation;
          }).catch(()=>{});
        }
        select.onchange=()=>{replyReferences.set(key,select.value);fill();};options.append(label);
      }
      for(const row of group){
        const line=document.createElement('div'),link=document.createElement('a');
        const url=urlFor(row);
        link.href=url;link.target='_blank';link.rel='noreferrer';link.textContent='签名收据';
        const source=inputSourceLabel(row);
        line.append(labelFor(row)+(source?' · '+source:'')+' · '+names[side]+'独胜 '+boundsLabel(interval(row))+
          (row.provedBestFor?.includes(side)?' · 对此胜率已证最优':' · 最优性未知')+
          (group.length<2?'':row===reference?' · 比较基准':' · 相对基准 '+impactLabel(interval(row),interval(reference),null))+' ',link);
        if(nativeOpening){
          const other=side==='player1'?'player2':'player1',otherBounds=valueFor(row,other);
          line.append(' · '+names[other]+'独胜 '+boundsLabel(otherBounds));
          if(group.length>1&&row!==reference)line.append(' · 相对基准'+names[other]+'独胜变化 '+impactLabel(otherBounds,valueFor(reference,other),null));
          if(position?.journal!==job)for(const seat of [side,other]){
            line.append(' · 相对首部署前'+names[seat]+'独胜变化 '+impactLabel(valueFor(row,seat),nativeOpening[seat],null));
          }
        }
        if(position?.journal===row.parent){
          for(const seat of ['player1','player2']){
            const value=seat==='player1'?row.interval:row.protossInterval;
            const delta=position.legalCount===1||row.provedBestFor?.includes(seat)?'0 个百分点':impactLabel(value??unknown,position.before[seat],seat===row.side?'player1':'player2');
            const anchor=nativeOpening&&position.journal===job?'相对首部署前':'相对本手行动前';
            line.append(' · '+anchor+names[seat]+'独胜变化 '+delta);
          }
        }
        if(row.totalWeight>1)line.append(' · 已验骰路权重 '+row.coveredWeight+'/'+row.totalWeight+'，此收据展示其中一条。');
        if(row.point){
          const models=document.createElement('small');line.append(models);
          readFormation(url).then(text=>{models.textContent=text?'模型落点（英寸） '+text:'';})
            .catch(()=>{models.textContent='模型落点暂时无法读取。';});
        }
        line.append(' ',branchButton('在战桌查看此'+choice,row.replayJob??job,row.receipt,undefined,row.side));
        if(!nativeOpening)line.append(' ',continuationControls(job,row.receipt,lines.find(l=>l.start===row.receipt),choice));
        else for(const o of row.outcomeReceipts){
          if(row.outcomes>1)line.append(' ',branchButton('查看骰路 '+o.outcome+'（权重 '+o.weight+'/'+row.totalWeight+'）',row.replayJob??job,o.journal));
          line.append(' ',nativeContinuation(job,row,o));
        }
        options.append(line);
      }
    }
    if(details.open)fill();
    details.ontoggle=()=>{
      if(!details.isConnected)return;
      if(details.open){openReplies.add(key);if(!options.childElementCount)fill();}else openReplies.delete(key);
    };
    container.append(details);
  }
}
function draw(r,showDetail,onInspect){
  const b=document.createElement('div');b.className='action-row';
  if(showDetail){
    const inspect=document.createElement('button');inspect.className='inspect';
    inspect.textContent=description(r);inspect.onclick=()=>{inspecting=r.hash;if(onInspect)onInspect();else render(latestState);};
    b.append(inspect);
  }else b.append(document.createTextNode(description(r)));
  b.append(document.createTextNode(' · '+boundsLabel(r.interval)));
  if(r.nativeView)return b;
  const messages=[];
  if(r.search){
    const report=r.search;
    messages.push('五回合搜索已验 '+report.edges+' 条转移，到达第 '+report.roundReached+' 回合，已见 '+report.terminalCount+' 次终局。');
    for(const terminal of report.endings)messages.push('已见终局：人族 '+terminal.scores.player1+' ∶ '+terminal.scores.player2+' 神族。');
    messages.push('开放行动菜单 '+report.gaps.openMenus+'，待展开局面 '+report.gaps.frontierStates+'，有剩余概率的骰池 '+report.gaps.partialDice+'。');
  }else if(r.job)messages.push('五回合搜索已排队。');
  if(r.status==='error')messages.push('本批暂停，需要核对裁判记录。');
  if(r.status==='repairing')messages.push('正在用裁判收据恢复搜索记录。');
  if(r.status==='needs_coverage')messages.push('当前候选已展完，仍需补充行动或条件骰覆盖。');
  if(r.edges)messages.push('短程试算 '+r.edges+' 条转移。');
  const linked=historyAvailable&&(sceneName==='equipped'||historyName||branchName||armourName)&&r.job;
  if(linked&&r.point&&r.search?.edges>0)b.append(' ',branchButton('在战桌查看落点',r.job));
  if(linked)b.append(' ',continuationControls(r.job,'',r.lines?.find(line=>!line.start)));
  const replies=[...(linked?[]:r.search?.replies??[]),...(r.replies??[])];
  if(replies.length){
    const side=perspective.value;
    const choices=[...new Set(replies.map(a=>(names[a.side]??a.side)+' '+description(a)+' → '+names[side]+'独胜 '+
      boundsLabel((side==='player2'?a.protossInterval:a.interval)??unknown)+(a.provedBestFor?.includes(side)?'（此局面已证最优）':'（最优性未知）')))];
    messages.push('已验回应：'+choices.join(' ／ ')+'。');
  }
  if(messages.length){const detail=document.createElement('small');detail.textContent=messages.join(' ');b.append(detail);}
  if(linked){
    const replies=r.search?.replies??[];
    appendReplyGroups(b,r.job,replies,r.lines);
    for(const line of r.lines??[])if(line.start&&!replies.some(reply=>reply.receipt===line.start)){
      b.append(' ',branchButton('查看续搜起点',r.job,line.start),' ',continuationControls(r.job,line.start,line));
    }
  }
  return b;
}
function originalDeploymentPanel(){
  const panel=document.createElement('details'),heading=document.createElement('summary');
  const select=document.createElement('select'),refresh=document.createElement('button'),rows=document.createElement('div');
  const reset=document.createElement('button');
  select.setAttribute('aria-label','选择原局首部署分队');refresh.textContent='更新原局覆盖';reset.textContent='改与部署前比较';
  panel.append(heading,select,' ',refresh,' ',reset,rows);panel.hidden=true;by('coverage').after(panel);
  let data=null,reference=null;
  function visible(){return data&&(!latestState||latestState.revision===0&&latestState.stateHash===data.state);}
  function draw(){
    panel.hidden=!visible();if(panel.hidden)return;
    heading.textContent='首部署原局 · '+data.witnessedUnits+'/'+data.units+' 个分队 · '+data.witnessed+'/'+data.groups+' 组分队与入场边已有收据'+
      (data.certifiedGroups!=null?' · '+data.certifiedGroups+'/'+data.groups+' 组已复验一套队形的平移边界':'');
    const all=data.rows.flatMap(g=>g.actions),chosen=all.find(a=>a.action===reference);
    reset.hidden=!chosen;rows.replaceChildren();
    if(data.automatic){
      const a=data.automatic,progress=document.createElement('p');
      progress.textContent='后台已自动试算 '+a.attempted+' 套首部署，新增 '+a.newActions+' 套，裁判拒绝 '+a.rejected+' 套。对手已有 '+a.replyPlacements+' 套已签名的自动部署回应。';
      rows.append(progress);
    }
    for(const group of data.rows.filter(g=>g.unit===select.value)){
      const title=document.createElement('strong'),block=document.createElement('div');
      title.textContent=edgeNames[group.side]+' · '+group.entry+' · '+group.actions.length+' 项已验部署';
      block.append(title);
      if(!group.actions.length)block.append(' · 可拖动模型选择此处的部署，等待原局复验。');
      for(const move of group.actions){
        const el=document.createElement('div'),label=document.createElement('div');
        label.textContent=move.leader+' ('+move.point.join(', ')+') 英寸'+(move.formation.length?'，队员 '+move.formation.map(m=>m.model+' ('+m.x+', '+m.y+')').join('、'):'');
        if(move.automatic)label.append(move.automatic==='new'?' · 后台自动发现':' · 后台命中已有部署');
        el.append(label);
        const baseline=chosen?.bounds??data.before;
        const tag=chosen?'相对 '+chosen.leader+' ('+chosen.point.join(', ')+') 的所选队形':'相对部署前';
        for(const side of ['player1','player2']){
          const value=move.bounds[side],diff=chosen?.action===move.action?'0 个百分点':impactLabel(value,baseline[side],chosen?null:(data.side===side?'player1':'player2'));
          const line=document.createElement('div');line.textContent=names[side]+'独胜 '+boundsLabel(value)+'，'+tag+' '+diff;el.append(line);
        }
        const b=document.createElement('button');b.textContent=chosen?.action===move.action?'当前比较基准':'以这套部署为基准';b.disabled=chosen?.action===move.action;
        b.onclick=()=>{reference=move.action;draw();};
        const proof=document.createElement('a');proof.href='/equipped-receipts/search/'+data.root+'/'+move.receipt+'.json';
        proof.target='_blank';proof.rel='noreferrer';proof.textContent='原局部署收据';
        el.append(b,' ',branchButton('部署后看行动与回应',data.root,move.receipt,undefined,data.side),' ',proof,' ',
          nativeContinuation(data.root,{parent:data.root,action:move.action},{journal:move.receipt,line:move.line}));
        for(const pair of data.formationPairs??[]){
          if(pair.selected!==move.action&&pair.reference!==move.action)continue;
          const peer=pair.selected===move.action?pair.reference:pair.selected;
          const link=document.createElement('a');
          link.href=formationDeskUrl(data.root,move.receipt,move.action,peer,data.side);
          link.textContent='比较同一领队路径下的另一队形（共有 '+(pair.sharedInputCount??pair.sharedReplies.length)+' 种已验回应）';
          el.append(' ',link);
        }
        if(move.boundedInput){
          const q=move.boundedInput,anchor=group.actions.find(a=>a.action===q.base&&a.receipt===q.receipt);
          if(anchor){
            const compare=document.createElement('button');compare.textContent='对照平移前的部署';
            compare.disabled=chosen?.action===anchor.action;compare.onclick=()=>{reference=anchor.action;draw();};el.append(' ',compare);
          }
        }
        if(move.proof){
          const detail=deploymentBoundaryDetails(data.root,move.action);
          const run=data.automatic?.bounded?.find(b=>b.base===move.action&&b.proof===move.proof.digest);
          if(run)el.append(' 后台已从余域另试 '+run.attempted+' 个坐标，裁判签名 '+run.accepted+' 个。');
          el.append(detail);
        }
        block.append(el);
      }
      rows.append(block);
    }
  }
  async function load(){
    refresh.disabled=true;
    try{
      const res=await fetch('/equipped-receipts/original-deployment-coverage.json',{cache:'no-store'});if(!res.ok)return;
      const packet=await res.json(),prior=select.value;data=packet;
      const units=[...new Set(data.rows.map(g=>g.unit))];
      select.replaceChildren(...units.map(u=>new Option(u,u)));if(units.includes(prior))select.value=prior;
      draw();
    }catch{if(data)rows.append('原局部署覆盖更新失败。');}
    finally{refresh.disabled=false;}
  }
  select.onchange=draw;reset.onclick=()=>{reference=null;draw();};refresh.onclick=load;load();
  return {draw,updateState(){panel.hidden=!visible();}};
}
function setupOpeningCoverage(){
  if(sceneName==='e2')return originalDeploymentPanel();
  const panel=document.createElement('details'),summary=document.createElement('summary');
  const select=document.createElement('select'),rows=document.createElement('div'),update=document.createElement('button');
  select.setAttribute('aria-label','选择首部署分队');update.textContent='更新部署覆盖';
  const reset=document.createElement('button');reset.textContent='改与行动前比较';reset.hidden=true;
  panel.append(summary,select,' ',update,' ',reset,rows);panel.hidden=true;by('coverage').after(panel);
  let data=null,busy=false,reference=null;
  function isOpening(){
    return !latestState||(latestState.revision===0&&latestState.stateHash===data?.source);
  }
  function draw(){
    panel.hidden=!data||!isOpening();if(panel.hidden)return;
    summary.textContent='试走房部署覆盖 · '+data.units.length+' 个分队 · '+data.replayed+'/'+data.offered+' 组分队与入场边已有重放收据';
    const unit=data.units.find(u=>u.unit===select.value);
    const chosen=data.units.flatMap(u=>u.entries.flatMap(e=>e.samples)).find(s=>s.action===reference);
    reset.hidden=!chosen;rows.replaceChildren();if(!unit)return;
    for(const entry of unit.entries){
      const block=document.createElement('div'),title=document.createElement('strong');
      title.textContent=edgeNames[entry.side]+' · '+entry.entry;block.append(title);
      for(const grid of entry.grids??[]){
        const panel=document.createElement('details'),head=document.createElement('summary'),info=document.createElement('div');
        const sample=entry.samples.find(s=>s.job===grid.base),w=grid.window;
        head.textContent='固定领队与队形'+(sample?' ('+sample.point.join(', ')+')':'')+' · 已验 '+grid.checked+' 个坐标';
        info.textContent='沿'+edgeNames[entry.side]+'入场 '+w.start/1000+'–'+w.end/1000+' 英寸，领队离边深度 0–'+w.maximumDepth/1000+
          ' 英寸。保持入场路径形状和各模型相对位置，按 0.001 英寸精度取点。原比赛房接受 '+(grid.checked-grid.rejected)+
          ' 个，拒绝 '+grid.rejected+' 个。';
        panel.append(head,info);
        const n=value=>value.toLocaleString('zh-CN');
        const remainder=document.createElement('div');
        if(grid.boundary){
          const b=grid.boundary,i=b.inside;
          remainder.textContent='共 '+n(w.total)+' 个坐标。整队底座边界、领队入场范围和直线路程可排除 '+n(b.excluded)+
            ' 个。保留沿边 '+i.start/1000+'–'+i.end/1000+' 英寸、深度 '+i.minimumDepth/1000+'–'+i.maximumDepth/1000+
            ' 英寸。范围内已逐点核验 '+n(i.total-b.open)+' 个，仍有 '+n(b.open)+' 个待裁判核验。';
          const proof=document.createElement('a');
          proof.href='/equipped-receipts/opening-grid/bounds/'+b.digest+'.json';
          proof.textContent='查看边界依据与 '+b.checks+' 次原裁判预览';proof.target='_blank';proof.rel='noopener';
          panel.append(remainder,proof);
        }else{
          remainder.textContent='这组队形的坐标窗尚余 '+n(grid.unexamined)+' 个待核验位置。';panel.append(remainder);
        }
        for(const r of grid.refusals){const detail=document.createElement('div');detail.textContent='原裁判拒绝 · 沿边 '+r.along/1000+
          ' 英寸，深度 '+r.depth/1000+' 英寸 · '+r.reason;panel.append(detail);}
        block.append(panel);
      }
      if(!entry.samples.length)block.append(' · 尚待取样，可在战桌拖动部署。');
      for(const sample of entry.samples){
        const line=document.createElement('div'),side=perspective.value;
        const value=sample.value?.[side]??unknown;
        const delta=chosen?.action===sample.action?'0 个百分点':chosen?impactLabel(value,chosen.value?.[side]??unknown,null):
          impactLabel(value,data.before[side],data.side===side?'player1':'player2');
        const baseline=chosen?'相对所选落点 ('+chosen.point.join(', ')+')':'相对行动前';
        line.append('领队 ('+sample.point.join(', ')+') 英寸 · '+(sample.formation.length+1)+' 个模型 · '+
          (sample.receipt?'试走房已重放':sample.sourceReceipt?'原比赛房已重放，可从此处试走':'已通过预览，等待重放')+' · '+names[side]+'独胜 '+boundsLabel(value)+' · '+baseline+' '+delta+' ');
        if(sample.sourceReceipt){const proof=document.createElement('a');proof.href='/equipped-receipts/opening-grid/'+sample.sourceReceipt+'.json';
          proof.target='_blank';proof.rel='noreferrer';proof.textContent='原比赛房部署收据';line.append(proof,' ');}
        const playable=sample.receipt??sample.sourceReceipt;
        if(playable)line.append(branchButton('从这个落点试走',sample.job,playable));
        const compare=document.createElement('button');
        compare.textContent=sample.action===reference?'当前比较基准':'以此走法为基准';compare.disabled=sample.action===reference;
        compare.onclick=()=>{reference=sample.action;draw();};
        line.append(' ',compare);
        if(data.spatialBudgetEnabled){
          const extend=document.createElement('button'),status=document.createElement('span');
          extend.textContent='固定此队形扩搜落点';
          const request=sample.gridRequest;
          if(request)status.textContent=request.status==='error'?'空间搜索中断 · '+request.error:
            ' · 坐标预算 '+request.wanted+'，已核验 '+sample.gridChecked+' 个';
          extend.onclick=async()=>{
            extend.disabled=true;
            try{
              const budget=Number(by('budget').value);
              if(!Number.isInteger(budget)||budget<1||budget>32)throw Error('每批坐标数为 1 至 32');
              const through=Math.max(sample.gridChecked??0,sample.gridRequest?.wanted??0)+budget;
              const result=await api('opening-grid',{job:sample.job,through});
              sample.gridRequest=result;
              status.textContent=' · 已请求核验至第 '+result.wanted+' 个坐标，已验 '+result.checked+' 个';
            }catch(error){status.textContent=' · '+error.message;}
            finally{extend.disabled=false;}
          };
          line.append(' ',extend,status);
        }
        if(sample.handoffReady)line.append(openingHandoffPanel(sample,chosen));
        else if(data.spatialBudgetEnabled&&sample.sourceReceipt){
          const seek=document.createElement('button'),state=sample.handoffRequest;
          const queued=state&&['queued','running'].includes(state.status);
          seek.textContent=queued?'换手回应已排队':state?.status==='error'?'重新搜索换手回应':'搜索结束激活后的回应';
          seek.disabled=queued;line.append(' ',seek);
          seek.onclick=async()=>{
            seek.disabled=true;
            try{await api('opening-handoff',{job:sample.job});seek.textContent='换手回应已排队';}
            catch(error){by('note').textContent=error.message;seek.disabled=false;}
          };
        }
        if(sample.formation.length){
          const formation=document.createElement('details'),label=document.createElement('summary');
          label.textContent='查看逐模型队形';formation.append(label);
          for(const member of sample.formation){
            const text=document.createElement('div');
            text.textContent=member.model+' · ('+member.x+', '+member.y+') 英寸'+(member.rotation?' · '+member.rotation+'°':'');
            formation.append(text);
          }
          line.append(formation);
        }
        block.append(line);
      }
      rows.append(block);
    }
  }
  async function load(){
    if(busy)return;busy=true;update.disabled=true;
    try{
      const response=await fetch('/equipped-receipts/opening-segments.json');
      if(!response.ok){if(data)throw Error('部署覆盖暂时无法更新');return;}
      const next=await response.json(),prior=select.value;data=next;
      select.replaceChildren(...data.units.map(u=>new Option(u.unit,u.unit)));
      if(data.units.some(u=>u.unit===prior))select.value=prior;
      draw();
    }catch(error){if(data)rows.append(document.createTextNode(error.message));}
    finally{busy=false;update.disabled=false;}
  }
  select.onchange=draw;update.onclick=load;reset.onclick=()=>{reference=null;draw();};
  if(sceneName==='equipped')load();
  return {draw,updateState(){panel.hidden=!data||!isOpening();}};
}
function showSavedOpening(){
  if(latestState||!savedSearch?.jobs.length)return;
  savedOpening.hidden=false;savedOpening.replaceChildren();
  const heading=document.createElement('strong');
  heading.textContent='回放起点第 '+savedSearch.revision+' 步已保存的走法与回应';
  savedOpening.append(heading);
  const source=openingRecord?.revision===savedSearch.revision&&openingRecord?.before===savedSearch.state?openingRecord:null;
  const side=perspective.value,rows=savedSearch.jobs.map(job=>{
    const interval=(side==='player2'?job.search?.protossInterval:job.search?.interval)??unknown;
    return {...job,interval:useOriginalClock(source)?unknown:provedPayment(job,source,side,interval)};
  });
  if(source){
    const recorded=rows.find(row=>row.side===source.side&&(row.hash===source.proposal||
      source.ruleActionHash&&row.ruleActionHash===source.ruleActionHash));
    if(recorded){
      if(!useOriginalClock(source))recorded.interval=overlap(recorded.interval,source[side].selected);
      else{recorded.sourceJournal=source.journal;recorded.sourceProposal=source.proposal;}
    }else rows.unshift({hash:'@recorded',kind:(useOriginalClock(source)?'原局时钟下一手 · ':'实跑下一手 · ')+(names[source.kind]??source.kind),side:source.side,interval:source[side].selected});
  }
  const displayed=useOriginalClock(source)?originalRows(rows,source,side,null):rows;
  for(const row of displayed)savedOpening.append(draw(row,true,showSavedOpening));
  const selected=rows.find(r=>r.hash===inspecting);
  if(selected){
    if(useOriginalClock(source)){compareOriginalPosition(rows,selected,source,side,null);return;}
    const owner=selected.side===side?'player1':'player2';
    const before=useOriginalClock(source)&&selected.hash!=='@recorded'?unknown:source?.[side].before??unknown;
    const choices=useOriginalClock(source)?(selected.hash==='@recorded'?[selected]:rows.filter(r=>r.hash!=='@recorded')):rows;
    comparison(choices,selected,before,owner,false,'');
  }
}
function showReverseRoute(source){
  if(source.revision!==2&&source.kind!=='score_mission'&&source.kind!=='check_mission_end_game')return;
  const url='/equipped-receipts/regression'+(source.revision===2?'':'/'+source.round)+'.json';
  const line=document.createElement('div');recordedValue.append(line);
  let saved=reverseReads.get(url);
  if(!saved||saved.until<Date.now()){
    saved={until:Date.now()+30000,promise:fetch(url,{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)};
    reverseReads.set(url,saved);
  }
  saved.promise.then(proof=>{
    if(!proof||!line.isConnected)return;
    const score=proof.scoring;
    if(source.revision===2&&(source.journal!==proof.opening.journal||source.proposal!==proof.opening.action))return;
    if(source.kind==='score_mission'&&source.nextJournal!==score?.journal)return;
    if(source.kind==='check_mission_end_game'&&source.nextJournal!==proof.journal)return;
    const evidence=document.createElement('a');evidence.href='/equipped-receipts/regression/'+proof.round+'.json';
    evidence.target='_blank';evidence.rel='noreferrer';evidence.textContent='检查反推路线';
    line.append('从第 '+proof.round+' 回合'+(proof.terminal?'终局':'计分')+'反推至首部署，逐步核对 '+proof.verifiedSteps+
      ' 手。该局面比分为人族 '+proof.scores.player1+' ∶ '+proof.scores.player2+' 神族。 ',evidence);
    if(!score)return;
    const side=perspective.value,goal=score.goals[side];
    if(goal.minimumChanges===null)return;
    const owners={...names,none:'无人控制'};
    const examples=goal.examples.map(example=>{
      const changes=example.changes.map(c=>c.marker+' 号点从'+owners[c.from??'none']+'变为'+owners[c.to??'none']).join('、');
      return changes+'时为 '+example.scores.player1+' ∶ '+example.scores.player2;
    });
    const detail=document.createElement('div');
    detail.textContent=goal.minimumChanges===0?'实跑计分已满足'+names[side]+'领先的条件。':'保持本次击毁补给得分，'+names[side]+'要在这次计分后领先，至少需改变 '+goal.minimumChanges+' 个任务点的归属。'+
      examples.join('；')+'。任务点归属仍取决于双方后续行动。';
    line.append(detail);
    for(const source of proof.approaches??[]){
      const link=document.createElement('a');
      link.href='/desk?scene='+source.scene+'&seat='+source.side;
      link.textContent='从第 '+source.revision+' 步比较 '+[...new Set(source.moves.map(m=>m.marker))].join('、')+' 号点的已验走法';
      line.append(link,' ');
    }
  });
}
function showScoreTrials(source,side,opened){
  for(const target of source.deploymentScoreTargets??[]){
    const p=document.createElement('p'),a=document.createElement('a');
    a.href='/desk?scene=e'+(target.scoreRevision-1);a.textContent='查看该次计分';
    p.append('第 '+target.actionRevision+' 手 '+target.unit+' 的原部署已登记。原局在第 '+target.round+
      ' 回合第 '+target.scoreRevision+' 手计至 '+target.scores.player1+'∶'+target.scores.player2+
      '。更换部署能否改变该次计分或整局胜负仍未知。 ',a);recordedValue.append(p);
  }
  for(const tail of source.forcedScoreTails??[]){
    const text=document.createElement('p'),link=document.createElement('a');
    link.href='/desk?scene=e'+Math.max(0,tail.fromRevision-1);link.textContent='回看第 '+tail.fromRevision+' 手前的选择';
    text.append('第 '+tail.fromRevision+' 手后，到第 '+tail.toRevision+' 手计分前只剩 '+(tail.toRevision-tail.fromRevision)+
      ' 个已验的强制步骤，途中没有掷骰。这条路线的该次比分已确定为 '+tail.scores.player1+'∶'+tail.scores.player2+'。 ',link);
    recordedValue.append(text);
  }
  const sources=source.scoreTrialSources??[];
  if(sources.length){
    const group=document.createElement('details'),title=document.createElement('summary');
    group.dataset.scoreChoice='sources';group.open=opened.has('sources');
    title.textContent='从后续计分追溯的较早走法';group.append(title);
    const seen=new Set();
    for(const item of sources){
      const key=[item.goalRevision,item.revision,item.marker].join('/');
      if(seen.has(key))continue;seen.add(key);
      const row=document.createElement('div'),a=document.createElement('a');
      a.href='/desk?scene=e'+item.revision+'&seat='+item.side;
      a.textContent='第 '+(item.revision+1)+' 手 · '+item.unit+' · '+item.marker+' 号点';
      row.append('第 '+item.goalRound+' 回合第 '+item.goalRevision+' 手结算，回看 ',a);group.append(row);
    }
    recordedValue.append(group);
  }
  for(const trial of source.scoreTrials??[]){
    if(source.before!==trial.sourceState||source.journal!==trial.sourceJournal||source.nextJournal!==trial.observed.receipt)continue;
    const panel=document.createElement('details'),title=document.createElement('summary');
    panel.dataset.scoreChoice=trial.task;panel.open=opened.has(trial.task);
    title.textContent='比较 '+trial.unit+' 的两个落点'+(trial.response||trial.originalClockReply?'及对手回应':'');panel.append(title);
    const roles={player1:'人族',player2:'神族',none:'无人控制'};
    const changes=trial.requiredControlChanges.map(c=>c.marker+' 号点从'+roles[c.from??'none']+'变为'+roles[c.to??'none']).join('、');
    const conditions=document.createElement('p');
    conditions.textContent='第 '+trial.goalRound+' 回合原比分 '+trial.observedScores.player1+'∶'+trial.observedScores.player2+
      '。若仅'+changes+'，此前比分和本回合击毁得分相同，比分为 '+trial.scoreIf.player1+'∶'+trial.scoreIf.player2+'。'+(trial.originalLine?.scoreReceipt?'该路线的实际计分见下方。':'这项控制权变化仍待验证。');
    panel.append(conditions);
    const jobs=latestState?.stateHash===trial.sourceState?latestState.jobs:savedSearch?.state===trial.sourceState?savedSearch.jobs:[];
    const job=jobs?.find(j=>j.job===trial.job);
    const studyBounds=side==='player1'?job?.search?.interval:job?.search?.protossInterval;
    const nativeBound=(move,fallback)=>{
      const choice=source.originalActionFork?.choices.find(c=>c.receipts.some(r=>r.child===move.receipt));
      return choice?overlap(fallback,choice[side]):fallback;
    };
    const recorded=nativeBound(trial.observed,source[side].selected),alternative=nativeBound(trial.alternative,unknown);
    const positions=[['原走法',trial.observed,recorded],['替代走法',trial.alternative,alternative]];
    for(const [label,placement,bounds] of positions){
      const p=document.createElement('div');
      p.textContent=label+' ('+placement.point.join(', ')+') 英寸，距 '+trial.marker+' 号点 '+placement.distance.toFixed(2)+' 英寸。'+
        names[side]+'独胜 '+boundsLabel(bounds)+'。';panel.append(p);
    }
    const delta=document.createElement('div');
    delta.textContent='替代走法相对原走法 · '+names[side]+'独胜变化 '+impactLabel(alternative,recorded,null)+'。';
    panel.append(delta);
    if(trial.originalLine){
      const line=trial.originalLine,p=document.createElement('p');
      p.textContent='替代部署沿原局时钟已独立续跑到第 '+line.revision+' 手。'+
        (line.scoreReceipt?actualScoreText(line)+'指定的全部计分条件'+(line.met?'已实现。':'未实现。'):line.status==='earlier_terminal'?'裁判已提前判终。':line.status==='terminal_pending_ruling'?'终止原因待核验。':'该路线仍待到达计分。');
      panel.append(p);
    }
    if(trial.originalResponses){
      for(const [key,label] of [['observed','原部署'],['alternative','替代部署']]){
        const g=trial.originalResponses[key];if(!g)continue;
        const head=document.createElement('p');
        head.textContent=label+'后，第 5 手'+names[g.side]+'有 '+g.finite+' 个固定动作、'+g.domains+' 组带参数动作。已独立复验以下 '+g.replies.length+' 个具体回应。';
        panel.append(head);
        appendOriginalReplies(panel,g,trial.sourceJournal);
      }
    }
    if(trial.originalClockReply){
      const reply=trial.originalClockReply,note=document.createElement('p');
      note.textContent='原局时钟已独立复验两条路线。'+trial.unit+' 结束激活后，第 '+reply.revision+' 手'+names[reply.side]+
        '均可将 '+reply.unit+' 部署到 ('+reply.point.join(', ')+') 英寸。此回应是否最强，以及到终场的胜率，均未知。';
      if(!trial.originalResponses)panel.append(note);
      else if(!Object.values(trial.originalResponses).some(g=>g.replies.some(r=>r.bestFor?.includes(side))))panel.append('对该独胜目标，最强回应仍未知。');
      for(const [label,move] of [['原落点',trial.observed],['替代落点',trial.alternative]]){
        panel.append(branchButton('试走房 · '+label+'后的对手选择',move.job,move.studyLeaf,'first-opponent',reply.side));
      }
    }
    const response=trial.response;
    if(!response&&!trial.originalClockReply){
      const next=document.createElement('p');
      next.textContent='该替代行动已在原局复验并登记续搜。对手回应待验证。';
      panel.append(next);
      if(job?.search?.edges>0)panel.append(branchButton('在试走房打开该落点',trial.job));
    }
    if(response){
      const note=document.createElement('p');
      note.textContent='替代行动已在原局签名。下列后续取自试走房，'+names[side]+'在试走房的独胜区间为 '+boundsLabel(studyBounds??unknown)+'。原局后续仍待按原时钟复验。';
      panel.append(note,branchButton('打开替代落点',trial.job,response.move));
      const next=response.afterMove;
      if(next?.side===trial.side){
        const menuLine=document.createElement('p');
        menuLine.textContent='落点确定后仍由'+names[next.side]+'行动，有 '+next.finite+' 项固定行动和 '+next.parameterDomains+
          ' 类带参数行动，包括 '+next.actions.map(a=>a.ability??names[a.kind]??a.kind).join('、')+'。';
        panel.append(menuLine);
      }
      if(response.opponent){
        const options=response.opponent,line=document.createElement('p');
        const gate=response.handoff.map(a=>names[a.side]+(names[a.kind]??a.kind)).join('，');
        line.textContent=(gate?gate+'后，':'')+names[options.side]+'可选 '+options.finite+' 项固定行动和 '+options.parameterDomains+
          ' 组带参数行动。可在这个局面自行选走法。';
        panel.append(line,branchButton('打开'+names[options.side]+'的回应菜单',trial.job,options.journal,undefined,options.side));
      }
      for(const reply of response.replies){
        const line=document.createElement('div');
        line.append(description(reply)+(reply.recordedRevision?' · 与原第 '+reply.recordedRevision+' 手参数相同':'')+' ',
          branchButton('比较回应',trial.job,reply.receipt,'first-opponent',reply.side),
          branchButton('回放这手之后',trial.job,reply.receipt,undefined,reply.side));
        panel.append(line);
      }
    }
    recordedValue.append(panel);
  }
}

function showRecorded(source,side){
  endingPicker.show(source,side);
  const expanded=source&&recordedValue.dataset.revision===String(source.revision)&&recordedValue.querySelector('details')?.open;
  const opened=new Set(source&&recordedValue.dataset.revision===String(source.revision)?
    [...recordedValue.querySelectorAll('details[data-score-choice][open]')].map(d=>d.dataset.scoreChoice):[]);
  recordedValue.replaceChildren();recordedValue.hidden=!source;
  if(!source)return;
  recordedValue.dataset.revision=String(source.revision);
  const value=source[side],evidence=document.createElement('a');
  evidence.href='/equipped-receipts/values.json';evidence.target='_blank';evidence.rel='noreferrer';evidence.textContent='逐步回算记录';
  recordedValue.append('实跑原局第 '+source.revision+' 步后，行动前'+names[side]+'独胜 '+boundsLabel(value.before)+
    '，选实跑下一手 '+boundsLabel(value.selected)+'。'+(source.onlyAction?'仅此一手，变化 0 个百分点。':'')+
    '已从第 '+source.verifiedThrough+' 步回算。',evidence);
  if(source.missingNextOriginal){
    recordedValue.append(' 下一步缺少原始行动收据。裁判已分别核验原局的后续局面和从这里重新执行的走法。');
    if(source.reconfirmedJournal&&source.endingTrees?.cases.some(c=>c.action===source.proposal)){
      const proof=document.createElement('a');proof.href='/equipped-receipts/ending-tree/'+source.proposal+'.json';
      proof.target='_blank';proof.rel='noreferrer';proof.textContent='查看重走这手后各方的选择与终局证明';recordedValue.append(' ',proof);
    }
  }
  showScoreTrials(source,side,opened);
  showReverseRoute(source);
  if(source.casualtyChoices){
    const block=document.createElement('section'),title=document.createElement('strong');
    title.textContent=source.casualtyChoices.unit+' 的伤亡分配';block.append(title);
    for(const move of source.casualtyChoices.moves){
      const row=document.createElement('p'),start=document.createElement('button');
      const survivors=move.survivors.map(m=>m.id+' ('+m.x+', '+m.y+') 英寸').join('、')||'无';
      let interval=move.recorded?value.selected:unknown;
      const job=move.ruleAction&&latestState?.stateHash===source.before?latestState.jobs.find(j=>j.ruleActionHash===move.ruleAction):null;
      const searched=side==='player1'?job?.search?.interval:job?.search?.protossInterval;
      if(searched)interval=overlap(interval,searched);
      row.append('移除 '+move.removed.join('、')+'，留场 '+survivors+'。按实跑策略续走 '+move.steps+' 步，终场人族 '+
        move.terminal.scores.player1+' ∶ '+move.terminal.scores.player2+' 神族。最佳应对下'+names[side]+'独胜 '+boundsLabel(interval)+
        '，相对行动前 '+impactLabel(interval,value.before,source.side===side?'player1':'player2')+'。 ');
      start.type='button';start.textContent='从此分配续搜';
      start.onclick=async()=>{
        start.disabled=true;
        try{
          const choice=await api('preview-recorded-choice',{pre:source.before,journal:source.journal,action:move.action});
          if(choice.state!==source.before||choice.journal!==source.journal||choice.sourceProposal!==move.action)throw Error('伤亡分配预览与原局不符');
          await api('continue',{job:choice.job});inspecting=choice.action;
          by('note').textContent='已登记这项伤亡分配，搜索将继续核对双方回应。';await refresh();
        }catch(error){by('note').textContent=error.message;}finally{start.disabled=false;}
      };
      row.append(start);block.append(row);
    }
    recordedValue.append(block);
  }
  if(source.endingChoices)for(const choice of source.endingChoices){
    const row=document.createElement('div');
    row.textContent='选择'+names[choice.first]+'先行动，'+names[side]+'终局独胜 '+boundsLabel(choice[side])+
      '，相对选择前 '+impactLabel(choice[side],value.before,null)+'。';
    if(choice.bothPassed){
      const scores=choice.bothPassed.scores;
      row.append('双方依次让过的已验路线，终场人族 '+scores.player1+' ∶ '+scores.player2+' 神族。');
    }
    if(choice.forcedOpponentReply){
      const reply=choice.forcedOpponentReply;
      row.append(names[reply.side]+'在首个回应窗口只能'+(names[reply.kind]??reply.kind)+'。');
    }
    recordedValue.append(row);
  }
  if(source.endingAbilities){
    const details=document.createElement('details'),label=document.createElement('summary');
    const {options,tested}=source.endingAbilities;
    label.textContent='神族有 '+options+' 个单位与能力组合，查看已实跑的 '+tested.length+' 条路线';
    details.open=!!expanded;
    details.append(label);
    for(const family of source.endingAbilities.families){
      const row=document.createElement('div');
      row.textContent=family.ability+' 可由 '+family.units+' 支分队发动，共有 '+family.paymentChoices+' 种单位与支付组合。';
      details.append(row);
    }
    for(const line of tested){
      const row=document.createElement('div');
      row.textContent=line.unit+' 发动 '+line.ability+'，支付 '+line.paidCards+' 张牌。这条路线终场人族 '+
        line.scores.player1+' ∶ '+line.scores.player2+' 神族。';
      details.append(row);
    }
    recordedValue.append(details);
  }
  if(source.openingSupport){
    const block=document.createElement('div'),link=document.createElement('a');
    for(const option of source.openingSupport){
      const row=document.createElement('div');
      row.textContent='雷诺部署 ('+option.point.join(', ')+') 英寸后，狮鹫支援可在 ('+
        option.supportPoint.join(', ')+') 英寸放置破坏无人机。另一个部署位置够不到这个落点。';
      const jobs=latestState?.jobs??(savedSearch?.state===source.before?savedSearch.jobs:[]);
      const lines=jobs.find(j=>j.job===option.openingJob)?.lines??[];
      if(lines.some(line=>line.start)){
        supportRead??=fetch('/equipped-receipts/opening-support.json').then(r=>r.ok?r.json():null).catch(()=>null);
        supportRead.then(async proof=>{
          if(!proof||proof.source!==source.before||proof.sourceJournal!==source.journal||!row.isConnected)return;
          const move=proof.rows.find(m=>m.openingJob===option.openingJob);
          const original=proof.receipts.find(r=>r.journalHash===move?.castReceipt);
          if(!original)return;
          for(const line of lines.filter(l=>l.start)){
            const url='/equipped-receipts/search/'+option.openingJob+'/'+line.start+'.json';
            if(!supportBranches.has(url))supportBranches.set(url,fetch(url).then(r=>r.ok?r.json():null).catch(()=>null));
            const cast=await supportBranches.get(url);
            if(!row.isConnected)return;
            if(cast?.postStateRevision!==2||cast.matchBindingHash!==original.matchBindingHash||
              cast.preStateHash!==original.preStateHash||cast.postStateHash!==original.postStateHash||
              cast.action.sourceActionHash!==original.action.sourceActionHash||cast.proposalHash!==original.proposalHash)continue;
            const current=jobs.find(j=>j.job===move.openingJob&&j.hash===move.openingAction);
            const alternative=proof.rows.find(m=>m.openingJob!==move.openingJob);
            const other=jobs.find(j=>j.job===alternative?.openingJob&&j.hash===alternative.openingAction);
            if(current&&other){
              const compare=document.createElement('button');
              compare.textContent='与 ('+alternative.point.join(', ')+') 的部署比较';
              compare.onclick=()=>{
                inspecting=current.hash;
                const redraw=()=>latestState?render(latestState):showSavedOpening();
                redraw();by('compare').value=other.hash;redraw();
              };
              row.append(' ',compare);
            }
            row.append(' ',branchButton('查看雷诺部署',option.openingJob,line.start,1),
              ' ',branchButton('查看无人机落点',option.openingJob,line.start,2));
            if(line.head){
              row.append(' · 这条支援路线已走 '+line.depth+' 手，到第 '+line.round+' 回合。',
                branchButton('回放这条支援线',option.openingJob,line.head));
              if(line.depth>=4)row.append(' ',branchButton('比较神族首个回应',option.openingJob,line.head,'first-opponent','player2'));
            }
            break;
          }
        });
      }
      block.append(row);
    }
    link.href='/equipped-receipts/opening-support.json';link.target='_blank';link.rel='noreferrer';link.textContent='查看部署、支援与距离核验';
    block.append(link);recordedValue.append(block);
  }
  if(source.payments?.cases.length){
    const details=document.createElement('details'),summary=document.createElement('summary');
    const paid=source.payments,trees=new Map(source.endingTrees?.cases.map(c=>[c.action,c])??[]);
    const closed=paid.cases.filter(c=>{
      const bounds=trees.get(c.action)?.bounds[side];
      return c.exact||bounds&&bounds[0]===bounds[1];
    }).length;
    summary.textContent='Path of Shadows 的 '+paid.total+' 种支付中，'+closed+' 种已证明最终胜负';
    details.open=recordedValue.dataset.paymentOpen==='true';
    summary.onclick=()=>{recordedValue.dataset.paymentOpen=String(!details.open);};
    details.append(summary);
    for(const c of paid.cases){
      const row=document.createElement('div'),link=document.createElement('a');
      const cards=c.payment.map(v=>v==='faction:player2'?'神族阵营卡':v.replace('player2-tactical-','战术卡 ')).join('、');
      const tree=trees.get(c.action);
      row.append('支付'+cards+'。'+(tree?'已复验 '+tree.ends.length+' 条终局，'+names[side]+'最佳应对下独胜 '+boundsLabel(tree.bounds[side])+'。':c.exact?'随后 '+c.forced+' 手均为唯一合法操作。'+names[side]+'最终独胜 '+
        (c.winner===side?'100%':'0%')+'。':'仍有其他合法操作，最终胜率未知。')+' ');
      link.href='/equipped-receipts/'+(tree?'ending-tree/':'payment/')+c.action+'.json';link.target='_blank';link.rel='noreferrer';link.textContent='逐手收据';
      row.append(link);details.append(row);
    }
    recordedValue.append(details);
  }
  if(source.endingTrees){
    const report=source.endingTrees,section=document.createElement('details'),title=document.createElement('summary');
    title.textContent='第 '+source.revision+' 步后共有 '+report.total+' 种合法走法，查看收官分支';section.append(title);
    const menuLink=document.createElement('a');menuLink.href='/equipped-receipts/ending-menu.json';
    menuLink.target='_blank';menuLink.rel='noreferrer';menuLink.textContent='查看原裁判列出的全部走法和参数';
    section.append('已确定独胜率的走法 '+report.resolved+' 种。其余走法保留区间。 ',menuLink);
    section.open=recordedValue.dataset.treeOpen==='true';
    title.onclick=()=>{recordedValue.dataset.treeOpen=String(!section.open);};
    for(const c of report.cases){
      const line=document.createElement('div'),link=document.createElement('a');
      link.href='/equipped-receipts/ending-tree/'+c.action+'.json';link.target='_blank';link.rel='noreferrer';link.textContent='查看双方菜单与逐手收据';
      line.append(description(c)+' · '+names[side]+'独胜 '+boundsLabel(c.bounds[side])+'。',link);
      if(c.choices.length>1)for(const next of c.choices){
        const row=document.createElement('div');
        row.textContent=names[next.side]+'接下来选择'+description(next)+'，'+names[side]+'独胜 '+boundsLabel(next[side])+'。';line.append(row);
      }
      const nodes=new Map();
      for(const reply of c.responses){
        if(!nodes.has(reply.from))nodes.set(reply.from,[]);
        nodes.get(reply.from).push(reply);
      }
      const replies=new Set();
      for(const group of nodes.values()){
        const best=strongestReplies(group,side);
        for(const reply of group){
          const label=group.length===1&&reply.alternatives===1?'唯一合法回应':best.includes(reply)?'可证的最强回应':'候选回应';
          replies.add(names[reply.side]+label+'为'+description(reply)+'，'+names[side]+'独胜 '+boundsLabel(reply[side])+'。');
        }
        if(!best.length)replies.add('这个局面的最强回应仍未知。');
      }
      for(const message of replies){const row=document.createElement('div');row.textContent=message;line.append(row);}
      section.append(line);
    }
    recordedValue.append(section);
  }
  if(source.endingOpen>0){
    const open=document.createElement('div');
    open.textContent='两个顺序合计仍有 '+source.endingOpen+' 处待展开，双方最佳应对下的终局胜率见上方区间。';
    recordedValue.append(open);
  }
  if(source.initiative){
    const roll=source.initiative,info=document.createElement('div'),link=document.createElement('a');
    const outcomes=roll.branches.map(b=>names[b.side]+'获先手 '+b.count+' 种').join('，');
    const final=roll.branches.map(b=>names[b.side]+' '+boundsLabel([b.afterRerolls,b.afterRerolls])).join('，');
    link.href='/equipped-receipts/'+(source.revision+1)+'.json';link.target='_blank';link.rel='noreferrer';link.textContent='争先掷骰收据';
    info.append('争先的 '+roll.total+' 种等概率骰序中，'+outcomes+'，同点重掷 '+roll.ties+' 种。重掷至决出先手后，'+final+
      '。实跑掷出 '+roll.observed.join('、')+'，'+(roll.observedWinner?names[roll.observedWinner]+'获得先手。':'本次同点。')+' ',link);
    recordedValue.append(info);
  }
  if(source.kind==='resolve_ranged_attack_defence_pool'){
    const line=document.createElement('div'),url='/equipped-receipts/defence/'+source.revision+'.json';
    recordedValue.append(line);
    let read=defenceReads.get(url);
    if(!read||read.until<Date.now()){
      read={until:Date.now()+30000};
      read.promise=fetch(url).then(async response=>{
        if(!response.ok)return null;
        const roll=await response.json();
        if(roll.receipt!==source.nextJournal||roll.source!==source.before)return null;
        if(roll.remaining===0&&roll.continuations?.length)read.until=Infinity;
        return roll;
      }).catch(()=>null);defenceReads.set(url,read);
    }
    read.promise.then(roll=>{
      if(!roll)return;
      const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noreferrer';link.textContent='逐组查看骰序';
      const counts=Object.entries(roll.countBySaves).map(([n,c])=>{
        const ratio=c+'/'+roll.total;
        return n+' 次成功 '+c+' 组'+(roll.remaining===0?'（'+boundsLabel([ratio,ratio])+'）':'');
      }).join('，');
      line.append('防御骰已复算 '+roll.covered+'/'+roll.total+' 组。装甲检定'+counts+'。实跑为 '+roll.actual.saves+' 次成功。 ',link);
      for(const branch of roll.continuations??[]){
        const result=document.createElement('div'),open=document.createElement('a');
        const location=new URL('/desk',document.baseURI);location.searchParams.set('scene',branch.scene);
        open.href=location.href;open.textContent='从此局面在战桌继续';
        const passes=branch.moves.filter(move=>move.kind==='pass_reaction_family_window');
        const response=new Set(passes.map(move=>move.side)).size===2?'双方放弃本次反应后，':'';
        result.append(branch.saves+' 次豁免的试走，骰面 '+branch.faces.join('、')+'。'+response+branch.target+' 受到 '+branch.damage+
          ' 点伤害，'+(branch.destroyed?'被移除':'累计 '+branch.marker+' 点伤害')+'。终局胜率未知。 ',open);line.append(result);
      }
    });
  }
  if(source.combat?.length){
    const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='查看原局实际交战结算';
    details.open=!!expanded;
    details.append(summary);
    for(const fight of source.combat){
      const line=document.createElement('div');line.textContent=(fight.attackerName??fight.attacker)+' → '+(fight.targetName??fight.target)+' · '+fight.weapon+
        ' · 命中 '+(fight.hits??'未知')+' · 伤害 '+(fight.damage??'未知')+' · 移除 '+fight.removed.length+' 个模型';details.append(line);
    }
    const receipt=document.createElement('a');receipt.href='/equipped-receipts/'+(source.revision+1)+'.json';
    receipt.target='_blank';receipt.rel='noreferrer';receipt.textContent='第 '+(source.revision+1)+' 步结算收据';details.append(receipt);
    recordedValue.append(details);
  }
}
function comparison(rows,selected,before,owner,onlyChoice,sourceLabel,opening=false,initialReference){
  selectedReplyPanel.hidden=!opening;
  const side=perspective.value;
  const comparator=by('compare'),oldRef=initialReference??comparator.value;
  const refs=rows.filter(r=>r.hash!==selected?.hash);
  comparator.replaceChildren(new Option('行动前的最优选择',''),...refs.map(r=>new Option(description(r),r.hash)));
  if(refs.some(r=>r.hash===oldRef))comparator.value=oldRef;
  const reference=refs.find(r=>r.hash===comparator.value);
  const forced=onlyChoice&&!reference;
  const effect=forced?'仅此一手，变化 0 个百分点':selected?impactLabel(selected.interval,reference?.interval??before,reference?null:owner):'等待合法预览';
  by('selection').textContent=selected?(sourceLabel||'')+description(selected)+'　'+names[side]+'独胜 '+boundsLabel(selected.interval)+' · '+effect:'行动前'+names[side]+'独胜 '+boundsLabel(before)+'。请在原战桌预览走法。';
  by('effect').textContent=selected?'行动前 '+boundsLabel(before)+'　选定这手 '+boundsLabel(selected.interval)+'　相对'+(reference?'比较走法':'行动前最优选择')+'：'+effect:'';
}
function signedDraftImpact(anchor,row,reference){
  const proof=row.originalDraft,values=anchor.comparisons;
  const base=reference?.originalDraft??reference?.nativeChoice;
  const referenceAction=base?.parent===proof.parent?base.action:null;
  const selected=proof.valueStatus==='audited'?values?.actions[proof.action]:null;
  const compared=referenceAction?values?.actions[referenceAction]:null;
  const lines=[];
  for(const seat of ['player1','player2']){
    const after=selected?.bounds[seat]??unknown,before=values?.before[seat]??unknown;
    const change=selected?.bestFor.includes(seat)?'0 个百分点':impactLabel(after,before,row.side===seat?'player1':'player2');
    let label=names[seat]+'独胜 '+boundsLabel(after)+'，相对行动前 '+change;
    if(reference)label+='，相对所选基准 '+(referenceAction===proof.action?'0 个百分点':impactLabel(after,compared?.bounds[seat]??unknown,null));
    lines.push(label+'。');
  }
  if(proof.valueStatus==='awaiting_graph')lines.push('动作已获签，等待并入原局搜索图。');
  else if(proof.valueStatus==='awaiting_audit')lines.push('动作已入图，等待同版独立复算。');
  const c=proof.coverage;
  if(c&&c.weight<c.total)lines.push('当前走法骰路权重已覆盖 '+c.weight+'/'+c.total+'。');
  if(c&&c.menu!=='terminal'){
    const turn=c.side?names[c.side]+(c.side===row.side?'继续选择':'回应'):'待核对行动方';
    lines.push('在这份收据的后态，第 '+c.hand+' 手'+turn+'，已入图 '+c.tried+' 项走法。');
  }
  return lines.join(' ');
}
function linkedOpeningPair(root,rows,query){
  const opening=query.get('opening'),against=query.get('against');
  if(!root||!opening||!against||opening===against)return null;
  const find=id=>rows.find(r=>{const c=deskOpeningChoice(root,r);return c?.parent===root&&c.kind==='deploy'&&c.action===id;});
  const a=find(opening),b=find(against);
  return a&&b?{selected:a.hash,reference:b.hash}:null;
}
function render(s){
  if(!latestState&&inspecting){
    if(inspecting==='@recorded')inspecting=s.origin?.next?.hash??null;
    lastPreview=s.latest;
  }
  latestState=s;
  openingCoverage.updateState();
  savedOpening.hidden=true;
  const source=recordedEvidenceForStudy(s),rows=combinedRows(s,source).map(row=>{
    const proof=s.nativeDrafts?.[row.hash];
    return proof?{...row,originalDraft:proof,interval:proof.bounds?.[perspective.value]??unknown}:row;
  });
  if(s.latest!==lastPreview){inspecting=s.latest;lastPreview=s.latest;}
  const recordedAction=s.revision===0?(s.origin?.next??s.branch?.next)?.hash:null;
  const linked=openedLinkedPair?null:linkedOpeningPair(s.originalAnchor?.root??originalBranchValues(s)?.graphRoot,rows,params);
  if(linked){inspecting=linked.selected;openedLinkedPair=true;commonPanel.open=true;setSearchExpanded(true);}
  const selected=rows.find(r=>r.hash===inspecting)??rows.find(r=>r.hash===s.latest)??rows.find(r=>r.hash===recordedAction)??rows.find(r=>r.originalAction&&r.originalAction===s.branch?.next?.sourceProposal)??rows[0];
  const side=perspective.value,owner=(selected?.side??s.seat)===side?'player1':'player2';
  const searched=(side==='player2'?s.protossInterval:s.interval)??unknown;
  const originalBefore=useOriginalClock(source)?unknown:source?.[side].before??unknown;
  const atOriginal=s.revision===0&&s.branch?.originalClock;
  const before=s.revised?s.revised.position[side]:atOriginal?(originalBranchValues(s)?.before[side]??unknown):
    useOriginalClock(source)?source[side].before:beforeChoice(overlap(searched,originalBefore),rows,owner);
  by('score').textContent='第 '+s.round+' 回合 · 人族 '+s.scores.player1+' ∶ '+s.scores.player2+' 神族';
  const sides={left:'左边',right:'右边',top:'上边',bottom:'下边'};
  for(const lock of s.activeEdgeLocks??[]){
    if(sides[lock.edge]&&names[lock.target])by('score').append(' · 至本回合末，'+names[lock.target]+'无法从'+sides[lock.edge]+'部署');
  }
  const onlyChoice=selected&&(s.onlyChoice?.proposal===selected.hash||(source?.onlyAction&&selected.hash===s.origin.next.hash));
  const sourceLabel=s.revision===0&&(s.origin?.next?.hash===selected?.hash&&s.origin?.next?(useOriginalClock(source)?'试走房同参数部署 · ':'实跑下一手 · '):
    s.branch?.next?.hash===selected?.hash&&s.branch?.next?'搜索路线下一手 · ':'');
  if(s.revised){
    const only=!!selected?.revisedMove&&s.revised.position.openActions===false&&s.revised.position.actions.length===1;
    comparison(rows,selected,before,owner,only,'原局走法 · ');
  }else if(s.revision===0&&s.branch?.originalClock){
    const v=originalBranchValues(s);
    comparison(rows,selected,v?.before[side]??unknown,(v?.owner??selected?.side)===side?'player1':'player2',
      !!selected?.originalAction&&v?.legalCount===1,'原局走法 · ',false,linked?.reference);
  }else if(s.originalAnchor&&!useOriginalClock(source)){
    comparison(rows,selected,s.originalAnchor.before[side],owner,!!onlyChoice,'原局自选走法 · ',false,linked?.reference);
  }else if(useOriginalClock(source))compareOriginalPosition(rows,selected,source,side,recordedAction,linked?.reference);
  else comparison(rows,selected,before,owner,onlyChoice,sourceLabel);
  showRecorded(s.sourceValue,side);
  const terminal=recordedEnding&&s.revision===0&&s.origin?.journal===recordedEnding.journal&&s.origin.revision===recordedEnding.revision;
  if(terminal||s.outcome){
    const outcome=s.outcome??recordedEnding.winner;
    const verdict=outcome==='draw'?'平局':names[outcome]?names[outcome]+'获胜':'胜负待裁定';
    by('selection').textContent='终局 · '+verdict+' · '+names[side]+'独胜 '+boundsLabel(outcome==='unknown'?unknown:before)+'。';
  }
  const canSearch=!terminal&&!s.outcome&&!!selected&&(s.stateHash||selected.hash===s.latest);
  nativeSelection=s.originalAnchor&&selected?.nativeChoice?{root:s.originalAnchor.root,row:selected.nativeChoice}:null;
  const nativeDraft=!!s.originalAnchor&&!nativeSelection&&!!selected?.job;
  const isOpening=s.origin?.revision===2;
  const photonDraft=!!photonName&&s.revision===0&&!!selected?.job&&(isOpening?selected.kind==='deploy':s.origin?.revision>=3);
  const actionName=isOpening?'这套部署':'这手走法';
  const photonRequest=photonDraft?s.photonInputs?.[selected.hash]:null;
  const randomSelection=chanceSelection(nativeSelection?.row);
  const selectedRoot=s.originalAnchor?.root??(atOriginal?originalBranchValues(s)?.graphRoot:null);
  showDraftEndpoint(isOpening&&!s.revised&&s.revision===0&&s.originalAnchor?.parent===selectedRoot?selectedRoot:null,nativeSelection?null:selected);
  showReachedEndings(selectedRoot,selected?.nativeChoice,s.originalAnchor?.before??(atOriginal?originalBranchValues(s)?.before:null),side);
  showFiniteComparisons(selectedRoot,selected?.nativeChoice);
  showDeploymentGoals(selectedRoot,selected?.nativeChoice);
  showCommonOpeningReplies(selectedRoot,deskOpeningChoice(selectedRoot,selected),deskOpeningChoice(selectedRoot,rows.find(r=>r.hash===by('compare').value)),
    rows.map(r=>r.nativeChoice).filter(Boolean),s.originalAnchor?.before??(atOriginal?originalBranchValues(s)?.before:null));
  if(randomSelection)showOriginalChance(nativeSelection.root,nativeSelection.row);
  else{chancePanel.hidden=true;chancePanel.open=false;}
  by('search').textContent=photonDraft?(photonRequest?'查看'+actionName+'的续算':isOpening?'按这个落点和队形续算到终场':'从这手沿原局续算到终场'):randomSelection?'查看原局骰路与续算':nativeSelection?'从这手沿原局续算到终场':nativeDraft?'用原局裁判核验并续算这手':'短程试算';
  by('search').dataset.nativeDraft=String(nativeDraft||photonDraft);
  by('search').dataset.photonDraft=String(photonDraft);
  const draftAnchor=photonDraft?{root:s.photonEvidence.root,parent:s.origin.journal}:s.originalAnchor;
  const draftPending=(nativeDraft||photonDraft)&&pendingNativeDrafts.has(draftKey(draftAnchor,selected.hash));
  by('search').disabled=!canSearch||draftPending||(!nativeSelection&&!nativeDraft&&s.busy)||
    (!!nativeSelection&&!nativeSelection.row.outcomeReceipts.length);
  by('near').disabled=!canSearch||selected?.nativeOnly||!selected?.point||s.busy;
  by('search').dataset.action=selected?.hash??'';
  by('note').textContent=(s.note??'')+(s.rejected?'　已有 '+s.rejected+' 个邻近候选未通过裁判。':'');
  if(draftPending)by('note').textContent='正在原局复验所选动作和完整参数…';
  if(photonRequest){
    const compared=rows.find(row=>row.hash===by('compare').value);
    const reference=compared?(compared.revisedMove??{player1:unknown,player2:unknown}):null;
    by('note').textContent=photonRequest.status==='queued'?actionName+'已登记，等待原裁判执行和独立重放。':
      selected.revisedMove?actionName+'已获原裁判确认。'+revisedMoveText(selected.revisedMove,s.revised.position,reference)+'。':
      actionName+'已获原裁判确认，正在等待原局回算。';
    if(photonRequest.scene)by('note').append(' ',photonLink('回放所选走法',photonRequest.scene,photonRequest.first??3));
    if(photonRequest.latestScene)by('note').append(' ',photonLink('查看续算第 '+photonRequest.hand+' 手',photonRequest.latestScene,photonRequest.hand));
  }
  if(selected?.originalDraft){
    const proof=selected.originalDraft,link=document.createElement('a');link.textContent='查看这手原局收据';
    link.href='/equipped-receipts/search/'+(proof.line?.task??proof.root)+'/'+proof.receipt+'.json';link.target='_blank';link.rel='noreferrer';
    const here=branchButton('从这手之后继续操作',proof.line?.task??proof.root,proof.receipt);
    const reference=rows.find(r=>r.hash===by('compare').value);
    const impact=signedDraftImpact(s.originalAnchor,selected,reference);
    by('selection').textContent=description(selected)+' · '+names[side]+'独胜 '+boundsLabel(proof.bounds?.[side]??unknown);
    by('effect').textContent=impact;
    by('note').replaceChildren('原局第 '+proof.hand+' 手已独立重放。 ',link,' ',here,' ',
      nativeContinuation(proof.root,{parent:proof.parent,action:proof.action},{journal:proof.receipt,line:proof.line,terminal:!!proof.terminal,winner:proof.terminal?.outcome}));
  }
  if(s.previewRefusal?.pre===s.stateHash){
    const cause=s.previewRefusal.message??s.previewRefusal.reason;
    const selection=by('selection');
    selection.textContent='新草稿被原桌裁判拒绝。'+(selected?' 当前比较 '+description(selected)+'。':'');
    by('note').prepend('被拒草稿没有终局胜率。裁判理由 '+cause+'。 ');
  }
  by('rows').replaceChildren(...rows.map(r=>{const b=draw(r,true);if(r.hash===selected?.hash)b.classList.add('current');return b;}));
  by('previous').hidden=!s.previousRows?.length;
  by('previousRows').replaceChildren(...(s.previousRows??[]).map(r=>draw({...r,interval:side==='player2'?unknown:r.interval},false)));
  by('replay').hidden=!s.origin||!historyAvailable;
  if(s.origin&&historyAvailable){
    const rev=s.origin.revision,max=s.verifiedThrough;
    if(by('revision').dataset.origin!==String(rev)){by('revision').value=rev;by('revision').dataset.origin=String(rev);}
    by('revision').max=max;by('backStep').disabled=rev<=0;by('nextStep').disabled=rev>=max;
    by('verified').textContent=(photonName?'裁判 '+s.origin.candidateVersion+' · 当前第 '+rev+' 手 · ':'')+'已独立复验至第 '+max+' 步'+(s.revision?' · 从此处已试走 '+s.revision+' 步':'');
    dicePanel.hidden=s.revision!==0||!diceSceneMatch&&!(photonName&&(!s.origin.photonLine||s.origin.photonLine==='overcharge')&&rev>=5);
    if(diceSceneMatch&&s.diceOutcome){
      const d=s.diceOutcome;by('verified').append(' · 条件骰面 '+[...d.key].join('、')+'，概率 1/216 · '+(rev===7?'下一手结算':'第 8 手结算')+'后渡鸦剩 '+d.hp+' 点生命。');
      if((rev===7||rev===8)&&d.head>=8)by('verified').append(' 从本组骰面揭晓到强制结算，两席终局独胜率均变化 0 个百分点。');
      if(d.actual)by('verified').append(' 原局实掷 '+[...d.actual].join('、')+'。');
      by('verified').append(' ',photonLink('返回掷骰前的原局','qovercharge6',6));
    }
    if(photonName&&s.photonEvidence){
      renderPhotonOpenings(s,selected);
      const p=s.photonEvidence,parts=[],label=s.origin.photonLine,playedPhoton=!label||label==='overcharge';
      if(label==='ownentry'&&rev>=3)parts.push('第 3 手渡鸦从己方边至 (9, 33) 英寸');
      if(label==='pass'&&rev>=5)parts.push('第 5 手神族放弃入场反应');
      if(s.entryArmour){
        const a=s.entryArmour;parts.push('第 3 手渡鸦部署于 ('+a.point.join(', ')+') 英寸，第 5 手神族使用光子过载');
        if(a.dice)parts.push('本分支第 7 手护甲骰 '+a.dice.join('、'));
        if(a.damage!=null)parts.push('本分支第 8 手渡鸦受 '+a.damage+' 点伤害');
      }
      if(playedPhoton&&rev>=7)parts.push('第 7 手护甲骰 '+p.dice.join('、'));
      if(playedPhoton&&rev>=8)parts.push('第 8 手结算后渡鸦剩 '+p.remainingWounds+' 点生命');
      if(playedPhoton&&rev>=5&&p.armour){
        const a=p.armour;
        parts.push('已查 '+a.covered+'/'+a.total+' 组护甲骰面');
        if((rev===7||rev===8)&&a.complete&&a.openChoices===0)parts.push('本组骰面揭晓后只有一种结算，两席经过第 8 手的独胜率均变化 0 个百分点');
        if(a.complete)parts.push('造成 0、1、2、3 点伤害分别有 '+[0,1,2,3].map(n=>a.byDamage[n]??0).join('、')+' 组');
      }
      if(parts.length)by('verified').append(' · '+parts.join(' · '));
      if(rev>=4&&(!label||label==='pass'||label==='overcharge')){
        if(p.opening?.reaction.concrete!=null)by('verified').append(' · 第 5 手已验 '+p.opening.reaction.candidates.length+'/'+p.opening.reaction.concrete+' 项规范回应');
        if(s.outcome)by('verified').append(' · 本局已判终');
        else if(!s.revised)by('verified').append(' · 第 5 手回应的最优独胜率待回算');
        for(const line of p.lines){
          const choice=line.label==='pass'?'放弃反应':'光子过载';
          const link=(text,hand)=>photonLink(text,'q'+line.label+hand,hand);
          by('verified').append(' · ',link(choice+'第 5 手',5),' / ',link((line.terminal?'终局':'续算')+'第 '+line.hand+' 手',line.hand));
        }
      }
    }
    by('sourceReceipt').hidden=!(historyName||photonName||diceSceneMatch)||rev<1;
    if(rev>0)by('sourceReceipt').href='/equipped-receipts/'+(diceSceneMatch?'photon-dice/'+diceSceneMatch[1]+'/':photonName?'photon-source/'+(s.origin.photonLine?s.origin.photonLine+'/':''):'')+rev+'.json';
  }
  if(s.branch){searchLine=s.branch;showLine(s.branch,s.revision);}
}
function showLine(line,played){
  const rev=line.step,end=line.steps.length;
  by('replay').hidden=false;by('revision').max=end;
  if(by('revision').dataset.origin!=='branch-'+rev){by('revision').value=rev;by('revision').dataset.origin='branch-'+rev;}
  by('backStep').disabled=rev===0;by('nextStep').disabled=rev===end;
  const last=rev?description(line.steps[rev-1]):'搜索起点';
  by('verified').textContent=(line.originalClock?'原对局第 '+(line.rootRevision+rev)+' 手 · ':'')+'搜索路线第 '+rev+' / '+end+' 步 · '+last+(played?' · 已另外试走 '+played+' 步':'');
  by('sourceReceipt').hidden=rev===0;
  if(rev)by('sourceReceipt').href='/equipped-receipts/search/'+line.job+'/'+line.steps[rev-1].journal+'.json';
  showBranchValue();
}
async function loadLine(){
  try{
    const response=await fetch('/equipped-receipts/branches/'+sceneName+'.json',{cache:'no-store'});
    if(!response.ok)throw Error();
    searchLine=await response.json();lineValues=searchLine.bounds;showLine(searchLine,latestState?.revision??0);
    if(latestState?.branch?.originalClock)render(latestState);
    else if(!latestState&&lineValues?.originalClock&&lineValues.journal===lineValues.graphRoot){
      const choices=lineValues.choices??[],rows=choices.map(c=>({hash:c.action,nativeChoice:c}));
      const linked=linkedOpeningPair(lineValues.graphRoot,rows,params);
      if(linked){
        showCommonOpeningReplies(lineValues.graphRoot,choices.find(c=>c.action===linked.selected),choices.find(c=>c.action===linked.reference),choices,lineValues.before);
        commonPanel.open=true;setSearchExpanded(true);
      }
    }
  }catch{by('verified').textContent='暂时无法读取搜索路线';}
}
function showBranchValue(){
  if(!branchName||!lineValues||!searchLine)return;
  const v=lineValues,side=perspective.value,next=searchLine.steps[searchLine.step];
  if(renderedBranchValue?.value===v&&renderedBranchValue.side===side&&
    renderedBranchValue.journal===searchLine.journal&&renderedBranchValue.job===searchLine.job)return;
  renderedBranchValue={value:v,side,journal:searchLine.journal,job:searchLine.job};
  branchValue.hidden=false;branchValue.replaceChildren();
  if(v.repairing){branchValue.textContent='正在用原裁判和签名收据恢复这条搜索路线，胜率暂时未知。';return;}
  if(v.archived){
    branchValue.textContent='这条路线的落点和回应来自上一版搜索。当前裁判可重放这些动作，本版的终局独胜率和行动影响仍未知。';
    return;
  }
  const line=document.createElement('div'),refresh=document.createElement('button');
  line.textContent='已验搜索路线第 '+searchLine.step+' 步的局面 · '+names[side]+'独胜 '+boundsLabel(v.before[side])+
    ' · 路线起点 '+boundsLabel(v.opening[side])+' · 局面相对起点 '+(searchLine.step===0?'0 个百分点':impactLabel(v.before[side],v.opening[side],null))+'。';
  branchValue.append(line);
  const previous=searchLine.steps[searchLine.step-1];
  if(previous?.paymentPriority){
    const payment=document.createElement('div');
    payment.textContent='上一手为 '+previous.paymentFor+' 申请费用减免，'+names[previous.paymentPriority]+' 首先取得支付反应权。';
    branchValue.append(payment);
  }
  if(next&&v.chosen){
    const action=document.createElement('div');
    const source=inputSourceLabel(v.choices?.find(c=>c.action===next.hash));
    action.textContent='这条回放原路线的下一手是 '+description(next)+(source?'（'+source+'）':'')+' 后 '+boundsLabel(v.chosen[side])+' · 相对该步行动前 '+
      (v.onlyAction?'0 个百分点（仅此一手）':impactLabel(v.chosen[side],v.before[side],side===v.owner?'player1':'player2'))+
      (next.kind==='deploy'&&v.totalWeight===1&&v.coveredWeight===1?' · 裁判已核验这套落点与队形。':
        ' · 已复验结果的条件概率质量 '+v.coveredWeight+'/'+v.totalWeight+'。');
    branchValue.append(action);
  }
  refresh.textContent='更新路线估值';refresh.onclick=loadLine;
  let coverage='本局面已执行 '+v.knownActions+' 种走法。';
  if(v.originalClock&&v.legalCount!=null){
    const exact=v.choices?.length===v.knownActions?v.choices.filter(a=>[a.interval,a.protossInterval].every(q=>q?.length===2&&q[0]===q[1])).length:null;
    coverage=finiteCoverage(v.legalCount,v.knownActions,exact);
  }else if(v.menuOpen){
    if(v.nativeMenu){
      const m=v.nativeMenu,kinds=m.families.map(f=>(names[f.kind]??f.kind)+' '+f.domains).join('、');
      coverage+='原裁判列出 '+m.finite+' 项固定行动和 '+m.domains+' 个参数域'+(kinds?'（'+kinds+'）':'')+'。';
    }
    coverage+='完整走法数未知，已执行 '+(v.knownActions??0)+' 种。';
  }
  if(v.terminal){
    const r=v.ruling;
    if(r){
      const verdict=r.outcome==='draw'?'平局':names[r.outcome]?names[r.outcome]+'获胜':'胜负待裁定';
      coverage='第 '+r.round+' 回合终局 · 人族 '+r.scores.player1+'∶'+r.scores.player2+' 神族 · '+verdict+'。';
    }else coverage='已达终局。';
  }
  const coverageText=document.createElement('span');coverageText.textContent=coverage;
  branchValue.append(coverageText,' ',refresh);
  for(const domain of v.statusAbilityDomains??[]){
    const status=document.createElement('p');
    status.textContent=domain.ability+' · '+domain.unit+' 的付牌组合已试 '+(domain.accepted+domain.rejected)+'/'+domain.total+
      '，原裁判通过 '+domain.accepted+'，拒绝 '+domain.rejected+'。已通过的组合可在本步走法中逐个比较。';
    branchValue.append(status);
  }
  for(const sample of [v.coordinateSearch,v.relocationSearch]){
    if(!sample)continue;
    const moving=sample===v.relocationSearch,details=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent=(moving?'移动搜索已试 '+sample.attempted+' 组路径与站位，':'落点搜索已试 '+sample.attempted+' 组坐标与付牌，')+sample.accepted+' 组通过，'+(sample.attempted-sample.accepted)+' 组被裁判拒绝';
    details.append(summary);
    if(sample.incompleteFormation)details.append('其中 '+sample.incompleteFormation+' 次提交未列齐模型，裁判未检查落点几何。');
    for(const r of sample.refusals){
      const p=r.parameters.coordinate??r.parameters.path.at(-1),line=document.createElement('div');
      const reason=r.reason.startsWith('RELOCATION_PLACEMENT_DENOMINATOR_INVALID:')?'输入缺少完整队形':
        r.reason==='MODEL_BASE_GEOMETRY_PLACEMENT_OUTSIDE_BATTLEFIELD'?'模型底座超出战场边界':r.reason;
      line.textContent=[r.ability??'行动',r.source?cardInstanceName(r.source):null,'('+p.xMilliInches/1000+', '+p.yMilliInches/1000+') 英寸',reason].filter(Boolean).join(' · ');
      if(moving){
        const poses=document.createElement('details'),head=document.createElement('summary');
        head.textContent='查看提交的路径和 '+r.parameters.placements.length+' 个模型位置';poses.append(head);
        const location=m=>'('+m.xMilliInches/1000+', '+m.yMilliInches/1000+')';
        poses.append('领队 '+r.parameters.leadingModelId+' · '+r.parameters.path.map(location).join(' → ')+' 英寸。');
        for(const m of r.parameters.placements){
          const position=document.createElement('div');
          position.textContent=m.modelId+' '+location(m)+' 英寸，朝向 '+(m.rotationDegrees??0)+'°';poses.append(position);
        }
        line.append(poses);
      }
      details.append(line);
    }
    branchValue.append(details);if(!moving)appendCoordinateReplies(branchValue,v,side);
  }
  if(v.openingReaction){
    const panel=openingReactionPanel(v.graphRoot,v.openingReaction,'',v.journal);
    branchValue.append(panel);panel.open=true;
  }
  if(v.finiteSearch)appendFiniteSearch(branchValue,v,coverageText);
  const deploymentDomains=v.activationMenu?.domains.filter(d=>d.kind==='deploy'&&d.unit)??[];
  const deployments=deploymentDomains.length?{
    offered:new Set(deploymentDomains.map(d=>d.unit)).size,
    verified:new Set(deploymentDomains.filter(d=>d.verified>0).map(d=>d.unit)).size
  }:v.deployments;
  if(deployments){
    const coverage=document.createElement('p'),side=v.activationMenu?.side??v.replies?.[0]?.side;
    coverage.textContent=names[side]+'有 '+deployments.offered+' 个可部署分队，已验证其中 '+deployments.verified+' 个分队的落点。'+(v.menuOpen?'其他位置与队形仍在搜索。':'');
    branchValue.append(coverage);
  }
  if(v.originalClock){
    if(v.choices?.length)appendReplyGroups(branchValue,v.graphRoot,v.choices,[],v.owner===searchLine.steps[0].side?'走法':'回应',v.opening,v);
  }
  if(v.replies?.length){
    appendReplyGroups(branchValue,searchLine.job,v.replies,v.replyLines,v.isOpponent===false?'走法':'回应');
  }
  if(v.activationMenu){
    const {domains,finiteOptions=[]}=v.activationMenu,known=domains.filter(d=>d.verified>0).length+finiteOptions.filter(a=>a.verified).length;
    const box=document.createElement('details'),heading=document.createElement('summary');
    heading.textContent='原裁判行动菜单 · '+finiteOptions.length+' 个固定动作、'+domains.length+' 组带参数动作，其中 '+known+' 项已有具体走法收据';
    box.append(heading);
    for(const d of domains){
      const item=document.createElement('p');
      let pending='';
      if(d.edgeSides){
        const attempted=new Set((d.previewRefusals??[]).map(r=>r.parameters.edgeSide));
        const missing=d.edgeSides.filter(e=>!d.verifiedEdges.includes(e)&&!attempted.has(e));
        pending='；已验桌边 '+(d.verifiedEdges.map(e=>edgeNames[e]??e).join('、')||'无')+
          (missing.length?'；待验 '+missing.map(e=>edgeNames[e]??e).join('、'):'');
      }else if(['extra_move','detection_indicator','set_special_unit'].includes(d.effect)){
        pending=d.effect==='extra_move'?'；其他路径与落点待搜索':'；其他落点待搜索';
      }
      item.textContent=[d.ability??names[d.kind]??d.kind,d.kind==='request_ancestral_wisdom_payment'?'申请费用减免':null,
        d.unit,d.source?cardInstanceName(d.source):null].filter(Boolean).join(' · ')+
        ' · 已验 '+d.verified+' 种具体走法'+(d.resolvedKinds?.length?' · 裁判执行 '+d.resolvedKinds.map(k=>names[k]??k).join('、'):'')+pending;
      box.append(item);
      for(const refusal of d.previewRefusals??[]){
        const detail=document.createElement('div'),edge=refusal.parameters.edgeSide;
        const reason=d.effect==='deployment_edge_lock'&&refusal.reason==='POST_PLACE_NATIVE_SOURCE_REQUIRED'
          ? '比赛房要求先有模型放置记录。封锁桌边不会放置模型。' : refusal.reason;
        const point=refusal.parameters.coordinate;
        const at=point?' · ('+point.xMilliInches/1000+', '+point.yMilliInches/1000+') 英寸':'';
        const selected=refusal.parameters.paymentCardInstanceIds;
        const payment=selected?' · 支付栏选牌 '+(selected.map(cardInstanceName).join('、')||'0 张'):'';
        detail.textContent='裁判预览拒绝'+(edge?' · '+(edgeNames[edge]??edge):'')+at+payment+' · '+
          (reason==='MODEL_BASE_GEOMETRY_PLACEMENT_OUTSIDE_BATTLEFIELD'?'模型底座超出战场边界':
            reason.startsWith('MODEL_BASE_GEOMETRY_PLACEMENT_OVERLAP:')?'两个模型的底座重叠':reason);
        detail.title=refusal.reason;
        item.append(detail);
      }
    }
    for(const a of finiteOptions){
      const item=document.createElement('p');
      item.textContent=[names[a.kind]??a.kind,a.unit,a.verified?'已验':'待搜索'].filter(Boolean).join(' · ');
      box.append(item);
    }
    branchValue.append(box);
  }
}
function visitScene(scene,seat){
  const url=new URL(location.href);url.searchParams.set('scene',scene);
  if(seat==='player1'||seat==='player2')url.searchParams.set('seat',seat);else url.searchParams.delete('seat');
  location.assign(url);
}
function openingHandoffPanel(sample,reference){
  const panel=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('div');
  title.textContent='结束激活后，对手可以怎么走';panel.append(title,body);
  let loading=false;
  panel.ontoggle=async()=>{
    if(!panel.open||loading)return;
    loading=true;body.textContent='正在读取神族回应…';
    try{
      const path='/equipped-receipts/opening-handoff/'+sample.job+'.json';
      const response=await fetch(path,{cache:'no-store'});if(!response.ok)throw Error('暂时无法读取换手收据');
      const p=await response.json(),side=perspective.value,other=names[p.opponent];
      const used=new Set(p.replies.filter(r=>r.kind==='deploy').map(r=>r.unit));
      const missing=p.offered.filter(unit=>!used.has(unit));
      const info=document.createElement('div');
      const decisions=p.path.map(m=>names[m.side]+(m.kind==='pass_reaction_family_window'?'放弃反应':'结束激活'));
      info.textContent=names[p.activationSide]+'在 ('+p.point.join(', ')+') 部署。'+(decisions.length?decisions.join('、')+'。':'')+'轮到'+other+
        '选择；此时'+names[side]+'独胜 '+boundsLabel(p.before[side])+'。已有具体落点的分队 '+used.size+'/'+p.offered.length+'。';
      body.replaceChildren(info,branchButton('进入'+other+'选择前的战桌',p.job,p.finish,undefined,p.opponent));
      for(const [i,move] of p.path.entries()){
        if(move.kind!=='pass_reaction_family_window')continue;
        const reaction=document.createElement('div');reaction.textContent=names[move.side]+'的反应菜单 · '+move.menu.map(k=>k==='pass_reaction_family_window'?'放弃反应':k).join('、')+' ';
        reaction.append(branchButton('在这步自行选择',p.job,move.journal,i+1,move.side));body.append(reaction);
        appendReplyGroups(body,p.job,move.replies??[],move.lines??[],'可选反应');
      }
      if(missing.length){const open=document.createElement('div');open.textContent='待核验部署的分队 · '+missing.join('、');body.append(open);}
      const status=document.createElement('div');
      const best=p.replies.filter(r=>r.provedBestFor?.includes(side));
      status.textContent=best.length?'已证最强回应 · '+best.map(description).join('、'):'最强回应仍未知。';
      if(p.menuOpen)status.append(' 其他合法走法仍待搜索。');
      body.append(status);appendReplyGroups(body,p.job,p.replies,p.lines);
      if(reference?.handoffReady&&reference.job!==p.job){
        const comparePath='/equipped-receipts/opening-handoff/'+reference.job+'/'+p.job+'.json';
        const response=await fetch(comparePath,{cache:'no-store'});
        if(response.ok){
          const paired=await response.json(),note=document.createElement('div');
          note.textContent='与基准落点 ('+reference.point.join(', ')+') 比较，两处都已实走的相同部署回应 '+paired.common.length+' 种。';body.append(note);
          for(const move of paired.common){
            const row=document.createElement('div'),ours=move.second[side],theirs=move.first[side];
            row.textContent=move.unit+' · 领队 ('+move.point.join(', ')+') · 走同一回应后，'+names[side]+'独胜 '+boundsLabel(ours)+
              ' · 相对基准 '+impactLabel(ours,theirs,null)+' ';
            row.append(branchButton('基准局面试走',reference.job,move.first.receipt),branchButton('所选局面试走',p.job,move.second.receipt));body.append(row);
          }
        }
      }
      const proof=document.createElement('a');proof.href=path;proof.target='_blank';proof.rel='noopener';proof.textContent='查看换手和回应收据';body.append(proof);
    }catch(error){body.textContent=error.message;}finally{loading=false;}
  };
  return panel;
}
function branchButton(label,job,receipt,step,seat){
  const button=document.createElement('button');button.textContent=label;
  button.onclick=async()=>{
    button.disabled=true;
    try{visitScene((await api('branch',{job,receipt,step})).scene,seat);}
    catch(error){button.disabled=false;by('note').textContent=error.message;}
  };
  return button;
}
by('compare').onchange=()=>{if(latestState)render(latestState);else showSavedOpening();};
async function refresh(){
  if(pending||preparingRoom)return;pending=true;const token=generation;
  try{const s=await api('state');if(token===generation)render(s);}
  catch(e){by('note').textContent=e.message;}finally{pending=false;}
}
async function join(autoSeat=false){const token=++generation;inspecting=null;lastPreview=null;latestState=null;by('selection').textContent='正在连接原玩家战桌…';by('rows').replaceChildren();
 try{if(historyAvailable){preparingRoom=true;
   while(token===generation&&(await api('prepare')).preparing){
     by('selection').textContent='正在重放签名记录并准备裁判菜单…';await new Promise(resolve=>setTimeout(resolve,1200));
   }
   if(token!==generation)return;preparingRoom=false;
 }
 if(autoSeat===true){const state=await api('state');if(token!==generation)return;if(names[state.seat])by('seat').value=state.seat;}
 const r=await api('seat',{side:by('seat').value});if(token!==generation)return;by('player').src=r.url;await refresh();}
 catch(e){if(token===generation){preparingRoom=false;by('selection').textContent=e.message;}}}
function setSearchExpanded(open){
  by('details').hidden=!open;by('expand').textContent=open?'收起':'展开';by('expand').setAttribute('aria-expanded',String(open));
}
by('expand').onclick=()=>setSearchExpanded(by('details').hidden);
by('near').textContent='扩搜附近落点与队形';
for(const [key,near] of [['search',false],['near',true]])by(key).onclick=async()=>{try{
  if(!near&&nativeSelection){
    const {root,row}=nativeSelection;
    if(chanceSelection(row)){chancePanel.open=true;chancePanel.scrollIntoView({block:'nearest'});return;}
    const outcome=row.outcomeReceipts[0];
    const result=await api('original-choice',{root,parent:row.parent,action:row.action,receipt:outcome.journal});
    outcome.line=result;by('note').replaceChildren(nativeContinuation(root,row,outcome));
    if(branchName)await loadLine();else await refresh();
    by('note').replaceChildren(nativeContinuation(root,row,outcome));return;
  }
  if(!near&&by('search').dataset.nativeDraft==='true'){
    const revised=by('search').dataset.photonDraft==='true';
    const anchor=revised&&latestState?.origin?{root:latestState.photonEvidence?.root??latestState.origin.journal,parent:latestState.origin.journal,state:latestState.stateHash}:latestState?.originalAnchor,action=by('search').dataset.action;
    const route=revised?(latestState.origin.revision===2?'photon-opening':'photon-action'):'original-draft';
    if(!anchor)return;
    const key=draftKey(anchor,action);
    if(pendingNativeDrafts.has(key))return;
    pendingNativeDrafts.add(key);
    by('search').disabled=true;by('note').textContent='正在原局复验所选动作和完整参数…';
    try{
      const payload={root:anchor.root,parent:anchor.parent,pre:anchor.state,action},token=generation;
      let result=await api(route,payload);
      while(result.pending){
        await new Promise(resolve=>setTimeout(resolve,1500));
        if(token!==generation||(revised?latestState?.origin?.journal:latestState?.originalAnchor?.parent)!==anchor.parent)return;
        result=await api(route,payload);
      }
      await refresh();
    }
    finally{pendingNativeDrafts.delete(key);if(latestState)render(latestState);}
    return;
  }
  await api('search',{near,budget:Number(by('budget').value),action:by('search').dataset.action,pre:latestState?.stateHash});await refresh();}catch(e){by('note').textContent=e.message;}};
async function goToStep(revision){
  try{
    const target=branchName?await api('branch',{job:searchLine.job,receipt:searchLine.leaf,step:revision}):await api('replay',{revision});
    visitScene(target.scene);
  }
  catch(e){by('verified').textContent=e.message;}
}
by('goStep').onclick=()=>goToStep(by('revision').valueAsNumber);
by('backStep').onclick=()=>goToStep((branchName?searchLine.step:latestState.origin.revision)-1);
by('nextStep').onclick=()=>goToStep((branchName?searchLine.step:latestState.origin.revision)+1);
by('scene').onchange=()=>{const url=new URL(location.href);url.searchParams.set('scene',by('scene').value);url.searchParams.delete('seat');location.assign(url);};
async function openReceipt(){
  const job=params.get('job'),receipt=params.get('receipt'),rawStep=params.get('step');
  if(![job,receipt].every(id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id))||
      rawStep!==null&&!/^(0|[1-9]\d{0,4})$/.test(rawStep))throw Error('无效的原局回放链接');
  by('selection').textContent='正在打开这一步的原局回放…';
  const target=await api('branch',{job,receipt,...(rawStep===null?{}:{step:Number(rawStep)})});
  if(!/^b[a-f0-9]{12}$/.test(target.scene))throw Error('原局回放尚未就绪');
  const url=new URL('/desk',location.href);url.searchParams.set('scene',target.scene);
  if(['player1','player2'].includes(params.get('seat')))url.searchParams.set('seat',params.get('seat'));
  const opening=params.get('opening'),against=params.get('against');
  if([opening,against].every(id=>id&&/^[a-f0-9]{64}$/.test(id))&&opening!==against){
    url.searchParams.set('opening',opening);url.searchParams.set('against',against);
  }
  location.replace(url);
}
if(receiptLink)openReceipt().catch(error=>{by('selection').textContent=error.message;});
else{
  by('seat').onchange=join;join((!!historyName||branchName||armourName||photonName||diceSceneMatch)&&!params.has('seat'));
  const refreshVisible=()=>{if(!document.hidden)refresh();};
  document.addEventListener('visibilitychange',refreshVisible);setInterval(refreshVisible,3500);
}


function createEndingPicker(){
  const panel=document.createElement('details'),title=document.createElement('summary');
  const chooseUnit=document.createElement('select'),choosePayment=document.createElement('select');
  const result=document.createElement('p'),status=document.createElement('p'),buttons=document.createElement('div');
  function labelled(text,control){
    const label=document.createElement('label');label.append(text+' ',control);return label;
  }
  function button(label,run){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=run;return b;
  }
  const paymentLabel=labelled('支付组合',choosePayment);
  let source=null,view=null,root=null,loading=null,moves=[],groups=new Map(),reference=null,inFlight=false;
  const registered=new Map(),published=new Map(),peerButtons=document.createElement('span'),evidence=document.createElement('div');
  function selected(){return moves.find(m=>m.action===choosePayment.value);}
  function label(move){return description({kind:move.kind,ability:move.ability,unit:move.piece,payment:move.proposal.parameters?.paymentCardInstanceIds});}
  function treeFor(move){return published.get(move.action)?.summary??source.endingTrees.cases.find(c=>c.action===move.action);}
  function bounds(move){
    let value=move.action===source.proposal?source[view].selected:unknown;
    const tree=treeFor(move);
    const paid=source.payments?.cases.find(c=>c.action===move.action);
    if(tree)value=overlap(value,tree.bounds[view]);
    if(paid?.exact){const win=paid.winner===view?'1/1':'0/1';value=overlap(value,[win,win]);}
    if(!useOriginalClock(source)&&recordedEvidenceForStudy(latestState??{})?.journal===source.journal){
      const ruleAction=tree?.ruleAction??paid?.ruleAction;
      const job=latestState.jobs.find(j=>j.job===registered.get(move.action)||ruleAction&&j.ruleActionHash===ruleAction);
      if(job?.search)value=overlap(value,(view==='player1'?job.search.interval:job.search.protossInterval)??unknown);
    }
    return value;
  }
  function readChoice(move){
    if(!panel.open||!move)return;
    const previous=published.get(move.action);
    if(previous?.pending||previous?.summary?.open===0||previous?.checked>Date.now()-30000)return;
    const parent=source.journal,state=source.before,entry={...previous,pending:true,checked:Date.now()};
    published.set(move.action,entry);
    fetch('/equipped-receipts/ending-choice/'+parent+'/'+move.action+'.json').then(async response=>{
      if(!response.ok)throw Error('读取逐手收据失败');
      const data=await response.json();
      if(data.parent!==parent||data.state!==state||data.action!==move.action||
        data.summary&&data.summary.action!==move.action)throw Error('收官走法与当前原局不符');
      entry.summary=data.summary;entry.error=null;
    }).catch(error=>{entry.error=error.message;}).finally(()=>{
      entry.pending=false;
      if(source?.journal===parent&&published.get(move.action)===entry&&
        (selected()?.action===move.action||reference?.action===move.action))draw();
    });
  }
  function showEvidence(move,caption){
    const row=document.createElement('div'),tree=treeFor(move);
    row.append(caption+' · '+label(move)+' · ');
    if(!tree){row.append(published.get(move.action)?.error??'收官分支的逐手证明待核验。');evidence.append(row);return;}
    row.append('人族独胜 '+boundsLabel(tree.bounds.player1)+'，神族独胜 '+boundsLabel(tree.bounds.player2)+'。已验 '+tree.edges+' 手，'+tree.ends.length+' 个终局，'+tree.open+' 处待展开。');
    if(tree.firstReceipt)row.append(' ',branchButton('回放所选行动',move.action,tree.firstReceipt));
    for(const end of tree.ends){
      const score=(end.hand?'第 '+end.hand+' 手 · ':'')+'人族 '+end.scores.player1+' ∶ '+end.scores.player2+' 神族';
      if(tree.firstReceipt)row.append(' ',branchButton(score,move.action,end.journal));
      else row.append(' '+score+'。');
    }
    const link=document.createElement('a');link.href='/equipped-receipts/ending-tree/'+move.action+'.json';link.textContent='逐手收据';row.append(' ',link);
    const displayed=new Set();
    function describeResponse(r){
      if(!r.hand||!r.receipt||displayed.has(r.receipt))return;
      displayed.add(r.receipt);
      const step=document.createElement('div');
      step.append(branchButton('第 '+r.hand+' 手 · '+names[r.side]+description(r),move.action,r.receipt));
      if(r.alternatives===1&&r.deterministic)step.append(' 1/1 项合法行动，无骰。走过这手，两席的终局独胜率均变化 0 个百分点。');
      else step.append(' 人族独胜 '+boundsLabel(r.player1)+'，神族独胜 '+boundsLabel(r.player2)+'。');
      row.append(step);
    }
    for(const next of tree.choices)describeResponse(next);
    const groups=new Map();
    for(const reply of tree.responses){
      describeResponse(reply);
      if(!groups.has(reply.from))groups.set(reply.from,[]);groups.get(reply.from).push(reply);
    }
    for(const group of groups.values()){
      const best=strongestReplies(group,view);
      row.append(' '+names[group[0].side]+(group.length===1&&group[0].alternatives===1?'唯一合法回应为 '+description(group[0]):best.length?'最强回应可选 '+best.map(description).join('、'):'最强回应仍未知')+'。');
    }
    evidence.append(row);
  }
  function equivalentPayment(move,other){
    const a=move.proposal.parameters,b=other.proposal.parameters;
    return move.kind==='resolve_characteristic_status_ability'&&other.kind===move.kind&&move.ability===other.ability&&move.piece!==other.piece&&
      a?.activeUnitId===move.piece&&b?.activeUnitId===other.piece&&Object.keys(a).length===2&&Object.keys(b).length===2&&
      Array.isArray(a.paymentCardInstanceIds)&&Array.isArray(b.paymentCardInstanceIds)&&
      JSON.stringify(a.paymentCardInstanceIds)===JSON.stringify(b.paymentCardInstanceIds);
  }
  function groupLabel(move){return description({kind:move.kind,ability:move.ability,unit:move.piece});}
  function draw(){
    const move=selected();if(!source||!move)return;
    const after=bounds(move),base=reference?bounds(reference):source[view].before;
    const effect=reference?.action===move.action?'0 个百分点':impactLabel(after,base,reference?null:(source.side===view?'player1':'player2'));
    result.textContent=names[view]+'独胜 '+boundsLabel(after)+'。'+(reference?'与 '+label(reference)+' 比较':'与行动前比较')+'，变化 '+effect+'。';
    reset.hidden=!reference;start.disabled=inFlight;peerButtons.replaceChildren();evidence.replaceChildren();
    for(const other of moves.filter(o=>equivalentPayment(move,o))){
      peerButtons.append(' ',button('同付牌比较 '+other.piece,()=>{reference=move;chooseUnit.value=groupLabel(other);fill(chooseUnit.value,other.action);}));
    }
    readChoice(move);showEvidence(move,'所选');
    if(reference&&reference.action!==move.action){readChoice(reference);showEvidence(reference,'比较基准');}
  }
  function fill(group,action){
    const rows=groups.get(group)??[];
    choosePayment.replaceChildren(...rows.map(m=>new Option(label(m),m.action)));
    if(action&&rows.some(m=>m.action===action))choosePayment.value=action;
    paymentLabel.hidden=rows.length<2;draw();
  }
  async function populate(){
    if(!source||!panel.open||moves.length||loading)return;
    const prior=source.journal;
    const pending=loading=fetch('/equipped-receipts/ending-menu.json');
    try{
      const response=await pending;if(!response.ok)throw Error('收官菜单读取失败');
      const p=await response.json();if(!source||source.journal!==prior||loading!==pending)return;
      if(p.root.journal!==prior||p.root.state!==source.before||p.root.side!==source.side||p.moves.length!==source.endingTrees.total)
        throw Error('原裁判菜单与所选局面不一致');
      const ids=new Set(p.moves.map(m=>m.action));if(ids.size!==p.moves.length)throw Error('原裁判走法重复');
      moves=p.moves;groups=new Map();
      for(const move of moves){
        const group=groupLabel(move);
        if(!groups.has(group))groups.set(group,[]);groups.get(group).push(move);
      }
      chooseUnit.replaceChildren(...Array.from(groups.keys(),g=>new Option(g,g)));
      const focus=moves.find(m=>m.action===params.get('ending')),peer=moves.find(m=>m.action===params.get('againstEnding'));
      if(focus){chooseUnit.value=groupLabel(focus);reference=peer??null;}
      status.textContent='';fill(chooseUnit.value,focus?.action);buttons.hidden=false;
    }catch(err){if(source?.journal===prior)status.textContent=err.message;}
    finally{if(loading===pending)loading=null;}
  }
  const compare=button('设为比较基准',()=>{reference=selected();draw();});
  const reset=button('改与行动前比较',()=>{reference=null;draw();});
  const start=button('从所选走法续搜',async()=>{
    const move=selected();if(inFlight||!move||!source)return;
    const previous=source;inFlight=true;draw();status.textContent='正在核对比赛房和试走房的原裁判预览…';
    try{
      const preview=await api('preview-recorded-choice',{pre:previous.before,journal:previous.journal,action:move.action});
      if(preview.state!==previous.before||preview.journal!==previous.journal||preview.sourceProposal!==move.action)
        throw Error('走法预览与所选局面不一致');
      if(source?.journal!==previous.journal)return;
      registered.set(move.action,preview.job);
      const line=await api('continue',{job:preview.job});if(source?.journal!==previous.journal)return;
      inspecting=preview.action;status.textContent='已登记 '+label(move)+(line.head?'，已验到路线第 '+line.depth+' 手。':'，已加入终局搜索队列。');
      await refresh();
    }catch(err){if(source?.journal===previous.journal)status.textContent=err.message;}
    finally{inFlight=false;draw();}
  });
  panel.hidden=true;buttons.hidden=true;reset.hidden=true;status.setAttribute('role','status');
  buttons.append(compare,' ',reset,peerButtons,' ',start);chooseUnit.onchange=()=>fill(chooseUnit.value);choosePayment.onchange=draw;
  panel.ontoggle=populate;
  panel.append(title,labelled('单位与能力',chooseUnit),' ',paymentLabel,result,buttons,evidence,status);
  return {panel,show(next,side){
    if(!next?.endingTrees){panel.hidden=true;source=null;return;}
    if(root!==next.journal){root=next.journal;loading=null;moves=[];groups.clear();registered.clear();published.clear();evidence.replaceChildren();reference=null;
      buttons.hidden=true;result.textContent='';status.textContent='';chooseUnit.replaceChildren();choosePayment.replaceChildren();}
    const firstShow=!source;source=next;view=side;panel.hidden=false;
    if(firstShow&&params.has('ending')){panel.open=true;setSearchExpanded(true);}
    title.textContent='选择并比较本步全部 '+source.endingTrees.total+' 种走法';
    if(!moves.length)populate();else draw();
  }};
}
