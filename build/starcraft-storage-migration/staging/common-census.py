"""Inventory historical StarCraft data on the healthy Mac. Never traverse mounts or credential stores."""
import os,sys,json,stat,gzip,hashlib,time,collections,datetime
from pathlib import Path as P
root=P.cwd();sc=root/'starcraft-tmg-level3';m=root/'build/starcraft-storage-migration';out=m/'receipts/ai-new/common-census';out.mkdir(exist_ok=True);os.umask(0o077)
device=root.stat().st_dev; inode_cache={};counts={};errors={};excluded=collections.Counter()
skip={'node_modules','.git','.cache','__pycache__','.expo','.turbo','.vite','DerivedData','Pods','Cache','Code Cache','GPUCache','Crashpad','ShaderCache','playwright-browsers','ms-playwright','GrShaderCache','pnpm-store','Default','Network','gnupg','private-gnupg','credentials','user-data-dir','chrome-profile','browser-profile'}
secrets={'Cookies','Cookies-journal','Login Data','Web Data','Local State','.npmrc','.netrc','credentials','credentials.json','auth.json','token','token.json','api-key','apikey','keychain','keychain-db','session.token'}
source_ext={'.mjs','.js','.cjs','.jsx','.ts','.tsx','.mts','.sh','.py','.swift','.rb','.go','.c','.cc','.h','.rs','.css','.html'}
def classify(p):
 n=p.name.lower(); parts=[x.lower() for x in p.parts]
 if p.name in secrets or n.startswith('.env') and 'example' not in n or n.endswith(('.passphrase','.p12','.pfx','.pem','.keychain-db')) or any(t in n for t in ('keychain','access-token','access_token','cloud-ticket','session-cookie','api-key','api_key','private-key')):return 'local-secret'
 if p.suffix.lower() in source_ext:return 'runtime-source-review' if p.suffix.lower()!='.html' else 'html-review'
 if n.endswith('.public.json') or n in ('report.md','result.md') or n.endswith(('.parquet','.safetensors','.npz')):return 'hf-review'
 if n.endswith(('.zip','.tar','.gz','.tgz','.zst','.gpg','.7z','.bz2','.pack','.bundle','.img','.dmg')):return 'archive-inspect'
 if n.endswith(('.png','.jpeg','.jpg','.webp','.pdf','.gif','.mp4','.webm','.svg')):return 'media-review'
 return 'private-data-review'
def slot(path):
 rel=path.relative_to(root).as_posix();return hashlib.sha256(rel.encode()).hexdigest()[:16]
def scan(path):
 key=slot(path);rel=path.relative_to(root).as_posix();report=out/(key+'.json');fin=out/(key+'.jsonl.gz');temp=out/(key+'.in-progress')
 if report.exists() and fin.exists():return json.loads(report.read_bytes())
 classes=collections.defaultdict(lambda:[0,0]);skip_here=collections.Counter();failed=[];count=0
 with gzip.open(temp,'wt',encoding='utf-8',compresslevel=1) as z:
  for dp,dirs,files in os.walk(path,followlinks=False,onerror=lambda e: failed.append([getattr(e,'filename',None),type(e).__name__])):
   parent=P(dp);kept=[]
   for sub in dirs:
    p=parent/sub
    if sub in skip or sub.startswith(('dsh-execution-projections','dsh-runtime-v')) or 'browser-profile' in sub.lower() or 'user-data-dir' in sub.lower() or sub.lower() in ('chrome-user-data','key','keys','secrets','chromium-profile','keyring'):
     skip_here[sub]+=1;continue
    try:
     s=p.lstat()
     if stat.S_ISLNK(s.st_mode) or s.st_dev!=device:skip_here['link-or-other-volume']+=1;continue
    except OSError as e:failed.append([str(p.relative_to(path)),type(e).__name__]);continue
    kept.append(sub)
   dirs[:]=kept
   for n in files:
    p=parent/n
    try:
     st=p.lstat()
     if not stat.S_ISREG(st.st_mode) or st.st_dev!=device:continue
     keyhash=(st.st_dev,st.st_ino,st.st_size,st.st_mtime_ns); c=classify(p)
     h=inode_cache.get(keyhash)
     if c=='local-secret':h=None
     elif h is None:
      with p.open('rb') as f:h=hashlib.file_digest(f,'sha256').hexdigest()
      after=p.stat()
      if (after.st_dev,after.st_ino,after.st_size,after.st_mtime_ns)!=keyhash:failed.append([p.relative_to(path).as_posix(),'changed while hashing']);continue
      if len(inode_cache)>110000:inode_cache.clear()
      inode_cache[keyhash]=h
     z.write(json.dumps([p.relative_to(path).as_posix(),c,st.st_size,h],ensure_ascii=False,separators=(',',':'))+'\n');classes[c][0]+=1;classes[c][1]+=st.st_size;count+=1
    except OSError as e:failed.append([p.relative_to(path).as_posix(),type(e).__name__])
 os.replace(temp,fin);j=dict(root=rel,files=count,classes=classes,skipDirectories=skip_here,errors=failed,stamp=datetime.datetime.now().astimezone().isoformat());t=report.with_suffix('.tmp');t.write_text(json.dumps(j,ensure_ascii=False));os.replace(t,report);return j
def candidates():
 prior=json.loads((root/'build/starcraft-r27-oss-restore-20261206/migration-inventory.public.json').read_bytes());groups=[]
 for v in prior['groups']:
  p=root/v['root']
  if p.parent==root/'build' and p.name.startswith('wave4-') and p.name!='wave4-v31-live-volume-20261205':groups.append(p)
 for w in [sc,*sorted((sc/'.worktrees').iterdir())]:
  if not w.is_dir() or w.is_symlink():continue
  for n in ('build','output','evidence','imports','tmp'):
   p=w/n
   if p.is_dir():groups.append(p)
 for n in ['starcraft-android-shell','starcraft-tmg-local']:
  p=root/n
  if p.is_dir():groups.append(p)
 return list(dict.fromkeys(groups))
jobs=candidates();(out/'scope.json').write_text(json.dumps([p.relative_to(root).as_posix() for p in jobs],ensure_ascii=False));covered=[]
for p in jobs:
 data=scan(p);covered.append(data);c=collections.defaultdict(lambda:[0,0])
 for item in covered:
  for name,(num,b) in item['classes'].items():c[name][0]+=num;c[name][1]+=b
 summary={'rootsDone':len(covered),'rootsPlanned':len(jobs),'classes':c,'fileErrors':sum(len(x['errors']) for x in covered),'status':'completed' if len(covered)==len(jobs) else 'in-progress','clock':datetime.datetime.now().astimezone().isoformat()}
 t=out/'summary.tmp';t.write_text(json.dumps(summary,ensure_ascii=False,indent=2));os.replace(t,out/'summary.json')
 if len(covered)%8==0 or len(covered)==len(jobs):print('roots',len(covered),'/',len(jobs),flush=True)
