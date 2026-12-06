import datetime
import json
import sqlite3
import subprocess
import sys
import time
from contextlib import closing
from pathlib import Path

from choice_quality import summarize, read_uri

root, local, review = map(Path,sys.argv[1:4])
jobs=json.loads((local/'live-collectors.public.json').read_bytes())
def directory(job):
    return local/'campaign-games-active'/job['job']/job['room']
def save(name,value):
    with (review/name).open('x') as out:json.dump(value,out,indent=2)
def terminal(job):
    r=job['room'];p=directory(job)
    if (p/'failure.public.json').is_file():return None
    with closing(sqlite3.connect(read_uri(p),uri=True,timeout=5)) as db:
        db.execute('BEGIN')
        n,at=db.execute('SELECT state_revision,updated_at_audit FROM sc_rooms WHERE room_id=?',(r,)).fetchone()
        data=db.execute('SELECT payload_json FROM sc_public_journal WHERE room_id=? AND sequence=?',(r,n+1)).fetchone()
    signed=json.loads(data[0])['payload']
    result=p/'result.public.json'
    if not any(e.get('terminal') is True or e['type'] in ('game_ended','mission_game_ended') for e in signed['events']):
        if not result.is_file():return None
        complete=json.loads(result.read_bytes())
        if complete.get('terminated') is not True or complete.get('truncated') is not False:return None
        assert complete['finalStateHash']==signed['postStateHash'] and complete['acceptedJournal']==n
    assert signed['roomId']==r and signed['postStateRevision']==n and signed['refereeSignature']
    return {'room':r,'mode':job['mode'],'revision':n,'receiptHash':signed['journalHash'],'stateHash':signed['postStateHash'],
        'headAuditTime':at,'terminalEvents':[e['type'] for e in signed['events']],'detectedAt':datetime.datetime.now().astimezone().isoformat(),'trainingTruth':False}
if '--probe' in sys.argv[4:]:
    print(json.dumps([{'room':j['room'],'nativeTerminal':bool(terminal(j))} for j in jobs]));sys.exit(0)
marker=review/'first-native-terminal.public.json'
if not marker.is_file():
    while True:
        seen=[]
        for job in jobs:
            try:
                record=terminal(job)
            except (sqlite3.OperationalError, FileNotFoundError):
                continue
            if record:seen.append(record)
        if seen:
            note=min(seen,key=lambda t:(t['headAuditTime'],t['room']));save(marker.name,note);break
        time.sleep(45)
note=json.loads(marker.read_bytes());job=next(j for j in jobs if j['room']==note['room']);p=directory(job)
# The native receipt can precede the sample and final rollout on disk.
while not (p/'result.public.json').is_file():time.sleep(30)
final=json.loads((p/'result.public.json').read_bytes())
assert final['terminated'] is True and final['truncated'] is False
assert final['acceptedJournal']==note['revision'] and final['finalStateHash']==note['stateHash']
if not (review/'first-complete-choice-quality.public.json').exists():
    row=summarize(p);assert row['committed']==note['revision'] and row['receiptHash']==note['receiptHash']
    save('first-complete-choice-quality.public.json',row)
print('natural terminal',note['room'],note['revision'],flush=True)
while not (p.parent/'verification.public.json').is_file():time.sleep(45)
if not (review/'first-game-training-quality.public.json').is_file():
    subprocess.run(['nice','-n','15','node',str(review/'training-signal.mjs'),str(root),str(p),job['mode'],str(review)],check=True)
