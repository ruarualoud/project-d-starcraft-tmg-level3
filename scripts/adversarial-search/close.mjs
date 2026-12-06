import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {writeCurrent,prependRecord} from '../lib/development-context.mjs';
import {read} from './native-context.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),report=read('report.public.json');
assert.equal(report.status,'passed');assert.equal(report.independentReplay.status,'passed');
assert.equal(report.strongIndependentReplay.status,'passed');assert.equal(report.modelCalls,0);
const evidence='build/adversarial-search-v4/';
const state={version:1,updatedAt:'2026-12-01',ticket:28,slice:'SEARCH-01',activeWork:{id:'T28'},
  completion:'1/1（本独立搜索首期，不计主线总账）',remainingSlices:[],
  summary:`本树独立对抗搜索首期完成。Raynor / Immortal 固定护甲窗口，完整搜索 ${report.full.executedEdges} 边、${report.full.uniqueStates} 个独特状态，P1 本批至少造成 2 点伤害的对抗值为 0；守方放弃反应时为 1/2。Native 护甲内核对照、漏回应/漏骰区间、弱/强两条权威提交及新进程冷重放均通过。没有整场胜率或策略改进证据。SEARCH-01 是本树局部标识，不是新增远程 Issue，也不推进原 LLM/F7/PPO 或其它主线计数。`,
  runPolicy:'本期范围已完成，只读取保存报告回答状态。后续扩展须先指定新的目标和范围；原有暂停继续有效。所有新开发与大产物留在本授权外接盘任务目录。不安装依赖，不使用付费模型，不生产发布，不提交或推送。',
  items:[{id:'SC-SEARCH-01',title:'原生固定攻击窗口对抗搜索',
    implementation:{status:'implemented',note:'同步 Host、完整规则态无损存储、精确同状态菜单复用及保守区间。',evidence:['scripts/adversarial-search/adapter.mjs',evidence+'query-cache-regression.public.json']},
    productHandoff:{status:'passed',note:'独立工程弱/强回应均完成权威预览、确认、提交及新进程签名重放；未声称 UI 点击。',evidence:[evidence+'delivery-replay.public.json',evidence+'strong-delivery-replay.public.json',evidence+'independent-replay.public.json']},
    liveOutput:{status:'produced',note:'实际原生合法前缀、完整 CLI 搜索、公开 JSON 和中文报告已保存，0 模型调用。',evidence:[evidence+'search.json','docs/development/adversarial-search/report.zh-CN.md']},
    strategyEffect:{status:'inconclusive',note:'仅该固定局部目标的精确对抗值；没有整场、跨地图或跨阵容改进证据。',evidence:[evidence+'native-oracle.public.json',evidence+'report.public.json']}}],
  next:['首期交付已完成。读取 docs/development/adversarial-search/report.zh-CN.md 核对结果与剩余边界；不自动启动其它路线。'],
  navigation:[{when:'复现和已保存断点',title:'独立搜索入口',path:'docs/development/adversarial-search/README.zh-CN.md'},
    {when:'查询范围、版本与预算',title:'冻结范围',path:'docs/development/adversarial-search/scope.zh-CN.md'},
    {when:'查看实际结果与局限',title:'中文验收报告',path:'docs/development/adversarial-search/report.zh-CN.md'}]};
await writeCurrent(root,state);
await prependRecord(root+'TASKS.md',`- [x] **2026-12-01 独立对抗搜索首期（本树 SC-SEARCH-01）**：固定 Raynor / Immortal 护甲窗口，同步 Native Host 与无损全状态；${report.full.executedEdges} 边 / ${report.full.uniqueStates} 独特状态，对抗目标值 0，守方放弃为 1/2。原生内核对照、漏回应/漏骰区间、弱/强权威提交和新进程重放均过；0 模型调用，未提交推送。只完成局部战术目标，未验证整场胜率；原 LLM/F7/PPO 不推进。见 [中文报告](docs/development/adversarial-search/report.zh-CN.md)。`);
await fs.writeFile(root+'build/adversarial-search-v4/bookkeeping.public.json',JSON.stringify({status:'complete',localTasksUpdated:true,
  currentStateUpdated:true,sourceWorkingFilesModified:false,committed:false,pushed:false,modelCalls:0},null,2)+'\n');
console.log('Updated only this worktree TASKS and current status.');
