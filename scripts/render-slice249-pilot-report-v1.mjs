import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
const [directory,id]=process.argv.slice(2);
const assessment=JSON.parse(await fs.readFile(path.join(directory,'outcome-assessment.json'),'utf8'));
const run=JSON.parse(await fs.readFile(path.join(directory,'result.json'),'utf8'));
const db=new DatabaseSync(path.join(directory,'exploration.sqlite'),{readOnly:true});
const get=id=>JSON.parse(db.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(id).record_json);
const state=get(id),cursor=get(id+':driver');
const operations=[...new Set([...(cursor.completed||[]),cursor.pending].filter(Boolean))].map(get);db.close();
const output=path.join(directory,'report');await fs.mkdir(output,{recursive:true});
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const json=x=>'<pre>'+esc(JSON.stringify(x,null,2))+'</pre>';
const details=(title,x)=>'<details><summary>'+esc(title)+'</summary>'+json(x)+'</details>';
const roles={design:'查证／设计',action:'查询／行动',reflection:'反思／候选经验'};
const usage={inputUnits:0,outputUnits:0,totalUnits:0},flow=[],steps=[],files=[];
for(const [i,op] of operations.entries()){
  if(!op.artifact)continue;
  const artifact=structuredClone(op.artifact),images=[];
  for(const image of artifact.visualInputs||[]){
    const bytes=Buffer.from(image.data,'base64'),sha=createHash('sha256').update(bytes).digest('hex');
    if(sha!==image.sha256)throw Error('REPORT_FRAME_MISMATCH');
    const name='frame-'+sha.slice(0,20)+'.png';await fs.writeFile(path.join(output,name),bytes);
    delete image.data;image.localFile=name;images.push(name);files.push(name);
  }
  const stem=String(i+1).padStart(2,'0'),prompt=stem+'-prompt.json',reply=stem+'-reply.json';
  await fs.writeFile(path.join(output,prompt),JSON.stringify(artifact,null,2));
  await fs.writeFile(path.join(output,reply),JSON.stringify(op.providerResult||null,null,2));files.push(prompt,reply);
  for(const key of Object.keys(usage))usage[key]+=Number(op.providerResult?.usageReceipt?.[key]||0);
  const node=type=>artifact.nodes.find(n=>n.nodeType===type)?.content;
  const payload=JSON.parse(node('user-message').text),publicReply=op.providerResult?.output?.sandbox||op.providerResult?.output?.channels?.sandbox||op.providerResult?.output;
  const event=op.consumed?.event;
  const actual=event?{action:event.choiceAction,beforeRevision:event.sourceRevision,afterRevision:event.result.stateRevision,
    delta:event.realizedStateChange,events:event.result.receipt.events}:op.consumed;
  flow.push(`<a href="#step-${i+1}">${i+1} · ${esc(roles[op.role])}<br>${esc(op.seat)}／学习轮${op.trialIndex+1}</a>`);
  steps.push(`<section id="step-${i+1}"><h2>${i+1}. ${esc(roles[op.role])} · ${esc(op.seat)}</h2>
    <p>学习轮${op.trialIndex+1} · ${esc(op.status)} · ${esc(op.providerProfile?.model)} · 输入${op.providerResult?.usageReceipt?.inputUnits??'未知'} / 输出${op.providerResult?.usageReceipt?.outputUnits??'未知'} tokens</p>
    <p><a href="${prompt}">完整脱敏Prompt</a> · <a href="${reply}">公开回复与用量</a></p>
    ${images.map(name=>`<a href="${name}"><img src="${name}" alt="本请求实际送入模型的场景图"></a>`).join('')}
    ${details('本轮可以读取哪些旧经验；此前草案是什么',{experienceCatalogue:payload.experienceCatalogue,provisionalDesign:payload.provisionalDesign})}
    ${details('实际送达的旧经验（不等于当前事实）',node('historical-conditional-experiences'))}
    ${details('本轮当前查询返回',node('native-query-results'))}
    ${details('阶段、当前可选动作与已实现观察',{round:payload.facts?.round,phase:payload.facts?.phase,choices:payload.choices||payload.availableChoices,observations:node('native-observation-ledger')})}
    <h3>模型公开输出</h3>${json(publicReply)}${details('工程消费结果／真实原生变化',actual)}</section>`);
}
const finals=Object.entries(state.candidateMemories).map(([seat,rows])=>`<section><h2>${esc(seat)} 最终候选（未发布）</h2>${rows.map(c=>`<h3>适用条件</h3><p>${esc(c.condition)}</p><h3>模型归纳</h3><p>${esc(c.lesson)}</p><p class="note">${esc(c.limitations)}</p>${details('执行覆盖及未证明事项',c.trialBoundary)}`).join('')}</section>`).join('');
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>主动视觉沙盒：跨轮经验读取报告</title><style>*{box-sizing:border-box}body{margin:0;background:#091420;color:#dce8ef;font:16px/1.65 system-ui,sans-serif;overflow-wrap:anywhere}main{max-width:1120px;margin:auto;padding:24px}h1,h2,h3{color:#78d4e7}section{background:#102233;border:1px solid #294a61;border-radius:12px;padding:20px;margin:22px 0;min-width:0;max-width:100%}a{color:#9edbf6}pre{white-space:pre-wrap;overflow-wrap:anywhere;max-width:100%;font:14px/1.6 ui-monospace,monospace;background:#07131e;padding:14px}img{max-width:100%;height:auto}.note{color:#edcb8a}.flow{display:flex;gap:10px;flex-wrap:wrap}.flow a{padding:10px 16px;background:#17354a;border-radius:8px;text-decoration:none;max-width:100%;min-width:0}.stats{display:flex;flex-wrap:wrap;gap:18px}@media(max-width:500px){main{padding:12px}section{padding:12px}}</style>
<main><h1>主动视觉沙盒：跨轮经验读取</h1><p>Ticket 23 / Slice 249。真实未完成前缀的隔离分支；双方交替学习，Rules决定每一步行动者。</p>
<div class="stats"><b>流程 ${esc(run.status)}（非策略质量验收）</b><b>${operations.filter(o=>o.providerResult).length}次保存回复</b><b>${state.events.length}个隔离动作</b><b>${usage.totalUnits} tokens</b></div>
<section><h2>结论与边界</h2><p>${esc(assessment.summary)}</p><ul>${assessment.findings.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul><p class="note">无原房写入，0经验发布。此报告提供公开决策理由，不包含隐藏思维链。</p></section>
<h2>实际执行流程</h2><nav class="flow">${flow.join('')}</nav>${steps.join('')}${finals}
<section><h2>下一步与未完成项</h2><ul>${assessment.next.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul><p><a href="../outcome-assessment.json">结论原件</a> · <a href="../result.json">运行状态</a> · <a href="../native-events.json">Native动作</a></p></section></main></html>`;
await fs.writeFile(path.join(output,'index.html'),html);
await fs.writeFile(path.join(output,'manifest.json'),JSON.stringify({id,source:state.source,steps:operations.length,usage,checkedFiles:files},null,2));
console.log(JSON.stringify({report:path.join(output,'index.html'),steps:operations.length,usage}));
