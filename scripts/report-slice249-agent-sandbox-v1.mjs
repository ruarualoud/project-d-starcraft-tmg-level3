import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
const [directory,reassessmentDirectory]=process.argv.slice(2);
const result=JSON.parse(await fs.readFile(path.join(directory,'result.json'),'utf8'));
const assessment=JSON.parse(await fs.readFile(path.join(directory,'outcome-assessment.json'),'utf8'));
const reassessment=reassessmentDirectory?JSON.parse(await fs.readFile(path.join(reassessmentDirectory,'result.json'),'utf8')):null;
const db=new DatabaseSync(path.join(directory,'exploration.sqlite'),{readOnly:true});
const load=id=>JSON.parse(db.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(id).record_json);
const state=load('sandbox-agent-pilot'),cursor=load('sandbox-agent-pilot:driver');
const operations=[...new Set([...cursor.completed,cursor.pending].filter(Boolean))].map(load);
db.close();
const out=path.join(directory,'report');await fs.mkdir(out,{recursive:true});
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const roles={design:'提出局部假设',action:'查询或行动',reflection:'总结条件经验'};
const blocks=[];
for(const [i,op] of operations.entries()){
  const artifact=structuredClone(op.artifact),frames=[];
  for(const frame of artifact.visualInputs||[]){
    const bytes=Buffer.from(frame.data,'base64');
    if(createHash('sha256').update(bytes).digest('hex')!==frame.sha256)throw new Error('FRAME_HASH_MISMATCH');
    const file=`frame-${frame.sha256.slice(0,20)}.png`;await fs.writeFile(path.join(out,file),bytes);
    frames.push(file);delete frame.data;frame.localFile=file;
  }
  const promptFile=`${String(i+1).padStart(2,'0')}-prompt.json`,replyFile=`${String(i+1).padStart(2,'0')}-reply.json`;
  await fs.writeFile(path.join(out,promptFile),JSON.stringify(artifact,null,2));
  await fs.writeFile(path.join(out,replyFile),JSON.stringify(op.providerResult,null,2));
  const output=op.providerResult?.output||{};
  const publicAnswer=output.sandbox||output.channels?.sandbox||output;
  const userNode=artifact.nodes.find(n=>n.nodeType==='user-message');
  const payload=JSON.parse(userNode.content.text);
  const native=(op.consumed?.event?.result||op.consumed);
  blocks.push(`<section id="step-${i+1}"><h2>${i+1}. ${roles[op.role]} · ${op.seat} · 学习轮 ${op.trialIndex+1}</h2>
    <p>状态：${esc(op.status)}；模型：${esc(op.providerProfile?.model)}；输入 ${op.providerResult?.usageReceipt?.inputUnits??'未知'} / 输出 ${op.providerResult?.usageReceipt?.outputUnits??'未知'} tokens。</p>
    <p><a href="${promptFile}">完整已交付 prompt（图片独立文件）</a> · <a href="${replyFile}">公开回复与用量原件</a></p>
    ${frames.map(f=>`<a href="${f}"><img src="${f}" alt="本步骤实际送入模型的画面"></a>`).join('')}
    <h3>当前输入</h3><pre>${esc(JSON.stringify({role:payload.role,round:payload.facts?.round,phase:payload.facts?.phase,
      activeSideKey:payload.facts?.activeSideKey,horizonActions:payload.horizonActions,
      hypothesis:payload.hypothesis,choices:payload.choices||payload.availableChoices,
      queryResults:artifact.nodes.find(n=>n.nodeType==='native-query-results')?.content},null,2))}</pre>
    <h3>模型公开回复</h3><pre>${esc(JSON.stringify(publicAnswer,null,2))}</pre>
    <details><summary>工程消费结果／真实回执</summary><pre>${esc(JSON.stringify(native,null,2))}</pre></details>
  </section>`);
}
const tokens=Object.fromEntries(['inputUnits','outputUnits','totalUnits'].map(k=>[k,
  Number(result.knownTokenUsage?.[k]||0)+Number(reassessment?.usage?.[k]||0)]));
// Official off-peak rates, checked 2026-11-10; conservative all-input-cache-miss
// ceiling, not an invoice. Exact cache split remains in the Provider ledger.
const upperUsd=((tokens.inputUnits||0)*0.15+(tokens.outputUnits||0)*0.6)/1000000;
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>第三路视觉沙盒：真实模型逐步报告</title>
<style>body{margin:0;background:#0b1421;color:#dce8ef;font:16px/1.65 system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:24px}section{border:1px solid #31526a;background:#101e30;padding:20px;margin:20px 0;border-radius:10px}h1,h2,h3{color:#72d7ec}a{color:#9adaff}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#08121f;padding:14px;border-radius:6px;font:14px/1.65 ui-monospace,monospace}img{max-width:100%;height:auto;border:1px solid #31526a}nav{display:flex;flex-wrap:wrap;gap:12px}.flow{padding:20px;background:#163247}.note{color:#e8cb8b}</style><main>
<h1>第三路视觉沙盒：真实模型逐步报告</h1>
<p>Ticket 23 / Slice 249。执行链路状态：${esc(result.status)}；经验质量尚未通过；原对局写入 0。源材料为真实未完成对局的 r270 前缀，双方各在独立副本探索两个规则动作。</p>
<p class="note">本报告区分工程可执行、模型实际输出和策略有效性。四个有限动作不等于完整自学习或策略提升；空间工具、正式美术图和跨代评价尚未准出。所有经验均为未验证候选。</p>
<section><h2>本次实际发现：不能直接发布这批经验</h2><p>P1 把结束 Medic 既有激活说成了新开激活。真实动作是 finish_activation，原始前缀已在结算该 Medic 的攻击，因此这次窗口不能证明新开激活假设。P2 对伤亡模型位置作用的解释也尚缺独立空间测量。</p><p>已修复初始行动窗口漏传及反思缺少实际动作名称；同产品事实交接与冷恢复工程门通过。${reassessment?'补齐后另做1次真实反思，模型仍重复错误结论，效果未通过；未继续无限重试。':'修后真实反思效果尚未验证。'}保留原文，不用人工改好的结论冒充模型学习。</p><details><summary>证据判定与适用范围</summary><pre>${esc(JSON.stringify(assessment,null,2))}</pre></details></section>
<div class="flow">P1 假设 → Rules 指定当前行动席 → 查询／执行 → P1 反思 → 从同一前缀开始 P2 假设 → 查询／执行 → P2 反思 → 保存候选，等待独立评价</div>
<p>真实调用 ${result.realModelCalls+(reassessment?1:0)} 次（首轮 ${result.realModelCalls}${reassessment?'＋补齐事实后的反思1次':''}）；已知输入 ${tokens.inputUnits??'未知'} / 输出 ${tokens.outputUnits??'未知'} tokens；按本次波谷全部输入未命中缓存估算上界 $${upperUsd.toFixed(4)}，以服务商账单为准。<a href="https://api-docs.deepseek.com/quick_start/pricing/">官方计价</a>。</p>
<p>首次真实回复的根字段为 sandbox，新驱动曾只识别 channels.sandbox；已用工程转换修复，并复用原付费回复继续。原失败、原费用均保留。报告只展示模型公开答案，不包含隐藏思维链。</p>
<nav>${operations.map((op,i)=>`<a href="#step-${i+1}">${i+1} ${roles[op.role]}</a>`).join('')}</nav>
${blocks.join('\n')}<section><h2>首轮候选经验（未发布）</h2><pre>${esc(JSON.stringify(state.candidateMemories,null,2))}</pre></section>
${reassessment?`<section><h2>9. 补齐事实后的独立反思</h2><p>不执行游戏动作，复用原画面、实际动作名称和伤亡结算窗口。模型仍将 finish_activation 归因为本次新开激活；这份修订也未通过事实范围检查。</p><p><a href="${esc(path.relative(out,path.join(reassessmentDirectory,'request.json')))}">实际 prompt</a> · <a href="${esc(path.relative(out,path.join(reassessmentDirectory,'response.json')))}">公开回复与用量</a></p><pre>${esc(JSON.stringify({condition:reassessment.candidate?.condition,lesson:reassessment.candidate?.lesson,limitations:reassessment.candidate?.limitations},null,2))}</pre></section>`:''}
</main></html>`;
await fs.writeFile(path.join(out,'index.html'),html);
console.log(JSON.stringify({report:path.join(out,'index.html'),steps:operations.length,status:result.status,estimatedUpperUsd:upperUsd}));
