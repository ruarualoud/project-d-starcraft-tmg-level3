"""Preserve original recovery programs after content and credential screening; verify by a separate remote fetch."""
import gzip
import hashlib
import json
import os
import re
import subprocess
from datetime import datetime,timezone
from pathlib import Path
w=Path(__file__).resolve().parent
b=w.parent
r=b/'receipts/ppo'
repo=w.parents[2]/'starcraft-tmg-level3'
bare=w/'ppo-protection.git'
fresh=w/'ppo-remote-verify.git'
ref='refs/heads/codex/ppo-cloud-preservation-20261207'
parent=json.loads((r/'github-protection.json').read_bytes())['commit']
env=dict(os.environ,GIT_ALTERNATE_OBJECT_DIRECTORIES=str(repo/'.git/objects'),GIT_OPTIONAL_LOCKS='0',GIT_INDEX_FILE=str(w/'recovery.index'))
os.umask(0o077)
def git(where,*args,data=None):
    return subprocess.check_output(['git','--git-dir',str(where),*args],input=data,env=env)
def digest(data):return hashlib.sha256(data).hexdigest()
def records(path):return json.loads(path.read_bytes())
roots=records(w/'route-inventory.json')['roots']
with gzip.open(w/'route-files.jsonl.gz','rt') as f:
    files=[(k,n,Path(roots[k])/n) for k,n,size,_ in map(json.loads,f) if Path(n).suffix in ('.sh','.js','.ts','.py','.mjs','.cjs') and k in ('healthy-cloud','healthy-local-readback','healthy-recovery','lenovo-ppo','lenovo-route-scripts','lenovo-inputs','lenovo-cloud')]
for p in sorted(w.glob('*.py'))+sorted(w.glob('*.mjs')):
    files.append(('ppo-migration-tools',p.name,p))
url=subprocess.check_output(['git','-C',str(repo),'remote','get-url','origin'],text=True).strip()
assert url in ('git@github.com:ruarualoud/project-d-starcraft-tmg-level3.git','https://github.com/ruarualoud/project-d-starcraft-tmg-level3.git')
checks=[
 ('account credential',rb'(?:hf_[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{25,}|(?:AKIA|ASIA)[A-Z0-9]{16}|sk-(?:proj-|ant-)?[A-Za-z0-9_-]{22,})'),
 ('embedded private key',rb'-----BEGIN (?:[A-Z ]*PRIVATE KEY|PGP PRIVATE KEY BLOCK)-----'),
 ('signed URL',rb'(?i)(?:[?&](?:X-Amz-Signature|x-oss-signature|Signature)=[a-z0-9_%+/=-]{16,}|https?://[^/\s:]+:[^/\s@]+@)'),
 ('literal secret',rb"""(?i)(?:password|passphrase|(?:secret|access|seat|refresh|session|api|hf|github)[_-]?(?:token|key)|authorization|bearer|cookie)['"]?\s*[:=]\s*['"][^'"]{12,}['"]"""),
 ('opaque embedded data',rb"""['"][a-zA-Z0-9+/=_-]{96,}['"]"""),
 ('opaque bearer',rb'(?i)Bearer [a-zA-Z0-9./_=-]{20,}')]
git(bare,'read-tree',parent)
tracked={}
for row in git(bare,'ls-tree','-rz',parent).split(b'\0'):
    if row:
        bits,n=row.split(b'\t',1)
        mode,kind,oid=bits.decode().split()
        if kind=='blob' and mode!='120000':tracked.setdefault((oid,mode),n.decode())
index=[];excluded=[];updates={}
for root,n,path in sorted(files):
    if path.is_symlink() or not path.is_file():raise RuntimeError('source changed')
    data=path.read_bytes()
    reason=next((key for key,pattern in checks if re.search(pattern,data)),None)
    if not reason and (b'\x00' in data or len(data)>2_500_000):reason='binary or oversized'
    if reason:
        excluded.append(dict(root=root,path=n,bytes=len(data),sha256=digest(data),review=reason));continue
    oid=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
    mode='100755' if data.startswith(b'#!') and path.stat().st_mode & 0o111 else '100644'
    old=tracked.get((oid,mode))
    if old is None:
        old='preservation/ppo-cloud-20261207/recovery-source/'+root+'/'+n
        assert '\n' not in old and ':' not in old and '..' not in Path(old).parts
        assert git(bare,'hash-object','-w','--stdin',data=data).decode().strip()==oid
        updates[old]=(oid,mode)
        tracked[oid,mode]=old
    index.append(dict(root=root,path=n,gitPath=old,sha256=digest(data),bytes=len(data)))
manifest=json.dumps(index,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()+b'\n'
map_path='preservation/ppo-cloud-20261207/recovery-source-map.json'
updates[map_path]=(git(bare,'hash-object','-w','--stdin',data=manifest).decode().strip(),'100644')
entries=b''.join(mode.encode()+b' '+oid.encode()+b'\t'+n.encode()+b'\0' for n,(oid,mode) in sorted(updates.items()))
git(bare,'update-index','-z','--index-info',data=entries)
tree=git(bare,'write-tree').decode().strip()
(w/'recovery-source-review.json').write_text(json.dumps(dict(included=index,excluded=excluded),indent=2))
stamp=w/'recovery-git-identity.json'
if stamp.exists():
    j=records(stamp);assert j['tree']==tree
    commit=j['commit']
else:
    commit=git(bare,'commit-tree',tree,'-p',parent,data=b'Preserve independently reviewed PPO recovery programs and source map\n').decode().strip()
    stamp.write_text(json.dumps(dict(tree=tree,commit=commit)))
tip=git(bare,'ls-remote',url,ref).decode().split()[0]
if tip==parent:git(bare,'push',url,commit+':'+ref)
else:assert tip==commit
git(fresh,'fetch','--no-tags',url,ref+':refs/heads/received')
assert git(fresh,'rev-parse','refs/heads/received').decode().strip()==commit
assert git(fresh,'cat-file','blob',commit+':'+map_path)==manifest
seen={}
for row in index:
    path=row['gitPath']
    if path not in seen:
        content=git(fresh,'cat-file','blob',commit+':'+path)
        seen[path]=(len(content),digest(content))
    assert seen[path]==(row['bytes'],row['sha256'])
proof=dict(repo='ruarualoud/project-d-starcraft-tmg-level3',branch=ref,commit=commit,parent=parent,
           sourcePathsCompared=len(index),distinctRemoteProgramPaths=len(seen),newGitPathsIncludingMap=len(updates),
           quarantinedForReview=len(excluded),fetchVerified=True,mapPath=map_path,at=datetime.now(timezone.utc).isoformat())
(r/'github-recovery-sources.json').write_text(json.dumps(proof,indent=2))
print(commit,len(index),'source paths verified;',len(excluded),'held for private review',flush=True)
