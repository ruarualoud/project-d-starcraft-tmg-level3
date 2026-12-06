import sys,subprocess,os,time,stat,tempfile,json,hashlib,signal,shutil
from pathlib import Path
w,d,src=map(Path,sys.argv[1:4]); pid=int(sys.argv[4])
def read(p):return json.loads(p.read_bytes())
trial=d/'trial.public.json'
while not trial.is_file():
 proc=subprocess.run(['ps','-p',str(pid),'-o','args='],capture_output=True,text=True)
 if str(d/'paced.py') not in proc.stdout and not trial.is_file():raise RuntimeError('isolated comparison exited without trial proof')
 time.sleep(8)
a=read(d/'before.public.json');b=read(trial)
for key in ['room','originalRevision','checkpoint','resumedAt','firstFollowingStep','originalStateHashAt51','originalReceiptAt51','sourceTail','modifiedPrefixRejected']:assert a[key]==b[key]
assert a['originalRevision']==425 and a['sourceTail'] and all(item['proposalMatches'] for item in a['sourceTail'])
assert a['firstLiveReplay']['visited']==[49,50,51] and b['firstLiveReplay']['visited']==[51]
assert a['recovery']['visited']==b['recovery']['visited']==[49,50]
assert a['coldReplay']['visited']==b['coldReplay']['visited']==[49,50,51]
assert a['modifiedPrefixRejected']=='SIGNATURE_INVALID'
p=w/'scripts/support/starcraft-ppo-signed-history.mjs';before=(d/'history-before.mjs').read_bytes();after=(d/'history-trial.mjs').read_bytes()
assert hashlib.sha256(before).hexdigest()==a['moduleSha256'] and hashlib.sha256(after).hexdigest()==b['moduleSha256']
assert p.read_bytes()==before
with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as f:
 f.write(after);f.flush();os.fsync(f.fileno());os.fchmod(f.fileno(),stat.S_IMODE(p.stat().st_mode));name=f.name
assert p.read_bytes()==before;os.replace(name,p);assert p.read_bytes()==after
subprocess.run([shutil.which('node'),'--check',str(p)],check=True)
print('verified trial and integrated exact source',flush=True)
with (d/'product-paced.log').open('x') as log:
 child=subprocess.Popen([shutil.which('nice'),'-n','8',shutil.which('node'),str(d/'verify.mjs'),str(w),str(d),str(src),'product'],stdout=log,stderr=subprocess.STDOUT)
 try:
  while child.poll() is None:
   try:child.wait(timeout=2.5)
   except subprocess.TimeoutExpired:child.send_signal(signal.SIGSTOP);time.sleep(6);child.send_signal(signal.SIGCONT)
  assert child.returncode==0
 finally:
  if child.poll() is None:child.send_signal(signal.SIGCONT);child.terminate();child.wait()
product=read(d/'product.public.json')
assert product['moduleSha256']==b['moduleSha256'] and product['firstLiveReplay']['visited']==[51] and product['coldReplay']['visited']==[49,50,51]
assert all(product[k]==b[k] for k in ('originalReceiptAt51','originalStateHashAt51','sourceTail','modifiedPrefixRejected'))
print('installed normal entry reproduced the original receipt, native state and cold verification',flush=True)
