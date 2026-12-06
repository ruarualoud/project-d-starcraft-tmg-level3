from pathlib import Path as P
import os,json,subprocess,hashlib
os.umask(0o077);m=P(__file__).resolve().parents[1];proj=m.parents[1];p=m/'receipts/wave3/236-index.oss-get.json';r=json.loads(p.read_bytes());sha='6199cb168ef90ce6527dad7c064f0c7328d31311f1589ddffd4327a865b00911'
assert r['fullIndependentGET'] and r['objectKey']=='starcraft/v1/objects/'+sha and r['bytes']==1036 and r['bucket']=='sc-backup-test-qlrzr029sk'
a=json.loads((m/'intake/wave3/236-index.request.json').read_bytes());cipher=P(a['returnPath']);assert P(r['returnPath']).resolve()==cipher.resolve() and hashlib.sha256(cipher.read_bytes()).hexdigest()==sha
raw=subprocess.check_output(['gpg','--homedir',str(proj/'build/gscm2'),'--batch','--pinentry-mode','loopback','--passphrase-file',str(proj/'build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt',str(cipher)],stderr=subprocess.DEVNULL);h=hashlib.sha256(raw).hexdigest();assert h=='a629187ba87f0ddb220b46a0375dfe17530bedee0fcc5660e4cb8d7011f8acc6';json.loads(raw)
dst=cipher.parent/'wave3-236-original-index.json'
if dst.exists():assert dst.read_bytes()==raw
else:
 with dst.open('xb') as out:out.write(raw);out.flush();os.fsync(out.fileno())
(m/'receipts/wave3/236-index.decrypted.json').write_text(json.dumps({'source':'杭州私有 OSS 独立 GET','key':r['objectKey'],'cipherSha256':sha,'plainSha256':h,'destination':str(dst)}))
print('verified Wave3 index',h)
