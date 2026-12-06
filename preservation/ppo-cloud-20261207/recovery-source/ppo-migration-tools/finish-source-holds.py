"""Publish the two remaining recovery programs once their long literals match verified local directories."""
import hashlib,json,os,re,subprocess
from pathlib import Path
from datetime import datetime,timezone
w=Path(__file__).resolve().parent;r=w.parent/'receipts/ppo';project=w.parents[2]
get=lambda p:json.loads(p.read_bytes())
base=get(r/'github-recovery-sources.json')['commit']
rows=get(r/'source-hold-review.json')['rows'];roots=get(w/'route-inventory.json')['roots']
assert len(rows)==20 and sum(x['verifiedPreviouslyTracked'] for x in rows)==18
local=w/'ppo-protection.git';fresh=w/'ppo-remote-verify.git';repo=project/'starcraft-tmg-level3'
env=dict(os.environ,GIT_ALTERNATE_OBJECT_DIRECTORIES=str(repo/'.git/objects'),GIT_OPTIONAL_LOCKS='0',GIT_INDEX_FILE=str(w/'source-holds.index'))
def git(store,*args,data=None):return subprocess.check_output(['git','--git-dir',str(store),*args],env=env,input=data)
url=subprocess.check_output(['git','-C',str(repo),'remote','get-url','origin'],text=True).strip()
assert url in ('git@github.com:ruarualoud/project-d-starcraft-tmg-level3.git','https://github.com/ruarualoud/project-d-starcraft-tmg-level3.git')
ref=get(r/'github-recovery-sources.json')['branch']
git(local,'read-tree',base);db={}
for x in rows:
 if x['verifiedPreviouslyTracked']:continue
 src=Path(roots[x['root']])/x['path'];data=src.read_bytes()
 assert hashlib.sha256(data).hexdigest()==x['sha256']
 hits=re.findall(rb"""['"]([A-Za-z0-9+/=_-]{96,})['"]""",data)
 assert len(hits)==1
 d=Path(hits[0].decode())
 assert d.is_relative_to(project/'build/starcraft-ppo-readback-qV3EygBg') and d.is_dir()
 dst='preservation/ppo-cloud-20261207/recovery-source/'+x['root']+'/'+x['path']
 db[dst]=data
for name in ('hf-read-results.py','resume-r446-background.py','verify-protected-recovery.py'):
 src=w/name
 db['preservation/ppo-cloud-20261207/recovery-source/ppo-migration-tools/'+name]=src.read_bytes()
for key,data in db.items():
 oid=git(local,'hash-object','-w','--stdin',data=data).decode().strip()
 git(local,'update-index','--add','--cacheinfo','100644,'+oid+','+key)
tree=git(local,'write-tree').decode().strip()
cache=w/'finish-source-holds.identity.json'
if cache.exists():
 j=get(cache);assert j['tree']==tree;commit=j['commit']
else:
 commit=git(local,'commit-tree',tree,'-p',base,data=b'Preserve reviewed local-path recovery scripts and bounded archive utilities\n').decode().strip()
 cache.write_text(json.dumps(dict(commit=commit,tree=tree)))
tip=git(local,'ls-remote',url,ref).decode().split()[0]
if tip==base:git(local,'push',url,commit+':'+ref)
else:assert tip==commit
git(fresh,'fetch','--no-tags',url,ref+':refs/heads/received')
assert git(fresh,'rev-parse','refs/heads/received').decode().strip()==commit
verified=[]
for n,d in db.items():
 raw=git(fresh,'cat-file','blob',commit+':'+n);assert raw==d
 verified.append(dict(path=n,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw)))
j=dict(commit=commit,parent=base,previouslyCovered=18,newlyResolved=2,heldSourcePathsRemaining=0,remoteFetchVerified=True,
       files=verified,at=datetime.now(timezone.utc).isoformat())
tmp=r/'github-source-holds.new';tmp.write_text(json.dumps(j,indent=2));tmp.replace(r/'github-source-holds.json')
print('verified',commit,len(verified),'files; 20/20 source holds covered')
