from pathlib import Path as P
import json,hashlib,subprocess,os,datetime
os.umask(0o077);proj=P.cwd();m=proj/'build/starcraft-storage-migration';r=m/'receipts/ai-new';i=m/'intake/ai-new';b='migration-first-01'
target=i/(b+'.request.json')
if target.exists():raise SystemExit(0)
def read(p):return json.loads(p.read_bytes())
parts=[]
for batch in ['source-rescue-01','working-state-01']:
 cloud=read(r/(batch+'.oss-get.json'));decoded=read(r/(batch+'.oss-restored.json'));assert cloud['fullIndependentGET'] and decoded['decryption'] and decoded['zipCRC'];parts.append({'object':cloud,'restore':decoded})
sc=proj/'starcraft-tmg-level3';code=sc/'packages/skill-production/runtime-projection.mjs';test=sc/'scripts/verify-execution-projection-reuse.mjs';old=read(proj/'build/starcraft-r27-oss-restore-20261206/restore-verified.public.json')
runtime=read(r/'vendor-production-cold.json');assert runtime==read(r/'vendor-production-first.json')
directory=i/'ai-catalog';directory.mkdir(exist_ok=True)
data={'schema':'starcraft-coordinated-archive-v1','plan':'de0a79586fad2c8f56964be1c90623aea6ebf09e','seat':'ai-new','verifiedSourceGroups':['374 Lenovo-only','106 internal-only including recovered Web prior','79 main-tree entries and both frozen overlay loaders'],'room':{'id':old['roomId'],'object':old['object'],'cold':read(r/'r27-current/summary.json')},'objects':parts,'git':read(r/'git-bundle-unpack.json'),'cleanup':read(r/'cleanup-final.json'),'sourceRoot':'StarCraft worktree','regressionFiles':[{'path':str(f.relative_to(sc)),'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'utf8':f.read_text()} for f in (code,test)],'frozen':{'original':'508ff52ab27f7d46238c77bda2141ee9a218458b','r26Copy':'2c3b3671dccedf96e38c9a9aa5869c2b880b7f34','freshChecks':11},'vendor':{'realRuntime':runtime,'concurrent':read(r/'vendor-reuse.json'),'workers':read(r/'vendor-job-isolation.json')},'recoveryFingerprint':read(m/'crypto/key-check.json')['publicFingerprint'],'time':datetime.datetime.now().astimezone().isoformat()}
data['room']['planSkillMemory']=read(r/'r27-current/plan-skill-memory.json')
plain=directory/'manifest.json'
cipher=i/(b+'.json.gpg')
if not plain.exists():
 assert not cipher.exists(), 'original manifest plaintext missing'
 pending=plain.with_suffix('.pending')
 pending.write_text(json.dumps(data,indent=2))
 os.replace(pending,plain)
if not cipher.exists():
 import tempfile
 with tempfile.NamedTemporaryFile(dir=i) as staged:
  subprocess.run(['gpg','--homedir',str(proj/'build/gscm1'),'--batch','--trust-model','always','--recipient-file',str(m/'crypto/recipients.asc'),'--output','-','--encrypt',str(plain)],check=True,stdout=staged)
  staged.flush();os.fsync(staged.fileno());os.link(staged.name,cipher)
probe=subprocess.run(['gpg','--homedir',str(proj/'build/gscm2'),'--batch','--pinentry-mode','loopback','--passphrase-file',str(proj/'build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt',str(cipher)],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,check=True)
assert hashlib.sha256(probe.stdout).digest()==hashlib.sha256(plain.read_bytes()).digest(), 'manifest decrypt mismatch'
src=hashlib.sha256(plain.read_bytes()).hexdigest();sig=hashlib.sha256(cipher.read_bytes()).hexdigest()
target.write_text(json.dumps(dict(plan='de0a7958',seat='ai-new',batch=b,cipherPath=str(cipher),bytes=cipher.stat().st_size,sha256=sig,sourceSHA256=src,objectKey='starcraft/v1/manifests/ai-new/'+b+'/'+sig+'.json.gpg'),indent=2));print('sealed manifest',sig)
