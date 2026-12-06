import hashlib,json,zipfile,subprocess,pathlib,time,os
P=pathlib.Path;root=P.cwd();K=root/'build/starcraft-storage-migration';src=K/'intake/ai-new';out=K/'receipts/ai-new';os.umask(0o077)
def sha(b):return hashlib.sha256(b).hexdigest()
def git(repo,*args):return subprocess.check_output(['git','-C',str(repo),*args],stderr=subprocess.DEVNULL)
main=root/'starcraft-tmg-level3';web=root/'.worktrees/wave4-web/starcraft-tmg-level3';active=main/'.worktrees/ticket-27-slice-271-codex-integration'
inventory=json.loads((root/'build/starcraft-preservation-audit-20261206/llm-worktrees-verified.json').read_bytes())['trees'][0]['files']
with zipfile.ZipFile(src/'source-rescue.zip') as z: external={x.split('/')[1] for x in z.namelist() if x.startswith('objects/')}
known={*external}; rows=[];extra=src/'working-state-01.zip'
with zipfile.ZipFile(extra,'x',zipfile.ZIP_DEFLATED) as z:
 def save(p,b,category,expected=None):
  h=sha(b);rows.append(dict(path=str(p),sha256=h,bytes=len(b),category=category,expected=expected))
  if h not in known:z.writestr('objects/'+h,b);known.add(h)
 for item in inventory:
  p=main/item['path'];data=p.read_bytes()
  if sha(data)!=item['sha256'] and item['sha256'] not in known:raise RuntimeError('missing prior '+item['path'])
  save(p,data,'main-audited-working-file',item['sha256'])
 name='scripts/verify-wave4-pvp-engineering-web-v1.mjs';old=(K/'staging/wave4-web/overlay'/P(name).name).read_bytes();expect='9c9d0dc925f7e0ab24550533c375d4a21430bd4558d084698a423fda9d8c16ab';assert sha(old)==expect;save(web/name,old,'web-before-edit',expect);save(web/name,(web/name).read_bytes(),'web-current')
 save(active/'packages/skill-production/runtime-projection.mjs',(active/'packages/skill-production/runtime-projection.mjs').read_bytes(),'shared-cache-fix')
 for label,repo in [('main',main),('integration',active)]:
  # Save index state/worktree metadata without copying unrelated dirty integration files.
  args=[] if label=='main' else ['--','packages/skill-production/runtime-projection.mjs']
  z.writestr(label+'/HEAD',git(repo,'rev-parse','HEAD'));z.writestr(label+'/status',git(repo,'status','--porcelain=v1','-z','-uno',*args))
  for tag,flags in [('index',['--cached']),('worktree',[])]:
   z.writestr(label+'/'+tag+'.patch',git(repo,'diff','--no-ext-diff','--no-textconv','--binary','--full-index',*flags,*args))
 for slug,ident in [('wave4-r21-shade-target-20261206','508ff52ab27f7d46238c77bda2141ee9a218458b'),('wave4-r27-fire-direction-20261206','2c3b3671dccedf96e38c9a9aa5869c2b880b7f34')]:
  folder=root/'build'/slug; snap=folder/'snapshots'/ident
  for p in [snap/'battle-loader.mjs',snap/'manifest.json',folder/'apply-snapshot.mjs']:
   save(p,p.read_bytes(),ident)
 z.writestr('manifest.json',json.dumps({'rows':rows,'primaryArchive':'cc92325a9ba0c299fce91f604cc84f198ea5dcaead1bcfeafc45edbb9a836bc3'},ensure_ascii=False))
with zipfile.ZipFile(extra) as z:
 assert z.testzip() is None
 for r in rows:
  if r['sha256'] not in external: assert sha(z.read('objects/'+r['sha256']))==r['sha256']
enc=src/'working-state-01.zip.gpg'
subprocess.run(['gpg','--homedir',str(root/'build/gscm1'),'--batch','--trust-model','always','--compress-algo','none','--recipient-file',str(K/'crypto/recipients.asc'),'--output',str(enc),'--encrypt',str(extra)],check=True)
proc=subprocess.Popen(['gpg','--homedir',str(root/'build/gscm2'),'--batch','--pinentry-mode','loopback','--passphrase-file',str(root/'build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt',str(enc)],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
assert hashlib.file_digest(proc.stdout,'sha256').hexdigest()==sha(extra.read_bytes()) and proc.wait()==0
obj={'mainAudited':len(inventory),'webBeforeAfterVerified':True,'extraArchiveBytes':extra.stat().st_size,'cipherBytes':enc.stat().st_size,'sha256':sha(enc.read_bytes()),'loaderManifestPairs':2,'paths':len(rows),'localDecrypted':True,'ossGET':False}
(out/'working-state-01.json').write_text(json.dumps(obj));print(obj)
for batch,name in [('working-state-01',enc.name),('source-rescue-01','source-rescue.zip.gpg')]:
 f=src/name;h=sha(f.read_bytes());(src/(batch+'.request.json')).write_text(json.dumps(dict(plan='de0a7958',seat='ai-new',batch=batch,cipherPath=str(f),sha256=h,bytes=f.stat().st_size,objectKey='starcraft/v1/objects/'+h,manifestPrefix='starcraft/v1/manifests/ai-new/'+batch+'/')))
