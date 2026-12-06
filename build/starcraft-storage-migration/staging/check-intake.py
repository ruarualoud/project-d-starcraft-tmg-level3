import hashlib,json,tarfile,pathlib,subprocess,os,datetime,tempfile,sys
P=pathlib.Path;root=P.cwd();m=root/'build/starcraft-storage-migration';os.umask(0o077);h=lambda x:hashlib.sha256(x).hexdigest()
cloud='--oss' in sys.argv
for q in sorted((m/'intake').glob('*/*.request.json')):
 a=json.loads(q.read_bytes());seat=q.parent.name;batch=a.get('batch',q.stem.split('.')[0]);dest=m/'receipts'/seat/(batch+('.oss-restored.json' if cloud else '.local-readback.json'))
 if dest.exists() or seat not in ('old-table-observer','ppo','wave4-web'):continue
 c=P(a.get('cipherPath') or a.get('ciphertextPath'));assert c.resolve().is_relative_to(q.parent.resolve());size=c.stat().st_size
 if cloud:
  receipt=m/'receipts'/seat/(batch+'.oss-get.json')
  if not receipt.exists():continue
  cr=json.loads(receipt.read_bytes()); assert cr['fullIndependentGET'] and cr['bytes']==size
  returned=P(cr['returnPath']);assert not returned.samefile(c) and returned.is_relative_to(m/'staging');c=returned
 if size>10000000:continue
 with c.open('rb') as f:sha=hashlib.file_digest(f,'sha256').hexdigest()
 assert sha==(a.get('cipherSHA256') or a.get('cipherSha256') or a['sha256']) and size==a['bytes']
 subprocessArgs=['gpg','--homedir',str(root/'build/gscm2'),'--batch','--pinentry-mode','loopback','--passphrase-file',str(root/'build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt',str(c)]
 with tempfile.TemporaryFile(dir=m/'staging') as f:
  z=subprocess.run(subprocessArgs,stdout=f,stderr=subprocess.DEVNULL);assert z.returncode==0;f.seek(0)
  if seat=='wave4-web':
   if batch!='pre-edit-verifier':continue
   assert hashlib.file_digest(f,'sha256').hexdigest()==a['sourceSHA256'];n=1;manifest=a['sourceSHA256']
  else:
   with tarfile.open(fileobj=f) as t:
    name='batch-manifest.json' if seat=='ppo' else 'archive-sha256.json';raw=t.extractfile(name).read();manifest=h(raw);data=json.loads(raw)
    assert manifest==(a.get('manifestSha256') or a['privateManifestSha256'])
    entries=[(x['member'],x['bytes'],x['sha256']) for x in data['members']] if seat=='ppo' else data
    assert {i.name for i in t if i.isfile()}=={name}|{x[0] for x in entries}
    for key,sz,sig in entries:
     i=t.getmember(key);assert i.size==sz
     with t.extractfile(i) as src:assert hashlib.file_digest(src,'sha256').hexdigest()==sig
    n=len(entries)
 dest.write_text(json.dumps(dict(batch=batch,localDecryptionVerified=True,memberHashesVerified=n,manifest=manifest,bytes=size,sha256=sha,source=('independent OSS GET' if cloud else 'local ciphertext'),ossGET=cloud,at=datetime.datetime.now().astimezone().isoformat()),indent=2))
 print(seat,batch,n,size)
