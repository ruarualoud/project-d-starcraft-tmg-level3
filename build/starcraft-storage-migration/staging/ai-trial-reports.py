import collections,hashlib,json,os,subprocess,tempfile,zipfile,datetime,re
from pathlib import Path as P
root=P.cwd();m=root/'build/starcraft-storage-migration';i=m/'intake/ai-new';r=m/'receipts/ai-new';batch='ai-trial-public-20261207';request=i/(batch+'.hf-request.json')
os.umask(0o077)
if request.exists():raise SystemExit(0)
reject=re.compile(rb'-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|sk-(?:proj-)?[A-Za-z0-9_-]{28,}|hf_[A-Za-z0-9]{28,}|(?:OSSAccessKeyId|X-Amz-Signature)=|"(?:privateKey|hmacSecret|storeKey|accessToken|refreshToken)"\s*:\s*"[^"]{16,}"',re.I)
roots=sorted(p for p in (root/'build').glob('wave4-*') if p.is_dir() and (p.name.startswith(('wave4-r3-','wave4-r23-','wave4-r14-','wave4-r17-','wave4-r18-','wave4-r20-','wave4-r21-','wave4-r26-','wave4-r27-'))))
rows=[];kept=set();held=[];cipher=i/(batch+'.zip.gpg')
with tempfile.TemporaryFile(dir=m/'staging') as plain:
 with zipfile.ZipFile(plain,'w',compression=zipfile.ZIP_DEFLATED) as z:
  for base in roots:
   for d,dirs,files in os.walk(base,followlinks=False):
    dirs[:]=[x for x in dirs if x not in {'.git','node_modules','vendor','profiles','browser-profile','Downloads','secrets','key','snapshots'} and not (P(d)/x).is_symlink()]
    for n in sorted(files):
     if not n.endswith('.public.json') and n not in {'result.md','REPORT.md'}:continue
     f=P(d)/n
     if f.is_symlink() or not f.is_file(): continue
     data=f.read_bytes()
     if reject.search(data):held.append(str(f.relative_to(root)));continue
     if n.endswith('.json'):json.loads(data)
     h=hashlib.sha256(data).hexdigest();rows.append(dict(path=str(f.relative_to(root)),bytes=len(data),sha256=h))
     if h not in kept:z.writestr('data/'+h,data);kept.add(h)
  raw=json.dumps(dict(schema=1,project='StarCraft',entries=rows),ensure_ascii=False,separators=(',',':')).encode();z.writestr('manifest.json',raw)
 assert rows;plain.seek(0);ph=hashlib.file_digest(plain,'sha256').hexdigest();plain.seek(0)
 with tempfile.NamedTemporaryFile(dir=i) as output:
  subprocess.run(['gpg','--homedir',str(root/'build/gscm1'),'--batch','--trust-model','always','--recipient-file',str(m/'crypto/recipients.asc'),'--output','-','--encrypt'],stdin=plain,stdout=output,check=True);output.flush();os.fsync(output.fileno());os.link(output.name,cipher)
h=hashlib.sha256(cipher.read_bytes()).hexdigest()
with tempfile.TemporaryFile(dir=m/'staging') as check:
 subprocess.run(['gpg','--homedir',str(root/'build/gscm2'),'--batch','--pinentry-mode','loopback','--passphrase-file',str(root/'build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt',str(cipher)],stdout=check,stderr=subprocess.DEVNULL,check=True);check.seek(0);assert hashlib.file_digest(check,'sha256').hexdigest()==ph;check.seek(0)
 with zipfile.ZipFile(check) as z:
  assert z.testzip() is None and all(hashlib.sha256(z.read('data/'+h)).hexdigest()==h for h in kept)
doc={'seat':'ai-new','batch':batch,'category':'encrypted public experiment reports','cipherPath':str(cipher),'bytes':cipher.stat().st_size,'sha256':h,'plainSha256':ph,'memberCount':len(rows),'distinctContent':len(kept),'dataset':'rualoud/starcraftai','objectPath':'migration/ai-new/'+h+'.zip.gpg','requiredVisibility':'private','localVerified':True}
request.write_text(json.dumps(doc,indent=2));(r/(batch+'.source-map.json')).write_text(json.dumps({'rows':rows,'held':held},ensure_ascii=False));print(batch,doc['bytes'],len(rows),len(kept))
