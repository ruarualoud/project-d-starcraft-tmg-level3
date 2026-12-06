// Actual product acceptance writer; interrupted write must not publish a prefix
// as acceptance.json. Fault injection is restricted to freshly created folders.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {publishRosterWorkflowAcceptanceFileV1} from '../packages/roster-planning-workspace/roster-workflow-acceptance-store-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const bundle=JSON.parse(await fs.readFile(path.join(root,'build/slice272-review-publication-c12-8LZdXT/offline-acceptance.json'),'utf8'));
const output=await fs.mkdtemp(path.join(root,'build/slice272-acceptance-atomic-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,scope:'Offline product writer fault injection, not approval'};
const originalWrite=fs.writeFile,originalLink=fs.link;
const exists=async file=>{try{await fs.access(file);return true;}catch(error){if(error.code==='ENOENT')return false;throw error;}};
try{
  const partial=path.join(output,'partial_write');await fs.mkdir(partial);
  let injected=false;
  fs.writeFile=async(file,bytes,options)=>{
    if(path.dirname(String(file))===partial&&!injected){
      injected=true;await originalWrite(file,String(bytes).slice(0,61),options);
      throw Object.assign(Error('Explicit offline partial-write fault'),{code:'ENOSPC'});
    }
    return originalWrite(file,bytes,options);
  };
  await assert.rejects(()=>publishRosterWorkflowAcceptanceFileV1(partial,bundle),e=>e.code==='ENOSPC');
  fs.writeFile=originalWrite;
  assert.equal(injected,true);assert.equal(await exists(path.join(partial,'acceptance.json')),false,
    'A partial write must not be visible as the immutable accepted result');
  report.checks.push('写入一半后ENOSPC：正式路径不存在，不把JSON前缀认作成果');
  await publishRosterWorkflowAcceptanceFileV1(partial,bundle);
  const saved=await fs.readFile(path.join(partial,'acceptance.json'));assert.deepEqual(JSON.parse(saved),bundle);
  await assert.rejects(()=>publishRosterWorkflowAcceptanceFileV1(partial,{...bundle,wrong:true}),e=>e.code==='EEXIST');
  assert.deepEqual(await fs.readFile(path.join(partial,'acceptance.json')),saved);
  report.checks.push('正常重试完整发布；已有成果不可覆盖');

  const beforeLink=path.join(output,'publication_interrupted');await fs.mkdir(beforeLink);
  fs.link=async(from,to)=>{if(path.dirname(String(to))===beforeLink)throw Object.assign(Error('Offline interruption before publication'),{code:'EIO'});
    return originalLink(from,to);};
  await assert.rejects(()=>publishRosterWorkflowAcceptanceFileV1(beforeLink,bundle),e=>e.code==='EIO');
  fs.link=originalLink;assert.equal(await exists(path.join(beforeLink,'acceptance.json')),false);
  await publishRosterWorkflowAcceptanceFileV1(beforeLink,bundle);assert.deepEqual(JSON.parse(await fs.readFile(path.join(beforeLink,'acceptance.json'),'utf8')),bundle);
  report.checks.push('完整暂存后发布中断：没有半成品，正常重试成功');

  const afterLink=path.join(output,'publication_ack_lost');await fs.mkdir(afterLink);
  fs.link=async(from,to)=>{await originalLink(from,to);if(path.dirname(String(to))===afterLink)throw Object.assign(Error('Offline publication acknowledgement lost'),{code:'EIO'});};
  await assert.rejects(()=>publishRosterWorkflowAcceptanceFileV1(afterLink,bundle),e=>e.code==='EIO');
  fs.link=originalLink;assert.deepEqual(JSON.parse(await fs.readFile(path.join(afterLink,'acceptance.json'),'utf8')),bundle);
  report.checks.push('发布已完成但确认丢失：完整成果仍可供既有产品恢复入口读取');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
finally{fs.writeFile=originalWrite;fs.link=originalLink;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,...report}));
