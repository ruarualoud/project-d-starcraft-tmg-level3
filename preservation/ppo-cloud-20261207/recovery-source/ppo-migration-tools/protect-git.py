"""Build the reviewed PPO code delta from the frozen source parent without checking out a worktree."""
from collections import Counter
import hashlib,io,json,os,re,subprocess,tarfile,zipfile
from pathlib import Path,PurePosixPath
w=Path(__file__).resolve().parent
project=w.parents[2];repo=project/'starcraft-tmg-level3';ext=Path('/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3')
bare=w/'ppo-protection.git';os.umask(0o077)
base='ea0e75fe872e8b5a7613dc2b0a6e74ee1ebc6fd2'
remoteBase='c5dfb121157d44aa3fd00f9551e85a942cc1f576'
branch='refs/heads/codex/ppo-cloud-preservation-20261207'
env=dict(os.environ,GIT_ALTERNATE_OBJECT_DIRECTORIES=str(repo/'.git/objects'),GIT_OPTIONAL_LOCKS='0',
         GIT_INDEX_FILE=str(w/'ppo-protection.index'))
def run(args,**kw):return subprocess.run(args,stdout=subprocess.PIPE,check=True,**kw).stdout
def git(*args,stdin=None):return run(['git','--git-dir',str(bare),*args],env=env,input=stdin)
def h(data):return hashlib.sha256(data).hexdigest()
if not bare.exists():run(['git','init','-q','--bare',str(bare)])
git('merge-base','--is-ancestor',base,remoteBase)
git('read-tree',base)
tree={}
for line in git('ls-tree','-rz',base).split(b'\0'):
 if line:
  meta,path=line.split(b'\t',1);mode,typ,oid=meta.decode().split()
  tree[path.decode()]=(mode,oid)
secret_patterns={
 'private-key':rb'-----BEGIN (?:[A-Z ]*PRIVATE KEY|PGP PRIVATE KEY BLOCK)-----',
 'account-token':rb'(?:hf_[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{25,}|(?:AKIA|ASIA)[A-Z0-9]{16}|sk-(?:proj-|ant-)?[A-Za-z0-9_-]{22,})',
 'signed-capability':rb'(?:[?&](?:X-Amz-Signature|x-oss-signature|Signature)=[a-zA-Z0-9_%+/=-]{16,}|AWS4-HMAC-SHA256 Credential=[A-Z0-9]{12,})',
 'literal-credential':rb'(?i)(?:AWS_SECRET_ACCESS_KEY|HF_TOKEN|GITHUB_TOKEN|accessToken|seatToken|refreshToken|secret_access_key|sessionToken)[\x22\x27]?\s*[:=]\s*[\x22\x27]([A-Za-z0-9+/._=-]{20,})[\x22\x27]'}
allowed_suffix={'.py','.mjs','.js','.ts','.tsx','.sh','.md','.diff','.patch','.cjs'}
owned=re.compile(r'(?:^|[\-_/])(?:ppo|muzero)(?:[\-_/\.]|$)',re.I)
sourceMap=json.loads(next((w/'source-batch/manifests').glob('*.json')).read_bytes())['entries']
ownedNames={r['relative'].removeprefix('starcraft-tmg-level3/') for r in sourceMap if r['group']=='工作树内容变更'}
changed={};excluded={};deleted=[];scanned={}
def add(path,data,source,executable=False):
 s=PurePosixPath(path);assert not s.is_absolute() and '..' not in s.parts
 assert all(not k.startswith('._') for k in s.parts)
 hits=[label for label,pat in secret_patterns.items() if re.search(pat,data)]
 if hits:excluded[path]={'reason':'credential screen','categories':hits};return
 if b'\0' in data:excluded[path]={'reason':'non-text source'};return
 mode=tree.get(path,('100755' if executable and data.startswith(b'#!') else '100644',''))[0]
 blob=git('hash-object','-w','--stdin',stdin=data).strip().decode()
 scanned[path]=h(data)
 if (mode,blob)==tree.get(path):return
 git('update-index','--add','--cacheinfo',mode,blob,path)
 changed[path]=dict(source=source,bytes=len(data),sha256=h(data),blob=blob,mode=mode)
for item in (w/'owned-tree-status.bin').read_bytes().split(b'\0'):
 if not item:continue
 entry=item.decode();path=entry[3:];s=PurePosixPath(path)
 if any(part.startswith('._') for part in s.parts) or path.startswith(('vendor/','build/','.git/')):continue
 if not (path in ownedNames or owned.search(path)):continue
 if s.suffix not in allowed_suffix or ('evidence' in s.parts):
  excluded[path]={'reason':'data/evidence or shared runtime state retained outside Git'};continue
 if 'D' in entry[:2]:
  if path in tree:git('update-index','--force-remove','--',path);deleted.append(path)
  continue
 p=ext/path
 if p.is_symlink() or not p.is_file():raise ValueError('unexpected owned source type')
 add(path,p.read_bytes(),'PPO source worktree',os.access(p,os.X_OK))
cloud=project/'build/starcraft-cloud-selfplay-20261205-pair01'
for p in sorted(cloud.iterdir()):
 if p.is_file() and not p.is_symlink() and p.suffix in {'.py','.mjs','.sh'}:
  add('preservation/ppo/cloud-worker/'+p.name,p.read_bytes(),'original bounded cloud scripts',os.access(p,os.X_OK))
for vers,source in [('v5','r258-v5-source.zip'),('v6','r271-v6-source.zip')]:
 with zipfile.ZipFile(cloud/source) as z:
  data=z.read('segment/runtime-overlay.tar.gz')
 with tarfile.open(fileobj=io.BytesIO(data)) as tar:
  for x in tar:
   p=PurePosixPath(x.name)
   if x.isfile() and (p.suffix in allowed_suffix or p.name in {'SHA256SUMS','BASE-RUNTIME-SHA256SUMS','config.template.json'}):
    add('preservation/ppo/frozen/'+vers+'/'+str(p),tar.extractfile(x).read(),'authenticated cloud source overlay '+vers,bool(x.mode&0o111))
for f in (w/'r319-recovery').rglob('*'):
 if f.is_file() and f.suffix in allowed_suffix:add('preservation/ppo/frozen/r319/'+f.relative_to(w/'r319-recovery').as_posix(),f.read_bytes(),'HF fixed R319 maintenance')
for f in sorted(w.iterdir()):
 if f.is_file() and f.suffix in {'.py','.mjs'} and f.name not in {'protect-git.py'}:
  add('preservation/ppo/migration/'+f.name,f.read_bytes(),'PPO migration checks and transfer utilities')
report={'branch':branch,'base':base,'remoteReachabilityWitness':remoteBase,'changed':changed,'deletedOwnedPaths':deleted,'excluded':excluded,'scannedSources':scanned,'workingTreeModified':False}
(w/'git-selection.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
print('changed',len(changed),'deleted',len(deleted),'screened',len(scanned),'credential-screen exceptions',[(k,v['categories']) for k,v in excluded.items() if 'categories' in v])
t=git('write-tree').strip().decode()
(w/'protect-tree.txt').write_text(t+'\n')
