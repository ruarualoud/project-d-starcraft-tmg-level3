const seat={player1:'人族',player2:'神族',draw:'平局',unknown:'待裁定'};
const stat={signed_and_queued:'已签名、复验并入队',pending:'待执行',signed_pending_replay:'已签名，待复验',no_accepted_candidate:'本批候选均未通过，区域仍开放'};
const deskReceipt=(job,receipt,seat,step)=>'http://127.0.0.1:18947/desk?job='+job+'&receipt='+receipt+
  (seat?'&seat='+seat:'')+(step==null?'':'&step='+step);
const phase={movement:'移动阶段',assault:'突击阶段',combat:'战斗阶段',end:'回合末',preparation:'准备阶段'};
const reasons={mission_scheduled_round_limit:'第五回合正常结算',mission_hold_position_special_lead_10_plus:'分差至少 10 分',army_elimination:'单方全灭'};
export function developmentStatus(report){
  const p=report.path,g=report.originalGraph,second=report.reverse.find(r=>r.goalRound===2),final=report.reverse.find(r=>r.goalRound===5);
  const opening=p.openingPath,work=second?.deploymentWork??[],trials=second?.deploymentComparisons??[];
  const pair=report.originalOpening?.responses??[],audit=g?.independentAudit;
  const verified=p.verifiedTerminalCount===1&&p.recordedTerminalCount===1&&p.headJournal===p.verifiedJournal&&p.replayed===p.committed;
  const complete={
    M1a:p.terminal&&p.round===5&&p.byRound.length===5&&p.combat.length>0&&p.recordedTerminalCount===1,
    M1b:verified,M1c:verified&&opening?.firstAction===3&&opening.signedActions===p.committed-2&&opening.replayedActions===opening.signedActions&&g?.verifiedThrough===p.committed,
    M2a:final?.sourceRound===4&&final.signedAndQueued>0&&final.comparisons.some(c=>c.alternative?.receipt&&p.byRound.some(r=>r.round===4&&r.first<=c.revision&&c.revision<=r.last)),
    M2b:final?.forcedScoreTail&&final.forcedScoreTail.toRevision===p.finalScoreConditions?.scoreRevision,
    M2c:work.length===10&&work.every(s=>s.status==='signed_and_queued'),
    M2d:work.length===10&&trials.length===10&&trials.every(c=>['scored','earlier_terminal'].includes(c.originalLine?.status)),
    M3a:['observed','alternative'].every(k=>pair.some(r=>r.route===k&&r.side==='player2'&&r.hand===5&&r.actions>=4)),
    M3d:g?.endingDecision?.total===264&&g.endingDecision.exactForBothSeats===264,
    M4:g?.deploymentCoverage?.narrowed>0&&audit?.allPublishedValuesMatched,
    M7d:!!g?.classSearch?.audit&&g.terminalCoverage?.reachableStateDenominator!=null&&g.terminalCoverage.reachableStateDenominator===g.classSearch.terminalStateInventory?.observed&&audit?.allPublishedValuesMatched
  };
  const ids=['M1a','M1b','M1c','M2a','M2b','M2c','M2d','M3a','M3b','M3c','M3d','M4','M5a','M5b','M6','M7a','M7b','M7c','M7d'];
  const pending=['M7a','M7d'];
  return ids.map(id=>({id,status:complete[id]?'completed':pending.includes(id)?'awaiting_evidence':'in_development'}));
}
const stageLabel={completed:'已完成',in_development:'开发中',awaiting_evidence:'待前置证据'};
function acceptanceRows(report,round){
  const r=report.path,g=report.originalGraph,o=report.opening,t=report.tableIntake;
  const deployment=round?.deploymentWork??[],done=deployment.filter(x=>x.status==='signed_and_queued').length;
  const trials=round?.deploymentComparisons??[];
  const scores=trials.filter(c=>['scored','earlier_terminal'].includes(c.originalLine?.status)).length;
  const started=trials.filter(c=>c.originalLine).length,waiting=trials.length-started;
  const final=report.reverse.find(x=>x.goalRound===5),tail=(final?.forcedScoreTail?final:report.reverse.find(x=>x.goalRound===4))?.forcedScoreTail;
  const classes=g?.terminalCoverage,menu=g?.endingDecision;
  const reactionStarts=g?.openingReactions??[],certifiedReactions=reactionStarts.filter(s=>s.legal!==null&&s.tried===s.legal);
  const publishedReactions=g?.openingBounds?.entryReactions;
  const reactionBounds=publishedReactions?' 入场反应有 '+publishedReactions.signed+' 条已签动作，同版反推图收录并独立核对 '+
    publishedReactions.published+' 条。'+(publishedReactions.conditionalQueries!=null?'逐动作核对了 '+publishedReactions.conditionalQueries+' 项双方上下界。':'')+publishedReactions.publishedMenus+'/'+publishedReactions.certifiedMenus+' 个完整菜单已用于复算，'+
    publishedReactions.queriesAtOpponent+' 项首部署上下界查询已定位到对手的完整反应菜单。':'';
  const menuCounts=new Map();
  let comparablePairs=0;
  for(const start of reactionStarts){
    if(!start.completeReactionMenu)continue;
    const previous=menuCounts.get(start.completeReactionMenu)??0;
    comparablePairs+=previous;menuCounts.set(start.completeReactionMenu,previous+1);
  }
  const responseLines=reactionStarts.flatMap(s=>s.responseLines??[]);
  const reactionCoverage=reactionStarts.length?' 入场反应有 '+reactionStarts.length+' 套首部署，其中 '+certifiedReactions.length+' 套已逐项执行对手的完整反应菜单。'+
    (comparablePairs?' 其中 '+comparablePairs+' 对同分队部署在相同强制交权后可逐项并排比较对手的整个入场反应菜单。':'')+
    (responseLines.length?' 在这批完整菜单的 '+responseLines.length+' 条回应中，'+responseLines.filter(v=>v.verifiedThrough>v.hand).length+' 条续算已超出回应当手，'+
      responseLines.filter(v=>v.terminal).length+' 条取得终局，'+responseLines.filter(v=>v.refused).length+' 条有原裁判拒绝证据。'+(responseLines.some(v=>v.refused)?'其中 '+responseLines.filter(v=>v.refused&&v.revised).length+'/'+responseLines.filter(v=>v.refused).length+' 条已在裁判 2.99.13 按原部署和回应重新签至护甲结算。'+responseLines.filter(v=>Array.isArray(v.revised?.point)&&v.revised.total).map(v=>{
        const r=v.revised,menu=r.opponentMenu;
        const coverage=menu?' 第 5 手神族回应已签 '+(menu.legal==null?menu.signed+' 项，合法总数待核':menu.signed+'/'+menu.legal+' 项')+'。':'';
        return ' ['+r.point.join(', ')+' 英寸](http://127.0.0.1:18947/desk?scene='+r.scene+') 已核 '+r.covered+'/'+r.total+' 组护甲骰面，光子过载分支至第 '+r.through+' 手。'+coverage;
      }).join(''):''):''):'';
  const pairedCoordinates=(g?.coordinateReplies??[]).map(p=>' [落点回应对照]('+p.file+')共试 '+p.attempted+' 次，两处均获签名的相同完整回应有 '+p.common+' 种。'+(p.budget?'本批 '+p.budget.attempted+'/'+p.budget.total+' 次，已有共同部署的分队 '+p.budget.commonUnits.length+'/'+p.budget.units.length+'。':'')).join('');
  const playerOpenings=(report.originalChoices??[]).filter(row=>row.deskOpening);
  const opened=playerOpenings.length?' 原战桌自选并签收的首部署 '+playerOpenings.length+' 项。'+playerOpenings.map(row=>{
    const hand=row.progress?.revision??row.hand;
    return '['+row.unit+' ('+row.deskOpening.point.join(', ')+')](http://127.0.0.1:18947/desk?job='+row.task+'&receipt='+row.receipt+'&seat='+row.side+') 后续已验至第 '+hand+' 手。';
  }).join(' '):'';
  const placementCoordinates=g?.placementCoordinates??[];
  const paths=g?.placementPaths??[],example=paths[0];
  const pairedPaths=g?.pairedPaths??[],pair=pairedPaths[0];
  const pairedCoverage=pair?' 同一领队路径下，'+pairedPaths.length+' 对不同首部署队形各有已核对的同卡同位移后继，共 '+pairedPaths.reduce((n,r)=>n+r.matches,0)+' 组匹配。[在首次部署比较两席变化](http://127.0.0.1:18947/desk?job='+g.root+'&receipt='+pair.placements[0]+'&step=0&opening='+pair.selected+'&against='+pair.reference+')。':'';
  const pathCoverage=example?' 部署后第 4 手已从 '+paths.length+' 个原局面试走 '+paths.reduce((n,r)=>n+r.attempted,0)+' 次移动，'+paths.reduce((n,r)=>n+r.distinct,0)+' 种路径与来源卡组合取得签名，'+paths.reduce((n,r)=>n+r.attempted-r.accepted,0)+' 次被拒，其中 '+paths.reduce((n,r)=>n+(r.incompleteFormation??0),0)+' 次因队形输入不完整。[查看其中一处的路径和两席区间](http://127.0.0.1:18947/desk?job='+g.root+'&receipt='+example.parent+'&step=1)。':'';
  const placementCoverage=placementCoordinates.length?' 首部署落定后，已从 '+placementCoordinates.length+' 个原前态试走 '+placementCoordinates.reduce((n,row)=>n+row.attempted,0)+' 组坐标和付牌，其中 '+placementCoordinates.reduce((n,row)=>n+row.distinct,0)+' 种原局走法已获签名。':'';
  const coordinates=reactionStarts.flatMap(s=>s.coordinateBudgets??[]);
  const coordinateCoverage=coordinates.length?' 入场反应后 '+coordinates.length+' 个局面已在后台试走 '+coordinates.reduce((n,c)=>n+c.attempted,0)+' 个落点与支付输入，其中 '+coordinates.reduce((n,c)=>n+c.accepted,0)+' 个通过，得到 '+coordinates.reduce((n,c)=>n+c.distinct,0)+' 种有原裁判收据的走法。':'';
  const playerPoints=(report.revisedPlayerActions??[]).filter(a=>a.point);
  const nearbyPoints=playerPoints.flatMap(a=>a.nearby??[]);
  const revisedPoints=playerPoints.length?' 修订局中，原桌所选的 '+playerPoints.length+' 项具体位置已有 '+playerPoints.filter(a=>a.receipt).length+
    ' 项获签，'+playerPoints.filter(a=>a.followUp).length+' 项已有下一手。附近自动试走 '+nearbyPoints.length+' 项，'+nearbyPoints.filter(a=>a.receipt).length+' 项获签。':'';
  const forcedStarts=new Set([...(g?.openingPaths??[]).map(s=>s.placement),...reactionStarts.filter(s=>s.forcedHandoff).map(s=>s.placement)]).size;
  const busiest=(g?.endingFollowups??[]).filter(m=>m.total>1&&m.tried>0).sort((a,b)=>b.tried-a.tried||a.parent.localeCompare(b.parent))[0];
  const followup=busiest?' 执行走法最多的子菜单在第 '+busiest.hand+' 手（'+busiest.parent.slice(0,8)+'），双方条件值确定 '+busiest.exact+'/'+busiest.total+' 项，已试待定 '+(busiest.tried-busiest.exact)+' 项，待试 '+busiest.untried+' 项。':'';
  const ledgers=(g?.endingFollowups??[]).filter(m=>m.lineLedger).map(m=>
    ' [第 '+m.hand+' 手独立逐手复核]('+m.lineLedger+')').join('');
  const refinements=(g?.scoreCounterplay??[]).flatMap(trial=>trial.lines.flatMap(line=>line.responses.flatMap(response=>response.refinements??[])));
  const latest=refinements.at(-1);
  const shotEvidence=(g?.diceMaterial?.shots??[]).map(r=>'[第 '+r.hand+' 手 '+r.attacker+']('+r.file+')逐面核对 '+r.total+' 种命中与涌能结果'+(r.opens===null?'。':'，其中 '+r.opens+' 种开启护甲前反应。')).join('');
  const armourEvidence=(g?.diceMaterial?.settlements??[]).map(r=>'[第 '+r.hand+' 手 '+r.target+']('+r.file+')核对 '+r.total+' 种护甲骰面下的伤亡选择。').join('');
  const boundary=latest?' 第 '+latest.hand+' 手已确定 '+latest.exact+'/'+(latest.declared??'未知')+' 项走法的双方独胜率。[逐项收据]('+latest.file+')。':'';
  const retro=(g?.finiteForks??[]).filter(f=>f.routes?.some(r=>r.sourceEnding));
  const solved=retro.reduce((n,f)=>n+f.choices.filter(a=>Object.values(a.bounds).every(([lo,hi])=>lo===hi)).length,0);
  const added=retro.length?' 从终判另回查了 '+retro.length+' 个菜单，已确定 '+solved+' 项具体走法。':'';
  const result=r.finalActionCount??'未知';
  const label=v=>!v||v[0]==='0/1'&&v[1]==='1/1'?'未知（0%–100%）':v.join(' 至 ');
  const c=g?.conditionedComparison;
  const firstAll=c?.decisions.find(d=>d.mode==='all');
  const one=(c?.decisions??[]).filter(d=>d.mode==='one'&&d.available>d.used);
  const v=c?.benchmark.interval[1],upper=v==='0/1'?'0%':v==='1/1'?'100%':v;
  const needed=firstAll?'其中第 '+firstAll.hand+' 手覆盖 '+firstAll.used+'/'+firstAll.available+' 项。':'';
  const examples=one.slice(0,2).map(d=>'第 '+d.hand+' 手'+seat[d.owner]+'用 '+d.used+'/'+d.available+' 项').join('，');
  const endpoints=g?.deploymentCoverage?.endpointCoverage,trialsAtEndpoint=g?.automatic?.endpoints;
  const endpointNote=endpoints?' [全桌领队坐标边界]('+endpoints.file+')已复验 '+endpoints.groups+'/'+(endpoints.groups+endpoints.open)+' 组、'+endpoints.leaderEntries+' 种领队与入场边组合；快照含 '+endpoints.witnesses+' 份签名部署及 '+endpoints.checks+' 次折线路径裁判检查。':'';
  const reachExample=endpoints?.example;
  const prunedEndpoint=reachExample?' 渡鸦从左边入场，任意路径和朝向下可排除 '+reachExample.excluded.toLocaleString('zh-CN')+' / '+reachExample.total.toLocaleString('zh-CN')+' 个桌面领队落点。':'';
  const newTrials=trialsAtEndpoint?' 保留区域的自动试走已处理 '+trialsAtEndpoint.attempted+' 项，签名 '+trialsAtEndpoint.signed+' 项、拒绝 '+trialsAtEndpoint.rejected+' 项。':'';
  const memberGrids=g?.automatic?.members??[],firstMember=memberGrids[0];
  const memberNote=firstMember?' 固定领队、路径及其余模型逐格试单名队员，现有 '+memberGrids.length+' 个范围。'+firstMember.member+
    ' 有 '+firstMember.retained.toLocaleString('zh-CN')+' / '+firstMember.total.toLocaleString('zh-CN')+' 个格点需进一步核验，已试 '+firstMember.attempted+'、签名 '+firstMember.signed+'、拒绝 '+firstMember.rejected+'。':'';
  const joint=g?.automatic?.jointMembers??[],signedJoint=joint.filter(r=>r.receipt&&r.task);
  const jointLinks=signedJoint.slice(0,2).map(r=>'[第 '+(r.index+1)+' 种队形](http://127.0.0.1:18947/desk?job='+r.task+'&receipt='+r.receipt+')');
  const jointNote=joint.length?' 同次部署移动两名队员，原裁判已试 '+joint.length+' 项、签收 '+signedJoint.length+' 项。'+jointLinks.join('、')+'。':'';
  const entryNote=(g?.automatic?.entryBudgets??[]).map(b=>{
    const rows=b.lines.map(l=>l.action.slice(0,8)+' 已签 '+l.units+'/'+l.totalUnits+' 个分队、'+l.entries+'/'+l.totalEntries+
      ' 组分队与入场边，自动尝试 '+l.attempts+'/'+l.limit+' 次、拒绝 '+l.rejected+' 次');
    return ' 对手入场预算 '+rows.join('；')+'。每组内的坐标和队形仍开放。';
  }).join('');
  const comparisonNote=c?' 第 '+c.hand+' 手选定走法后，'+seat[c.side]+'独胜上界 '+upper+'。'+needed+
    (examples?'证明中'+examples+'。':'')+'同前态另一走法的区间为'+label(c.alternative.interval)+'。 [逐手核查证明]('+
    deskReceipt(c.root,c.benchmark.receipt,c.side,c.hand-1-c.rootRevision)+')。':'';
  const close={
    M1a:'裁判判终 1/1。有五回合、比分、赢家和至少一次交战收据。',
    M1b:'同一版本从初态复验 N/N 手，末局面、日志、比分和裁定一致。',
    M1c:'从第 3 手至正式判终的 N−2 份收据逐手接上同一部署前态。',
    M2a:'一项从终局得分条件反查出的第四回合替代，在原局执行并独立复验。其余候选逐条保留。',
    M2b:'逐手核对最后一个有选择的前态及其后强制结算菜单，附该段起止手号。',
    M2c:'十个指定部署前态各有至少一项原局合法替代、独立重放及续算编号。',
    M2d:'全部 '+deployment.length+' 项各自产出第二回合计分或提前判终收据。每条写实际手号、据点变化与比分。',
    M3a:'第 3 手两种指定雷诺部署各验四个第 5 手回应。完整回应域另随各父局面追踪。',
    M3b:'每个会影响所报区间的回应和骰路有后继或有效界限，剩余概率质量可核对。',
    M3c:'九类逐项给出本根可达收据或不可达证明，双方同灭另取整合裁定。',
    M3d:'264 项各有双方确定值，每个子菜单另设分母。仅证明最强行动时，另记该查询完成。',
    M4:'至少一个首部署的区间严格收紧，另一验证器复现双方行动前后区间。',
    M5a:'合法域各区域有证明或明确开放记录，完整覆盖须核销剩余坐标、队形与路径。',
    M5b:'每项剪枝有适用于整块区域和本次查询的界限或等价证明。',
    M6:'六类战桌操作逐项给出玩家动作、原局回执、页面区间及比较结果。',
    M7a:'分别对两席独胜求值。根区间闭合，最优首部署可复算，同席其他合法选择的上界足以排除更优。',
    M7b:'对选定部署重建对手菜单。给出最强回应、双方目标与可达到的界，所有未逐一执行的回应需有覆盖其整段参数域的界限。',
    M7c:'战桌任一合法动作及完整参数可查询条件值，与行动前、指定基准比较；判完须覆盖所有合法参数和有权重的骰路。',
    M7d:'逐节点核销所有合法行动及非零概率后继，或验证保留全部终态集合的等价证明。与独立复算的可达终态集合一致。'
  };
  const statuses=report.development??developmentStatus(report);
  const byId=new Map(statuses.map(item=>[item.id,stageLabel[item.status]]));
  function remainingWork(item){
    if(item.status==='completed')return '已验收';
    if(item.status==='awaiting_evidence')return '等前置证明';
    if(item.id==='M2d')return '后台续算到指定计分';
    if(['M3d','M4'].includes(item.id))return '后台搜索，待证明达到阈值';
    return '开发及验证可与搜索并行';
  }
  const replyLines=g?.openingReplyContinuations;
  const continuationEvidence=replyLines?' 首部署后的 '+replyLines.menus+' 个原局对手菜单中，已签回应 '+replyLines.signed+' 项，'
    +'其中 '+replyLines.registered+' 项已登记至裁判判终，'+replyLines.advanced+' 项已走过回应当手，'+replyLines.terminal+' 项已取得正式终判。'
    +(replyLines.refereeRejected?'裁判拒绝继续 '+replyLines.refereeRejected+' 项。':'')
    +(replyLines.pendingRuling?'待裁定 '+replyLines.pendingRuling+' 项。':''):'';
  const workById=new Map(statuses.map(s=>[s.id,remainingWork(s)]));
  const row=(id,body)=>'| '+id+' | '+byId.get(id)+' | '+body+' | '+close[id]+' | '+workById.get(id)+' |';
  const rows=[
    row('M1a','一条有交战的五回合主线正式判终 | '+r.recordedTerminalCount+'/1；最终 '+result+' 手，交战结算 '+r.combat.length+' 次。[主线收据](steps/'+r.committed+'.json)'),
    row('M1b','独立裁判从初态核对全部行动和终局 | '+r.replayed+'/'+r.committed+' 手，终局核验 '+r.verifiedTerminalCount+'/1。[重放断点](verified-head.public.json)'),
    row('M1c','从实际首部署沿原日志追到终场 | '+(r.openingPath?'第 '+r.openingPath.firstAction+' 手起可串起 '+r.openingPath.signedActions+' 份主线签名，独立复验 '+r.openingPath.replayedActions+' 份。':'')+'原局搜索树已接入至第 '+(g?.verifiedThrough??'未知')+' 手。[逐步清单](original-action-graph.public.json)'),
    row('M2a','从终场比分回查上一回合的一项实际替代 | '+(r.finalScoreConditions?'最终计分第 '+r.finalScoreConditions.scoreRevision+' 手；':'待主线终局；')+
      (final?'已登记 '+final.scheduled+' 项候选试走，已签名并排队 '+final.signedAndQueued+' 项':'第五回合到第四回合的原局替代待核验')+''),
    row('M2b','确认主线从哪一手起只剩强制计分 | '+(tail?'已从第 '+tail.fromRevision+' 手结束处逐手验证强制结算至第 '+tail.toRevision+' 手。':'强制结算区段待查。')+(final?.forcedScoreTail?'':'终场区段待验。')+''),
    row('M2c','给第一回合每次原部署找出一项合法替代 | 已签名、复验并排队 '+done+'/'+deployment.length+' 个前态。'),
    row('M2d','将每个替代续到实际第二回合计分或提前终局 | 已有结果 '+scores+'/'+deployment.length+' 条，已有续算收据且待计分 '+(started-scores)+' 条，已验替代待启动 '+waiting+' 条。'),
    row('M3a','在各自原局前态执行不同对手回应 | 已比较的第五手神族菜单分别有 '+(g?.opponentForks.map(x=>x.choices).join('、')||'待核查')+
      ' 个具体回应。'),
    row('M3b','核对各回应的终态与骰路权重 | 原局已连到 '+(g?.terminals??0)+' 条终局日志。已入树的动作中，有 '+(g?.gaps.partialDice??'未知')+' 项仍有骰路待算。'+continuationEvidence+shotEvidence+armourEvidence+boundary+added),
    row('M3c','给每类正式终局登记原根可达链或不可达证明 | '+(classes?'已有可达收据 '+classes.witnessedClasses+'/'+classes.rows.length+' 类，另列双方同时全灭。按状态去重已见 '+g.terminalStates+' 个，'+(classes.reachableStateDenominator==null?'全部可达终态总数未知。':'全部可达终态 '+classes.reachableStateDenominator+' 个。')+(g.classSearch?'已核齐 '+g.classSearch.nonterminal+' 个非终态局面、'+g.classSearch.choices+' 项具体走法的后续类别。'+(g.classSearch.audit?'[本版逐项复核]('+g.classSearch.audit+')。':'本版独立复核待更新。'):'')+(g.scenarioCoverage?'定向场景已登记 '+g.scenarioCoverage.reduce((n,r)=>n+r.runs.length,0)+' 项，实际原局裁定逐行见下表。':''):'等待分类账。')+''),
    row('M3d','算清收官菜单中每项走法的条件值 | '+(menu?'第 '+(menu.revision+1)+' 手共 '+menu.total+' 项。已确定 '+(menu.exactForBothSeats??'待核对')+'，已试且结果开放 '+(menu.triedWithOpenValue??'待核对')+'，尚未试 '+menu.untried+'。'+(menu.awaitingGraph?'其中 '+menu.awaitingGraph+' 项已有独立复演收据，待入整图。':'')+'[逐行查单位、付牌和收据](ending-choice-ledger.zh-CN.md)':'等待可逐项盘点的菜单。')+followup+ledgers),
    row('M4','从已验结局回算双方首部署独胜区间 | 人族 '+label(g?.player1)+'，神族 '+label(g?.player2)+'。'+(g?.independentAudit?'已独立复算 '+g.independentAudit.forks+' 个分叉。'+(g.independentAudit.allPublishedValuesMatched?'这批 '+g.nodes+' 个原局前态或终态及其已列动作，两席区间均已逐项核对。':'')+'[验算结果](original-action-graph-audit.public.json)':'此快照的独立复算待发表。')+reactionBounds),
    row('M5a','逐分队、入场边和队形核对合法位置覆盖 | '+(g?.deploymentCoverage?
      '当前原局 '+g.deploymentCoverage.witnessed+'/'+g.deploymentCoverage.groups+' 组，涉及 '+g.deploymentCoverage.witnessedUnits+'/'+g.deploymentCoverage.units+' 个分队。[原局菜单及逐项收据]('+g.deploymentCoverage.file+')。':'当前原局菜单待核。')+
      (g?.deploymentCoverage?.certifiedGroups!=null?'固定一套队形后，已有 '+g.deploymentCoverage.certifiedGroups+'/'+g.deploymentCoverage.groups+' 组独立复验了领队平移边界。':'')+
      endpointNote+newTrials+memberNote+jointNote+'试走房有见证 '+o.witnessedEntryGroups+'/'+o.entryGroups+' 组。完整坐标和队形域仍开放。'),
    row('M5b','用上下界证明一块区域可剪枝 | '+(g?.automatic?.bounded?.length?g.automatic.bounded.map(b=>b.unit+' '+b.entry+' 的这套队形排除 '+b.excluded.toLocaleString('en-US')+' / '+b.total.toLocaleString('en-US')+' 个位置。余域实试 '+b.attempted+'、签名 '+b.accepted+'。[裁判边界]('+b.ref+')').join(' '):'实际在原局试算经认证的剩余域待验。')+prunedEndpoint+' 首部署区域的胜率支配剪枝待验。'+comparisonNote),
    row('M6','实际拖动落点或更换队形，核对原局区间 | '+(t?'已将 '+(t.byStatus.verified??0)+'/'+t.registered+' 个已登记部署任务在原局复验。':'等待首批部署任务。')+(report.playerDraft?'中局另已从玩家选择复验第 '+report.playerDraft.hand+' 手的具体落点。[原局收据]('+report.playerDraft.file+')。':'')+opened+placementCoverage+pathCoverage+pairedCoverage+coordinateCoverage+revisedPoints+'六类交互的完整验收和首部署区间收紧尚待完成。'),
    row('M7a','首部署前是否已有最优部署及根值 | '+(g?.deploymentCoverage?.optimalityProved?'已有部署证明，请查原局收据。':'最优部署待证。')+'人族 '+label(g?.player1)+'，神族 '+label(g?.player2)+'。'),
    row('M7b','选定部署后能否指认最强回应 | '+(g?.sharedResponses?.openings??0)+' / '+(g?.sharedResponses?.signedOpenings??'待核')+' 套已签首部署有可比较的对手部署菜单。两边均有菜单的 '+(g?.sharedResponses?.menuPairs??'待核')+' 对中，'+(g?.sharedResponses?.deploymentPairs??0)+' 对可固定完整神族部署，其中 '+(g?.sharedResponses?.multipleDeployments??0)+' 对可换第二套完整回应比较。已签首部署共可成 '+(g?.sharedResponses?.signedPairs??'待核')+' 对。后台跨部署提案 '+(g?.sharedResponses?.automaticTrials??0)+' 项，原裁判通过 '+(g?.sharedResponses?.automaticMatched??0)+' 项。'+reactionCoverage+pairedCoordinates+entryNote+(report.opponentBudgets?.length?' [玩家追加预算的 '+report.opponentBudgets.length+' 个对手局面](#玩家追加预算的对手局面)。':'')+' 全域最强回应待证。'),
    row('M7c','每个部署的行动价值及相对变化 | '+(g?.deploymentCoverage?
      '已签名 '+(g.deploymentCoverage.signedActions??g.deploymentCoverage.actions)+' 套不同首部署，本版已入图 '+g.deploymentCoverage.actions+' 套'+(g.deploymentCoverage.awaitingGraph==null?'':'，待入图 '+g.deploymentCoverage.awaitingGraph+' 套')+'。已入图部署中，双方条件值均确定 '+g.deploymentCoverage.exact+' 套。其中 '+forcedStarts+' 套已证明部署后至少一手只有一种走法且无骰，走过该手两席独胜率均不变。'+(g.openingBounds?'[从部署开始核查]('+g.openingBounds.file+')已复算 '+g.openingBounds.deployments+' 套、'+g.openingBounds.queries+' 个按席位和上下界区分的查询，其中 '+g.openingBounds.open+' 个已定位首个待算决策或骰路。':'')+'全部合法部署的分母'+(g.deploymentCoverage.positionCoverageComplete?'见覆盖证明。':'待证。'):'待取原局部署清单。')+(g?.statusAbilities??[]).map(d=>' [第 '+d.hand+' 手 '+d.unit+' '+d.ability+']('+deskReceipt(g.root,d.parent,null,d.depth)+')的付牌组合已试 '+(d.accepted+d.rejected)+'/'+d.total+'，裁判通过 '+d.accepted+'。').join('')),
    row('M7d','全部可达终态是否已收齐 | '+(g?
      (g.classSearch?.terminalStateInventory?'从首部署沿非零概率后继独立遍历 '+g.classSearch.terminalStateInventory.positions+' 个局面，按状态去重已见 '+g.classSearch.terminalStateInventory.observed+' 个终态。':'已见 '+g.terminalStates+' 个不同终态。')+
      (classes?.reachableStateDenominator!=null?'完整可达终态为 '+classes.reachableStateDenominator+' 个。':'完整可达终态总数未知。')+
      '另有 '+g.gaps.frontiers+' 个待展开局面、'+g.gaps.openMenus+' 个未收齐的行动菜单、'+g.gaps.partialDice+' 个未收齐骰路的动作。':'等待原局可达性核验。'))
  ];
  const counts=Object.entries(stageLabel).map(([key,label])=>label+' '+statuses.filter(s=>s.status===key).length+' 项').join('，');
  const completed=statuses.filter(s=>s.status==='completed').length;
  const remainingCounts=new Map();
  for(const item of statuses.filter(s=>s.status!=='completed')){
    const work=workById.get(item.id);
    remainingCounts.set(work,(remainingCounts.get(work)??0)+1);
  }
  const workload=[...remainingCounts].map(([name,n])=>name+' '+n+' 项').join('，');
  return ['## 固定双表开发总表','','共 '+statuses.length+' 项。'+counts+'。按等权验收项计，完成率 '+(100*completed/statuses.length).toFixed(1)+'%。全搜索覆盖率仍取决于可达终态及合法输入总数。','',
    ...(workload?['余下 '+(statuses.length-completed)+' 项中，'+workload+'。','']:[]),
    '| 编号 | 状态 | 验收动作 | 当前可核对的结果 | 本项通过条件 | 剩余工作 |','|---|---|---|---|---|---|',
    ...rows,''];
}
function describedChoice(row){
  if(row.kind==='pass')return '让过';
  const parts=[row.unit,row.ability??row.kind].filter(Boolean);
  const cards=row.parameters?.paymentCardInstanceIds;
  if(cards?.length){
    const faction=cards.filter(id=>id.startsWith('faction:')).length;
    const tactical=cards.filter(id=>id.includes('-tactical-')).length;
    if(faction+tactical===cards.length){
      parts.push([faction&&'阵营卡 × '+faction,tactical&&'战术卡 × '+tactical].filter(Boolean).join(' + '));
    }else parts.push(cards.join(' + '));
  }
  return parts.join(' · ');
}
function describedBounds(bounds){
  if(!bounds)return '未知';
  const [lo,hi]=bounds;
  if(lo==='0/1'&&hi==='1/1')return '未知（0%–100%）';
  const display=x=>x==='0/1'?'0%':x==='1/1'?'100%':x;
  return lo===hi?display(lo):display(lo)+' 至 '+display(hi);
}
export function endingChoiceTable(report){
  const d=report.originalGraph.endingDecision;
  const labels={exact:'双方条件值已确定',open:'首手已验，条件值开放',untried:'未试'};
  const bound=range=>!range||range[0]==='0/1'&&range[1]==='1/1'?'未知':range.map(x=>x==='1/1'?'100%':x==='0/1'?'0%':x).filter((x,i,a)=>i===0||x!==a[i-1]).join(' 至 ');
  const lines=['# 第 '+(d.revision+1)+' 手逐项验收','','本批截止 '+report.asOf+'。第 '+d.revision+' 手后的原局日志为 '+d.parent+'。每行是一种完整合法走法，包含实际单位及付牌。相同前态下，从神族选择该手开始，双方独胜区间均计入后续双方的最强应对及规则随机性。','',
    '共 '+d.total+' 项，双方条件值已定 '+d.exactForBothSeats+' 项，已走而未定 '+d.triedWithOpenValue+' 项，未试 '+d.untried+' 项。'+(d.awaitingGraph?'其中 '+d.awaitingGraph+' 项由新签行动及独立断点核对，等待合入整图。':'')+'已验权重只计所选动作的直接后继。点击收据可查下一步。','',
    '| 行号 | 走法 | 单位 | 参数 | 验收状态 | 人族独胜 | 神族独胜 | 本手已验权重 | 原局收据 |','|---:|---|---|---|---|---|---|---:|---|'];
  for(const [i,r] of d.rows.entries()){
    const params=r.parameters,pay=params.paymentCardInstanceIds;
    const detail=Array.isArray(pay)?(pay.length?pay.join(' + '):'无需付牌'):Object.keys(params).length?JSON.stringify(params):'—';
    const receipt=r.receipts.map(e=>'['+e.child.slice(0,10)+']('+e.ref.split('#')[0]+')').join('、')||'—';
    lines.push('| '+(i+1)+' | '+(r.ability??(r.kind==='pass'?'让过':r.kind))+' | '+(r.unit??'—')+' | '+detail+' | '+labels[r.status]+(r.awaitingGraph?'（已签待入整图）':'')+' | '+
      bound(r.bounds?.player1)+' | '+bound(r.bounds?.player2)+' | '+(r.totalWeight==null?'未知':r.verifiedWeight+'/'+r.totalWeight)+' | '+receipt+' |');
  }
  lines.push('','[源裁判菜单](ending-tree/root-menu.json) · [完整动作标识与参数](fixed-pair-progress.public.json) · [返回整体进度](fixed-pair-progress.zh-CN.md)','');
  return lines.join('\n');
}
function seatFrontierLines(report){
  const graph=report.originalGraph,frontiers=graph?.terminalSeatFrontiers;
  if(!frontiers)return [];
  const seats=['player1','player2'];
  const index=frontier=>{
    const ends=new Map(frontier.closedToRoot.map(journal=>[journal,null]));
    for(const row of frontier.rows)for(const witness of row.witnesses)ends.set(witness.journal,{row,witness});
    return ends;
  };
  const [terran,protoss]=seats.map(s=>index(frontiers[s]));
  const different=new Map();
  let count=0;
  for(const [journal,a] of terran){
    if(!protoss.has(journal))continue;
    const b=protoss.get(journal);
    if(a?.row.parent===b?.row.parent)continue;
    count++;
    const key=[a?.row.parent??graph.root,b?.row.parent??graph.root,a==null,b==null].join('/');
    let group=different.get(key);
    if(!group){group={journal,a,b,paths:0};different.set(key,group);}
    group.paths++;
  }
  const lines=['','### 两席独胜各自回推到哪一手','',
    '从每条已裁定终局沿原路回查，记录该席独胜区间首次仍开放的决策。人族有 '+frontiers.player1.rows.length+' 处，神族有 '+frontiers.player2.rows.length+' 处。两席停在不同局面的路线有 '+count+' 条。'];
  const audit=graph.classSearch?.ancestorSearch?.winningSeats;
  if(audit)lines.push('独立验证器由首部署逐条正向核对，人族 '+audit.player1.witnessLinks+' 条、神族 '+audit.player2.witnessLinks+' 条路线对应各自的未决手号。[同版核验收据](terminal-class-search-audit.public.json)');
  if(!count)return lines;
  lines.push('','| 终判回放示例 | 同一对停点的路线数 | 人族独胜仍待算 | 神族独胜仍待算 |','|---|---:|---|---|');
  function position(item){
    if(!item)return '该席沿本路线一直确定到根';
    const {row,witness}=item;
    const url=deskReceipt(graph.root,witness.child,row.side,row.hand-report.path.openingPath.rootRevision-1);
    return '[第 '+row.hand+' 手]('+url+')，该席已定 '+row.exactActions+' / '+(row.legal??'总数未知')+' 项';
  }
  for(const {journal,a,b,paths} of different.values()){
    const witness=(a??b).witness;
    lines.push('| [第 '+witness.hand+' 手 · '+seat[witness.outcome]+']('+deskReceipt(graph.root,journal)+') | '+paths+' | '+position(a)+' | '+position(b)+' |');
  }
  return lines;
}

export function fixedPairStatusTable(report){
  const r=report.path,o=report.opening,c=o.terminalCoverage,round=report.reverse.find(t=>t.goalRound===2);
  const stamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'medium'}).format(new Date(report.asOf));
  const result=r.finalActionCount===null?'未知':String(r.finalActionCount);
  const lines=['# 固定双表当前验收结果','','北京时间 '+stamp+'。人族 Mass Von BonkTable 对神族 Renon。'+
    '当前实跑 '+r.committed+' 手，独立重放 '+r.replayed+'/'+r.committed+' 手。主线最终手数 '+result+'，裁判已判第五回合终态 '+r.recordedTerminalCount+'/1，独立复验至终态 '+r.verifiedTerminalCount+'/1。','',
    ...acceptanceRows(report,round),'## 主线分回合手数','','程序使用两份赛事军表从部署前自动执行。一手记原裁判的一次状态转移，包括部署、移动、结束激活、让过和计分。手号表示这条路线的深度。程序可恢复该手前的局面，试走其他合法选择和骰面，再从已判终的结果向前回算。','','| 回合 | 已执行行动 | 手数 |','|---:|---|---:|'];
  for(const row of r.byRound)lines.push('| '+row.round+' | '+row.first+'–'+row.last+' | '+row.actions+' |');
  for(const hand of [237,241]){
    const checkpoint=r.handIndex?.find(step=>step.hand===hand);if(!checkpoint)continue;
    const remaining=r.finalActionCount==null?'本路线最终手数待判终。':'本路线最终 '+r.finalActionCount+' 手，还剩 '+(r.finalActionCount-checkpoint.hand)+' 手。';
    const action=checkpoint.action==='finish_activation'?'结束激活':checkpoint.action;
    lines.push('','[第 '+checkpoint.hand+' 手]('+checkpoint.receipt+')在第 '+checkpoint.round+' 回合，由'+seat[checkpoint.side]+'的 '+(checkpoint.unit??'—')+' '+action+
      '，行动后 '+checkpoint.scores.player1+'∶'+checkpoint.scores.player2+'。裁判记录'+(checkpoint.terminal?'已判终。':'仍在对局中。')+remaining);
  }
  const branchParents=report.originalGraph?.terminalFrontier?.rows??[];
  for(const hand of [237,241]){
    const main=r.handIndex?.find(step=>step.hand===hand);
    const fork=main&&branchParents.find(f=>f.hand===hand&&f.side!==main.side&&f.witnesses.length);
    if(!fork)continue;
    const end=fork.witnesses[0],root=report.originalGraph.root;
    lines.push('','另一条路线的[第 '+hand+' 手行动前]('+deskReceipt(root,end.child,fork.side,hand-r.openingPath.rootRevision-1)+')轮到'+seat[fork.side]+'。该分支可逐手回放到[第 '+end.hand+' 手终判]('+deskReceipt(root,end.journal)+')，结果为'+seat[end.outcome]+'。');
  }
  lines.push('','当前比分 '+r.scores.player1+'∶'+r.scores.player2+'，已记录 '+r.combat.length+' 次交战结算。'+
    (r.terminal?'终局裁定为'+(seat[r.winner]??'待核对')+'。':'主线仍在第 '+r.round+' 回合的'+(phase[r.phase]??r.phase)+'。'),'',
    '## 从实际首部署可以到达哪些终态','',
    '| 触发条件 | 结果 | 受控规则检查 | 原对局到达的路径数 | 重计时试走房到达的路径数 |','|---|---|---:|---:|---:|');
  const original=report.originalGraph?.terminalCoverage;
  for(const row of c.rows){
    const when=row.when==='before_limit'?'，第五回合前':row.when==='scheduled'&&row.reason!=='mission_scheduled_round_limit'?'，第五回合':'';
    const native=original?.rows.find(x=>x.reason===row.reason&&x.when===row.when&&x.outcome===row.outcome);
    lines.push('| '+reasons[row.reason]+when+' | '+seat[row.outcome]+' | '+row.ruleCases.length+' | '+(native?.journals.length??'待查')+' | '+row.journals.length+' |');
  }
  if(original){
    lines.push('| 双方同时全灭 | 裁定未知 | — | 待核实 | 待核实 |','',
      '上述有明确胜负定义的 '+original.rows.length+' 类中，从实际首部署已到达 '+original.witnessedClasses+' 类，尚待证明可达或不可达的有 '+original.rows.filter(r=>r.reachability==='open').length+' 类。双方同时全灭单列。'+
      '原局有 '+report.originalGraph.terminals+' 条判终行动链，按终局状态哈希去重为 '+report.originalGraph.terminalStates+' 个。全部可达终态的分母未知。');
  }
  lines.push('','路径数为 0 表示目前没有从该根走到此类结果的收据。双方同时全灭的裁定待核实。原对局中其他原因或裁定不一致的终局日志 '+
    (original?.unclassifiedJournals.length??'待查')+' 条。[按类别查看终局收据](fixed-pair-progress.public.json)','',
    '试走房沿用首部署前的棋面，并从该处重新计时。已登记 '+o.registeredActions+' 个具体首部署，'+o.executedInTree+' 个已执行。'+
    '已签名终局日志 '+o.terminalWitnesses.length+' 条，按局面去重 '+o.uniqueObservedTerminalStates+' 个。尚待展开的局面 '+o.pendingInReadTrees.frontierStates+
    ' 个，仍有合法选择待补的菜单 '+o.pendingInReadTrees.openMenus+' 个，按各试走任务分别累计。');
  const frontier=report.originalGraph?.terminalFrontier;
  if(frontier?.rows.length){
    lines.push('','### 每条已判终路线回算到哪里','',
      frontier.terminals+' 条终局日志逐条回查，最后一个双方区间仍开放的决策共 '+frontier.rows.length+' 个。沿途双方区间一直确定到根的日志 '+frontier.closedToRoot.length+' 条，胜负待裁定 '+(frontier.pendingRulings?.length??0)+' 条。','',
      '| 原局决策 | 正式终局日志 | 完整菜单 | 已试 / 双方值确定 | 已试动作中骰路未齐 |','|---|---:|---:|---:|---:|');
    const scanned=new Map((report.originalGraph.terminalMenuScans??[]).map(s=>[s.parent,s]));
    for(const f of frontier.rows){
      const first=f.witnesses[0],url=deskReceipt(report.originalGraph.root,first.child,f.side,f.hand-report.path.openingPath.rootRevision-1);
      const outcomes=['player1','player2','draw'].map(k=>[k,f.witnesses.filter(x=>x.outcome===k).length]).filter(([,n])=>n)
        .map(([k,n])=>(k==='draw'?'平局':seat[k]+'胜')+' '+n).join('、');
      const scan=scanned.get(f.parent);
      const menu=scan?'['+(scan.status==='certified'?scan.legal+' 项':'未知，'+scan.finite+' 个固定动作、'+scan.domains.length+' 个参数域')+']('+scan.file+')':f.legal??'未知';
      lines.push('| [第 '+f.hand+' 手 · '+seat[f.side]+']('+url+') | '+outcomes+' | '+menu+' | '+f.tried+' / '+f.exactActions+' | '+f.partialDice+' |');
    }
  }
  const forced=report.originalGraph?.forcedEndingProofs??[];
  if(forced.length){
    lines.push('','### 原战桌已能读取的强制收官证明','','| 行动前局面 | 此局面双方值已定 / 合法 | 所选走法的终判 | 逐手收据 |','|---|---:|---|---|');
    const extraByParent=new Map();
    for(const row of forced)if(!row.inGraphExact)extraByParent.set(row.parent,(extraByParent.get(row.parent)??0)+1);
    for(const v of forced){
      const extra=extraByParent.get(v.parent)??0;
      const url=deskReceipt(report.originalGraph.root,v.parent);
      lines.push('| [第 '+v.hand+' 手 · '+v.parent.slice(0,8)+']('+url+') | '+(v.graphExact+extra)+' / '+v.total+' | 第 '+v.end+' 手，'+v.scores.player1+'∶'+v.scores.player2+'，'+
        (v.outcome==='draw'?'平局':seat[v.outcome]+'胜')+(v.replayTask?' [终判战桌]('+deskReceipt(v.replayTask,v.terminalReceipt)+')':'')+' | [选择 '+v.action.slice(0,8)+']('+v.file+') |');
    }
  }
  lines.push(...seatFrontierLines(report));
  const ancestorScans=(report.originalGraph?.terminalMenuScans??[]).filter(s=>s.scope==='terminal_ancestor');
  if(ancestorScans.length){
    lines.push('','### 从终局继续向前检查的决策','');
    const audit=report.originalGraph.classSearch?.ancestorSearch;
    if(audit)lines.push('从已签终判向前找到 '+audit.decisions+' 个双方最优值仍有缺口的决策。独立程序从首部署向后验证了 '+audit.witnessLinks+' 对决策与已见终判的对应关系。','');
    lines.push('| 决策 | 已核合法菜单 | 原路线的正式终判 |','|---|---:|---|');
    const endings=new Map(report.originalGraph.terminalPaths.map(e=>[e.journal,e]));
    for(const s of ancestorScans.sort((a,b)=>a.hand-b.hand||a.parent.localeCompare(b.parent))){
      const end=endings.get(s.sourceEnding);
      const before=deskReceipt(report.originalGraph.root,s.sourceChild,s.side,s.hand-report.path.openingPath.rootRevision-1);
      const result=end?(end.outcome==='draw'?'平局':seat[end.outcome]+'胜'):'终判';
      lines.push('| [第 '+s.round+' 回合第 '+s.hand+' 手 · '+seat[s.side]+']('+before+') | ['+(s.legal??'参数待查')+']('+s.file+') | ['+result+']('+deskReceipt(report.originalGraph.root,s.sourceEnding)+') |');
    }
  }
  const p=report.photonRevision;
  if(p){
    const a=p.armour;
    lines.push('','## 渡鸦部署后的光子过载（裁判 '+p.version+'）','',
      '同一对赛事军表从部署前重放，第 3 手渡鸦从左桌边到 (3, 18) 英寸。第 5 手神族发动光子过载。第 7 手掷出 '+p.dice.join('、')+'，第 8 手结算后渡鸦剩 '+p.remainingWounds+' 点生命。已独立复验前 '+p.through+' 手。[从部署前回放](http://127.0.0.1:18947/desk?scene=q2) · [查看结算](http://127.0.0.1:18947/desk?scene=q8)','');
    if(a){
      lines.push('已用裁判分别执行 '+a.covered+'/'+a.total+' 组护甲骰面。'+(a.complete?'造成 0、1、2、3 点伤害的结果依次为 '+[0,1,2,3].map(n=>a.byDamage[n]??0).join('、')+' 组。':'未查的骰面继续计算。')+' 本次伤害和最终胜率分别统计。'+(a.expectedDamage!=null?'三个公平 D6 的平均伤害为 '+a.expectedDamage+' 点，至少造成 1 点伤害的有 '+a.diceWithDamage+'/'+a.total+' 组。':''),'');
    }
    const chosen=report.revisedPlayerActions??[];
    if(chosen.length){
      lines.push('### 原战桌指定的后续走法','',
        '登记 '+chosen.length+' 条分支，原裁判已签并独立重放 '+chosen.filter(a=>a.receipt).length+' 条，其中 '+chosen.filter(a=>a.followUp).length+' 条已有下一手。','',
        '| 行动前 | 席位与走法 | 已签首手 | 当前手数 |','|---|---|---|---:|');
      for(const a of chosen){
        const title=(seat[a.side]??a.side)+' · '+(a.unit??'')+' '+(a.ability??a.kind)+(a.point?' ('+a.point.join(', ')+') 英寸':'');
        const signed=a.receipt?'[第 '+a.first+' 手](http://127.0.0.1:18947/desk?scene='+a.scene+')':'等待裁判';
        const trials=a.nearby??[];
        const evidence=trials.map(t=>t.receipt?'[('+t.point.join(', ')+') 英寸](http://127.0.0.1:18947/desk?scene='+t.scene+')'+(t.unavailablePriorReceipt?'（从同一父局重新签名并复验，旧收据 '+t.unavailablePriorReceipt.slice(0,12)+' 缺件）':''):'('+t.point.join(', ')+') 英寸 · '+t.reason);
        lines.push('| [第 '+a.at+' 手后](http://127.0.0.1:18947/desk?scene='+a.sourceScene+') | '+title+
          (trials.length?'。附近试走 '+trials.length+' 项，获签 '+trials.filter(t=>t.receipt).length+' 项。'+evidence.join('、'):'')+
          ' | '+signed+' | '+(a.hand??'待执行')+' |');
      }
      lines.push('');
    }
    const values=report.revisedValues;
    if(values)lines.push('新版从部署前回算 '+values.positions+' 个原局局面，含 '+values.placements+' 套具体首部署。已核对双方菜单 '+values.certifiedMenus+' 个，完整具体走法分母已知 '+values.exactMenus+' 个，全部走法均有签名后继 '+values.closedMenus+' 个。沿现有路线已找到并核验首个对手菜单 '+values.firstOpponent+'/'+values.placements+' 套，两席最优独胜率已确定 '+values.exactDeployments+'/'+values.placements+' 套。[逐局面回算、分母及收据](../equipped-revisions/'+p.version+'/opening-values.public.json)','');
    const dice=report.photonDiceContinuations;
    if(dice){
      lines.push('已为 '+dice.total+' 组骰面定位同版裁判的条件局面，每组规则权重 1/'+dice.total+'。原局实掷 '+[...dice.actual].join('、')+'，已签出护甲结算并重放 '+dice.settled+'/'+dice.total+' 组。完成结算后的最优终局独胜区间仍开放。[在第 6 手选择骰面](http://127.0.0.1:18947/desk?scene=qovercharge6)','');
      for(const l of dice.played)lines.push('- 骰面 '+[...l.key].join('、')+'，第 8 手结算伤害 '+l.damage+'。[条件路线第 '+l.hand+' 手](http://127.0.0.1:18947/desk?scene='+l.scene+')，'+(l.terminal?'本线已判终，结果为'+(seat[l.winner]??'待裁定'):'正在续算')+'。');
    }
    if(p.opening){
      lines.push('','| 渡鸦首部署 | 入场后的原裁判菜单 | 双方独胜率与部署前的变化 |','|---|---|---|');
      for(const row of p.opening.placements){
        const own=row.label==='ownentry',m=row.models[0],next=own?'人族继续激活，'+row.nextMenu.domains.length+' 组带参数动作':'人族仅可让过，随后轮到神族选择入场反应';
        lines.push('| ['+(own?'己方边':'左侧中立边')+' ('+m.x+', '+m.y+') 英寸](http://127.0.0.1:18947/desk?scene='+row.scene+') | '+next+' | 均未知 |');
      }
      const fifth=p.opening.reaction;
      if(fifth.concrete!=null)lines.push('','左侧入场后，神族第 5 手已核对 '+fifth.candidates.length+'/'+fifth.concrete+' 项合法规范回应。两项都从同一第 4 手局面独立实走，最强对抗终值待算。');
      if(p.ownEntry)lines.push('','己方边路线已独立复验到[第 '+p.ownEntry.hand+' 手](http://127.0.0.1:18947/desk?scene=qownentry'+p.ownEntry.hand+')。');
      lines.push('','[部署前在原战桌选走法](http://127.0.0.1:18947/desk?scene=q2) · [两种落点的完整参数与原裁判菜单](../equipped-revisions/'+p.version+'/opening-comparison.public.json)');
    }
    for(const l of p.lines)lines.push('- 神族'+(l.label==='pass'?'放弃反应':'发动光子过载')+'[第 5 手](http://127.0.0.1:18947/desk?scene='+l.scene+') 的独立路线已走到第 '+l.round+' 回合、[第 '+l.hand+' 手](http://127.0.0.1:18947/desk?scene='+l.latestScene+')，人族 '+l.scores.player1+'∶'+l.scores.player2+' 神族，'+(l.terminal?'已判终，结果为'+(seat[l.winner]??'待裁定'):'等待终判')+'。');
    const drafts=report.revisedOpeningInputs??[];
    if(drafts.length){
      lines.push('','### 从战桌完整参数自动续算的首部署','',
        '已登记 '+drafts.length+' 套，裁判签出首部署并独立重放 '+drafts.filter(r=>r.receipt).length+' 套。最终独胜率和相对部署前的变化继续按具体局面查询。','',
        '| 分队 | 领队位置（英寸） | 另外指定位置的队员数 | 已验路线 |','|---|---|---:|---|');
      for(const r of drafts)lines.push('| '+r.unit+' | '+(r.leader?r.leader.join(', '):'原裁判参数')+' | '+(r.members??'待查')+' | '+
        (r.latestScene?'[第 '+r.hand+' 手](http://127.0.0.1:18947/desk?scene='+r.latestScene+')':'已在队列')+' |');
    }
    lines.push('','以上收据属于新版裁判。下方原局终态数和首部署胜率使用原裁判各自的签名记录。');
  }
  const scenarios=report.originalGraph?.scenarioCoverage??[];
  if(scenarios.some(c=>c.runs.length)){
    lines.push('','### 按缺失终局类别生成的原局搜索任务','');
    const runs=scenarios.flatMap(c=>c.runs);
    const reached=scenarios.filter(c=>c.witnesses>0).length;
    const hits=runs.filter(r=>r.result==='matched').length;
    const pending=runs.filter(r=>r.result==='queued').length;
    const running=runs.filter(r=>r.result==='running').length;
    lines.push('已见正式终局 '+reached+'/'+scenarios.length+' 类。定向任务 '+runs.length+' 项，其中已由原局终判命中目标 '+hits+' 项、已开始续算 '+running+' 项、待续算 '+pending+' 项。每项任务的实际结果列在对应目标下。','');
    const closure=report.originalGraph.classSearch;
    if(closure)lines.push('从正式终局向前逐手回查，已有 '+closure.nonterminal+' 个非终态局面、'+closure.choices+' 项具体走法核齐了全部合法后继与非零概率骰路。对这些局部起点，可以逐类排除不可达结局。首部署前已达 '+closure.root.reached.length+'/'+closure.root.classCount+' 类，'+(closure.root.closed?'全部后继已核齐。':'其余仍开放。'),'');
    const seeds=report.originalGraph.scenarioSeeds;
    if(seeds?.lossReceipts!=null)lines.push('全灭场景另有 '+seeds.lossReceipts+' 份已签交战战损收据，来自 '+seeds.lossOpenings+' 种首部署。其中人族受损 '+seeds.lossesBySide.player1+' 份，神族受损 '+seeds.lossesBySide.player2+' 份。各任务保留该手损失的补给及受损分队，另行等待正式全灭裁定。','');
    if(seeds)lines.push('生成器已核验整棵原局树的 '+seeds.total+' 个计分收据。终轮前可作为后续起点的有 '+seeds.beforeFinalRound+' 个，其中 '+seeds.offMain+' 个在主线以外，覆盖 '+seeds.openings+' 种实际首手。优先从尚未尝试的首手及局面为未命中类别续算。','');
    lines.push('| 目标 | 规则用例 | 原局已达 | 已登记任务 | 本批进度 |','|---|---:|---:|---:|---|');
    const states={target_excluded_here:'从本路线当前局面已证不可达',matched:'已到目标',different_terminal:'到达另一类终局',window_passed:'本路线已越过目标回合',
      awaiting_graph_verification:'已判终，待入图复验',referee_rejected:'当前版本原裁判拒绝全部有限输入',running:'已开始',queued:'待续算'};
    for(const c of scenarios){
      const g=c.goal,label=(reasons[g.reason]??g.reason)+(g.when==='before_limit'?'，第五回合前':g.when==='scheduled'?'，第五回合':'')+'，'+seat[g.outcome];
      const list=c.runs.map(r=>'['+states[r.result]+' · '+({deployment:'首部署',scored_prefix:'已计分前态',loss_prefix:'已确认战损'}[r.seedKind])+'第 '+r.seedHand+' 手'+
        (r.hand!=null?' → 第 '+r.hand+' 手':'')+'](terminal-scenarios/'+r.task+'.json)'+
        (r.firstPoint?'（[首部署 '+r.firstUnit+' '+r.firstPoint.join(', ')+']('+deskReceipt(report.originalGraph.root,r.opening,'player1')+')'+
        (r.seedScores?'，[第 '+r.seedRound+' 回合计分 '+r.seedScores.player1+'∶'+r.seedScores.player2+']('+deskReceipt(report.originalGraph.root,r.seed)+')':'')+
        (r.lead?'，至第 '+r.lead.lastRound+' 回合据点最多再贡献 '+r.lead.markerCeiling+' 分'+(r.lead.minimumNetSupplyVp>0?'，按任务计分还需至少 '+r.lead.minimumNetSupplyVp+' 分净补给得分':''):'')+
        (r.seedLoss?'，[第 '+r.seedRound+' 回合 '+r.seedLoss.units.join('、')+' 损失 '+r.seedLoss.supply+' 补给]('+deskReceipt(report.originalGraph.root,r.seed)+')':'')+
        (r.directedMove?'，[第 '+r.directedMove.hand+' 手 '+r.directedMove.unit+' '+(r.directedMove.pursuit?'接近 '+r.directedMove.pursuit.unit:r.directedMove.target?'攻击 '+r.directedMove.target:'趋近 '+r.directedMove.marker+' 号点')+']('+r.directedMove.ref+')':'')+
        (r.replayJournal?'，[续算回放]('+deskReceipt(report.originalGraph.root,r.replayJournal)+')':'')+'）':''));
      lines.push('| '+label+' | '+c.ruleExamples+' | '+c.witnesses+' | '+c.runs.length+' | '+(list.join('、')||'已有终局收据')+' |');
    }
    lines.push('','场景生成允许双方配合，以完整合法路线和正式终判证明某类结局可达。未命中或越过目标回合时，该类继续开放。最强对手下的胜率另按双方选择和裁判骰路权重回算，待查动作及未算概率质量计入上下界。');
  }
  const auto=report.originalGraph?.automatic;
  if(auto)lines.push('','后台直接读取双方裁判菜单。首部署已提案 '+auto.attempted+' 项，新增签名走法 '+auto.newActions+'，命中既有走法 '+auto.reused+'，裁判拒绝 '+auto.rejected+'。神族部署回应已自动提案 '+auto.replyTrials+' 项，签名 '+auto.replyPlacements+' 项；含有限行动共 '+auto.replyLines+' 项回应已登记至终局的独立续算，其中 '+auto.advancedReplies+' 项已走过回应的下一手，'+auto.terminalReplies+' 项已到终局。[提案来源、拒绝与续算收据]('+auto.file+')');
  for(const r of auto?.guided??[]){
    const p=r.point,g=r.goal,lead='('+p.xMilliInches/1000+', '+p.yMilliInches/1000+')';
    lines.push('','从终局 '+g.marker+' 号点的计分回推首部署。'+r.unit+' 从 '+r.entry+' 入场，领队在 '+lead+' 英寸。固定队形中最近模型中心距该点由 '+
      r.baseDistance.toFixed(3)+' 变为 '+r.distance.toFixed(3)+' 英寸。'+(r.receipt?'原裁判已签名并重放。[首部署]('+deskReceipt(report.originalGraph.root,r.receipt,'player1')+')':'裁判提案状态 '+r.status+'。')+
      ' [原得分收据]('+deskReceipt(report.originalGraph.root,g.score)+')');
  }
  for(const caseRow of report.originalGraph?.scoreCounterplay??[]){
    lines.push('','第 '+caseRow.hand+' 手'+seat[caseRow.side]+'行动。让过后的神族独胜 '+describedBounds(caseRow.pass.player2)+'。原裁判给出 '+caseRow.finite+' 项固定行动和 '+caseRow.domains+' 个参数域。后台根据终局据点证据提出 '+caseRow.proposed+' / '+caseRow.generated+' 个本轮候选落点，裁判拒绝 '+caseRow.rejected+' 个。[原局提案与后继]('+caseRow.file+')');
    for(const l of caseRow.lines){
      const loc='('+l.point.xMilliInches/1000+', '+l.point.yMilliInches/1000+')';
      const ending=l.terminal?'第 '+l.terminal.revision+' 手判定'+(l.terminal.outcome==='draw'?'平局':seat[l.terminal.outcome]+'胜')+'，比分 '+l.score.player1+'∶'+l.score.player2:'原局图已核至第 '+(l.lastHand??'待发布')+' 手';
      const value=l.bounds?'人族独胜 '+describedBounds(l.bounds.player1)+'，神族独胜 '+describedBounds(l.bounds.player2):'条件值待发布';
      lines.push('- '+l.unit+' 朝 '+l.marker+' 号点行至 '+loc+' 英寸。'+ending+'。'+(l.control?'该点由'+(seat[l.referenceControl]??'无人')+'控制变为'+(seat[l.control.owner]??'无人')+'控制。':'')+value+'。');
      for(const r of l.responses){
        const total=r.chance?.total,rolled=total&&r.chance.outcomes.reduce((n,o)=>n+o.weight,0);
        const weight=total?(r.hitPool?r.hitPool.hit+' 枚命中骰与 '+r.hitPool.surge+' 枚涌能骰，':'')+'具体整组骰面权重 '+rolled+'/'+total+'。':'';
        const e=r.end,ending=e?'第 '+e.revision+' 手裁判判定'+(e.outcome==='draw'?'平局':(seat[e.outcome]??'未知')+'胜')+' '+e.scores.player1+'∶'+e.scores.player2+'。[回放终场]('+deskReceipt(report.originalGraph.root,e.journal)+')':
          r.revision?'已续至第 '+r.revision+' 手。':'已登记终场续算。';
        lines.push('  - 对手第 '+r.hand+' 手以 '+(r.weapon??r.kind)+(r.target?' 对 '+r.target:'')+' 回应。'+weight+ending+' [原局收据]('+r.file+')');
        if(r.boundary){
          const b=r.boundary;
          lines.push('    - 从终判倒查到第 '+b.hand+' 手。该手由'+seat[b.side]+'选择，已走分支之后的人族独胜区间为 '+describedBounds(b.after.player1)+'。该手行动前人族独胜区间为 '+describedBounds(b.before.player1)+'。');
        }
        for(const t of r.refinements){
          lines.push('    - 第 '+t.hand+' 手'+(t.declared===null?'仍有开放的参数域':'原裁判列出 '+t.declared+' 项合法走法')+'，已试 '+t.tried+' 项，双方独胜率均已确定 '+t.exact+' 项。[逐项收据]('+t.file+')');
          for(const a of t.alternatives){
            const end=a.end?'，第 '+a.end.revision+' 手判终，人族 '+a.end.scores.player1+'∶'+a.end.scores.player2+' 神族':'';
            const bounds=a.bounds?'，人族独胜 '+describedBounds(a.bounds.player1)+'，神族独胜 '+describedBounds(a.bounds.player2):'，独胜率未知';
            lines.push('      - '+(a.ability??a.kind)+(a.unit?' · '+a.unit:'')+end+bounds+'。');
          }
        }
      }
    }
  }
  const inputs=report.originalGraph?.requestedFinite??[];
  if(inputs.length){
    lines.push('','## 战桌指定走法的后台进度','','| 原局选择 | 父局面已走 / 合法 | 所选动作的搜索进度 | 两席条件独胜率 |','|---|---:|---|---|');
    for(const q of inputs){
      const cards=q.payment?.map(c=>c==='faction:player1'||c==='faction:player2'?seat[c.slice(8)]+'阵营卡':c.replace(/^player[12]-tactical-/,'战术卡 ')).join('、');
      const label=[q.unit,q.ability,cards&&'支付'+cards,q.firstActor&&seat[q.firstActor]+'先动'].filter(Boolean).join(' · ')||'指定输入 '+q.action.slice(0,8);
      const stage=q.end?'第 '+q.end.revision+' 手判终，'+q.end.scores.player1+'∶'+q.end.scores.player2:q.head?'后台实走至第 '+q.head+' 手':q.receipt?'已有原局收据':'等待后台实走';
      lines.push('| [第 '+q.hand+' 手 · '+label+']('+deskReceipt(q.root,q.source,q.side,q.step)+') | '+q.tried+' / '+q.legal+' | '+stage+' | 人族 '+describedBounds(q.bounds.player1)+'，神族 '+describedBounds(q.bounds.player2)+(q.exact?'，均已确定':'，待收紧')+' |');
    }
  }
  for(const fork of report.originalGraph?.finiteForks??[]){
    const exact=fork.choices.filter(a=>['player1','player2'].every(k=>a.bounds[k][0]===a.bounds[k][1])).length;
    const reach=fork.earliest?' 沿此路线，第 '+fork.earliest.revision+' 手结束起具有同一双方区间。':'';
    lines.push('',(fork.round==null?'':'第 '+fork.round+' 回合')+'第 '+fork.hand+' 手由'+seat[fork.owner]+'选择。菜单共 '+fork.legal+' 项，已执行 '+fork.choices.length+' 项，双方区间均已确定 '+exact+' 项。行动前人族独胜 '+describedBounds(fork.after.player1)+'，神族独胜 '+describedBounds(fork.after.player2)+'。'+reach);
    lines.push('');
    for(const a of fork.choices){
      const label=a.first?seat[a.first]+'先动':a.ability?a.unit+' · '+a.ability+(a.payment?'（付 '+a.payment.length+' 张）':''):a.kind==='pass'?'让过':a.kind;
      lines.push('- '+label+'，人族独胜 '+describedBounds(a.bounds.player1)+'，神族独胜 '+describedBounds(a.bounds.player2)+'。[比较这手]('+deskReceipt(report.originalGraph.root,a.receipt,fork.owner,fork.hand-report.path.openingPath.rootRevision-1)+')');
    }
    for(const route of fork.routes??[]){
      const s=route.sourceEnding,e=route.witness;
      lines.push('- [逐步收据]('+route.file+')'+(s?'，从[第 '+s.hand+' 手终判（'+(s.outcome==='draw'?'平局':seat[s.outcome]+'胜')+'）]('+deskReceipt(report.originalGraph.root,s.journal)+')回查':'')+
        (e?'，新路线第 '+e.revision+' 手计为 '+e.scores.player1+'∶'+e.scores.player2+'。[回放终判]('+deskReceipt(report.originalGraph.root,e.journal)+')':'，续算中。'));
    }
  }
  for(const supply of report.originalGraph?.finalScores??[]){
    const {player1,player2}=supply.altEnd.scores;
    lines.push('','从同一第 '+supply.sourceHand+' 手结束局面比较。主线'+(supply.marker?'移动 '+supply.marker.unit:'攻击')+'，结算为 '+supply.mainScore.player1+'∶'+supply.mainScore.player2+'。另一条第 '+(supply.sourceHand+1)+' 手让过，沿列出的双方后续，第 '+supply.altScoreHand+' 手计为 '+player1+'∶'+player2+'，第 '+supply.altEnd.revision+' 手正式裁定'+seat[supply.altEnd.outcome]+'。人族本轮消灭补给所得由 '+supply.mainBonus+' 分变为 '+supply.altBonus+' 分。'+(supply.marker?supply.marker.number+' 号点由'+(seat[supply.marker.before]??'无人')+'控制变为'+(seat[supply.marker.after]??'无人')+'控制。':'')+'选让过后对抗最强回应的人族独胜为 '+describedBounds(supply.firstBounds.player1)+'。[逐手与两次计分明细]('+supply.file+')');
  }
  if(report.originalOpening){
    const src=report.originalOpening;
    const label=v=>v[0]==='0/1'&&v[1]==='1/1'?'未知（0%–100%）':v.join(' 至 ');
    lines.push('','原局第 '+src.revision+' 手后、首次部署前，人族独胜 '+label(src.player1.before)+'，神族独胜 '+label(src.player2.before)+
      '。原局选择 '+src.unit+' 实际落点后，人族 '+label(src.player1.selected)+'，神族 '+label(src.player2.selected)+'。该次回算复验到第 '+src.verifiedThrough+' 手。');
  }
  const paths=report.originalGraph?.terminalPaths??[];
  if(paths.length){
    const menu=report.originalGraph.endingDecision;
    lines.push('','## 原对局已抵达的每条终局','',
      '| 相对主线的首次分岔 | 首部署 | 终局手号 | 自首部署计手数 | 这条路线的结果 | 分岔后人族保证独胜 | 终态标识 | 判终收据 |','|---|---|---:|---:|---|---|---|---|');
    for(const p of paths){
      const split=p.divergence;
      let why='全程主线';
      if(split){
        const option=menu?.parent===split.parent&&menu.rows.find(row=>row.action===split.action);
        const action=split.chosenFirstActor?'选择'+seat[split.chosenFirstActor]+'先动':describedChoice(option||split);
        why='[第 '+split.revision+' 手 '+action+']('+split.ref.split('#')[0]+')';
      }
      lines.push('| '+why+' | [查看部署]('+p.openingReceipt.split('#')[0]+') | '+p.revision+' | '+p.actionsFromRoot+' | '+
        (seat[p.outcome]??'待裁定')+' '+p.scores.player1+'∶'+p.scores.player2+' | '+(split?describedBounds(split.bounds?.player1):'—')+
        ' | '+p.state.slice(0,12)+' | [日志 '+p.journal.slice(0,10)+']('+p.receipt.split('#')[0]+') |');
    }
    lines.push('','“分岔后人族保证独胜”包含选择该手之后的所有对手回应与骰路。每行的实跑比分只证明所列路线可到达。');
  }
  if(report.originalGraph?.endingDecision){
    const d=report.originalGraph.endingDecision;
    lines.push('','第 '+d.revision+' 手结束后的神族菜单共有 '+d.total+' 种完整走法，已在原局尝试 '+d.tried+' 种，尚有 '+d.untried+' 种。'+
      (d.exactForBothSeats!=null?'两席独胜区间都已确定 '+d.exactForBothSeats+'/'+d.total+' 种；已走首手但条件值仍开放 '+d.triedWithOpenValue+' 种。':'')+'每一种技能、单位与付牌组合分别计数。'+
      '[原局收官菜单](ending-tree/root-menu.json) · [在战桌比较](http://127.0.0.1:18947/desk?scene=e'+d.revision+'&seat=player2)');
  }
  const later=report.originalGraph?.endingFollowups??[];
  if(later.length){
    const choices=new Map(report.originalGraph.endingDecision.rows.map(row=>[row.action,row]));
    lines.push('','### 收官技能之后的原局选择','','| 第 '+(report.originalGraph.endingDecision.revision+1)+' 手选择 | 当前手号 | 行动方 | 合法走法数 | 双方条件值已确定 | 已执行但值开放 | 待执行 | 选择让过后的人族独胜率 | 原局父日志 |','|---|---:|---|---:|---:|---:|---:|---|---|');
    for(const m of later){
      const pass=m.pass?.player1,after=!pass?'—':pass[0]==='0/1'&&pass[1]==='1/1'?'未知':pass[0]==='1/1'?'100%':pass[1]==='0/1'?'0%':pass.join(' 至 ');
      lines.push('| '+describedChoice(choices.get(m.firstChoice))+' | '+m.hand+' | '+seat[m.side]+' | '+m.total+' | '+m.exact+' | '+(m.tried-m.exact)+' | '+m.untried+' | '+after+' | ['+m.parent.slice(0,12)+']('+m.receipt+') |');
    }
  }
  if(report.originalChoices?.length){
    lines.push('','## 玩家从原对局选定走法后的续算','','| 原局手号 | 所选具体走法 | 当前已验断点 |','|---:|---|---|');
    for(const c of report.originalChoices){
      const p=c.progress,name=[seat[c.side],c.unit,c.ability??c.kind].filter(Boolean).join(' · ');
      const status=p.status==='queued'?'已登记续算':p.status==='initializing'?'工作进程正在恢复原局':p.status==='waiting_for_budget'?'已有断点，等待下一批预算':p.status==='terminal'?'已判终，'+(seat[p.winner]??'裁定未知'):
        p.status==='terminal_pending_ruling'?'终局待裁定':'仍在对局中';
      lines.push('| '+c.hand+' | ['+name+']('+c.file+') | '+(c.statusFile?'[第 '+p.revision+' 手，'+status+']('+c.statusFile+')':status)+' |');
    }
  }
  const final=report.reverse.find(g=>g.terminalGoal);
  if(final?.comparisons.length){
    lines.push('','## 第五回合终局反查的上一回合走法','',
      '| 行动 | 原局与替代落点（英寸） | 所需前提与条件比分 | 原时钟复验到哪里 |','|---|---|---|---|');
    for(const trial of final.comparisons){
      const line=trial.originalLine,condition=trial.requiredControlChanges.map(q=>q.marker+' 号点由'+(seat[q.from]??'无人控制')+'变为'+(seat[q.to]??'无人控制')).join('、');
      const asOf=line?'第 '+line.revision+' 手'+(line.terminalReceipt?'，已判终':line.scoreReceipt?'，已计分':'，续算中'):'替代行动已签名';
      const file='score-trial-'+trial.task+'.public.json';
      lines.push('| [第 '+trial.revision+' 手 · '+trial.unit+']('+file+') | '+trial.observed.point.join(', ')+' → '+trial.alternative.point.join(', ')+' | '+condition+'，'+
        trial.scoreIf.player1+'∶'+trial.scoreIf.player2+' | ['+asOf+']('+(line?.file??file)+')'+(line?.met!=null?'，计分条件'+(line.met?'命中':'未命中'):'')+' |');
    }
  }
  if(r.finalScoreConditions){
    const f=r.finalScoreConditions,lead=f.assignmentsByLead;
    lines.push('','## 本条终局有哪些计分条件','',
      '第 '+f.controlRevision+' 手判据点，第 '+f.scoreRevision+' 手计分。固定此前比分 '+f.before.player1+'∶'+f.before.player2+
      ' 和击毁得分 '+f.supply.player1+'∶'+f.supply.player2+'，枚举五个据点共 '+f.assignments+
      ' 种控制分配。人族领先 '+lead.player1+' 种，神族领先 '+lead.player2+' 种，同分 '+lead.draw+' 种。'+
      '这些是结算公式的计数，每项的对局可达性仍需原局行动证明。');
    for(const side of ['player2','draw']){
      const x=f.goals[side].examples[0];if(!x)continue;
      lines.push('','例如，在相同的击毁得分下，'+x.changes.map(c=>c.marker+' 号点从'+(seat[c.from]??'无人控制')+'变为'+(seat[c.to]??'无人控制')).join('、')+
        '，其余控制不变，结算为 '+x.scores.player1+'∶'+x.scores.player2+'。');
    }
  }
  if(report.tableIntake){
    const t=report.tableIntake;
    lines.push('','战桌已登记 '+t.registered+' 个首部署任务，按试走提案去重 '+t.distinctStudyProposals+
      ' 个。已从实际首次部署前态复验 '+(t.byStatus.verified??0)+' 个任务，得到 '+t.originalActions+
      ' 个不同的原局部署。等待复验 '+(t.byStatus.pending??0)+' 个；需核对动作映射 '+(t.byStatus.unmapped??0)+
      ' 个；原局裁判拒绝 '+(t.byStatus.rejected_at_original??0)+' 个。');
  }
  const openingPaths=report.originalGraph?.openingPaths??[];
  if(openingPaths.length){
    const root=report.originalGraph.root;
    lines.push('','## 首部署后已证唯一的走法','','| 首部署 | 无随机且仅有一个合法输入的手 | 两席独胜率变化 | 之后的局面 |','|---|---|---|---|');
    for(const path of openingPaths){
      const moves=path.steps.map(s=>'[第 '+s.hand+' 手 '+(s.side==='player1'?'人族':'神族')+']('+deskReceipt(root,s.receipt)+')').join('、');
      const next=path.menu==='terminal'?'已判终':'第 '+path.hand+' 手，合法输入 '+(path.legal??'未知')+'，已试 '+path.tried+' 项';
      lines.push('| ['+path.unit+']('+deskReceipt(root,path.placement)+') | '+moves+' | 人族 0、神族 0 个百分点 | ['+next+']('+deskReceipt(root,path.through,path.side)+') |');
    }
  }
  if(report.originalOpening?.responses?.length){
    lines.push('','## 两个雷诺首部署的原局回应','','| 雷诺首部署（英寸） | 神族行动手号 | 裁判固定动作／参数域 | 已验具体回应 | 已部署的神族分队种数 | 空间搜索已试／新增回应 |','|---|---:|---:|---:|---:|---:|');
    for(const g of report.originalOpening.responses){
      const trials=g.spatial?g.spatial.attempted+' / '+g.spatial.added:'0 / 0';
      lines.push('| ('+g.point.xMilliInches/1000+', '+g.point.yMilliInches/1000+') | '+g.hand+' | '+g.finite+' / '+g.domains+' | '+g.actions+' | '+g.distinctDeployedUnits+' | '+trials+' |');
    }
    lines.push('','每种队形保留队员坐标，领队相同也可以产生不同局面。空间搜索尝试数只计当前父局面的提案。合法几何总数及最强回应仍开放。[逐项签名及空间尝试](original-opening-replies.public.json)');
  }
  const formations=report.originalGraph?.deploymentCoverage?.formationPairs??[];
  if(formations.length){
    lines.push('','## 固定领队路径，比较队员位置','',
      '| 人族分队 | 入场边 | 领队落点（英寸） | 两边均已签名的相同神族输入 | 原局 |','|---|---|---|---:|---|');
    for(const pair of formations){
      const url=deskReceipt(report.originalGraph.root,pair.receipt,'player1',0)+'&opening='+pair.selected+'&against='+pair.reference;
      lines.push('| '+pair.unit+' | '+pair.entry+' | ('+pair.point.join(', ')+') | '+(pair.sharedInputCount??pair.sharedReplies.length)+' | [比较队形与回应]('+url+') |');
    }
  }
  for(const pair of formations.filter(p=>p.grid)){
    const {total,counts,bases,attempts}=pair.grid;
    lines.push('','领队在 ('+pair.point.join(', ')+') 英寸的两套队形可比较 '+total.toLocaleString('zh-CN')+' 个平移坐标。共同保留 '+counts.both.toLocaleString('zh-CN')+' 个，仅 '+bases[0].slice(0,8)+' 保留 '+counts.leftOnly.toLocaleString('zh-CN')+' 个，仅 '+bases[1].slice(0,8)+' 保留 '+counts.rightOnly.toLocaleString('zh-CN')+' 个，两者均排除 '+counts.neither.toLocaleString('zh-CN')+' 个。余域内还要核对地形等规则。');
    lines.push('');
    for(const r of attempts){
      const verdict=r.receipt?'[回放已签部署]('+deskReceipt(r.task,r.receipt)+')':
        r.status==='rejected'?'原裁判拒绝（'+r.reason+'）':'等待骰路裁定';
      lines.push('- '+r.base.slice(0,8)+' · ('+r.point.join(', ')+') 英寸 · '+verdict+'。');
      if(!r.opponent)continue;
      const m=r.opponent,choices=m.responses.map(c=>{
        const label=c.kind==='pass'?'让过':c.kind==='deploy'?c.unit+' ('+c.point.join(', ')+')':c.kind;
        return '['+label+']('+deskReceipt(c.task,c.journal,m.side)+')';
      });
      lines.push('  '+(m.finish?'己方结束激活后，':'')+'第 '+m.hand+' 手由'+seat[m.side]+'选择。'+
        m.finite+' 个固定动作、'+m.domains+' 个参数域中已有 '+choices.length+' 个具体回应签收并登记续算。'+choices.join('、')+'。');
    }
  }
  const pair=report.originalGraph?.pairedReplies;
  if(pair){
    lines.push('','## 固定同一神族队形后的两条原局续算','',
      '两种人族首部署各自续到正式判终，已验 '+pair.completed+'/'+pair.rows.length+' 条。裁判判终并核对原局树后填写本线总手数。两处神族的分队、入场边、领队与每名队员的坐标一致。[对照的完整参数]('+pair.file+')','',
      '| 雷诺部署（英寸） | 神族分队 | 已验至 | 已结算回合（人族∶神族） | 本线终判手数 | 本线结果 | 这次神族回应后人族保证独胜 | 跟踪 |','|---|---|---|---|---:|---|---|---|');
    for(const p of pair.rows){
      const line=p.finalHand==null?'未知':p.finalHand;
      const rounds=(p.roundScores??[]).map(s=>'[第 '+s.round+' 回合，第 '+s.hand+' 手 '+s.scores.player1+'∶'+s.scores.player2+']('+s.file+')'+
        '（本回合据点 '+s.vp.player1.objective+'∶'+s.vp.player2.objective+'，击毁 '+s.vp.player1.destroyed+'∶'+s.vp.player2.destroyed+'）[战桌]('+deskReceipt(p.task,s.journal)+')').join('、');
      lines.push('| ('+p.opening.join(', ')+') | '+p.unit+' | 第 '+p.round+' 回合，第 '+p.hand+' 手 | '+(rounds||'待计分')+' | '+line+' | '+(seat[p.outcome]??'未知')+
        ' | '+describedBounds(p.bounds?.player1)+' | [原局任务](original-reply-requests/'+p.task+'.json) |');
    }
  }
  if(report.tableReplyCoverage?.length){
    lines.push('','## 从战桌自选队形继续查对手回应','','| 首部署及领队落点（英寸） | 队员位置（英寸） | 原局回应 |','|---|---|---|');
    const xy=p=>'('+p.xMilliInches/1000+', '+p.yMilliInches/1000+')';
    for(const d of report.tableReplyCoverage){
      const g=d.opponent,others=(d.formation??[]).filter(p=>p.modelId!==d.leader).map(xy);
      const progress=g?'第 '+g.hand+' 手有 '+g.finite+' 个固定动作、'+g.domains+' 组带参数动作。已验 '+g.replies.length+' 个具体回应。':'等待对手前态。';
      lines.push('| ['+d.unit+' '+xy(d.point)+']('+d.file+') | '+others.join('、')+' | '+progress+' |');
    }
  }
  if(report.originalGraph){
    const g=report.originalGraph;
    lines.push('','## 原局首部署与对手回应','',
      '同一比赛日志、同一时钟下，从首次部署前已连接 '+g.edges+' 份行动收据、'+g.nodes+' 个带日志头的局面。'+
      '已连接主线至第 '+g.verifiedThrough+' 手，实际到达终局 '+g.terminals+' 条，按局面去重 '+g.terminalStates+' 个。'+
      '人族独胜 '+g.terminalByOutcome.player1+' 条，神族独胜 '+g.terminalByOutcome.player2+' 条，平局 '+g.terminalByOutcome.draw+' 条，裁定未知 '+g.terminalByOutcome.unknown+' 条。'+
      '有 '+g.forks+' 个局面已核准多种实际走法，其中首次部署 '+g.openingChoices+' 种。','',
      '原局有 '+g.gaps.frontiers+' 个还无已验后继的局面，'+g.gaps.openMenus+' 个尚未覆盖的行动菜单，'+g.gaps.partialDice+' 个只核验了部分骰路的动作。'+
      '各项以当前已入树的父日志为分母。可达终态总数未知。[双方区间、分支及收据索引](original-action-graph.public.json)');
  }
  if(round){
    const done=round.deploymentComparisons.length,total=round.deploymentWork.length;
    lines.push('','## 从第二回合计分追查第一回合部署','',total+' 个实际部署中已有 '+done+'/'+total+' 个取得同一原局前态的替代部署、独立重放和续算编号。','',
      '| 手号 | 操作方与分队 | 状态 | 已验替代或原手 |','|---:|---|---|---|');
    for(const work of round.deploymentWork){
      const comp=round.deploymentComparisons.find(t=>t.revision===work.actionRevision);
      const link=comp?'['+comp.alternative.point.join(', ')+' 英寸，目标 '+comp.marker+' 号点]('+work.evidence+')':'[原部署](steps/'+work.actionRevision+'.json)';
      const follow=comp?.originalLine;
      const tail=follow?' · [原局第 '+follow.round+' 回合，第 '+follow.revision+' 手'+(follow.status==='scored'?'，实际计分 '+follow.scores.player1+'∶'+follow.scores.player2:follow.status==='earlier_terminal'?'，提前判终':follow.status==='terminal_pending_ruling'?'，判终待核验':'，待计分')+']('+follow.file+')':comp?' · 已入队，等待第一份续算收据':'';
      const terminalJob=follow?.scoreReceipt&&report.originalChoices.find(x=>x.receipt===follow.scoreReceipt);
      const progress=terminalJob?.progress;
      const ending=progress?' · ['+(progress.status==='terminal'?'裁判已判终':'终局续算')+(progress.revision?'至第 '+progress.revision+' 手':'已入队')+']('+(progress.revision?terminalJob.statusFile:terminalJob.file)+')'+
        (progress.journal?' [续算战桌]('+deskReceipt(terminalJob.task,progress.journal)+')':''):'';
      const delta=follow?.scoreDelta,b=follow?.baselineScore;
      const signed=n=>n>0?'+'+n:String(n);
      const versus=b?' · [同回合主线 '+b.scores.player1+'∶'+b.scores.player2+'](steps/'+b.hand+'.json)，本线人族 '+signed(delta.player1)+' 分、神族 '+signed(delta.player2)+' 分':'';
      const changed=(follow?.markerComparison??[]).filter(m=>m.actual!==m.baseline).map(m=>m.marker+' 号点'+(seat[m.baseline]??'无人控制')+'→'+(seat[m.actual]??'无人控制'));
      const moves=(follow?.probeActions??[]).filter(x=>x.unit).map(x=>seat[x.side]+'第 '+x.hand+' 手以 '+x.unit+' 争 '+x.marker+' 号点 ('+x.point.join(', ')+') 英寸'+
        (x.onTable?' [行动前比较]('+deskReceipt(report.originalGraph.root,x.journal,x.side,x.hand-report.path.openingPath.firstAction)+')':''));
      const probe=moves.length?' · '+moves.join('，'):'';
      const effect=changed.length?'；'+changed.join('，')+(follow.met===false?'。完整计分条件未达成':''):'';
      lines.push('| '+work.actionRevision+' | '+seat[work.side]+' · '+work.unit+' | '+stat[work.status]+' | '+link+tail+versus+probe+effect+ending+' |');
    }
  }
  if(report.opponentBudgets?.length){
    lines.push('','## 玩家追加预算的对手局面','','| 选择与对应对手手号 | 已签有限走法 | 已试参数类型 | 不同已签输入 | 本套队形新坐标 / 预算 | 新坐标签收 / 拒绝 | 对手最优回应 |',
      '|---|---:|---:|---:|---:|---:|---|');
    for(const b of report.opponentBudgets){
      const g=b.grid;
      lines.push('| [第 '+b.selected+' 手 → 第 '+b.hand+' 手对手行动前]('+deskReceipt(b.task,b.parent,b.side)+') | '+
        b.finiteTried+' / '+(b.finiteTotal??'未知')+' | '+b.domainsTried+' / '+(b.domainsTotal??'未知')+' | '+b.actions+' | '+
        (g?.through??0)+' / '+b.target+' | '+(g?.counts.verified??0)+' / '+(g?.counts.rejected??0)+' | '+(b.strongest.length?'已证明 '+b.strongest.length+' 项':'未知')+' |');
    }
  }
  lines.push('','[可操作首部署](http://127.0.0.1:18947/desk?scene=e2) · [逐任务收据和终局日志](fixed-pair-progress.public.json) · [完整验收条件](../../../docs/development/adversarial-search/fixed-pair-acceptance.zh-CN.md)','');
  return lines.join('\n');
}
