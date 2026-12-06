"""Generate a recoverable SQLite checkpoint as changed blocks plus the new signed sample."""
import hashlib
import json
import os
import shutil
import sqlite3
import sys
import tempfile
import time
import zipfile
from contextlib import closing
from pathlib import Path

BLOCK = 256 * 1024

def digest(data):
    return hashlib.sha256(data).hexdigest()

def file_sha(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for buf in iter(lambda:f.read(1024*1024),b''): h.update(buf)
    return h.hexdigest()

def encode(value):
    return json.dumps(value,sort_keys=True,separators=(',',':')).encode()

def atomic(path,data):
    tmp=path.with_suffix('.partial')
    with tmp.open('wb') as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp,path)

def stage(room, spool, revision, state_hash, receipt_hash):
    spool.mkdir(parents=True,exist_ok=True)
    for child in ('queue','acks'):
        (spool/child).mkdir(exist_ok=True)
    if os.environ.get('PAIR_RECOVERY_ATTEMPT'):
        from recovery_io import wait_capacity
        wait_capacity(spool, Path(os.environ['PAIR_RECOVERY_ATTEMPT']), float(os.environ['PAIR_RECOVERY_DEADLINE']))
    else:
        until=time.monotonic()+480
        while True:
            if (spool.parent/'archive-failure.json').exists():
                raise RuntimeError('archive worker stopped; unacknowledged files retained')
            queued=list((spool/'queue').glob('*.zip'))
            try:
                size=sum(p.stat().st_size for p in queued)
            except FileNotFoundError:
                continue
            if len(queued)<8 and size<256*1024**2 and shutil.disk_usage(spool).free>=512*1024**2:
                break
            if time.monotonic()>=until:
                raise TimeoutError('checkpoint queue stalled')
            time.sleep(2)
    head_file=spool/'head.json'
    prior=json.loads(head_file.read_bytes()) if head_file.exists() else {}
    if prior.get('room',room.name)!=room.name or prior.get('revision',-1)!=revision-1:
        raise ValueError('checkpoint room or revision diverged')
    base=f'r{revision:06d}'
    artifact=spool/'queue'/(base+'.zip')
    receipt=spool/'queue'/(base+'.json')
    if artifact.exists() or receipt.exists():
        raise ValueError('checkpoint already staged; inspect durable outbox before resuming')
    with tempfile.TemporaryDirectory(dir=spool) as tmp:
        temp=Path(tmp)
        dbpath=temp/'snapshot.sqlite'
        with closing(sqlite3.connect((room/'room.sqlite').resolve().as_uri()+'?mode=ro',uri=True,timeout=10)) as live, closing(sqlite3.connect(dbpath)) as db:
            live.backup(db)
            db.execute('PRAGMA journal_mode=DELETE')
            if db.execute('PRAGMA quick_check').fetchall()!=[('ok',)]:
                raise ValueError('SQLite integrity check failed')
            current=db.execute('SELECT state_revision FROM sc_rooms WHERE room_id=?',(room.name,)).fetchone()
            if current!=(revision,):raise ValueError('SQLite snapshot revision mismatch')
            public=None
            for (raw,) in db.execute('SELECT payload_json FROM sc_public_journal WHERE room_id=? ORDER BY sequence DESC',(room.name,)):
                event=json.loads(raw)
                if event['type']=='accepted_transition':
                    public=event['payload']
                    break
            if revision==0 and public is not None:raise ValueError('opening already contains actions')
            if revision and (not public or (public['roomId'],public['postStateRevision'],public['postStateHash'],public['journalHash'])!=(room.name,revision,state_hash,receipt_hash)):
                raise ValueError('signed receipt mismatch')
        offset=prior.get('sampleOffset',0)
        sample=b''
        if revision:
            with (room/'samples.ndjson').open('rb') as stream:
                stream.seek(offset)
                sample=stream.readline()
                record=json.loads(sample)
                if not sample.endswith(b'\n') or stream.read(1) or (record['stateRevision'],record['stateHash'],record['legalSpaceHash'])!=(revision-1,public['preStateHash'],public['legalSpaceHash']):
                    raise ValueError('signed sample mismatch')
        file=temp/'checkpoint.zip'
        chunks=[]
        whole=hashlib.sha256()
        previous=prior.get('chunks',[])
        meta={'schema':1,'room':room.name,'revision':revision,'stateHash':state_hash,'receiptHash':receipt_hash,
              'previousFileSha256':prior.get('archiveSha'),'sampleOffset':offset,'sampleSize':len(sample),
              'sampleSha256':digest(sample),'databaseBytes':dbpath.stat().st_size,'blockBytes':BLOCK,'changed':[],'metadata':{}}
        with zipfile.ZipFile(file,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=3) as z, dbpath.open('rb') as src:
            for i,chunk in enumerate(iter(lambda:src.read(BLOCK),b'')):
                h=digest(chunk)
                chunks.append(h)
                whole.update(chunk)
                if i>=len(previous) or previous[i]!=h:
                    z.writestr(f'db/{i}',chunk)
                    meta['changed'].append([i,h])
            meta['databaseSha256']=whole.hexdigest()
            z.writestr('sample.ndjson',sample)
            if revision==0:
                for name in ('authority.json','runtime.json','scope.json','roster-pair.json','behavior-checkpoint.json',room.name+'.seats.private.json'):
                    item=room/name
                    meta['metadata'][name]=file_sha(item)
                    z.write(item,'initial/'+name)
            from segment_payload import add_segment
            add_segment(z,room,revision,sample)
            z.writestr('checkpoint.json',encode(meta))
        sha=file_sha(file)
        job={'revision':revision,'kind':'checkpoint','room':room.name,'sha256':sha,'size':file.stat().st_size,
             'file':artifact.name,'stateHash':state_hash,'receiptHash':receipt_hash,'previousFileSha256':meta['previousFileSha256']}
        os.replace(file,artifact)
        atomic(head_file,encode({'room':room.name,'revision':revision,'chunks':chunks,'archiveSha':sha,'sampleOffset':offset+len(sample)}))
        atomic(receipt,encode(job))
    return job

if __name__=='__main__':
    room,spool,rev,state,receipt=sys.argv[1:]
    print(json.dumps(stage(Path(room),Path(spool),int(rev),state,receipt)))

