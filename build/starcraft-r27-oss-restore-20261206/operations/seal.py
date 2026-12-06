from pathlib import Path
import hashlib, json, os, secrets, subprocess, tarfile
os.umask(0o077)
work=Path(__file__).resolve().parents[1]
project=work.parents[1]
owned=project/'build/wave4-r27-fire-direction-20261206'
saved=owned/'maintenance-r27'
proof=json.loads((saved/'verified-backup.json').read_bytes())
archive=saved/proof['name']
with archive.open('rb') as f: digest=hashlib.file_digest(f,'sha256').hexdigest()
assert digest==proof['sha256']=='fd35bb946cbd20e8a9da94f9d5ceb3c11e20258bd04cccf50469d966bf7ad767'
assert archive.stat().st_size==921872967
key=work/'key/r27-openpgp.passphrase'
if not key.exists():
 with key.open('x') as f: f.write(secrets.token_urlsafe(32)+'\n');f.flush();os.fsync(f.fileno())
assert key.stat().st_mode&0o077==0 and len(key.read_bytes().strip())==43
payload=[(saved/f,'maintenance-r27/'+f) for f in (proof['name'],'verified-backup.json','files.sha256.private.json','recover.py','verify-checkpoint.mjs')]
payload.extend([(owned/'snapshots','fire-direction/snapshots'),(owned/'apply-snapshot.mjs','fire-direction/apply-snapshot.mjs'),(project/'build/wave4-r21-shade-target-20261206/deployment-r27.png','reference/deployment-r27.png')])
cmd=['gpg','--no-options','--homedir',str(project/'build/gr27'),'--batch','--no-tty','--no-symkey-cache','--pinentry-mode','loopback','--passphrase-file',str(key)]
final=work/'envelope'/'sc-r27-fd35bb94.tar.gpg'
assert not final.exists()
tmp=work/'sealing-ff1c089a.partial'
with tmp.open('wb') as out,subprocess.Popen(cmd+['--cipher-algo','AES256','--force-ocb','--compress-algo','none','--symmetric','--output','-'],stdin=subprocess.PIPE,stdout=out) as p:
 with tarfile.open(fileobj=p.stdin,mode='w|') as tar:
  for file,name in payload:tar.add(file,arcname=name)
 p.stdin.close()
 if p.wait()!=0:raise SystemExit('OpenPGP sealing failed')
 out.flush();os.fsync(out.fileno())
with tmp.open('rb') as f: cd=hashlib.file_digest(f,'sha256').hexdigest()
os.rename(tmp,final)
data={'name':final.name,'cipherBytes':final.stat().st_size,'cipherSHA256':cd,'archiveBytes':archive.stat().st_size,'archiveSHA256':digest,'encryption':'OpenPGP AES-256 OCB, GnuPG','keyStoredOutsideEnvelope':True,'includedRoots':[n for _,n in payload]}
(work/'sealed.public.json').write_text(json.dumps(data,indent=2))
print(json.dumps({k:v for k,v in data.items() if k!='includedRoots'}))
