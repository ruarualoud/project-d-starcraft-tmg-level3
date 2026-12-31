const assert=require('node:assert/strict')

// The signed-in seat, action owner and turn boundary come from the live
// projection. The server still checks the job, seat, hash and budget per move.
function turns({render,status,read}){
  let bound,enabled=false,running=false,allowed=false,paused=false,manual=false
  let pending,attempted=-1,active=false,waiting=false
  const storage=()=> 'pd.autoplay.v1.'+bound.id
  function remember(n){
    attempted=n
    try{sessionStorage.setItem(storage(),String(n))}catch{}
  }
  function select(p){
    if(p?.viewer?.seatKey!=='player1'||!p.room?.roomId||!p.viewer.grantId)return
    const id=p.room.roomId,grant=p.viewer.grantId
    if(bound?.id!==id||bound.grant!==grant){
      bound={id,grant}
      waiting=enabled=allowed=paused=manual=active=false
      pending=null
      attempted=-1
      try{attempted=Number(sessionStorage.getItem(storage())??-1)}catch{}
    }
    return bound
  }
  function provider(p,x){
    if(!p||bound?.id!==p.room.roomId||bound.grant!==p.viewer?.grantId)return
    const j=x?.provider
    if(!x?.ok||j?.ownerSeat!=='player1'||!j.usedFor?.includes('opponent'))return
    enabled=true
    allowed=!!(j.configured&&!j.changing&&j.autoTurns)
    if(!allowed)paused=true
    render()
  }
  function valid(client,scope){
    const s=client.view(),p=s.roomProjection
    return scope===bound&&p?.room?.roomId===scope.id&&p.viewer?.grantId===scope.grant&&p.viewer.seatKey==='player1'&&
      s.phase==='ready'&&!s.pendingPreview&&!s.integrity?.replayBlocked&&s.recovery?.source==='authoritative_transport'&&
      !s.recovery.authoritativeOutcomeUncertain&&!p.state.terminal&&!p.state.gameOver&&
      (p.state.activeSideKey||p.state.firstPlayerSideKey)==='player2'&&
      !document.hidden&&navigator.onLine!==false&&document.querySelector('[data-testid="table-ready"]')?.getClientRects().length
  }
  async function play(client,scope,resume=false){
    if(running||!active||!allowed||!valid(client,scope))return
    const n=client.view().roomProjection.room.stateRevision
    if(!resume&&(paused||attempted>=n))return
    running=true
    paused=false
    remember(n)
    status('preparing')
    const start=async lock=>{
      if(!lock||!active||!allowed||!valid(client,scope)||client.view().roomProjection.room.stateRevision!==n)return
      return client.go({continuous:true,stopped:()=>!active||scope!==bound})
    }
    let result
    try{
      result=await (navigator.locks?.request?navigator.locks.request('pd.turn.'+scope.id,{ifAvailable:true},start):start(true))
    }catch{}finally{
      running=false
      if(scope===bound){
        const now=client.view().roomProjection
        if(now?.room?.roomId===scope.id)remember(Math.max(n,now.room.stateRevision,attempted))
        paused=!result?.ok||!['WAITING_HUMAN','END'].includes(result.reason)
        if(!result)status('error')
        render()
      }
    }
  }
  function observe(client){
    const s=client.view(),p=s.roomProjection
    const scope=select(p)
    if(!scope)return
    scope.client=client
    active=true
    let cancelled=false
    waiting=(p.state.activeSideKey||p.state.firstPlayerSideKey)==='player2'&&!p.state.terminal&&!p.state.gameOver
    if(!waiting&&p.room.stateRevision>attempted&&!running)paused=false
    read(p)
    if(enabled)render()
    if(!pending)pending=client.key().then(x=>{if(scope===bound)provider(p,x)}).catch(()=>{})
    const start=()=>pending?.then(()=>{
      if(!cancelled&&scope===bound&&waiting&&!manual)void play(client,scope)
    })
    const frame=requestAnimationFrame(start)
    document.addEventListener('visibilitychange',start)
    return ()=>{
      cancelled=true
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange',start)
      if(bound===scope)active=false
    }
  }
  return {observe,provider,enabled:()=>enabled,
    retry:()=>{if(bound?.client)void play(bound.client,bound,true)},
    matches:p=>!!(enabled&&allowed&&bound&&p?.room?.roomId===bound.id&&p.viewer?.grantId===bound.grant&&p.viewer?.seatKey==='player1'),
    canResume:()=>enabled&&allowed&&waiting&&!running&&!manual&&(paused||attempted>=bound.client?.view()?.roomProjection?.room?.stateRevision),
    moved:n=>{if(bound)remember(n)},
    manual:on=>{manual=on;if(on)paused=true},
    ready:()=>{
      const s=bound?.client?.view()
      return s?.phase==='ready'&&s.legalSpace?.stateRevision===s.roomProjection?.room?.stateRevision
    }
  }
}

function patch(name,source){
  function one(key,v){
    assert.equal(source.split(key).length,2,name+' / '+key.slice(0,68))
    source=source.replace(key,()=>v)
  }
  if(name==='authoritative-transport-adapters-v1'){
    one('link.length > 49152','link.length > 393216')
    one('(bytes += value.length) > 196608','(bytes += value.length) > 2097152')
  }
  if(name==='authoritative-battle-workspace'){
    one('view: Ee,','view: Ee, productRoomKey: autoClient,')
    one('if (!De.visible || !De.online || Vn) return void (Is.current = null);',
      'if (!De.visible || !De.online || Vn || (autoClient?.isBot?.(Gi)&&(Xi.activeSideKey||Xi.firstPlayerSideKey)==="player2")) return void (Is.current = null);')
    const key='Ns.current = Sn ||'
    one(key,`_.useEffect(()=>{
      if(!autoClient?.observe||pn.seatKey!=='player1'||!Ui.roomId?.startsWith('product-wave4-pvp-')||!De.online||!De.visible||Ee.phase!=='ready'||Ee.pendingPreview||Ee.integrity?.replayBlocked)return;
      return autoClient.observe();
    },[autoClient,Bs,De.online,De.visible,Ee.phase,Ee.pendingPreview,Ee.integrity?.replayBlocked,!!Ee.legalSpace]);
    `+key)
  }
  if(name!=='client-domain-v1')return source
  one('      opponent: async function ({',`      isBot:p=>Watch?.turn.matches(p),
      observe(){return Watch?.turn.observe({view:e.read,key:()=>this.read(),go:opts=>this.opponent(opts)})},
      opponent: async function ({`)
  one("      read: () => o('GET'),",`      read:async()=>{
        const before=e.read().roomProjection,reply=await o('GET')
        if(before?.room?.roomId===e.read().roomProjection?.room?.roomId)
          Watch?.turn.provider(before,reply)
        return reply
      },`)
  one('    if (Watch) {','    if (Watch) {\n      if(globalThis.__pdReadingRun)return {ok:false,reason:"AI_BUSY"};\n      Watch.turn.manual(true);')
  one('globalThis.__pdReadingRun--;','globalThis.__pdReadingRun--;Watch.turn.manual(false);Watch.render();')
  one('    const stages = {','    const turn=('+turns.toString()+')({render,status,read});\n    const stages = {')
  one("      starting: '连接裁判',",`      preparing:'电脑接手 · 核对上一步',starting:'电脑接手 · 连接裁判',
      PRODUCT_USER_KEY_REQUIRED:'请在房间设置补充 Key', AI_BUSY:'另一处正在执行，请同步棋盘',
      AI_INVALID_CHOICE:'参数无效 · 已停下，请检查后继续', REVISION_CONFLICT:'局面已变，请先刷新战桌',
      SYNC_FAILED:'未能同步，请先刷新核实结果', AI_PROVIDER_FAILED:'调用未确认，请先核对用量',
      BUDGET_EXCEEDED:'授权额度不足，电脑已停下',`)
  one("      status(ok ? reason : 'error');","      status(ok||Object.hasOwn(stages,reason)?reason:'error');")
  one("busy = stage && !['WAITING_HUMAN'", "busy = stage && (stopNow||stage==='preparing'||stage==='sync') && !['WAITING_HUMAN'")
  // A P1 menu cannot serve P2. Wait for the validated delta to identify
  // the next actor before preloading another menu in a metered bot room.
  one('const launchMenu = () => {','const launchMenu = () => { if(Watch?.turn.matches(n.projection))return;')
  one('let preload = !readyMenu && M.roomProjection?.viewer?.seatKey',
      "let preload = !(Watch?.turn.matches(checked)&&(checked.state.activeSideKey||checked.state.firstPlayerSideKey)==='player2') && !readyMenu && M.roomProjection?.viewer?.seatKey")
  one('      read,\n      run\n    };','      read,run,turn,render\n    };')
  one("      pace = 650,","      pace = 250,")
  one('revision = e.revision;\n                last = e;', 'revision = e.revision; turn.moved(revision);\n                last = e;')
  one('if (Array.isArray(items) && !stopNow) plays = items.slice(-32);',
      'if (Array.isArray(items) && !stopNow && (items.length||!turn.enabled())) plays=items.slice(-32);')
  one("if (e.play?.n === revision) showPlay(e.play);",`if (e.play?.n === revision) showPlay(e.play);
                else showPlay({n:revision,side:'player2',kind:e.action});`)
  one("if (!panel) {\n        panel = create('section');",
      "if(panel && panel.hasAttribute('data-auto')!==turn.enabled()){panel.remove();panel=null}\n      if (!panel) {\n        panel = create(turn.enabled()?'aside':'section');if(turn.enabled())panel.setAttribute('data-auto','');")
  one('    document.head.append(styles);',`    styles.textContent += '#pd-watch[data-auto]{flex:none;display:block;margin:0;max-height:clamp(90px,18vh,168px);overflow:auto;padding:4px 8px;background:#10283a;border:1px solid #32627a}#pd-watch[data-auto] .rail{min-height:24px;gap:7px}#pd-watch[data-auto] .pd-title{margin:1px 0;color:#f4f8ff;font-size:14px;font-weight:600}#pd-watch[data-auto] .pd-detail{font-size:12px;margin:0}#pd-watch[data-auto] .status{white-space:nowrap;flex:1}#pd-watch[data-auto] :is(select,button){flex:none;white-space:nowrap;cursor:pointer}#pd-watch[data-auto] .pd-steps{margin-top:1px}#pd-watch[data-auto] .pd-steps button{font-size:12px;padding:2px 6px}';
    document.head.append(styles);`)
  one("if (pending) top.append(btn('暂停电脑', () => stopNow?.()));",
      "if(pending)top.append(btn('暂停电脑',()=>stopNow?.()));else if(turn.canResume())top.append(btn(pace?'继续电脑':'电脑走一步',turn.retry));")
  one("const now = focus ?", "const now = (stage==='WAITING_HUMAN'||(!stage&&actor===me))&&turn.enabled()&&!turn.ready()?'正在加载你的操作':focus ?")
  const dir=require('node:fs').existsSync(__dirname+'/ui/AbilityZh.ts')?__dirname+'/ui/':__dirname+'/../../apps/starcraft-tmg-expo/personal/'
  const terms={...require(dir+'AbilityZh.ts').abilityZh,...require(dir+'UpgradeZh.ts').upgrades}
  const zh=Object.fromEntries(Object.entries(terms).map(([key,[value]])=>[key,value]))
  Object.assign(zh,{'Proxy Pylon':'前置水晶塔',Blink:'闪现',Stimpack:'兴奋剂',Charge:'冲锋','Shield Overcharge':'护盾过载','Left Phase Disruptor':'左侧相位干扰炮','Right Phase Disruptor':'右侧相位干扰炮','Left Photon Disruptor':'左侧光子干扰炮','Right Photon Disruptor':'右侧光子干扰炮','C-14 Rifle':'C-14 步枪','Commando Rifle':'突击步枪','Destruction Wave':'毁灭波',Sacrifice:'牺牲',Overwatch:'警戒'})
  one("    const short = v => defenderAllocation(v) ? '分配伤害与移除模型' : v.skill || kinds[v.kind]",`    const translated=${JSON.stringify(zh)},zh=k=>Object.hasOwn(translated,k)?translated[k]:k;
    const short = v => defenderAllocation(v) ? '分配伤害与移除模型' : (v.skill?'发动 '+zh(v.skill):'') || kinds[v.kind]`)
  one("      return [who(v.side), q, short(v),",String.raw`      const leader=v.leader&&('领队 #'+(v.leader.match(/(?:model-|:)(\d+)$/)?.[1]||v.leader));
      return [who(v.side), q, leader, short(v),`)
  one('v.gun !== v.skill ? v.gun','v.gun !== v.skill ? zh(v.gun)')
  one("s === 'player1' || s === 'player2' ? '对方' : '战桌'", "turn.enabled()&&s==='player2'?'电脑':s === 'player1' || s === 'player2' ? '对方' : '战桌'")
  one("      marine: '陆战队',",`      jim_raynor:'吉姆·雷诺',raynor:'雷诺',pylon:'水晶塔',sentry:'哨兵',immortal:'不朽者',dark_templar:'黑暗圣堂武士',high_templar:'高阶圣堂武士',havoc:'浩劫',vanguard:'先锋',supplicant:'死徒',wrathwalker:'天罚行者',goliath:'歌利亚',zergling:'跳虫',hydralisk:'刺蛇',roach:'蟑螂',medic:'医疗兵',queen:'虫后',
      marine: '陆战队',`)
  one("      if (v.path?.length > 1) line(v.path, '#69fbd7');",`      if (v.path?.length > 1) {
        line(v.path,'#69fbd7');
        ring(v.path[0],'#d3e5ff',550);
      }
      const lead=v.to?.find(p=>v.leader&&p[2]===v.leader)||v.path?.at(-1);
      if(lead&&v.leader){
        ring(lead,'#ffe178',1080);
        const t=el('text',{x:lead[0],y:-lead[1]-1230,transform:'scale(1 -1)',fill:'#ffe178',stroke:'#10283a','stroke-width':105,'paint-order':'stroke','text-anchor':'middle','font-size':780,'font-weight':700},g);
        t.textContent='领队 #'+v.leader.split('-').at(-1);
      }`)
  one("      if (a && b && v.target !== v.actor && (v.sight || v.gun)) line([a, b], '#ffce75');",
      "      if(a&&b&&v.target!==v.actor&&(v.sight||v.gun||v.skill||/attack|charge/.test(v.kind)))line([a,b],'#ffce75');")
  one('      draw(highlight);','      draw(highlight); if(turn.enabled()&&active&&!focus)chain.scrollLeft=chain.scrollWidth;')
  return source
}
module.exports=patch
module.exports.turns=turns
