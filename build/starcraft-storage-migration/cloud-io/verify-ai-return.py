import hashlib,json,pathlib,subprocess,zipfile,tempfile,os
P=pathlib.Path;proj=P.cwd();m=proj/'build/starcraft-storage-migration';r=m/'receipts/ai-new';os.umask(0o077)
for batch,zname in [('source-rescue-01','source-rescue.zip'),('working-state-01','working-state-01.zip')]:
 p=r/(batch+'.oss-get.json');out=r/(batch+'.oss-restored.json')
 if not p.exists() or out.exists():continue
 info=json.loads(p.read_bytes()); assert info['fullIndependentGET'] and info['key' if 'key' in info else 'objectKey'].endswith(info['sha256'])
 cipher=P(info['returnPath']);src=m/'intake/ai-new'/zname;raw=m/'staging'
 with tempfile.TemporaryFile(dir=raw) as t:
  subprocess.run(['gpg','--homedir',str(proj/'build/gscm2'),'--batch','--pinentry-mode','loopback','--passphrase-file',str(proj/'build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt',str(cipher)],stdout=t,stderr=subprocess.DEVNULL,check=True)
  t.seek(0)
  with src.open('rb') as f:expected=hashlib.file_digest(f,'sha256').hexdigest()
  assert hashlib.file_digest(t,'sha256').hexdigest()==expected;t.seek(0)
  with zipfile.ZipFile(t) as z:
   assert z.testzip() is None
   names=[n for n in z.namelist() if n.startswith('objects/')]
   assert all(hashlib.sha256(z.read(n)).hexdigest()==n.split('/')[1] for n in names);n=len(names)
 out.write_text(json.dumps({'fullIndependentGET':True,'decryption':True,'zipCRC':True,'plainSHA256':expected,'memberHashes':n,'from':info['objectKey'],'cipherSHA256':info['sha256']},indent=2))
 print(batch,n,flush=True)

catalog_batch = 'migration-first-01'
request = m/'intake/ai-new'/f'{catalog_batch}.request.json'
get_receipt = r/f'{catalog_batch}.oss-get.json'
decoded_receipt = r/f'{catalog_batch}.oss-restored.json'
if request.is_file() and get_receipt.is_file() and not decoded_receipt.exists():
 spec = json.loads(request.read_bytes())
 got = json.loads(get_receipt.read_bytes())
 assert got['fullIndependentGET'] and got['objectKey'] == spec['objectKey']
 returned = P(got['returnPath'])
 assert not returned.samefile(P(spec['cipherPath']))
 assert hashlib.sha256(returned.read_bytes()).hexdigest() == spec['sha256'] == got['sha256']
 content = subprocess.check_output(['gpg','--homedir',str(proj/'build/gscm2'),'--batch','--pinentry-mode','loopback','--passphrase-file',str(proj/'build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt',str(returned)],stderr=subprocess.DEVNULL)
 assert hashlib.sha256(content).hexdigest() == spec['sourceSHA256']
 catalog = json.loads(content)
 for entry in catalog['objects']:
  assert entry['restore']['decryption'] and entry['restore']['zipCRC']
  assert entry['object']['fullIndependentGET'] and entry['object']['sha256'] == entry['restore']['cipherSHA256']
 assert all(hashlib.sha256(item['utf8'].encode()).hexdigest()==item['sha256'] for item in catalog['regressionFiles'])
 assert catalog['room']['cold']['signedStepsPerSeat'] == 27 and catalog['room']['cold']['seatsVerified'] == 2
 temp_receipt = decoded_receipt.with_suffix('.tmp')
 temp_receipt.write_text(json.dumps({'fullIndependentGET':True,'decryption':True,'plainSHA256':spec['sourceSHA256'],'objectsVerified':len(catalog['objects']),'regressionFilesVerified':len(catalog['regressionFiles']),'room':catalog['room']['id']},indent=2))
 os.replace(temp_receipt,decoded_receipt)
 print(catalog_batch, 'verified',flush=True)
