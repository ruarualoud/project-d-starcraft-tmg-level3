'use strict';
const data=globalThis.polandReplay;
const el=id=>document.getElementById(id);
const svgNs='http://www.w3.org/2000/svg';
const sideName={player1:'人族',player2:'神族',draw:'平局'};
const color={player1:'#fcad77',player2:'#77ced5'};
const names={deployment:'首次部署',attack:'首次交火',late:'第五回合收官',
  deploy:'部署',move:'移动',run:'奔跑',pass:'让过',finish_activation:'结束单位激活',
  ranged_attack:'远程攻击',melee_attack:'近战攻击',choose_first_actor:'选择先行动方',
  resolve_mission_start_of_round:'回合开始结算',resolve_mission_end_of_round:'回合结束计分',
  pass_reaction_family_window:'放弃本次反应',resolve_round_end:'回合结束',
  start_of_round:'回合开始',movement:'移动阶段',assault:'突击阶段',combat:'近战阶段',cleanup:'清理阶段',
  determine_current_product_mission_marker_control:'判定任务点控制',score_mission:'结算胜利点',
  check_mission_end_game:'检查终局',determine_round_initiative:'掷骰决定先手',
  phase_first_actor_chosen:'阶段先手已选定',unit_deploy_resolved:'已摆放模型',unit_activation_finished:'单位激活已结束',
  unit_move_resolved:'移动已结算',combat_pass:'放弃近战激活',phase_advanced:'阶段推进',phase_activation_markers_completed:'本阶段激活完成',
  official_ability_lifecycle_applied:'能力时效已结算',mission_start_of_round_resolved:'回合开始效果已结算',
  current_product_round_activation_opened:'回合激活开放'};
Object.assign(names,{
  resolve_ranged_attack_defence_pool:'结算远程防御骰池',resolve_ranged_attack_evade_pool:'结算闪避与伤害',
  roll_ranged_attack_hit_pool:'远程命中掷骰',ranged_precision_hit_pool_rolled:'命中骰已掷出',
  ranged_armour_pool_rolled_pending_tough:'护甲骰已掷出',ranged_precision_defence_resolved:'防御已结算',
  ranged_armour_reaction_consumed:'护甲反应已结算',reaction_priority_passed:'已放弃反应优先权',
  reaction_priority_advanced:'反应权移交',reaction_window_opened:'反应窗口开启',reaction_window_closed:'反应窗口关闭',
  mission_marker_control_determined:'任务点归属已结算',mission_victory_points_scored:'任务胜利点已记分',
  mission_end_game_checked:'已检查终局条件',resolve_current_product_end_of_round_effects:'结算回合末效果',
  resolve_current_product_cleanup_refresh:'刷新回合资源',resolve_current_product_next_round_initiative:'掷下回合先手',
  current_product_initiative_roll_resolved:'先手骰已结算'});
names.resolve_reaction_family_ability='使用反应能力';
names.finish_ranged_attack_sequence='结束远程攻击序列';
names.choose_defender_casualties='选择本队伤亡模型';
names.choose_ranged_tough_armour='选择坚韧护甲的处理方式';
names.ranged_defender_casualty_selection_resolved='防守方伤亡选择已结算';
names.current_product_lower_score_receives_initiative='落后方获得先手';
names.ranged_attack_roll_resolved_pending_defender_casualty='投骰已结算，等待守方选择伤亡';
names.ranged_attack_sequence_finished='远程攻击序列已结束';
names.supply_loss_recorded='已记录补给损失';
const label=k=>names[k]||k||'—';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bound=b=>b[0]===b[1]?Number((100*b[0]).toFixed(2))+'%':(b[0]===0&&b[1]===1?'未知（0%–100%）':Math.floor(10000*b[0])/100+'%–'+Math.ceil(10000*b[1])/100+'%');
const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const link=(url,caption)=>'<a target="_blank" rel="noreferrer" href="'+esc(url)+'">'+esc(caption)+' ↗</a>';
function unit(id){
 const piece=data.first.pieces.find(p=>p.id===id);
 if(!piece)return id||'';
 const repeated=data.first.pieces.some(p=>p.id!==id&&p.side===piece.side&&p.name===piece.name);
 return repeated?piece.name+' #'+id.split('-').at(-1):piece.name;
}
const listen=(id,kind,fn)=>el(id).addEventListener(kind,fn);
const states=data?[data.first]:[];
if(data){
 for(const c of data.changes){const byId=new Map(states.at(-1).pieces.map(p=>[p.id,p]));for(const p of c.frame.pieces)byId.set(p.id,p);
 states.push({...c.frame,pieces:[...byId.values()]});}
}
let index=0,option=0,response=-1,focus=null;
function node(tag,attrs,parent=el('board')){
 const s=document.createElementNS(svgNs,tag);for(const [k,v] of Object.entries(attrs))s.setAttribute(k,v);parent.append(s);return s;
}
const makeSvgNode=node;
function renderBoard(frame,key,view){
 const svg=view?.svg??el('board');svg.replaceChildren();
 const node=(tag,attrs,parent=svg)=>makeSvgNode(tag,attrs,parent);
 const chosen=view?view.focus:focus;
 const defs=node('defs',{},svg);
 const {width:w,height:h}=data.board;
 svg.setAttribute('viewBox',[-2.4,-1,w+3.4,h+3].join(' '));
 const sy=y=>h-y;
 node('rect',{x:0,y:0,width:w,height:h,fill:'#1a2c2e',stroke:'#496366','stroke-width':.12});
 for(let x=3;x<w;x+=3)node('line',{x1:x,y1:0,x2:x,y2:h,stroke:x%6?'#243a3d':'#30484a','stroke-width':.06});
 for(let y=3;y<h;y+=3)node('line',{x1:0,y1:y,x2:w,y2:y,stroke:y%6?'#243a3d':'#30484a','stroke-width':.06});
 for(let x=0;x<=w;x+=6)node('text',{x,y:h+1.2,'text-anchor':'middle',fill:'#9db0ab','font-size':.78}).textContent=x;
 for(let y=6;y<=h;y+=6)node('text',{x:-.45,y:sy(y)+.25,'text-anchor':'end',fill:'#9db0ab','font-size':.78}).textContent=y;
 for(const [side,entry] of Object.entries(data.board.edges)){
   for(const seg of entry.segments){const z=seg.zoneRectangle;
   node('rect',{x:z.xMin,y:sy(z.yMax),width:z.xMax-z.xMin,height:z.yMax-z.yMin,fill:color[side],'fill-opacity':.065});
   const y=seg.side==='top'?z.yMin:z.yMax;
   node('line',{x1:z.xMin,y1:sy(y),x2:z.xMax,y2:sy(y),stroke:color[side],'stroke-dasharray':'0.4 .45','stroke-width':.12,opacity:.55});}
 }
 for(const terrain of data.board.terrain){
   const f=terrain.footprint;
   if(f.shape==='axis_aligned_rectangle'){
    const t=node('rect',{x:f.minXMilliInches/1000,y:sy(f.maxYMilliInches/1000),width:(f.maxXMilliInches-f.minXMilliInches)/1000,height:(f.maxYMilliInches-f.minYMilliInches)/1000,
      fill:terrain.kind==='grass'?'#4a6549':'#536660',stroke:'#8b9a87','stroke-width':.1});node('title',{},t).textContent=terrain.name;
   }
 }
 frame.markers.forEach((m,i)=>{const g=node('g',{}),x=m.x,y=sy(m.y);
   const obj=data.board.objectives?.[m.id];
   node('circle',{cx:x,cy:y,r:(obj?.diameter??2.26)/2,fill:'#182629',stroke:color[m.side]||'#d6d3aa','stroke-width':.14},g);
   const t=node('text',{x,y:y+.32,'text-anchor':'middle',fill:'#e8e4c5','font-size':.88},g);t.textContent=String(obj?.number??i+1);
 });
 const current=view?view.current:data.changes[index-1],oldFrame=view?view.before:states[index-1],actor=current?.actor;
 const targetId=current?.target??current?.combat?.[0]?.target;
 const oldLead=oldFrame?.pieces.find(p=>p.id===actor)?.models.find(m=>m.field&&!m.dead);
 const newLead=frame.pieces.find(p=>p.id===actor)?.models.find(m=>m.field&&!m.dead);
 if(oldLead&&newLead&&['move','run'].includes(current.type)){
   const route=[[oldLead.x,oldLead.y],...(current.path||[[newLead.x,newLead.y]])];
   node('polyline',{points:route.map(([x,y])=>x+','+sy(y)).join(' '),fill:'none',stroke:'#e3dfb8','stroke-width':.16,'stroke-dasharray':'.45 .23'});
 }
 const oldTarget=oldFrame?.pieces.find(p=>p.id===targetId)?.models.find(m=>m.field&&!m.dead);
 if(oldLead&&oldTarget&&current.type==='ranged_attack')node('line',{x1:oldLead.x,y1:sy(oldLead.y),x2:oldTarget.x,y2:sy(oldTarget.y),stroke:'#f3cf95','stroke-width':.15,'stroke-dasharray':'.3 .22'});
 for(const p of frame.pieces){
   if(!p.field||p.dead)continue;
   const group=node('g',{role:'button',tabindex:'0','aria-label':sideName[p.side]+' '+p.name+' '+p.id});
   const select=e=>{if(view)view.select(p.id,e?.target?.getAttribute('data-model'));else{focus=p.id;render();}};group.addEventListener('click',select);group.addEventListener('keydown',e=>{if(e.key==='Enter'){select(e);e.preventDefault();}});
   node('title',{},group).textContent=p.name+' · '+p.id;
   for(const m of p.models.filter(m=>m.field&&!m.dead&&Number.isFinite(m.x))){
     const x=m.x,y=sy(m.y),w=m.w||.8,h=m.h||w;
     if(p.id===chosen||p.id===actor)node('ellipse',{cx:x,cy:y,rx:w/2+.18,ry:h/2+.18,fill:'none',stroke:p.id===chosen?'#fff':'#eedf97','stroke-width':.12},group);
     const contour=data.board.contours?.[p.id],rotation='rotate('+(-m.angle||0)+' '+x+' '+y+')';
     const tag=contour?'polygon':'ellipse';
     const shape=contour?{points:contour.map(([dx,dy])=>[x+dx,y-dy].join(',')).join(' '),transform:rotation}:{cx:x,cy:y,rx:w/2,ry:h/2,transform:rotation};
     node(tag,{...shape,fill:color[p.side],'data-model':m.id},group);
     const media=globalThis.fixedBattleMedia,art=media?.units[media.pieces[p.id]];
     if(art){
       const clipId=svg.id+'-base-'+m.id;
       node(tag,shape,node('clipPath',{id:clipId},defs));
       const span=Math.max(w,h);
       node('image',{href:art.identity,x:x-span/2,y:y-span/2,width:span,height:span,preserveAspectRatio:'xMidYMid slice','clip-path':'url(#'+clipId+')','pointer-events':'none'},group);
     }
     node(tag,{...shape,fill:'none',stroke:color[p.side],'stroke-width':.13,'data-model':m.id},group);
     if(m.damage>0||(p.damage>0&&m===p.models.find(model=>model.field&&!model.dead)))node('circle',{cx:x+w/3,cy:y-h/3,r:.21,fill:'#ff685b'},group);
   }
   if(p.id===chosen||p.id===actor||p.id===targetId){
     const lead=p.models.find(m=>m.field&&!m.dead);
     if(lead){
       const t=node('text',{x:Math.min(w-4.5,Math.max(4.5,lead.x)),y:Math.max(1.1,sy(lead.y)-(lead.h||1)/2-.45),
         'text-anchor':'middle','font-size':.85,fill:'#f6f3df',stroke:'#152326','stroke-width':.25,'paint-order':'stroke'},group);
       t.textContent=unit(p.id);
     }
   }
 }
 const candidate=key?.options[option];
 if(candidate?.fromScoreGoal||view?.marker){
   const marker=frame.markers.find(m=>data.board.objectives[m.id]?.number===(view?.marker??candidate.fromScoreGoal.marker));
   if(marker){
     node('circle',{cx:marker.x,cy:sy(marker.y),r:1.5,fill:'none',stroke:'#f3df99','stroke-width':.2});
     if(candidate?.point)node('line',{x1:candidate.point[0],y1:sy(candidate.point[1]),x2:marker.x,y2:sy(marker.y),stroke:'#f3df99','stroke-width':.12,'stroke-dasharray':'.4 .4'});
   }
 }
 for(const preview of [candidate,candidate?.replies[response]].filter(Boolean)){
   const actor=frame.pieces.find(p=>p.id===preview.actor)?.models.find(m=>m.field&&!m.dead);
   const target=frame.pieces.find(p=>p.id===preview.target)?.models.find(m=>m.field&&!m.dead);
   const point=preview.point||(actor?[actor.x,actor.y]:null);
   if(point)node('circle',{cx:point[0],cy:sy(point[1]),r:1.18,fill:'none',stroke:color[preview.side],'stroke-width':.2,'stroke-dasharray':'.43 .24'});
   if(actor&&target)node('line',{x1:actor.x,y1:sy(actor.y),x2:target.x,y2:sy(target.y),stroke:color[preview.side],'stroke-width':.15,'stroke-dasharray':'.3 .25'});
 }
 const piece=frame.pieces.find(p=>p.id===chosen);
 const artwork=globalThis.fixedBattleMedia;
 const portrait=piece&&artwork?.units[artwork.pieces[piece.id]];
 const portraitEl=view?.portrait??el('unitPortrait');
 portraitEl.hidden=!portrait;
 if(portrait){portraitEl.src=portrait.active;portraitEl.alt=piece.name;}
 const liveModels=piece?.models.filter(m=>m.field&&!m.dead)??[];
 if(view?.detail&&liveModels.length){
   const xs=liveModels.map(m=>m.x),ys=liveModels.map(m=>sy(m.y));
   const width=Math.min(w,Math.max(14,Math.max(...xs)-Math.min(...xs)+5,(Math.max(...ys)-Math.min(...ys)+5)*1.5)),height=width/1.5;
   const left=Math.max(-.5,Math.min(w-width+.5,(Math.min(...xs)+Math.max(...xs)-width)/2));
   const top=Math.max(-.5,Math.min(h-height+.5,(Math.min(...ys)+Math.max(...ys)-height)/2));
   svg.setAttribute('viewBox',[left,top,width,height].join(' '));
 }
 let footprint='';
 if(liveModels.length>1){
   const xs=liveModels.map(m=>m.x),ys=liveModels.map(m=>m.y);
   footprint='模型中心跨度 X '+(Math.max(...xs)-Math.min(...xs)).toFixed(2)+'″ / Y '+(Math.max(...ys)-Math.min(...ys)).toFixed(2)+'″。';
   const prior=oldFrame?.pieces.find(p=>p.id===piece.id)?.models.filter(m=>m.field&&!m.dead);
   if(current?.actor===piece.id&&['move','run'].includes(current.type)&&prior?.length===liveModels.length){
     const old=new Map(prior.map(m=>[m.id,m])),leader=liveModels[0],start=old.get(leader.id);
     if(start&&liveModels.every(m=>old.has(m.id))){
       const rigid=liveModels.every(m=>Math.abs((m.x-old.get(m.id).x)-(leader.x-start.x))<.001&&Math.abs((m.y-old.get(m.id).y)-(leader.y-start.y))<.001);
       footprint+=rigid?'本步整队平移。':'本步改变了模型间的相对位置。';
     }
   }
 }
 if(view?.marker&&liveModels.length){
   const goal=frame.markers.find(m=>data.board.objectives[m.id]?.number===view.marker);
   if(goal){
     const nearest=models=>Math.min(...models.map(m=>Math.hypot(m.x-goal.x,m.y-goal.y)));
     const earlier=oldFrame?.pieces.find(p=>p.id===piece.id)?.models.filter(m=>m.field&&!m.dead);
     const from=current?.actor===piece.id&&['move','run'].includes(current.type)&&earlier?.length?nearest(earlier).toFixed(2)+'″ → ':'';
     footprint+='最近模型中心距 '+view.marker+' 号点中心 '+from+nearest(liveModels).toFixed(2)+'″。';
   }
 }
 (view?.formation??el('formation')).textContent=liveModels.length?footprint+liveModels.map((m,i)=>(i+1)+' · ('+Number(m.x.toFixed(3))+', '+Number(m.y.toFixed(3))+')').join('　')+' 英寸':'';
 (view?.selected??el('selected')).textContent=piece?unit(piece.id)+' · '+(piece.dead?'已摧毁':piece.reserve?'预备区':piece.models.filter(m=>m.field&&!m.dead).length+' 模型在场')+(piece.damage?' · '+piece.damage+' 伤害标记':''):'点击模型查看单位';
}
function action(a){
 if(!a)return '起始部署前';
 const point=a.point?' ('+a.point.join(', ')+' 英寸)':'';
 return [label(a.type),a.ability,unit(a.actor),a.target?'→ '+unit(a.target):'',a.first?sideName[a.first]+'先行':'',point].filter(Boolean).join(' ');
}
function renderFork(key){
 const box=el('fork');
 el('key').value=key?key.mode:'';
 if(!key){box.innerHTML='<p>可选择上方关键一步，比较该局面下的合法走法。</p>';return;}
 const active=key.options[option];
 box.innerHTML='<p>'+sideName[key.side]+'的下一步 · 从当前局面比较</p><div class="choices">'+key.options.map((o,i)=>'<button data-branch="'+i+'" aria-pressed="'+(i===option)+'">'+esc(action(o))+(o.played?' · 本局':'')+(o.fromScoreGoal?' · 计分反推':'')+'</button>').join('')+'</div>'+
 '<div class="comparison"><b>人族终局胜率 · '+bound(active.bounds)+'</b>'+
 (active.fromScoreGoal?'<p>从'+sideName[active.fromScoreGoal.side]+'独胜所需的计分条件往回找，试验 '+active.fromScoreGoal.marker+' 号目标点附近的部署。此落点和下列回应均已由裁判验证，占点及终局影响仍未知。</p>':'')+
 (active.rolls?.length?'<p class="incidental">本分支骰点 '+esc(active.rolls.join(' · '))+'；下列回应位于这些骰点之后。</p>':'')+
 (active.bridge.length?'<p class="incidental">到对方决策前经过 '+esc(active.bridge.map(action).join('、'))+'</p>':'')+
 '<p>对手回应</p>'+active.replies.map((r,i)=>'<div class="response"><button data-reply="'+i+'" aria-pressed="'+(i===response)+'">'+esc(action(r))+'</button> · '+bound(r.bounds)+(active.strongest.includes(r.hash)?' · 当前引擎内已证明最强':'')+
 (r.sample?'<p class="incidental">本分支后续骰点 '+esc(r.sample.rolls?.join(' · ')||'—')+'，'+esc(unit(r.sample.target))+' 受到 '+esc(r.sample.damage)+' 伤害，移除 '+esc(r.sample.removed)+' 个模型。各走法分别掷骰。</p>':'')+'</div>').join('')+
 '<p class="incidental">'+(active.strongest.length?'以人族独胜概率为目标，人族取最大值，神族取最小值。':(active.replies.length?'全体合法回应的最强选择仍未知。':'此延续尚未验证对手回应。'))+'</p>'+
 (key.solver?'<p class="incidental">搜索核对 '+key.solver.verified+' 条分支裁判记录 · '+key.solver.states+' 个局面</p>':'')+
 (key.solver?'<p class="incidental">搜索余项 · '+(key.solver.missing.unlisted_actions??0)+' 个局面仍有未展开行动，'+(key.solver.missing.unexpanded_mass??0)+' 个行动仍有未展开骰路。</p>':'')+
 (key.solver?.reverse?'<p class="incidental">人族独胜目标反推 · '+key.solver.reverse.predecessors+' 条前驱，'+key.solver.reverse.verified+' 步连回当前节点。'+(key.solver.opposingReverse?'神族独胜目标 · '+key.solver.opposingReverse.predecessors+' 条前驱，'+key.solver.opposingReverse.verified+' 步连回当前节点。':'')+'</p>':'')+
 (key.solver?.opposing?'<p class="incidental">同一收官局面以神族独胜为目标重新求解 · '+bound(key.solver.opposing)+'</p>':'')+'</div>';
 for(const b of box.querySelectorAll('[data-branch]'))b.onclick=()=>{option=Number(b.dataset.branch);response=-1;render();};
 for(const b of box.querySelectorAll('[data-reply]'))b.onclick=()=>{response=Number(b.dataset.reply);render();};
}
const proofs=Object.assign({},...(data?.keys||[]).map(k=>({...k.provedStates,...(k.solver?{[k.hash]:k.solver.bounds}:{})})));
function interval(frame){return frame.terminal?(frame.winner==='player1'?[1,1]:[0,0]):proofs[frame.hash]||[0,1];}
function drawIntervals(){
 const chart=el('boundsChart');chart.replaceChildren();
 const defs=node('defs',{},chart),pattern=node('pattern',{id:'unknownFill',width:5,height:5,patternUnits:'userSpaceOnUse'},defs);
 node('path',{d:'M-1 1 L1 -1 M0 5 L5 0 M4 6 L6 4',fill:'none',stroke:'#52625e','stroke-width':.6},pattern);
 const left=22,right=218,dx=(right-left)/states.length;
 const y=value=>27-22*value;
 for(const value of [0,1]){
   node('text',{x:19,y:y(value)+2,'text-anchor':'end',fill:'#a2b5b2','font-size':5.3},chart).textContent=value*100+'%';
   node('line',{x1:left,x2:right,y1:y(value),y2:y(value),stroke:'#52625e','stroke-width':.45},chart);
 }
 let start=0;
 while(start<states.length){
   const b=interval(states[start]);let end=start+1;
   while(end<states.length){const next=interval(states[end]);if(next[0]!==b[0]||next[1]!==b[1])break;end++;}
   const x=left+start*dx,width=(end-start)*dx;
   if(b[0]===b[1])node('line',{x1:x,x2:x+width,y1:y(b[0]),y2:y(b[0]),stroke:'#b6dfa5','stroke-width':2.4},chart);
   else node('rect',{x,y:y(b[1]),width,height:y(b[0])-y(b[1]),fill:b[0]===0&&b[1]===1?'url(#unknownFill)':'#6a8a78'},chart);
   start=end;
 }
 const cursor=left+(index+.5)*dx;
 node('line',{x1:cursor,x2:cursor,y1:2,y2:30,stroke:'#ffd39d','stroke-width':1},chart);
}
function render(){
 const f=states[index],row=data.changes[index-1],key=data.keys.find(k=>k.rev===index);
 const nextSeat=data.changes[index]?.side;
 el('playFromStep').href='http://127.0.0.1:18945/desk?scene='+(index?'r'+index:'opening')+(nextSeat==='player2'?'&seat=player2':'');
 el('seek').value=index;el('prev').disabled=index===0;el('next').disabled=index===states.length-1;
 el('jump').value=String(index);el('step').textContent='第 '+index+' / '+data.match.steps+' 步';
 el('clock').textContent='第 '+f.round+' 回合 · '+label(f.phase);
 el('score').innerHTML='人族 &nbsp;<strong>'+f.scores.player1+' – '+f.scores.player2+'</strong>&nbsp; 神族'+(f.terminal?' · '+(sideName[f.winner]?sideName[f.winner]+(f.winner==='draw'?'':'胜'):'平局'):'');
 el('who').textContent=row?sideName[row.side]:'双方';el('action').textContent=action(row);
 el('actor').textContent=row?.weapon||'';
 el('hash').textContent=f.hash;
 el('events').innerHTML=row?(row.combat||[]).map(e=>'<p>'+esc([e.weapon,unit(e.target),
    Number.isFinite(e.hits)?'命中 '+e.hits:null,Number.isFinite(e.damage)?'伤害 '+e.damage:null,
    Number.isFinite(e.removed)?'移除 '+e.removed+' 个模型':null,e.destroyed?'目标已消灭':null].filter(Boolean).join(' · '))+'</p>'+
    (e.models?.length?'<p class="incidental">'+esc(e.models.join('、'))+'</p>':'')).join('')+
    '<p class="incidental">'+esc(row.events.map(label).join(' · '))+'</p>':'<p>双方军表已锁定，全部模型处于预备状态。</p>';
 if(row?.points){
   for(const [side,p] of Object.entries(row.points)){
     const markers=(p.objectiveRows||[]).map(m=>m.markerNumber).join('、');
     const line=document.createElement('p');
     line.textContent=sideName[side]+'本回合 +'+p.roundVp+' 分 · 目标点 '+p.objectiveVp+(markers?'（'+markers+' 号）':'')+'，敌方补给损失 '+p.destroyedEnemySupplyVp;
     el('events').append(line);
   }
 }
 el('rolls').innerHTML=row?.rolls.length?'<p>本步骰点 &nbsp;'+esc(row.rolls.join(' · '))+'</p>':'';
 const b=interval(f),before=index?interval(states[index-1]):null;
 el('prob').textContent=b[0]===0&&b[1]===1?'未知':bound(b);
 el('why').textContent=f.terminal?'裁判终局已结算，本次结果已确定。':b[0]===b[1]?'该局面的胜率已由原生合法分支及终局计分确定。':b[0]===0&&b[1]===1?'当前保守区间为 0%–100%。走完一条骰路无法确定双方最佳应对下的胜率。':'已展开的分支给出上述保守范围。';
 if(before){
   const low=Math.floor(10000*(b[0]-before[1]))/100,high=Math.ceil(10000*(b[1]-before[0]))/100;
   const signed=n=>n>0?'+'+n:String(n);
   const delta=low===high?signed(low)+' 个百分点':low===-100&&high===100?'未知':'确切变化未知，介于 '+signed(low)+' 至 '+signed(high)+' 个百分点';
   el('delta').textContent='相邻局面的胜率变化 · '+delta+(row?.rolls.length?'（含本步骰点）':'');
 }else el('delta').textContent='';
 const ch=data.source.chapters;const combat=['assault','combat','cleanup'].includes(row?.phase??f.phase);
 const n=index?(combat?ch.assault:ch.movement)[Math.min(4,Math.max(0,(row?.round??f.round)-1))]:ch.terran;
 el('video').href=data.source.video+'&t='+n+'s';el('video').textContent=index?'观看第 '+(row?.round??f.round)+' 回合'+(combat?'交战':'移动')+' · '+time(n)+' ↗':'观看人族军表介绍 · '+time(n)+' ↗';
 const note=data.source.observations?.find(o=>o.round===(row?.round??f.round));
 if(note)el('human').innerHTML=esc(note.note)+' '+link(data.source.video+'&t='+note.seconds+'s',time(note.seconds)+' 实战选择');
 renderFork(key);renderBoard(f,key);drawIntervals();
}
function go(n){index=Math.max(0,Math.min(states.length-1,n));option=0;response=-1;render();}
function setup(){
 listen('zoom','click',()=>{const z=el('zoom'),enabled=z.getAttribute('aria-pressed')!=='true';z.setAttribute('aria-pressed',enabled);z.textContent=enabled?'还原视图':'放大战场';el('board').parentElement.classList.toggle('zoomed',enabled);});
 el('subtitle').textContent='Mass Von BonkTable（Nova Covert Ops） 对 Renon（Daelaam）'+(data.partial?(data.match.finalHash?' · 已完赛，分支复验中':' · 进行中的本地对局'):'');
 el('pairing').href=data.source.roundUrl;
 el('geometry').textContent=data.board.map+' · '+data.board.mission+' · '+data.board.width+' × '+data.board.height+' 英寸';
 el('setting').textContent='参赛者 BonkTable 用战桌照片回顾实战。本地对局使用 '+data.board.map+' 部署和 '+data.board.mission+' 任务，落子与骰点由引擎生成。';
 el('seek').max=data.match.steps;listen('seek','input',e=>go(Number(e.target.value)));
 listen('boundsChart','click',e=>{const box=e.currentTarget.getBoundingClientRect();const x=(e.clientX-box.left)*220/box.width;go(Math.floor((x-22)/196*states.length));});
 listen('prev','click',()=>go(index-1));listen('next','click',()=>go(index+1));
 const opt=(v,t)=>'<option value="'+v+'">'+esc(t)+'</option>';
 const jumps=new Map([[0,'开局'],[data.match.steps,data.partial&&!data.match.finalHash?'最近行动':'终局']]);
 for(let n=1;n<=5;n++){const hit=data.changes.find(r=>r.round===n);if(hit)jumps.set(hit.rev-1,'第 '+n+' 回合开始');}
 for(const r of data.changes){
   if(r.points)jumps.set(r.rev,'第 '+r.round+' 回合计分');
   const hit=r.combat?.find(c=>c.destroyed);
   if(hit)jumps.set(r.rev,unit(hit.target)+' 被消灭');
 }
 for(const k of data.keys)jumps.set(k.rev,label(k.mode)+' · 比较走法');
 el('jump').innerHTML=opt('','选择节点')+[...jumps].sort((a,b)=>a[0]-b[0]).map(([i,t])=>opt(i,t)).join('');
 listen('jump','change',e=>{if(e.target.value!=='')go(Number(e.target.value));});
 el('key').innerHTML=opt('','选择关键一步')+data.keys.map(k=>opt(k.mode,label(k.mode))).join('');
 listen('key','change',e=>{const k=data.keys.find(k=>k.mode===e.target.value);if(k)go(k.rev);});
 document.addEventListener('keydown',e=>{if(/INPUT|SELECT|BUTTON/.test(e.target.tagName))return;if(e.key==='ArrowRight')go(index+1);if(e.key==='ArrowLeft')go(index-1);});
 el('filmLists').innerHTML=['terran','protoss'].map((k,i)=>link(data.source.video+'&t='+data.source.chapters[k]+'s',(i?'神族':'人族')+'军表 '+time(data.source.chapters[k]))).join(' ');
 el('receipt').textContent=data.replay?'已从初态独立核对 '+data.replay.verified+' 步及 '+data.replay.rolls+' 个骰点。':(data.match.finalHash?'终局已结算，完整回放复验中。':'本地对局进行中。');
 if(data.partial&&!data.match.finalHash)document.querySelector('.trajectory figcaption').textContent='从开局到最新一步 · 斜纹为未知，绿线为已确定的值';
 if(data.source.historicalResult)el('historical').innerHTML='选手回顾：'+link(data.source.video+'&t=523s','赛事 5 号地图')+'，'+link(data.source.video+'&t=1629s','实战和局')+'。选手未记得确切比分。';
 if(data.coverage&&!data.coverage.admitted)el('coverage').textContent='本回放保留当时的规则配置。按参赛装备重新核验后，实装双表战桌已接入全部 88 项开局能力。双方采取最佳回应时的部署胜率仍然未知。';
 if(data.regression){
   const {scoreRegression:sr,verified,windows}=data.regression;
   el('reversePanel').hidden=false;
   const result=['player1','draw','player2'].map(side=>{
     const g=sr.goals[side],title=side==='draw'?'和局':sideName[side]+'独胜';
     if(!g.examples.length)return '<p>'+title+' · 此计分条件下无候选。</p>';
     const examples=g.examples.map(example=>{
       const changed=example.changes.map(c=>c.marker+' 号点由'+(sideName[c.from]||'无主')+'改为'+(sideName[c.to]||'无主')).join('、');
       return (changed?esc(changed):'维持本局实际控制')+'，计分 '+example.scores.player1+'∶'+example.scores.player2;
     });
     return '<p><b>'+title+'</b> · 最少改变 '+g.minimumChanges+' 个目标点，共 '+g.patterns+' 种。'+examples.join('。')+'。</p>';
   });
   el('regression').innerHTML='<p>从本局终局反推到初始部署，共 '+windows.length+' 段、'+verified+' 步，均已按正向裁判记录复验。此证据只覆盖这条可达路线。</p>'+
     '<p>第五回合开始时人族 '+sr.before.player1+'∶'+sr.before.player2+' 神族。要独胜，人族本回合净胜分至少为 '+sr.requiredRoundMargin.player1+'。固定这回合实际补给损失分，穷举五个目标点的 '+sr.patterns+' 种归属组合，有以下计分条件。</p>'+
     result.join('')+'<p class="incidental">改换归属的组合是反推候选。双方能否通过合法移动与交战达成，仍待搜索。</p>';
   const deployment=data.keys.find(k=>k.mode==='deployment'),i=deployment?.options.findIndex(o=>o.fromScoreGoal);
   if(i>=0){
     const b=document.createElement('button');b.textContent='查看由计分条件找到的部署与回应';
     b.onclick=()=>{go(deployment.rev);option=i;render();el('key').focus();};el('regression').append(b);
   }
 }
 el('armies').innerHTML=Object.entries(data.audit).map(([s,a])=>'<details><summary>'+sideName[s]+' · '+esc(a.player)+' · '+a.rows.length+' 队 / '+a.rows.reduce((n,r)=>n+r.count,0)+' 模型</summary><p>'+a.minerals+' 矿 · '+a.gas+' 气 · '+link(data.source.sides[s].url,'赛事提交')+'</p><table><tr><th>单位 / 模型数</th><th>矿</th><th>升级</th></tr>'+
 a.rows.map(r=>'<tr><td>'+esc(unit(r.id))+' ×'+r.count+'</td><td>'+r.cost+'</td><td>'+esc(r.upgrades.join(' · ')||'—')+'</td></tr>').join('')+'</table><p>战术卡 · '+esc(a.cards.map(k=>k.replace(/_+/g,' ').trim()).join(' · '))+'</p>'+
 '<p>任务卡 · '+esc((data.source.sides[s].missions||[]).join(' · '))+'</p><p>部署卡 · '+esc((data.source.sides[s].deployments||[]).join(' · '))+'</p>'+
 (data.source.sides[s].assets?.length?'<p>召唤物 · '+esc(data.source.sides[s].assets.join(' · '))+'</p>':'')+
 (data.coverage?'<details><summary>旧回放的动作目录差异</summary><p>下列名称取自这份旧目录。两位选手在当前比赛房的能力可逐项查看。'+link('http://127.0.0.1:18946/equipped-receipts/roster.json','实装军表的裁判登记')+'</p>'+
 [...new Set(a.rows.map(r=>r.name))].map(name=>{const entries=a.rows.filter(r=>r.name===name).flatMap(r=>data.coverage.units[r.id]||[]);return '<p>'+esc(name)+' · '+esc([...new Set(entries)].join('、')||'无')+'</p>';}).join('')+'</details>':'')+'</details>').join('');
 render();
}
if(data)setup();else el('subtitle').textContent='缺少对局数据，请从完整的战桌目录打开此页。';
