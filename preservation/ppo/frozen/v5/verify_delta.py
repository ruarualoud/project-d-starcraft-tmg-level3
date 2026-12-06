"""Reconstruct R258 from an existing canonical R257 room plus a checkpoint ZIP."""
import argparse,hashlib,json,os,shutil,sqlite3,sys,zipfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent/'workers'))
from segment_payload import restore_segment
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
p=argparse.ArgumentParser();p.add_argument('baseRoom',type=Path);p.add_argument('archive',type=Path);p.add_argument('destination',type=Path);a=p.parse_args();os.umask(0o077)
assert not a.destination.exists();shutil.copytree(a.baseRoom,a.destination)
with zipfile.ZipFile(a.archive) as z:
    m=json.loads(z.read('checkpoint.json'));assert m['room']==a.destination.name and m['revision']==258
    with (a.destination/'room.sqlite').open('r+b') as f:
        for index,h in m['changed']:
            b=z.read('db/'+str(index));assert hashlib.sha256(b).hexdigest()==h;f.seek(index*m['blockBytes']);f.write(b)
        f.truncate(m['databaseBytes'])
    assert sha(a.destination/'room.sqlite')==m['databaseSha256']
    sample=z.read('sample.ndjson');assert len(sample)==m['sampleSize'] and hashlib.sha256(sample).hexdigest()==m['sampleSha256']
    dest=a.destination/'samples.ndjson';assert dest.stat().st_size==m['sampleOffset']
    with dest.open('ab') as f:f.write(sample)
    restore_segment(z,a.destination,258,sample,m['room'])
with sqlite3.connect((a.destination/'room.sqlite').as_uri()+'?mode=ro',uri=True) as db:assert db.execute('PRAGMA quick_check').fetchall()==[('ok',)] and db.execute('SELECT state_revision FROM sc_rooms WHERE room_id=?',(m['room'],)).fetchone()==(258,)
print(json.dumps({'restoredRevision':258,'databaseSha256':m['databaseSha256'],'sampleSha256':m['sampleSha256'],'segmentArtifactsVerified':True,'passed':True}))
