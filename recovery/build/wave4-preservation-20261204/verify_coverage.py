from audit_preserved import *
import zipfile
lanes=['source','core','primary-seats','other-seat-dbs','L-experiment','rooms','context','remainder','auxiliary']
records={}
for lane in lanes:
 for l in (dest/(lane+'.jsonl')).open():
  r=json.loads(l)
  if r['path'] in records:
   rr=records[r['path']]
   if (rr['sha'],rr['size'])!=(r['sha'],r['size']):raise ValueError('Conflicting bytes for '+r['path'])
  records[r['path']]=r
raw={n:(s,t) for n,s,t in map(json.loads,(dest/'room-files-at-restart.inventory').open())}
missing=sorted(raw.keys()-records.keys())
changed=[n for n,(s,t) in raw.items() if n in records and (s,t)!=(records[n]['size'],records[n]['mtime'])]
verified=0;bad=[];logical=0
for n,r in records.items():
 try:
  h=hashlib.sha256();size=0
  for x in r['chunks']:
   b=zlib.decompress((store/x[:2]/x[2:]).read_bytes())
   if hashlib.sha256(b).hexdigest()!=x:raise ValueError('chunk mismatch')
   h.update(b);size+=len(b)
  if h.hexdigest()!=r['sha'] or size!=r['size']:raise ValueError('file mismatch')
  logical+=size;verified+=1
 except Exception as e:bad.append(dict(path=n,error=str(e)))
rooms={}
for n in raw:
 m=re.search('/rooms/(authored-[0-9a-f]{40})/',n)
 if m:
  k=m.group(1);stat=rooms.setdefault(k,dict(expected=0,backedUp=0))
  stat['expected']+=1;stat['backedUp']+=int(n in records)
rep=dict(verified=verified,totalPaths=len(records),totalBytes=logical,roomTreeFiles=len(raw),roomTreeBytes=sum(s for s,t in raw.values()),missing=missing,changedDuringBackup=changed,readBackErrors=bad,roomDirectories=rooms)
(dest/'verified-backup.json').write_text(json.dumps(rep,indent=1))
print({k:(len(v) if isinstance(v,(list,dict)) else v) for k,v in rep.items()},flush=True)
