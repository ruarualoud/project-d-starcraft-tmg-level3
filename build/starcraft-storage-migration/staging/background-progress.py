"""Summarize archived or staged ciphertext locally; this command performs no network I/O."""
import collections,datetime,json,os,re,tempfile,fcntl
from pathlib import Path
root=Path(__file__).resolve().parents[1]
receipts=root/'receipts';out=receipts/'background-progress.json'
lock=(receipts/'background-progress.lock').open('a')
fcntl.flock(lock,fcntl.LOCK_EX)
def read(f):return json.loads(f.read_bytes())
objects={};errors=[]
def identify(row):
 h=row.get('sha256') or row.get('cipherSHA256') or row.get('cipherSha256')
 n=row.get('bytes')
 if not isinstance(h,str) or not re.fullmatch('[a-fA-F0-9]{64}',h) or not isinstance(n,int) or n < 0:raise ValueError('invalid object identity')
 return h.lower(),n
def record_hf(s,rows):
 for b,j in rows:
  if not (j.get('fullGetVerified') and re.fullmatch('[a-f0-9]{40}',str(j.get('commit'))) and j.get('repo')=='rualoud/starcraftai' and j.get('path')):continue
  h,n=identify(j)
  if h in objects and n==objects[h]['bytes'] and b in objects[h]['batches'] and h in j['path']:
   objects[h]['verified'].append('HF')
  else:errors.append(s+'/'+b+' HF identity mismatch')
seats=sorted(x.name for x in (root/'intake').iterdir() if x.is_dir())
for s in seats:
 d=root/'intake'/s
 for f in sorted([*d.glob('*.request.json'),*d.glob('*.hf-request.json')]):
  a=read(f);h,n=identify(a);b=a['batch'];v=objects.setdefault(h,dict(seat=s,bytes=n,batches=[],verified=[],stage=False,ossStage=False,parts=0,returnedPieces=0))
  if v['bytes']!=n:raise ValueError('different sizes for identical hash')
  if b not in v['batches']:v['batches'].append(b)
  if 'request' not in v or not f.name.endswith('.hf-request.json'):
   v.update(request=str(f.relative_to(root)),objectKey=a.get('objectKey') or 'starcraft/v1/objects/'+h,remoteSource=bool(a.get('remoteOnly')))
for s in seats:
 d=receipts/s
 for f in d.glob('*.oss-get.json'):
  j=read(f);h,n=identify(j)
  if (h not in objects or not j.get('fullIndependentGET') or n!=objects[h]['bytes'] or j.get('downloadedBytes')!=n
      or j.get('bucket')!='sc-backup-test-qlrzr029sk' or j.get('region')!='oss-cn-hangzhou' or j.get('objectKey')!=objects[h]['objectKey']):errors.append(f.name);continue
  objects[h]['verified'].append('OSS')
 for f in d.glob('*.upload-confirmed.json'):
  j=read(f);h=j.get('sourceCipherSha256')
  if (h in objects and j.get('batch') in objects[h]['batches'] and j.get('bytes')==objects[h]['bytes']
      and j.get('remoteHEAD')==200 and j.get('etag') and j.get('bucket')=='sc-backup-test-qlrzr029sk'
      and j.get('region')=='oss-cn-hangzhou' and j.get('objectKey')=='starcraft/v1/objects/'+h):
   objects[h]['ossStage']=True
 f=d/'hf-fixed-results.json'
 if f.is_file():
  record_hf(s,read(f).items())
 for fixed in d.glob('*.hf-fixed.json'):
  item=read(fixed);record_hf(s,[(item['batch'],item)])
 if s=='ppo' and (d/'route-cutover.json').is_file():
  private=read(d/'route-cutover.json')['privateHF']
  j=private.get('gameB',{})
  if j.get('fullGetVerified') and j.get('visibleExactPaths')==2:
   record_hf(s,[('ppo-original-game-b-r136',dict(j,repo=private['repo'],commit=j['fixedCommit']))])
 for f in (d/'hf-transfers').glob('*.staging.json'):
  j=read(f);h,n=identify(j)
  if h in objects and n==objects[h]['bytes'] and (j.get('http') in (200,201,204) or j.get('verifiedExisting') is True):objects[h]['stage']=True
for h,v in objects.items():
 if 'OSS' in v['verified']:continue
 ledger=root/'cloud-io'/(h+'-ledger')
 if not ledger.is_dir():continue
 sets=collections.defaultdict(dict)
 for f in ledger.glob('????????????????-*.json'):
  a=read(f)
  if len(a)!=3:continue
  sets[f.name.split('-')[0]][a[0]]=a[2]
 v['parts']=max((sum(g.values()) for g in sets.values()),default=0)
 v['returnedPieces']=len(list(ledger.glob('get-*.json')))
def summarize(rows):
 res={k:{'objects':0,'bytes':0} for k in ('registered','verified','stagedOnly','incompleteOrWaiting','ossVerified','hfVerified')}
 for a in rows:
  sels=['registered']
  if 'HF' in a['verified']:sels+=['hfVerified']
  if 'OSS' in a['verified']:sels+=['verified','ossVerified']
  elif a['ossStage']:sels+=['stagedOnly']
  else:sels+=['incompleteOrWaiting']
  for k in sels:res[k]['objects']+=1;res[k]['bytes']+=a['bytes']
 return res
old=read(out) if out.exists() else None
doc={'asOf':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),'basis':'Unique ciphertext SHA-256 in current six-seat intake. Full independent read required. Earlier baseline and historical unregistered source data separate.','totals':summarize(objects.values()),'seats':{s:summarize(v for v in objects.values() if v['seat']==s) for s in seats},'pending':[{'seat':v['seat'],'batches':v['batches'],'bytes':v['bytes'],'staged':v['stage'],'receivedUploadPartBytes':v['parts']} for v in objects.values() if not v['verified']],'warnings':errors,'volumeFreeBytes':os.statvfs(root).f_bavail*os.statvfs(root).f_frsize,'desktopPolicy':'Background CLI or cloud worker only. No user desktop or clipboard access.','keyStorage':'Lenovo cancelled. Recovery secret still verified on Mac only.'}
doc['basis']='Hangzhou private OSS only; a matching full remote GET is required. Code mirrors and HF do not satisfy this objective.'
doc['objectiveVersion']=2
doc['pending']=[{'seat':v['seat'],'batches':v['batches'],'bytes':v['bytes'],'sha256':h,'request':v['request'],'objectKey':v['objectKey'],'remoteSource':v['remoteSource'],'staged':v['ossStage'],'hfCopyVerified':'HF' in v['verified'],'historicalAcknowledgedPartBytes':v['parts']} for h,v in objects.items() if 'OSS' not in v['verified']]
if old and old.get('objectiveVersion')==2:doc['sinceLastSnapshot']={k:{unit:val-old['totals'][k][unit] for unit,val in c.items()} for k,c in doc['totals'].items()}
def publish(path,contents):
 with tempfile.NamedTemporaryFile(mode='w',dir=path.parent,delete=False) as fp:
  fp.write(contents);fp.flush();os.fsync(fp.fileno())
 os.replace(fp.name,path)
doc['partialReceipts']={'objects':sum(bool(v['parts']) for v in objects.values() if 'OSS' not in v['verified']),
                        'bytes':sum(v['parts'] for v in objects.values() if 'OSS' not in v['verified'])}
doc['priorR27']=read(root.parent/'starcraft-r27-oss-restore-20261206/restored-files.public.json')['cipherBytes']
doc['firstFiveMeasuredRelease']=read(receipts/'ai-new/cleanup-final.json')['volumeAvailableDelta']
publish(out,json.dumps(doc,indent=2,ensure_ascii=False))
queue={'asOf':doc['asOf'],'bucket':'sc-backup-test-qlrzr029sk','region':'oss-cn-hangzhou','basis':doc['basis'],'pendingDistinctObjects':len(doc['pending']),'pendingBytes':sum(j['bytes'] for j in doc['pending']),'jobs':doc['pending']}
publish(receipts/'oss-primary-backlog.json',json.dumps(queue,indent=2,ensure_ascii=False))
names={'ai-new':'AI 新表和公共资料','old-table-observer':'旧表和 Wave1 战报','ppo':'PPO','wave3':'Wave3 人人实测','wave4-web':'Wave4 Web','search':'对抗搜索'}
t=doc['totals']
lines=['# StarCraft 杭州 OSS 迁移与本机空间','',doc['asOf'],'',
       f"本批 {t['registered']['objects']} 个不同密文包中，杭州 OSS 已完整验回 {t['verified']['objects']} 个，共 {t['verified']['bytes']:,} 字节。待在 OSS 验回 {queue['pendingDistinctObjects']} 个，共 {queue['pendingBytes']:,} 字节。",
       f"另有已实际恢复的 r27 原房 {doc['priorR27']:,} 字节。首批五项清理前后卷面实测释放 {doc['firstFiveMeasuredRelease']:,} 字节，本机当前可用 {doc['volumeFreeBytes']:,} 字节。",'',
       '| 资料 | 登记 | OSS 已验回 | OSS 已传齐待验 | OSS 在传或待传 | OSS 已验回 MB |','|---|---:|---:|---:|---:|---:|']
for seat,row in doc['seats'].items():
 lines.append(f"| {names.get(seat,seat)} | {row['registered']['objects']} | {row['verified']['objects']} | {row['stagedOnly']['objects']} | {row['incompleteOrWaiting']['objects']} | {row['verified']['bytes']/1e6:.2f} |")
lines+=['',f"已有 GitHub 代码及 {t['hfVerified']['objects']} 个 HF 已验副本继续提供恢复来源。统计只读本机回执。历史资料继续盘点，整仓范围另计。"]
src=receipts/'ai-new/closed-runtime-code-coverage.json'
if src.is_file():
 s=read(src);lines+=['',f"GitHub 已覆盖 {s['roots']} 个 AI 实验目录中的 {s['paths']:,} 条源码路径，本次补推 {s['newlyPublishedPaths']} 条。"]
historical=receipts/'ai-new/common-census/summary.json'
if historical.is_file():
 c=read(historical);lines.append(f"公共历史目录盘点进度为 {c['rootsDone']}/{c['rootsPlanned']}。")
images=receipts/'old-table-observer/wave1-854-hf-member-verification.json'
if images.is_file():
 i=read(images);lines.append(f"两份旧战报的 {i['verifiedImages']} 张图已完成逐图核对，云端验回 {i['ciphertextBytes']:,} 字节，本机本次新增下载 {i['newLocalDownloadBytes']} 字节。")
cleanup=receipts/'readback-13-release.json'
preflight=receipts/'readback-13-preflight.json'
if cleanup.is_file():
 c=read(cleanup);lines.append(f"第二批已移除 {c['removed']} 个临时回读件。移除前 APFS 独占 {c['exclusiveBytes']:,} 字节，操作前后卷面可用空间变化 {c['volumeDelta']:+,} 字节。")
elif preflight.is_file():
 c=read(preflight);lines.append(f"第二批 {len(c['files'])} 个临时回读件已预检，APFS 独占 {c['exclusiveBytes']:,} 字节，等待清理授权。")
publish(out.with_suffix('.md'),'\n'.join(lines)+'\n')
print(doc['asOf'],doc['totals'], 'unmatched receipts',errors);print([(s,v['verified']['objects'],v['registered']['objects']) for s,v in doc['seats'].items()])
