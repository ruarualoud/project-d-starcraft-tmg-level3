'use strict';
(()=>{
 const dataset=globalThis.fixedBudgetResults;
 if(!dataset?.reports?.length||dataset.opening!==states[0]?.hash)return;
 const reports=dataset.reports.filter(r=>states[r.binding.request.rootRevision]?.hash===r.binding.root);
 if(!reports.length)return;
 const shapes={screen:'横队',wedge:'楔形'},replies={contest:'争点',hold:'守位射击'};
 const textLane=l=>l.marker+' 号点 · '+shapes[l.formation]+' · 对方'+replies[l.response];
 const opt=(v,t)=>{const o=document.createElement('option');o.value=v;o.textContent=t;return o;};
 const percent=value=>{const [n,d]=value.split('/').map(Number);return n/d*100;};
 function interval(pair){
   if(pair[0]==='0/1'&&pair[1]==='1/1')return '未知（0%–100%）';
   if(pair[0]===pair[1])return Number(percent(pair[0]).toFixed(2))+'%';
   return Math.floor(percent(pair[0])*100)/100+'%–'+Math.ceil(percent(pair[1])*100)/100+'%';
 }
 function positionCaption(frame,before){
   const unknown=['0/1','1/1'];
   const position=job.positions?.[frame.hash],now=position?.interval??unknown;
   let text='此局面人族最终独胜 '+interval(now)+'。';
   if(before){
     const last=job.positions?.[before.hash]?.interval??unknown;
     const lo=Math.floor((percent(now[0])-percent(last[1]))*100)/100;
     const hi=Math.ceil((percent(now[1])-percent(last[0]))*100)/100;
     const signed=n=>(n>0?'+':'')+n;
     text+=lo===-100&&hi===100?'相邻两步的胜率变化未知。':'含本步裁判结算，变化 '+signed(lo)+(lo===hi?'':' 至 '+signed(hi))+' 个百分点。';
   }
   if(!frame.terminal&&position?.owner==='player2'){
     const best=position.best.map(action);
     text+='神族可证最强回应'+(best.length?' · '+best.join('、'):'未知')+'。';
   }
   return text;
 }
 el('budgetPanel').hidden=false;
 const boards=['A','B'].map(id=>{
   const box=document.createElement('article');box.className='comparison-board';
   box.innerHTML='<label>走法 '+id+' <select aria-label="选择走法 '+id+'"></select></label><p class="budget-action"></p><p class="budget-value"></p>'+
     '<svg role="group" aria-label="走法 '+id+' 的已复验模型位置" id="budgetBoard'+id+'"></svg>'+
     '<div class="unit-inspector"><img hidden alt=""><div><strong></strong><p></p></div></div>';
   el('budgetBoards').append(box);
   return {select:box.querySelector('select'),svg:box.querySelector('svg'),action:box.querySelector('.budget-action'),value:box.querySelector('.budget-value'),
     portrait:box.querySelector('img'),selected:box.querySelector('strong'),formation:box.querySelector('.unit-inspector p'),focus:null};
 });
 reports.forEach((r,i)=>el('budgetJob').append(opt(i,r.binding.request.rootRevision?'主线第 '+r.binding.request.rootRevision+' 步后（第 '+states[r.binding.request.rootRevision].round+' 回合）':'部署前（第 0 步）')));
 let job,step=0;
 const frames=new Map();
 function series(lane){
   if(frames.has(lane.id))return frames.get(lane.id);
   const values=[states[job.binding.request.rootRevision]];
   for(const row of lane.trace){
     const byId=new Map(values.at(-1).pieces.map(p=>[p.id,p]));
     for(const p of row.change.pieces)byId.set(p.id,p);
     values.push({...row.change,pieces:[...byId.values()]});
   }
   frames.set(lane.id,values);return values;
 }
 function draw(){
   const lanes=boards.map(b=>job.lanes.find(l=>l.id===b.select.value));
   const max=Math.max(...lanes.map(l=>l.depth));
   step=Math.min(max,Math.max(0,step));el('budgetSeek').max=max;el('budgetSeek').value=step;
   el('budgetStep').textContent='第 '+step+' / '+max+' 步';el('budgetPrev').disabled=!step;el('budgetNext').disabled=step===max;
   boards.forEach((b,i)=>{
     const lane=lanes[i],visible=Math.min(step,lane.depth),row=lane.trace[visible-1],seq=series(lane),frame=seq[visible];
     const control=sideName[frame.markers.find(m=>data.board.objectives[m.id]?.number===lane.marker)?.side]||'无主';
     b.action.textContent=(row?sideName[row.side]+' · '+action(row):'共同起点')+'　'+lane.marker+' 号点 '+control+
       '　人族 '+frame.scores.player1+'∶'+frame.scores.player2+' 神族'+(row?.terminal?' · 裁判终局':'')+
       (step>lane.depth?' · 此线停在第 '+visible+' 步':'');
     b.value.textContent=positionCaption(frame,seq[visible-1]);
     renderBoard(frame,null,{...b,detail:el('detailView').checked,marker:lane.marker,focus:b.focus??row?.actor,current:row,before:seq[visible-1],select:id=>{b.focus=id;draw();}});
   });
 }
 function changeJob(){
   job=reports[Number(el('budgetJob').value)];frames.clear();const {coverage:c,rounds}=job;
   const root=job.binding.request.rootRevision,b=job.before.player1,a=job.after.player1;
   el('budgetSummary').textContent='已复验 '+c.receipts+' 条独立裁判记录，其中 '+c.newComparedToBaseline+' 条转移在上一轮证据中未出现。'+
     '共 '+job.lanes.length+' 条策略路线，'+c.finished+' 条到达终局。'+(rounds.length?'最近累计预算 '+rounds.at(-1).edgeLimit+' 条。':'');
   el('budgetGaps').textContent='第 '+root+' 步的人族独胜区间：扩搜前 '+interval(b.interval)+'，扩搜后 '+interval(a.interval)+
     '。本批 '+c.openMenus+' 个已访问决策仍有其他合法选择。两条走法可按相同的行动步数对照。';
   if(job.probes?.length)el('budgetGaps').textContent+=' 另核验了 '+job.probes.length+' 个按本起点胜率区间影响排序的替代行动。';
   if(a.provedRootChoices)el('budgetGaps').textContent+=(a.rootChoices.length===1&&a.provedRootChoices.length?' 此节点唯一可执行步骤 · ':' 此节点可证明最优的行动 · ')+
     (a.provedRootChoices.length?a.provedRootChoices.map(o=>label(o.type)+(o.first?'（'+sideName[o.first]+'先行）':'')).join('、'):'未知')+'。';
   for(const b of boards){b.select.replaceChildren(...job.lanes.map(l=>opt(l.id,textLane(l))));b.focus=null;}
   const first=job.lanes[0];
   const alt=job.lanes.find(l=>l.marker===first.marker&&l.response===first.response&&l.formation!==first.formation)??
     job.lanes.find(l=>l.marker===first.marker&&l.response!==first.response)??job.lanes.at(-1);
   boards[1].select.value=alt.id;
   const rows=first.trace,other=alt.trace;
   const i=rows.findIndex((r,j)=>other[j]&&r.hash!==other[j].hash);
   step=i>=0?i+1:Math.min(first.depth,3);draw();
 }
 for(const b of boards)b.select.onchange=()=>{b.focus=null;draw();};
 el('budgetSeek').oninput=e=>{step=Number(e.target.value);draw();};
 el('budgetNext').onclick=()=>{step++;draw();};el('budgetPrev').onclick=()=>{step--;draw();};
 el('budgetJob').onchange=changeJob;
 el('budgetOrigin').onclick=()=>go(job.binding.request.rootRevision);
 el('detailView').onchange=draw;
 if(dataset.dice){
   const d=dataset.dice;
   el('budgetDice').textContent='第 '+d.revision+' 步同一射击宣告的条件骰检验 · '+d.covered+' / '+d.total+
     ' 组有序骰点已经过原生规则结算，剩余 '+d.remaining+' 组。这里只统计命中骰池，终局胜率仍未知。';
 }
 const revision=new URLSearchParams(location.search).get('root');
 const initialJob=reports.findIndex(r=>String(r.binding.request.rootRevision)===revision);
 if(initialJob>=0)el('budgetJob').value=String(initialJob);
 changeJob();
})();
