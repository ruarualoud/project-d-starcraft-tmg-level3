"""Restore a verified ordered chain into a new room directory, then check its SQLite head."""
import hashlib
import json
import sqlite3
import sys
import tempfile
import zipfile
from contextlib import closing
from pathlib import Path
from checkpoint import BLOCK,digest,file_sha

def restore(entries,destination):
    if not entries or destination.exists():raise ValueError('need an ordered chain and a fresh destination')
    with tempfile.TemporaryDirectory(dir=destination.parent) as temp:
        room=Path(temp)/'room';room.mkdir()
        dbpath=room/'room.sqlite';samples=room/'samples.ndjson'
        previous=None;room_id=None
        for revision, (archive,sha) in enumerate(entries):
            if file_sha(archive)!=sha:raise ValueError('archive SHA mismatch')
            with zipfile.ZipFile(archive) as z:
                m=json.loads(z.read('checkpoint.json'))
                if revision==0:room_id=m['room']
                if (m['schema'],m['blockBytes'],m['revision'],m['previousFileSha256'],m['room'])!=(1,BLOCK,revision,previous,room_id):raise ValueError('checkpoint chain mismatch')
                if revision==0 and set(m['metadata'])!={'authority.json','runtime.json','scope.json','roster-pair.json','behavior-checkpoint.json',room_id+'.seats.private.json'}:raise ValueError('metadata set mismatch')
                for name,h in m['metadata'].items():
                    if Path(name).name!=name or revision!=0:raise ValueError('invalid metadata path')
                    content=z.read('initial/'+name)
                    if digest(content)!=h:raise ValueError('metadata checksum mismatch')
                    (room/name).write_bytes(content)
                with dbpath.open('r+b' if dbpath.exists() else 'w+b') as db:
                    for i,h in m['changed']:
                        if type(i)!=int or i<0 or i*BLOCK>=m['databaseBytes']:raise ValueError('invalid database offset')
                        block=z.read('db/'+str(i))
                        if len(block)!=min(BLOCK,m['databaseBytes']-i*BLOCK) or digest(block)!=h:raise ValueError('database block mismatch')
                        db.seek(i*BLOCK);db.write(block)
                    db.truncate(m['databaseBytes'])
                if file_sha(dbpath)!=m['databaseSha256']:raise ValueError('restored database mismatch')
                line=z.read('sample.ndjson')
                if len(line)!=m['sampleSize'] or digest(line)!=m['sampleSha256']:raise ValueError('restored sample mismatch')
                with samples.open('ab') as f:
                    if f.tell()!=m['sampleOffset']:raise ValueError('sample prefix mismatch')
                    f.write(line)
                from segment_payload import restore_segment
                restore_segment(z,room,revision,line,room_id)
                previous=sha
        with closing(sqlite3.connect(dbpath.resolve().as_uri()+'?mode=ro',uri=True)) as db:
            if db.execute('PRAGMA quick_check').fetchall()!=[('ok',)] or db.execute('SELECT state_revision FROM sc_rooms WHERE room_id=?',(room_id,)).fetchone()!=(len(entries)-1,):raise ValueError('restored SQLite head mismatch')
        room.rename(destination)
    return {'room':room_id,'revision':len(entries)-1,'stateHash':m['stateHash'],'receiptHash':m['receiptHash'],'sha256':previous}

if __name__=='__main__':
    manifest,destination=map(Path,sys.argv[1:])
    entries=[(manifest.parent/r['file'],r['sha256']) for r in json.loads(manifest.read_bytes())]
    print(json.dumps(restore(entries,destination)))

