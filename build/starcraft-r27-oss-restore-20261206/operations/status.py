from pathlib import Path
import datetime,json,os,tempfile,fcntl
p=Path(__file__).resolve().parents[1]
f=p/'transfer-state.public.json'
lock=(p/'operations/status.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX)
s=json.loads(f.read_bytes())
groups=[d for d in p.glob('transfer-*') if d.is_dir()]
assert len(groups)<=1
if groups:
 d=groups[0]
 rows=[json.loads(q.read_bytes()) for q in d.glob('upload-*.json')]
 dr=[json.loads(q.read_bytes()) for q in d.glob('download-*.json')]
 s['multipart']={'confirmedParts':len(rows),'totalParts':879,'confirmedBytes':sum(r['bytes'] for r in rows),'objectCompleted':(d/'completed.json').is_file(),'downloadedRanges':len(dr),'downloadedBytes':sum(r['bytes'] for r in dr),'cloudRoundTripVerified':(p/'oss-roundtrip.public.json').is_file()}
 s['recordedAt']=datetime.datetime.now().astimezone().isoformat(timespec='seconds')
 with tempfile.NamedTemporaryFile('w',dir=p,prefix='transfer-state-',suffix='.tmp',delete=False) as out:
  json.dump(s,out,indent=2,ensure_ascii=False);out.write('\n');out.flush();os.fsync(out.fileno())
 os.replace(out.name,f)
 print(s['recordedAt'],s['multipart'])
