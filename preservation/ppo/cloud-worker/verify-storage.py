"""Offline regression for the checkpoint chain, cleanup gate, and lost-heartbeat alarm."""
import json
import os
from pathlib import Path
import sqlite3
import tempfile
import time
from unittest.mock import patch
from checkpoint import stage,encode
from archive_ack import confirm,BATCH
from restore import restore
import alarm

def check():
    with tempfile.TemporaryDirectory(dir=os.environ.get('PAIR_TEST_TMP',Path(__file__).parent)) as temp:
        base=Path(temp); room=base/'fixture';room.mkdir()
        sp=base/'outbox';db=sqlite3.connect(room/'room.sqlite')
        db.executescript('CREATE TABLE sc_rooms(room_id TEXT,state_revision INTEGER);CREATE TABLE sc_public_journal(room_id TEXT,sequence INTEGER,payload_json TEXT);')
        db.execute('INSERT INTO sc_rooms VALUES (?,?)',(room.name,0));db.commit()
        for n in ['authority.json','runtime.json','scope.json','roster-pair.json','behavior-checkpoint.json',room.name+'.seats.private.json']:(room/n).write_bytes(b'{}')
        events=[stage(room,sp,0,'s0','')]
        for rev in (1,2):
            row={'roomId':room.name,'preStateHash':f's{rev-1}','postStateRevision':rev,'postStateHash':f's{rev}','journalHash':f'j{rev}','legalSpaceHash':'menu'}
            db.execute('INSERT INTO sc_public_journal VALUES (?,?,?)',(room.name,rev,encode({'type':'accepted_transition','payload':row})))
            db.execute('UPDATE sc_rooms SET state_revision=?',(rev,));db.commit()
            with (room/'samples.ndjson').open('ab') as f:f.write(encode({'stateRevision':rev-1,'stateHash':f's{rev-1}','legalSpaceHash':'menu'})+b'\n')
            events.append(stage(room,sp,rev,row['postStateHash'],row['journalHash']))
        db.close()
        restored=base/'restored'
        identity=restore([(sp/'queue'/e['file'],e['sha256']) for e in events],restored)
        assert identity['revision']==2 and (restored/'samples.ndjson').read_bytes()==(room/'samples.ndjson').read_bytes()
        for e in events:
            receipt=dict(e,batch=BATCH,lane='A',verified=True,commit='f'*40)
            for bad in [dict(receipt,verified=False),dict(receipt,sha256='a'*64),dict(receipt,lane='B')]:
                try:confirm(sp,'A',e,bad)
                except ValueError:pass
                else:raise AssertionError('invalid receipt accepted')
                assert (sp/'queue'/e['file']).exists()
            first=confirm(sp,'A',e,receipt);second=confirm(sp,'A',e,receipt)
            assert first==second and not (sp/'queue'/e['file']).exists()
        a=base/'alarm';a.mkdir()
        alarm.accept(a,dict(batch=BATCH,lane='B',seq=0,revision=1,kind='completed'))
        alarm.accept(a,dict(batch=BATCH,lane='A',seq=0,revision=1,kind='heartbeat'))
        with patch.object(alarm,'notify',return_value='offline-test') as send,patch.object(alarm.time,'sleep'),patch.object(alarm.time,'time',return_value=time.time()+20):
            alarm.watchdog(a,time.time()-30,time.time()+120,10)
            assert send.call_count==1 and json.loads((a/'A-alarm.json').read_bytes())['code']=='WORKER_LOST'
        return {'openingAndTwoCheckpointsRestored':True,'unverifiedCleanupRejected':True,'duplicateAckIdempotent':True,'lostHeartbeatAlarmCount':1}

if __name__=='__main__':print(json.dumps(check()))

