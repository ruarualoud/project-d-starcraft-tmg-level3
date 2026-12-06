"""Capture game-authored experiment source not already reachable from GitHub."""
from pathlib import Path as P
from importlib.machinery import SourceFileLoader
import collections,gzip,hashlib,json,os,re,subprocess,sys
u=SourceFileLoader('source_archive',str(P(__file__).resolve().with_name('github-snapshots.py'))).load_module()
root=u.root; m=u.m; r=u.receipts; census=r/'common-census';cs={};sumfiles=0;mapped=[];held=[];hash_to_git={};excluded=collections.Counter();roots=[]
reachable={row.split(b' ',1)[0].decode() for row in u.git('rev-list','--objects','--remotes=origin').splitlines()}
danger=re.compile(rb'"(?:hmacSecret|storeKey|aws_secret_access_key|refresh_token|privateKey)"\s*:\s*"[A-Za-z0-9_+/=-]{20,}"',re.I)
for fp in sorted(census.glob('*.jsonl.gz')):
 meta=fp.with_suffix('').with_suffix('.json')
 if not meta.is_file():continue
 base=json.loads(meta.read_bytes())['root'];p=P(base)
 if len(p.parts)!=2 or p.parts[0]!='build' or not p.name.startswith(('wave4-r','wave4-L-ledger','wave4-luna','wave4-deployment','wave4-offline','wave4-preservation')):continue
 roots.append(base)
 with gzip.open(fp,'rt') as entries:
  for line in entries:
   name,kind,size,h=json.loads(line)
   if kind!='runtime-source-review':continue
   sumfiles+=1
   path=P(name);labels={part.lower() for part in path.parts}
   if not u.allowed(name) or path.suffix not in {'.mjs','.mts','.ts','.tsx','.py','.sh','.swift','.cjs','.jsx','.js'} or size>2_000_000 or labels&{'dist','export','out','compiled','artifacts','reference-mtl-ticket16-audit','deps','externals','ios','android'} or any('webpack' in part or 'site-packages' in part or 'chrome-profile' in part or part.startswith('reference-mtl') for part in labels):
    excluded['derived, dependency or other-source review']+=1;continue
   source=root/base/name; repo_path='recovery/'+base+'/'+name
   if h not in hash_to_git:
    if source.is_symlink() or not source.is_file():held.append([repo_path,'source changed']);continue
    raw=source.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=h:held.append([repo_path,'changed since inventory']);continue
    oid=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    bad=u.pattern.search(raw) or danger.search(raw) or b'\0' in raw
    hash_to_git[h]=(oid,not bad)
   oid,safe=hash_to_git[h]
   if oid in reachable:mapped.append([base+'/'+name,h,oid,'upstream']);continue
   if not safe:held.append([repo_path,'sensitive content review']);continue
   if any(q in name.lower() for q in ('secret','credential','issued-token','.private.','cookie','api-key','apikey','sign-in','session-token')):held.append([repo_path,'restricted source name']);continue
   data=source.read_bytes()
   if hashlib.sha256(data).hexdigest()!=h:held.append([repo_path,'changed while capturing']);continue
   cs[repo_path]=data;mapped.append([base+'/'+name,h,oid,'captured'])
label='ai-run-sources-01'; base='47f4b1d3f15801378c4dc9fbb55128455c21a594'
if cs:
 u.snapshot(label,base,cs,[]);subprocess.run([sys.executable,'-u',str(m/'staging/push-code.py'),label],check=True)
assert not cs or (r/(label+'.git-remote.json')).exists()
out=r/(label+'.coverage.json.gz');tmp=out.with_suffix('.tmp')
with gzip.open(tmp,'wt',compresslevel=1) as f:json.dump({'roots':roots,'entries':mapped,'held':held,'excluded':dict(excluded)},f)
os.replace(tmp,out);summary={'roots':len(roots),'enumerated':sumfiles,'mapped':len(mapped),'alreadyRemote':sum(x[3]=='upstream' for x in mapped),'newPaths':len(cs),'newDistinctBlobs':len({x[1] for x in mapped if x[3]=='captured'}),'held':len(held),'otherReview':dict(excluded)}
u.store(r/(label+'.coverage.json'),summary);print(summary,flush=True)
