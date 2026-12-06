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
  a=read(f);h,n=identify(a);b=a['batch'];v=objects.setdefault(h,dict(seat=s,bytes=n,batches=[],verified=[],stage=False,parts=0,returnedPieces=0))
  if v['bytes']!=n:raise ValueError('different sizes for identical hash')
  v['batches'].append(b)
for s in seats:
 d=receipts/s
 for f in d.glob('*.oss-get.json'):
  j=read(f);h,n=identify(j)
  if h not in objects or not j.get('fullIndependentGET') or n!=objects[h]['bytes'] or j.get('downloadedBytes')!=n:errors.append(f.name);continue
  objects[h]['verified'].append('OSS')
 for f in d.glob('*.upload-confirmed.json'):
  j=read(f);h=j.get('sourceCipherSha256')
  if (h in objects and j.get('batch') in objects[h]['batches'] and j.get('bytes')==objects[h]['bytes']
      and j.get('remoteHEAD')==200 and j.get('etag') and j.get('bucket')=='sc-backup-test-qlrzr029sk'
      and j.get('region')=='oss-cn-hangzhou' and j.get('objectKey')=='starcraft/v1/objects/'+h):
   objects[h]['stage']=True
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
 if v['verified']:continue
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
  if a['verified']:sels+=['verified']+(['ossVerified'] if 'OSS' in a['verified'] else [])+(['hfVerified'] if 'HF' in a['verified'] else [])
  elif a['stage']:sels+=['stagedOnly']
  else:sels+=['incompleteOrWaiting']
  for k in sels:res[k]['objects']+=1;res[k]['bytes']+=a['bytes']
 return res
old=read(out) if out.exists() else None
doc={'asOf':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).isoformat(timespec='seconds'),'basis':'Unique ciphertext SHA-256 in current six-seat intake. Full independent read required. Earlier baseline and historical unregistered source data separate.','totals':summarize(objects.values()),'seats':{s:summarize(v for v in objects.values() if v['seat']==s) for s in seats},'pending':[{'seat':v['seat'],'batches':v['batches'],'bytes':v['bytes'],'staged':v['stage'],'receivedUploadPartBytes':v['parts']} for v in objects.values() if not v['verified']],'warnings':errors,'volumeFreeBytes':os.statvfs(root).f_bavail*os.statvfs(root).f_frsize,'desktopPolicy':'Background CLI or cloud worker only. No user desktop or clipboard access.','keyStorage':'Lenovo cancelled. Recovery secret still verified on Mac only.'}
if old:doc['sinceLastSnapshot']={k:{unit:val-old['totals'][k][unit] for unit,val in c.items()} for k,c in doc['totals'].items()}
def publish(path,contents):
 with tempfile.NamedTemporaryFile(mode='w',dir=path.parent,delete=False) as fp:
  fp.write(contents);fp.flush();os.fsync(fp.fileno())
 os.replace(fp.name,path)
doc['partialReceipts']={'objects':sum(bool(v['parts']) for v in objects.values() if not v['verified']),
                        'bytes':sum(v['parts'] for v in objects.values() if not v['verified'])}
publish(out,json.dumps(doc,indent=2,ensure_ascii=False))
names={'ai-new':'AI 新表和公共资料','old-table-observer':'旧表和 Wave1 战报','ppo':'PPO','wave3':'Wave3 人人实测','wave4-web':'Wave4 Web','search':'对抗搜索'}
t=doc['totals']
lines=['# StarCraft 六席迁移','',doc['asOf'],'',
       f"已登记 {t['registered']['objects']} 个不同密文包，已从目的地完整读回并校验 {t['verified']['objects']} 个（{t['verified']['bytes']:,} 字节）。",
       f"其中杭州 OSS {t['ossVerified']['objects']} 个，私有 Hugging Face {t['hfVerified']['objects']} 个。另有 {t['stagedOnly']['objects']} 个已收到整包上传确认，正在等目的地验回。",'',
       '| 资料 | 登记 | 已验回 | 已传齐待验 | 在传或待传 | 已验回 MB |','|---|---:|---:|---:|---:|---:|']
for seat,row in doc['seats'].items():
 lines.append(f"| {names.get(seat,seat)} | {row['registered']['objects']} | {row['verified']['objects']} | {row['stagedOnly']['objects']} | {row['incompleteOrWaiting']['objects']} | {row['verified']['bytes']/1e6:.2f} |")
lines+=['',f"未整包验回的对象中，{doc['partialReceipts']['objects']} 个已有 OSS 分片回执，共 {doc['partialReceipts']['bytes']:,} 字节。",
        '','统计使用本机已有回执，不产生公网下载。表内字节按密文 SHA-256 去重。本机加密暂存仍归入待传。此前单独验过的 r27 原房、GitHub 代码和正在盘点的历史资料单列。']
src=receipts/'ai-new/closed-runtime-code-coverage.json'
if src.is_file():
 s=read(src);lines+=['',f"GitHub 已覆盖 {s['roots']} 个 AI 实验目录中的 {s['paths']:,} 条源码路径，本次补推 {s['newlyPublishedPaths']} 条。"]
historical=receipts/'ai-new/common-census/summary.json'
if historical.is_file():
 c=read(historical);lines.append(f"公共历史目录盘点进度为 {c['rootsDone']}/{c['rootsPlanned']}。")
images=receipts/'old-table-observer/wave1-854-hf-member-verification.json'
if images.is_file():
 i=read(images);lines.append(f"两份旧战报的 {i['verifiedImages']} 张图已完成逐图核对，云端验回 {i['ciphertextBytes']:,} 字节，本机本次新增下载 {i['newLocalDownloadBytes']} 字节。")
publish(out.with_suffix('.md'),'\n'.join(lines)+'\n')
print(doc['asOf'],doc['totals'], 'unmatched receipts',errors);print([(s,v['verified']['objects'],v['registered']['objects']) for s,v in doc['seats'].items()])
