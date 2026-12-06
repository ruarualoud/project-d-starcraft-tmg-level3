"""Transfer only intake-bound ciphertext using short-lived per-object HTTPS requests."""
import concurrent.futures as cf,fcntl,gzip,hashlib,http.client,json,math,os,ssl,sys,time,urllib.parse as url,xml.etree.ElementTree as ET,datetime,re
from pathlib import Path as P
os.umask(0o077);d=P(__file__).resolve().parent;m=d.parent
batch=sys.argv[1];selection=sys.argv[2]
assert re.fullmatch('scm[a-z0-9]+',batch)
idx=json.loads((d/(batch+'-index.json')).read_bytes());tickets=json.loads(gzip.decompress((d/(batch+'.json.gz')).read_bytes()))
host='sc-backup-test-qlrzr029sk.oss-cn-hangzhou.aliyuncs.com';trust=ssl.create_default_context(cafile='/etc/ssl/cert.pem')
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def save(p,j):
 tmp=p.with_name(p.name+'.new');tmp.write_text(json.dumps(j,indent=2,ensure_ascii=False));os.replace(tmp,p)
def run(h,req,tk):
 assert re.fullmatch('[0-9a-f]{64}',h);key=tk['key']
 a=json.loads(P(req).read_bytes());seat=a['seat'];bid=a['batch'];size=a['bytes'];assert size==tk['size']
 assert key==(a.get('objectKey') or 'starcraft/v1/objects/'+h) and (key=='starcraft/v1/objects/'+h or re.fullmatch('starcraft/v1/manifests/'+re.escape(seat)+'/[a-zA-Z0-9_-]+/'+h+r'[.]json[.]gpg',key))
 f=P(a.get('cipherPath') or a.get('ciphertextPath') or a.get('path'))
 assert f.resolve().parent==P(req).resolve().parent and f.stat().st_size==size and sha(f)==h
 dest=m/'receipts'/seat/(bid+'.oss-get.json')
 target=P(a['returnPath']) if a.get('returnPath') else m/'staging'/'oss-return'/seat/(h+'.cipher')
 assert target.resolve().is_relative_to((m/'staging').resolve());target.parent.mkdir(parents=True,exist_ok=True)
 ledger=d/(h+'-ledger');ledger.mkdir(exist_ok=True);lock=(ledger/'transfer.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX)
 def call(method,signed,headers=None,body=None,limit=65536,allow=()):
  u=url.urlsplit(signed);assert (u.hostname,url.unquote(u.path,errors="strict"),u.scheme,u.port)==(host,'/'+key,'https',None) and not u.username
  for attempt in range(4):
   conn=http.client.HTTPSConnection(host,context=trust,timeout=60)
   try:
    conn.connect();conn.sock.settimeout(540);conn.request(method,u.path+'?'+u.query,body=body,headers=headers or {});r=conn.getresponse()
    if r.status in allow:r.read(4096);return r.status,{},b''
    if not 200<=r.status<300:
     e=r.read(8192)
     try:code=ET.fromstring(e).findtext('Code','unknown')
     except ET.ParseError:code='unknown'
     if r.status in [429,500,502,503,504]:raise OSError('temporary HTTP error')
     raise ValueError('OSS HTTP '+str(r.status)+' '+str(code)[:80])
    data=r.read(limit+1);assert len(data)<=limit
    return r.status,{k.lower():v for k,v in r.getheaders()},data
   except (OSError,http.client.HTTPException) as e:
    if attempt==3:raise RuntimeError(type(e).__name__) from None
    time.sleep(2**attempt)
   finally:conn.close()
 def head():return call('HEAD',tk['head'],allow=(404,))
 status,meta,_=head()
 if dest.exists() and target.is_file():
  old=json.loads(dest.read_bytes());assert status==200 and meta['etag']==old['etag'] and int(meta['content-length'])==size and sha(target)==h
  save(ledger/'idempotent-retry.json',{'newObjects':0,'objectKey':key,'etag':meta['etag']});return
 created=False
 if status==404:
  if 'parts' in tk:
   uid=tk['uploadId'];step=tk['partBytes'];source=os.open(f,os.O_RDONLY);nparts=math.ceil(size/step)
   def part(i):
    data=os.pread(source,step,(i-1)*step);tag=hashlib.md5(data).hexdigest();rec=ledger/(hashlib.sha256(uid.encode()).hexdigest()[:16]+'-'+str(i)+'.json')
    if str(i) in tk['saved']:
     t,n=tk['saved'][str(i)];assert t.strip('"').lower()==tag and n==len(data)
    elif rec.exists():assert json.loads(rec.read_bytes())==[i,tag,len(data)]
    else:
     signed=tk['parts'][str(i)];query=url.parse_qs(url.urlsplit(signed).query);assert query['partNumber']==[str(i)] and query['uploadId']==[uid]
     _,headers,_=call('PUT',signed,body=data);assert headers['etag'].strip('"').lower()==tag
    save(rec,[i,tag,len(data)]);return tag
   try:
    with cf.ThreadPoolExecutor(max_workers=12) as ex:tags=list(ex.map(part,range(1,nparts+1)))
   finally:os.close(source)
   tree=ET.Element('CompleteMultipartUpload')
   for i,tag in enumerate(tags,1):
    item=ET.SubElement(tree,'Part');ET.SubElement(item,'PartNumber').text=str(i);ET.SubElement(item,'ETag').text='"'+tag.upper()+'"'
   st,_,data=call('POST',tk['complete'],{'Content-Type':'application/xml','x-oss-forbid-overwrite':'true'},ET.tostring(tree),allow=(409,))
   if st!=409:assert ET.fromstring(data).tag.rsplit('}',1)[-1]=='CompleteMultipartUploadResult';created=True
  else:
   st,_,_=call('PUT',tk['put'],{'Content-Type':'application/octet-stream','x-oss-forbid-overwrite':'true'},f.read_bytes(),allow=(409,));created=st!=409
  status,meta,_=head()
 assert status==200 and int(meta['content-length'])==size;etag=meta['etag']
 if target.exists():
  assert sha(target)==h and (ledger/'verified-get.json').exists()
 else:
  temp=target.with_name(target.name+'.download');fd=os.open(temp,os.O_CREAT|os.O_RDWR,0o600);os.ftruncate(fd,size);unit=1024*1024
  def retrieve(i):
   offset=i*unit;span=min(unit,size-offset);rec=ledger/('get-'+str(i)+'.json')
   if rec.exists() and json.loads(rec.read_bytes())==[etag,hashlib.sha256(os.pread(fd,span,offset)).hexdigest()]:return
   st,hd,body=call('GET',tk['get'],{'Range':f'bytes={offset}-{offset+span-1}','If-Match':etag},limit=span)
   assert hd['etag']==etag and len(body)==span and ((st==206 and hd['content-range']==f'bytes {offset}-{offset+span-1}/{size}') or (st==200 and span==size))
   assert os.pwrite(fd,body,offset)==span;save(rec,[etag,hashlib.sha256(body).hexdigest()])
  try:
   with cf.ThreadPoolExecutor(max_workers=8) as ex:list(ex.map(retrieve,range(math.ceil(size/unit))))
   os.fsync(fd)
  finally:os.close(fd)
  assert sha(temp)==h;save(ledger/'verified-get.json',{'sha256':h,'etag':etag});os.replace(temp,target)
 assert not f.samefile(target) and sha(target)==h
 status,second,_=head();assert status==200 and second['etag']==etag and int(second['content-length'])==size
 save(dest,dict(batch=bid,seat=seat,bucket=host.split('.')[0],region='oss-cn-hangzhou',objectKey=key,versionId=meta.get('x-oss-version-id'),etag=etag,sha256=h,bytes=size,downloadedBytes=size,returnPath=str(target),fullIndependentGET=True,newObject=created,repeatNewObjects=0,verifiedAt=datetime.datetime.now().astimezone().isoformat()))
 print('verified OSS GET',seat,bid,size,flush=True)
jobs=sorted(idx,key=lambda k:tickets[k]['size']);failures=[]
for h in jobs:
 a=json.loads(P(idx[h]).read_bytes())
 if len(sys.argv)>3 and a['batch'] not in sys.argv[3:]:continue
 if selection=='coordinator' and a['seat']=='wave3':continue
 if selection!='coordinator' and a['seat']!=selection:continue
 try:run(h,idx[h],tickets[h])
 except Exception as e:
  msg=str(e) if isinstance(e,(ValueError,RuntimeError)) else type(e).__name__
  print('failed',a['seat'],a['batch'],msg[:130],[(x.name,x.lineno) for x in __import__('traceback').extract_tb(e.__traceback__)[-3:]],flush=True);failures.append(a['batch'])
if failures:sys.exit(1)
