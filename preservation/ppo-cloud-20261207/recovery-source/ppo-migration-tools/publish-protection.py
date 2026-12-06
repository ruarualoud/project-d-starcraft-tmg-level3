"""Publish one reviewed branch, then fetch and compare its new remote blobs."""
from pathlib import Path
from datetime import datetime,timezone
import json,os,re,subprocess
w=Path(__file__).resolve().parent;repo=w.parents[2]/'starcraft-tmg-level3';bare=w/'ppo-protection.git'
j=json.loads((w/'git-selection.json').read_bytes());tree=(w/'protect-tree.txt').read_text().strip()
url=subprocess.check_output(['git','-C',str(repo),'remote','get-url','origin'],text=True).strip()
assert url in ('git@github.com:ruarualoud/project-d-starcraft-tmg-level3.git','https://github.com/ruarualoud/project-d-starcraft-tmg-level3.git')
base=j['base'];ref=j['branch'];assert ref=='refs/heads/codex/ppo-cloud-preservation-20261207'
env=dict(os.environ,GIT_ALTERNATE_OBJECT_DIRECTORIES=str(repo/'.git/objects'),GIT_OPTIONAL_LOCKS='0')
def git(g,*args,data=None):return subprocess.check_output(['git','--git-dir',str(g),*args],input=data,env=env)
dest=w/'git-pushed-commit.txt'
if dest.is_file():commit=dest.read_text().strip()
else:
 commit=git(bare,'commit-tree',tree,'-p',base,data=b'Preserve PPO collection source, frozen encoder overlays and cloud workers\n').decode().strip()
 dest.write_text(commit+'\n')
assert git(bare,'rev-parse',commit+'^{tree}').decode().strip()==tree
remote=git(bare,'ls-remote',url,ref).decode().strip()
if remote:assert remote.split()[0]==commit
else:git(bare,'push',url,commit+':'+ref)
fresh=w/'ppo-remote-verify.git'
if not fresh.is_dir():subprocess.run(['git','init','--bare','-q',str(fresh)],check=True)
# The new tree, commit and delta blobs are absent in the shared source object database.
# Use the verified base only for negotiation and fetch the branch back into this fresh object store.
git(fresh,'update-ref','refs/heads/check-base',base)
git(fresh,'fetch','--no-tags',url,ref+':refs/heads/received')
actual=git(fresh,'rev-parse','refs/heads/received').decode().strip()
assert actual==commit and git(fresh,'rev-parse',commit+'^{tree}').decode().strip()==tree
import hashlib
for path,v in j['changed'].items():
 raw=git(fresh,'cat-file','blob',commit+':'+path)
 assert hashlib.sha256(raw).hexdigest()==v['sha256'] and len(raw)==v['bytes']
for p in j['deletedOwnedPaths']:assert not git(fresh,'ls-tree',commit,'--',p)
proof=dict(at=datetime.now(timezone.utc).isoformat(),repo='ruarualoud/project-d-starcraft-tmg-level3',ref=ref,
           base=base,commit=actual,tree=tree,changedFiles=len(j['changed']),newSourceBytes=sum(v['bytes'] for v in j['changed'].values()),
           deletions=j['deletedOwnedPaths'],remoteFetchVerified=True,blobsIndividuallyCompared=len(j['changed']),
           scope='separate recovery branch; staged code and source documentation, no raw account credentials, room DBs, samples or weights')
(w.parent/'receipts/ppo/github-protection.json').write_text(json.dumps(proof,indent=2))
print(actual,len(j['changed']),'remote blobs verified')
