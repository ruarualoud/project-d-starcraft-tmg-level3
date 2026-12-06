from pathlib import Path
import os,json,time
os.umask(0o077)
root=Path(__file__).resolve().parents[1]
downloads=Path('/Users/rualoud/Downloads')
options=[downloads/'r27-tickets.json.gz',downloads/'r27-object-tickets.json']
for _ in range(900):
    d=next((f for f in options if f.is_file() and f.stat().st_size>0),None)
    if d is not None:break
    time.sleep(2)
else:raise SystemExit('No completed scoped ticket download yet')
d.chmod(0o600)
import gzip
raw=d.read_bytes()
if d.suffix=='.gz':raw=gzip.decompress(raw)
assert len(raw)<8000000
t=json.loads(raw)
assert t['key']=='sc-r27-fd35bb94.tar.gpg' and t['bucket']=='sc-backup-test-qlrzr029sk'
assert t['total']==924061649 and len(t['put'])+len(t['saved'])==t['count']
import hashlib
dest=root/'key'/('scoped-ticket-'+hashlib.sha256(raw).hexdigest()[:12]+'.json')
assert not dest.exists()
if d.suffix=='.gz':
    with dest.open('xb') as out:out.write(raw)
    os.rename(d,dest.with_suffix('.json.gz'))
else:os.rename(d,dest)
print(dest)
