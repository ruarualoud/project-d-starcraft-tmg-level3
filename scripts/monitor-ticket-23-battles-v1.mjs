import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const read = file => fs.readFile(file,'utf8').then(JSON.parse).catch(()=>null);
const alive = pid => { if (!Number.isSafeInteger(pid) || pid <= 0) return false; try {process.kill(pid,0);return true;} catch {return false;} };
const labels={running:'正在推进',slow:'长时间无新动作，请检查',exporting:'对局已结束，正在导出',export_slow:'对局已结束，导出长尾待检查',stopped:'异常停止',paused:'已暂停',completed:'已完成',starting:'正在启动'};
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function classifyBattleProgressV1({run,progress,exportProgress,isAlive,now=Date.now(),warningMs=300000}) {
  const started=Date.parse(run?.startedAt||'');
  const applied=progress?.observationTimings?.filter(e=>e.operation==='capture_applied_action').at(-1)?.recordedAt;
  const last=Date.parse(applied||progress?.updatedAt||run?.startedAt||'');
  const exportAt=Date.parse(exportProgress?.at||'');
  const activeExport=isAlive&&exportProgress?.stage&&Number.isFinite(exportAt)
    &&(!Number.isFinite(started)||exportAt>=started);
  const clockBase=Math.max(Number.isFinite(started)?started:0,Number.isFinite(last)?last:0,activeExport?exportAt:0);
  const noProgressMs=clockBase?Math.max(0,now-clockBase):null;
  const pstatus=progress?.status;
  const stopped=!isAlive && run?.status!=='starting';
  let health=!run?'starting':!isAlive&&['paused','checkpoint'].includes(pstatus)?'paused'
    : !isAlive&&run?.status==='driver_completed'&&['complete','completed'].includes(pstatus)?'completed'
    : stopped?'stopped':activeExport?(noProgressMs>=warningMs?'export_slow':'exporting')
    :noProgressMs!==null&&noProgressMs>=warningMs?'slow':'running';
  return {health,healthLabel:labels[health],noProgressSeconds:noProgressMs===null?null:Math.round(noProgressMs/1000),
    lastAppliedAt:applied||null,warningAfterSeconds:warningMs/1000,
    exportProgress:activeExport?{stage:exportProgress.stage,completed:exportProgress.completed,total:exportProgress.total,at:exportProgress.at}:null,
    reason:health==='export_slow'?'终局导出长时间未更新，检查当前格式读写；无需重打对局。':health==='slow'?'进程仍存活，但长时间没有新的已应用动作；可能在查询、等待模型或网络，尚不能判为死锁。':health==='stopped'?'驱动已退出，需要查看此次停止记录。':null};
}
export async function observeBattlesV1(out,previous=new Map()) {
  const specs=(await read(out+'/fork-manifest.json'))?.rooms||[];const observedAt=new Date().toISOString();
  const rooms=await Promise.all(specs.map(async spec=>{const [run,p,exportProgress]=await Promise.all([read(out+'/'+spec.arm+'-run.json'),read(spec.directory+'/progress.json'),read(spec.directory+'/terminal-export-progress.json')]);const isAlive=alive(run?.driverPid);const health=classifyBattleProgressV1({run,progress:p,exportProgress,isAlive});return {arm:spec.arm,roomDirectory:spec.directory,driverPid:run?.driverPid,alive:isAlive,status:run?.status||'not_started',round:p?.round||1,phase:p?.phase||null,actions:p?.actionCount??2,calls:p?.providerCalls||0,costCny:p?.estimatedCostCny||0,lastProgressAt:health.exportProgress?.at||p?.updatedAt||null,...health};}));
  for(const row of rooms){const spec=specs.find(s=>s.arm===row.arm);row.displayLabel=spec?.displayLabel||row.arm;row.historicalReport=spec?.historicalReport||null;}
  const result={observedAt,pollIntervalSeconds:30,automaticRetries:false,chatPushAvailable:false,rooms};
  for(const row of rooms){const key=JSON.stringify([row.status,row.alive,row.health]);if(previous.get(row.arm)!==key){await fs.appendFile(out+'/run-status-events.jsonl',JSON.stringify({...row,event:row.health==='slow'?'long_running_no_progress':'health_changed',observedAt})+'\n');previous.set(row.arm,key);}}
  await fs.writeFile(out+'/run-status.json.tmp',JSON.stringify(result,null,2));await fs.rename(out+'/run-status.json.tmp',out+'/run-status.json');
  const rows=rooms.map(r=>'<tr><td>'+esc(r.displayLabel)+(r.historicalReport?'<br><a href="'+esc(path.relative(out,r.historicalReport))+'">旧终局战报</a>':'')+'</td><td class="'+r.health+'">'+esc(r.healthLabel)+'</td><td>第'+r.round+'回合 / '+esc(r.phase)+'</td><td>r'+r.actions+'</td><td>'+Math.round((r.noProgressSeconds||0)/60)+'分钟</td><td>¥'+r.costCny.toFixed(2)+'</td></tr>').join('');
  const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta http-equiv="refresh" content="30"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Project D 对局状态</title><style>body{background:#0b1420;color:#daedf6;font:16px system-ui;margin:32px;line-height:1.7}h1{color:#7fdaef}table{border-collapse:collapse;width:100%;max-width:1100px}td,th{padding:12px;text-align:left;border-bottom:1px solid #294250}.slow,.stopped{color:#ffba79}.running{color:#80dbbe}small{color:#a3b9c8}</style><h1>Project D 对局状态</h1><p>更新时间：'+esc(new Date(observedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}))+'（北京时间）</p><table><thead><tr><th>实验组</th><th>状态</th><th>阶段</th><th>动作</th><th>最近进展距今</th><th>已记费用</th></tr></thead><tbody>'+rows+'</tbody></table><p>页面每30秒刷新。超过5分钟没有新动作会提醒检查；这是慢查询告警，不代表已失败，也不会强制中断或自动重试。</p><p>可在对话中发送：<b>查四组对局状态，只报进度和异常，不重启、不改代码。</b></p><small>本地监控不会主动唤醒聊天。电脑休眠或监控退出时请留意更新时间；历史异常见 run-status-events.jsonl。K3按指令保持暂停。</small></html>';
  await fs.writeFile(out+'/status.html.tmp',html);await fs.rename(out+'/status.html.tmp',out+'/status.html');return result;
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const out=path.resolve(process.argv[2]);const previous=new Map();
  do {try {await observeBattlesV1(out,previous);}catch(error){console.error('BATTLE_MONITOR_READ_FAILED',error.code||error.name);}if(process.argv.includes('--once'))break;await new Promise(r=>setTimeout(r,30000));}while(true);
}
