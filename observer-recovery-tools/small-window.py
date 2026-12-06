from common import *
import fcntl,time,io,gzip,tarfile,subprocess,shutil
rr=P/'build/starcraft-storage-migration';i=rr/'intake/old-table-observer';base=B/'old-evidence';proof=rr/'receipts/old-table-observer';quota=4*2**20
def slurp(f):
 buf=bytearray();total=f.stat().st_size
 with f.open('rb',buffering=0) as src:
  while len(buf)<total:
   n=min(262144,total-len(buf));time.sleep(n/quota);v=src.read(n);assert len(v)==n;buf.extend(v)
 return buf
def digest(x):return hashlib.sha256(x).hexdigest()
docMode=len(sys.argv)>1 and sys.argv[1]=='documents'
groups=read(proof/(B.name+'-report-delivery-request.json'))['rawGroups'] if docMode else {}
for case in list(groups) if docMode else ['original-player2','original-observer-frozen']:
 batch=B.name+('-wave1-' if docMode else '-old-')+case;dest=i/(batch+'.tar.gz.gpg');req=i/(batch+'.request.json')
 with (rr/'locks/healthy-read-window.lock').open('a') as sl,(B/(case+'-stage.guard')).open('a') as guard:
  fcntl.flock(sl,fcntl.LOCK_EX);fcntl.flock(guard,fcntl.LOCK_EX)
  if docMode:
   mapping={str(Path(f).relative_to(W)):slurp(Path(f)) for f in groups[case]['files']}
  else:
   m=base/(case+'.manifest.json');raw=slurp(m);mapping={case+'.manifest.json':raw}
   for v in json.loads(raw):
    if Path(v['path']).name=='host.private.json':continue
    for hx in v['chunks']:
     n='chunks/'+hx[:2]+'/'+hx[2:]
     if n not in mapping:mapping[n]=slurp(base/n)
  entries=[[p,len(v),digest(v)] for p,v in sorted(mapping.items())]
  mdata=json.dumps(entries,separators=(',',':')).encode();mh=digest(mdata)
  already=[(f,read(f)) for f in i.glob('*.request.json')];match=[(p,z) for p,z in already if z.get('privateManifestSha256')==mh]
  if match:
   assert len(match)==1;rp,z=match[0];c=Path(z['cipherPath']);assert digest(slurp(c))==z['sha256'];print(case,'reused',flush=True);continue
  assert not req.exists() and not dest.exists()
  assert shutil.disk_usage(B).free>650*2**20+3*sum(len(x) for x in mapping.values())
  with dest.open('xb') as out:
   proc=subprocess.Popen(['gpg','--batch','--no-options','--homedir',str(B/'public-recipient-gnupg'),'--no-auto-key-locate','--no-tty','--compress-algo','none','--recipient-file',str(rr/'crypto/recipients.asc'),'--encrypt','--output','-'],stdin=subprocess.PIPE,stdout=out,stderr=subprocess.DEVNULL)
   with gzip.GzipFile(fileobj=proc.stdin,mode='wb',compresslevel=1,mtime=0) as gz:
    with tarfile.open(fileobj=gz,mode='w|',format=tarfile.PAX_FORMAT) as tar:
     for p,v in [*sorted(mapping.items()),('archive-sha256.json',mdata)]:
      e=tarfile.TarInfo(p);e.size=len(v);e.mode=0o600;tar.addfile(e,io.BytesIO(v))
   proc.stdin.close();assert proc.wait()==0
  sha=digest(slurp(dest));assert not any(v.get('sha256')==sha for _,v in already)
  dump(req,{'plan':'de0a7958','seat':'old-table-observer','batch':batch,'batchId':batch,'category':('wave1-' if docMode else 'old-')+case,'cipherPath':str(dest),'cipherSha256':sha,'sha256':sha,'bytes':dest.stat().st_size,'cipherBytes':dest.stat().st_size,'manifestPrefix':'starcraft/v1/manifests/old-table-observer/','privateManifestSha256':mh,'entries':len(entries),'request':'private OSS PUT, independent GET, decrypt and verify archive-sha256.json','rateLimitReadBytesPerSecond':quota,'deduplicatedSourcesAndCipher':True});print(case,len(entries),dest.stat().st_size,flush=True)
