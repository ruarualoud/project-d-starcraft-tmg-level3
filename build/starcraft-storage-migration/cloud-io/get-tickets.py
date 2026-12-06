import pathlib,sys,json,subprocess,time,gzip,os
P=pathlib.Path;d=P(__file__).resolve().parent;m=d.parent;op=m.parent/'starcraft-r27-oss-restore-20261206/operations';os.umask(0o077);batch=sys.argv[1];idx=json.loads((d/(batch+'-index.json')).read_bytes());fn=batch+'.json.gz';target=d/fn
external=P.home()/'Downloads'/fn
cmd=d/(batch+'-download.command');cmd.write_text('cloudshell download '+fn+'\n')
if not target.exists():
 if not external.exists():
  if '--await-only' not in sys.argv:
   r=subprocess.run([str(d/'paste-command'),str(cmd)],capture_output=True)
   if r.returncode:raise RuntimeError('terminal focus '+str(r.returncode))
  confirmed=False
  for i in range(55):
   if external.is_file():break
   def ui(pattern,role):return subprocess.check_output([str(op/'shell-controls'),'read',pattern,role,'0'])
   if not confirmed and b'matches 0' not in ui(fn.replace('.','[.]')+'$', 'AXStaticText') and b'matches 0' not in ui('^确认$','AXButton'):
    confirmed=subprocess.run([str(op/'shell-controls'),'press','^确认$','AXButton','0'],capture_output=True).returncode==0
    print('confirmed official download',confirmed,flush=True)
   time.sleep(1.5)
 if not external.is_file():raise RuntimeError('requested signed work order did not download')
 os.chmod(external,0o600);raw=external.read_bytes();t=json.loads(gzip.decompress(raw));assert set(t)==set(idx)
 for h,row in t.items():assert row['key']==(json.loads(P(idx[h]).read_bytes()).get('objectKey') or 'starcraft/v1/objects/'+h)
 os.rename(external,target)
print('received scoped work orders',len(idx),target.stat().st_size,flush=True)
