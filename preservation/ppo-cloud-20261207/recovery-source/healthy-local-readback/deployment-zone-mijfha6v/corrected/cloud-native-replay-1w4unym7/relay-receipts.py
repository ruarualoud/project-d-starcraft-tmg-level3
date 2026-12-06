"""Publish the A outbox via B, reusing bytes only when A's size and SHA-256 match."""
import argparse,json,os,sys,tempfile,time
from pathlib import Path
p=argparse.ArgumentParser()
for k in ('kit','scope','outbox','checkpoints','results'):p.add_argument('--'+k,required=True)
a=p.parse_args();sys.path.insert(0,str(Path(a.kit).resolve()))
from private_hub import Hub,digest
hub=Hub('rualoud/starcraftai',a.scope,'A')
rows=json.loads(Path(a.outbox).read_text()); root=Path(a.checkpoints); out=Path(a.results);out.mkdir(parents=True,exist_ok=True)
for row in rows:
    r=row['revision'];assert r in range(31,43)
    target=out/f'r{r}.json'
    if target.is_file():
        prev=json.loads(target.read_bytes())
        assert prev['blobSha256']==row['blobSha256'] and prev['checkpointHash']==row['checkpointHash']
        continue
    # Cross-lane deduplication: accept only the exact bytes measured by A.
    src=next((f for f in root.glob(f'worker-*/r{r}.json.gz') if f.stat().st_size==row['bytes'] and digest(f.read_bytes())==row['blobSha256']),None)
    if src is None:continue
    raw=src.read_bytes();started=time.time()
    commit,fresh=hub.save(row,raw)
    recovered,entry=hub.restore(r,commit)
    assert digest(recovered)==row['blobSha256']
    assert entry=={k:row[k] for k in ('revision','stateHash','journalHash','checkpointHash')}
    end=time.time()
    result=dict(revision=r,commit=commit,newAReceipt=fresh,blobSha256=row['blobSha256'],checkpointHash=entry['checkpointHash'],
                bytes=len(raw),relayBeganUtc=started,relayEndedUtc=end,archiveAndVerifySeconds=end-started,
                aFinishedToHfAckSeconds=end-row['stepEndedUtc'],mode='reuse_same_sha256_bytes')
    with tempfile.NamedTemporaryFile('w',dir=out,delete=False) as fh:
        json.dump(result,fh);fh.flush();os.fsync(fh.fileno())
    os.replace(fh.name,target)
    print('A_STORED',r,commit,flush=True)
