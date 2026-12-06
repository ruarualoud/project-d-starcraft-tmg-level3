"""Publish the reviewed offline checks and bounded worker client on the existing protection branch."""
import hashlib,json,os,re,subprocess,sys
from datetime import datetime,timezone
from pathlib import Path
w=Path(__file__).resolve().parent;r=w.parent/'receipts/ppo'
repo=w.parents[2]/'starcraft-tmg-level3'
bare=w/'ppo-protection.git';remote=w/'ppo-remote-verify.git';ref='refs/heads/codex/ppo-cloud-preservation-20261207'
parent=json.loads((r/'github-source-holds.json').read_bytes())['commit']
env=dict(os.environ,GIT_ALTERNATE_OBJECT_DIRECTORIES=str(repo/'.git/objects'),GIT_OPTIONAL_LOCKS='0',GIT_INDEX_FILE=str(w/'bounded-tools.index'))
def git(store,*args,data=None):return subprocess.check_output(['git','--git-dir',str(store),*args],env=env,input=data)
url=subprocess.check_output(['git','-C',str(repo),'remote','get-url','origin'],text=True).strip()
assert url in ('git@github.com:ruarualoud/project-d-starcraft-tmg-level3.git','https://github.com/ruarualoud/project-d-starcraft-tmg-level3.git')
names=['hf-seat-transfer.py','probe-fixed-on-worker.py','rolling-intake.py','current-background-status.py','cutover-status.py','deliver.py','finish-source-holds.py','publish-archive-tools.py']
final=sys.argv[1:]==['--final-readback']
assert not sys.argv[1:] or final
label='final-archive-tools' if final else 'archive-tools'
if final:
    parent=json.loads((r/'github-archive-tools.json').read_bytes())['commit']
    names+=['hf-read-results.py','close-wave1-readback.py']
git(bare,'read-tree',parent)
rows=[]
for name in names:
    data=(w/name).read_bytes()
    assert not re.search(rb'(?:hf_[a-zA-Z0-9]{24,}|(?:AKIA|ASIA)[A-Z0-9]{16}|[?&]X-Amz-Signature=[0-9a-f]{32,})',data)
    key='preservation/ppo-cloud-20261207/recovery-source/ppo-migration-tools/'+name
    oid=git(bare,'hash-object','-w','--stdin',data=data).decode().strip()
    git(bare,'update-index','--add','--cacheinfo','100644,'+oid+','+key)
    rows.append(dict(path=key,bytes=len(data),sha256=hashlib.sha256(data).hexdigest()))
tree=git(bare,'write-tree').decode().strip()
dest=w/(label+'.identity.json')
if dest.exists():
    saved=json.loads(dest.read_bytes());assert saved['tree']==tree;commit=saved['commit']
else:
    commit=git(bare,'commit-tree',tree,'-p',parent,data=b'Preserve bounded private archive worker client and verification tools\n').decode().strip()
    dest.write_text(json.dumps(dict(tree=tree,commit=commit)))
tip=git(bare,'ls-remote',url,ref).decode().split()[0]
if tip==parent:git(bare,'push',url,commit+':'+ref)
else:assert tip==commit
git(remote,'fetch','--no-tags',url,ref+':refs/heads/received')
assert git(remote,'rev-parse','refs/heads/received').decode().strip()==commit
for row in rows:
    buf=git(remote,'cat-file','blob',commit+':'+row['path'])
    assert len(buf)==row['bytes'] and hashlib.sha256(buf).hexdigest()==row['sha256']
j=dict(commit=commit,parent=parent,ref=ref,remoteFetchVerified=True,rows=rows,at=datetime.now(timezone.utc).isoformat())
tmp=r/('github-'+label+'.new');tmp.write_text(json.dumps(j,indent=2));tmp.replace(r/('github-'+label+'.json'))
print(commit,len(rows),'remote source blobs checked')
