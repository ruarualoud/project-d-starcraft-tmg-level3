"""Finish the interrupted remote fetch verification with a single cat-file process."""
import hashlib
import json
import os
import subprocess
from datetime import datetime, timezone
from pathlib import Path
w=Path(__file__).resolve().parent
r=w.parent/'receipts/ppo'
repo=w.parents[2]/'starcraft-tmg-level3'
fresh=w/'ppo-remote-verify.git'
ref='refs/heads/codex/ppo-cloud-preservation-20261207'
get=lambda p:json.loads(p.read_bytes())
proof=get(w/'recovery-git-identity.json')
commit=proof['commit']
parent=get(r/'github-protection.json')['commit']
url=subprocess.check_output(['git','-C',str(repo),'remote','get-url','origin'],text=True).strip()
assert url in ('git@github.com:ruarualoud/project-d-starcraft-tmg-level3.git','https://github.com/ruarualoud/project-d-starcraft-tmg-level3.git')
env=dict(os.environ,GIT_ALTERNATE_OBJECT_DIRECTORIES=str(repo/'.git/objects'),GIT_OPTIONAL_LOCKS='0')
args=['git','--git-dir',str(fresh)]
def git(*words):return subprocess.check_output(args+list(words),env=env)
assert git('ls-remote',url,ref).decode().split()[0]==commit
git('fetch','--no-tags',url,ref+':refs/heads/received')
assert git('rev-parse','refs/heads/received').decode().strip()==commit
assert git('rev-parse',commit+'^').decode().strip()==parent
assert git('rev-parse',commit+'^{tree}').decode().strip()==proof['tree']
path='preservation/ppo-cloud-20261207/recovery-source-map.json'
rows=json.loads(git('cat-file','blob',commit+':'+path))
source=get(w/'recovery-source-review.json')
assert rows==source['included']
verified={}
with subprocess.Popen(args+['cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,env=env) as proc:
    for row in rows:
        name=row['gitPath']
        if name not in verified:
            assert '\n' not in name
            proc.stdin.write((commit+':'+name+'\n').encode());proc.stdin.flush()
            oid,kind,size=proc.stdout.readline().split()
            assert kind==b'blob' and int(size)<=2500000
            raw=proc.stdout.read(int(size))
            assert proc.stdout.read(1)==b'\n'
            verified[name]=(len(raw),hashlib.sha256(raw).hexdigest())
        assert verified[name]==(row['bytes'],row['sha256'])
    proc.stdin.close();assert proc.wait()==0
out=dict(repo='ruarualoud/project-d-starcraft-tmg-level3',branch=ref,commit=commit,parent=parent,
         sourcePathsCompared=len(rows),distinctRemoteProgramPaths=len(verified),quarantinedForReview=len(source['excluded']),
         fetchVerified=True,mapPath=path,at=datetime.now(timezone.utc).isoformat())
tmp=r/'github-recovery-sources.new';tmp.write_text(json.dumps(out,indent=2));tmp.replace(r/'github-recovery-sources.json')
print('verified',commit,len(rows),len(verified),flush=True)
