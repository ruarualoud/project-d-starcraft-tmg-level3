import sys,pathlib,json,shutil,hashlib,subprocess
root,d,ext=map(pathlib.Path,sys.argv[1:])
p=json.loads((d/'input.public.json').read_bytes());original=pathlib.Path(p['collection']);base=ext.parent;room=p['room'];scratch=d/'adverse';scratch.mkdir(); destination=pathlib.Path(p['destination']); ack=json.loads(ext.read_bytes());native=pathlib.Path(p['nativeReceipt'])
cmd=[sys.executable,str(root/'scripts/mirror-starcraft-ppo-completed-collections.py')]
controls={}
def reject(label,args,contains):
 r=subprocess.run(cmd+args,cwd=root,capture_output=True,text=True);assert r.returncode and contains in r.stderr,(label,r.stderr)
 controls[label]=contains
fake=scratch/'damaged';bundle=fake/ack['bundle'];(bundle/'exports').mkdir(parents=True)
shutil.copyfile(base/'manifest.public.json',bundle/'manifest.public.json')
bytes0=bytearray((base/'exports/collection.public.json').read_bytes());bytes0[4]^=1
(bundle/'exports/collection.public.json').write_bytes(bytes0)
target=scratch/'unused';target.mkdir()
reject('changed_export_same_size',['restore','--receipt',str(ext),'--destination',str(fake),'--output',str(target)],'archived member differs: exports/collection.public.json')
assert not list(target.iterdir())
for label,edit,expected in [('changed_source_hash',lambda x:x.update(sourceCollectionHash='0'*64),'different collection'),('incomplete_cold',None,'incomplete')]:
 job=scratch/label;job.mkdir()
 for name in ['collection.public.json','verification.public.json','verification-progress.public.json']:
  v=json.loads((original.parent/name).read_bytes())
  if name=='verification.public.json' and edit:edit(v)
  if name=='verification-progress.public.json' and edit is None:v['complete']=False
  (job/name).write_text(json.dumps(v))
 reject(label,['capture','--collection',str(job/'collection.public.json'),'--native-receipt',str(native),'--archives',str(native.parent),'--destination',str(destination),'--state',str(scratch/'state')],expected)
prior=scratch/'different-head.json';n=json.loads(native.read_bytes());n['revision']+=1;prior.write_text(json.dumps(n))
reject('mismatched_native_receipt',['capture','--collection',str(original),'--native-receipt',str(prior),'--archives',str(native.parent),'--destination',str(destination),'--state',str(scratch/'state')],'external native receipt changed')
(d/'negative-controls.public.json').write_text(json.dumps(controls,indent=2)+'\n');print(json.dumps(controls))
