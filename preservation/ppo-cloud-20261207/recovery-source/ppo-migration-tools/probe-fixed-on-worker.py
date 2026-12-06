"""Reenter a verified fixed batch on the existing archive worker without sending payload bytes."""
import base64
import fcntl
import gzip
import json
import os
import runpy
import subprocess
import sys
import time
from datetime import datetime,timezone
from pathlib import Path
from urllib.parse import urlsplit
os.umask(0o077)
w=Path(__file__).resolve().parent
r=w.parent/'receipts/ppo'
lib=runpy.run_path(str(w/'hf-read-results.py'))
def utc():return datetime.now(timezone.utc).isoformat()
def decoded(raw):
 cmd=['gpg','--homedir',str(w.parents[1]/'gscm2'),'--batch','--pinentry-mode','loopback','--passphrase-file',
      str(w.parents[1]/'starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase'),'--decrypt']
 raw=subprocess.check_output(cmd,input=raw,stderr=subprocess.DEVNULL)
 return json.loads(gzip.decompress(raw) if raw[:2]==bytes([31,139]) else raw)
def poll(getter,predicate,deadline):
 while time.monotonic()<deadline:
  try:
   raw=lib['get'](getter,131072)
   if predicate(raw):return raw
  except (OSError,RuntimeError):pass
  time.sleep(4)
 raise RuntimeError('bounded worker response timeout')
def submit(target,body):
 url=target['url'];u=urlsplit(url)
 assert target['method']=='PUT' and u.scheme=='https' and u.netloc=='rualoud.s3.hf.co'
 assert all(32<ord(c)<127 and c not in '"\\' for c in url)
 headers=target['headers']
 assert {k.lower():str(v) for k,v in headers.items()}=={'content-length':'2048','host':u.hostname,'if-none-match':'*'}
 config=('url = "'+url+'"\n'+''.join('header = "'+k+': '+str(v)+'"\n' for k,v in headers.items())).encode()
 import tempfile
 with tempfile.TemporaryFile() as req:
  req.write(body);req.seek(0)
  rv=subprocess.run(['/usr/bin/curl','-q','--config','-','--proto','=https','--silent','--max-time','40','--output','/dev/null','--write-out','%{http_code}','--request','PUT','--upload-file','/dev/fd/'+str(req.fileno())],input=config,pass_fds=(req.fileno(),),capture_output=True)
  assert rv.returncode==0 and rv.stdout in (b'200',b'201',b'204',b'412'), 'scoped request failed HTTP '+rv.stdout[:3].decode()
  return int(rv.stdout)
def main():
 batch=sys.argv[1]
 slot_num={'ppo-migration-catalog-01':1,'ppo-legacy-r446-01':2}[batch]
 j=lib['load'](r/'hf-fixed-results.json')[batch]
 assert j['fullGetVerified'] and j['idempotency']['addedObjects']==0
 with (w/'hf-lease/rolling-slots.lock').open('a') as lock:
  fcntl.flock(lock,fcntl.LOCK_EX)
  bootstrap=lib['permit']('rolling')
  assert bootstrap['repo']==j['repo'] and bootstrap['requestBytes']==2048 and j['path'].startswith(bootstrap['prefixes']['ppo'])
  expires=time.monotonic()+360
  slot=bootstrap['slot'] if slot_num==1 else decoded((w/'hf-lease/rolling-slot-1.response.gpg').read_bytes())['next']
  assert slot['slot']==slot_num
  body=dict(seat='ppo',batch=batch,bytes=j['bytes'],sha256=j['sha256'],objectPath=j['path'],category='approved-gpg')
  body=json.dumps(body,separators=(',',':')).encode().ljust(2048,b' ')
  assert len(body)==2048
  started=utc();http=submit(slot['req'],body)
  raw=poll(slot['grant'],lambda data:bool(data),expires)
  grant=decoded(raw)
  assert grant.get('slot')==slot_num and grant.get('batch')==batch and grant.get('sha256')==j['sha256'] and grant.get('bytes')==j['bytes']
  assert 'put' in grant and grant['put'] is None,'worker did not recognize existing fixed object'
  cached=w/'hf-lease'/('rolling-slot-'+str(slot_num)+'.response.gpg')
  if cached.exists():assert cached.read_bytes()==raw
  else:
   with cached.open('xb') as f:f.write(raw)
  def ready(raw):
   return any(x.get('slot')==slot_num for x in json.loads(raw)['items'])
  result=json.loads(poll(bootstrap['results'],ready,expires))
  row=next(x for x in result['items'] if x.get('slot')==slot_num)
  assert row['fullGetVerified'] and row['addedObjects']==0 and all(row[k]==j[k] for k in ('batch','repo','bytes','sha256','path','commit'))
  lib['write'](r/(batch+'.cloud-retry.json'),dict(row,workerRun=bootstrap['run'],slot=slot_num,requestHttp=http,requestedUtc=started,
      receivedUtc=utc(),payloadBytesUploaded=0,scopedRequestAndEncryptedGrant=True))
  print('live worker verified',batch,'slot',slot_num,'new objects',row['addedObjects'],flush=True)
if __name__=='__main__':main()
