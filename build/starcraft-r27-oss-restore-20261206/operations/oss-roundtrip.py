"""Transfer this one ciphertext, using object-specific presigned URLs and per-part receipts."""
import concurrent.futures as cf
import fcntl
import hashlib
import http.client
import json
import math
import os
from pathlib import Path
import random
import shutil
import ssl
import sys
import threading
import time
import urllib.parse as url
import xml.etree.ElementTree as ET

os.umask(0o077)
root=Path(__file__).resolve().parents[1]
private=root/'key'
tickets=json.loads(Path(sys.argv[1]).read_bytes())
seal=json.loads((root/'sealed.public.json').read_bytes())
key=seal['name']
host='sc-backup-test-qlrzr029sk.oss-cn-hangzhou.aliyuncs.com'
total=seal['cipherBytes']
assert (tickets['bucket'],tickets['key'],tickets['total'])==(host.split('.')[0],key,total)
source=root/'envelope'/key
assert source.stat().st_size==total
identifier=hashlib.sha256(tickets['uploadId'].encode()).hexdigest()
ledger=root/('transfer-'+identifier[:16])
ledger.mkdir(exist_ok=True)
lock=(root/'operations/transfer.lock').open('a')
fcntl.flock(lock,fcntl.LOCK_EX)
local=threading.local()
trust=ssl.create_default_context(cafile='/etc/ssl/cert.pem')
assert trust.check_hostname and trust.verify_mode==ssl.CERT_REQUIRED
workers=int(os.environ.get('R27_PARALLEL','20'))
assert 1<=workers<=64
def write(path,data):
    tmp=path.with_name(path.name+'.tmp')
    with tmp.open('w') as f:
        json.dump(data,f,separators=(',',':'))
        f.flush();os.fsync(f.fileno())
    tmp.replace(path)
def md5(data):return hashlib.md5(data).hexdigest()
def digest(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def trim_etag(value):return str(value).strip('"').lower()
class RemoteError(Exception):
    def __init__(self,status,code):
        self.status=status
        super().__init__(f'OSS HTTP {status} {code}')
def request(method,signed,headers=None,body=None,limit=16384,part=None):
    u=url.urlsplit(signed)
    assert (u.scheme,u.hostname,u.port,u.path)==('https',host,None,'/'+key)
    query=url.parse_qs(u.query)
    if part is not None:assert query['partNumber']==[str(part)]
    if method in ('PUT','POST'):assert query['uploadId']==[tickets['uploadId']]
    h=local.conn=getattr(local,'conn',None) or http.client.HTTPSConnection(host,timeout=18,context=trust)
    try:
        if h.sock is None:h.connect()
        h.sock.settimeout(540)
        h.request(method,u.path+'?'+u.query,body=body,headers=headers or {})
        r=h.getresponse()
        if not 200<=r.status<300:
            err=r.read(8192)
            try:code=ET.fromstring(err).findtext('Code','Unknown')[:64]
            except ET.ParseError:code='Unknown'
            raise RemoteError(r.status,code)
        data=r.read(limit+1)
        if len(data)>limit:raise ValueError('unexpected response size')
        return r.status,dict((k.lower(),v) for k,v in r.getheaders()),data
    except BaseException:
        h.close();local.conn=None
        raise
def retry(op):
    for attempt in range(5):
        try:return op()
        except (OSError,http.client.HTTPException,RemoteError) as e:
            if isinstance(e,RemoteError) and e.status not in (429,500,502,503,504):raise
            if attempt==4:raise
            time.sleep(min(18,2**attempt)+random.random())
def run_batch(label,numbers,op):
    nums=iter(numbers);start=time.monotonic();done=0;amount=0;last=start
    with cf.ThreadPoolExecutor(max_workers=workers) as ex:
        pending={ex.submit(op,i) for i in [next(nums,None) for _ in range(workers)] if i is not None}
        while pending:
            finished,_=cf.wait(pending,return_when=cf.FIRST_COMPLETED)
            for job in finished:
                pending.remove(job);amount+=job.result();done+=1
                i=next(nums,None)
                if i is not None:pending.add(ex.submit(op,i))
            now=time.monotonic()
            if done<=3 or now-last>=40 or not pending:
                print(label,'new receipts',done,'MiB',round(amount/1048576,1),'elapsedSec',round(now-start),flush=True);last=now
first,size,count=tickets['firstBytes'],tickets['partBytes'],tickets['count']
assert 1048576<=first<=4194304 and size>=102400 and count==1+math.ceil((total-first)/size)
fd=os.open(source,os.O_RDONLY)
def span(i):
    start=0 if i==1 else first+(i-2)*size
    return start,min(first if i==1 else size,total-start)
def receipt_path(i):return ledger/f'upload-{i:04d}.json'
def expected(i):
    start,n=span(i);data=os.pread(fd,n,start);assert len(data)==n
    return data,md5(data)
for ns,row in tickets['saved'].items():
    i=int(ns);assert 1<=i<=count
    data,e=expected(i);assert trim_etag(row['etag'])==e and row['size']==len(data)
    write(receipt_path(i),{'part':i,'bytes':len(data),'etag':e})
def upload(i):
    data,e=expected(i)
    def once():
        _,headers,_=request('PUT',tickets['put'][str(i)],body=data,part=i)
        assert trim_etag(headers.get('etag'))==e
    retry(once)
    write(receipt_path(i),{'part':i,'bytes':len(data),'etag':e})
    return len(data)
if len(sys.argv)>2 and sys.argv[2]=='--first-batch':
    todo=[int(i) for i in tickets['put'] if not receipt_path(int(i)).exists()]
    run_batch('first upload',todo,upload)
    os.close(fd);sys.exit(0)
def head():return retry(lambda:request('HEAD',tickets['head']))[1]
final_receipt=ledger/'completed.json'
if not final_receipt.exists():
    todo=[i for i in range(1,count+1) if not receipt_path(i).exists()]
    print('upload',len(todo),'pending of',count,'parallel',workers,flush=True)
    run_batch('upload',todo,upload)
    tree=ET.Element('CompleteMultipartUpload')
    for i in range(1,count+1):
        r=json.loads(receipt_path(i).read_bytes());data,e=expected(i);assert r=={'part':i,'bytes':len(data),'etag':e}
        item=ET.SubElement(tree,'Part');ET.SubElement(item,'PartNumber').text=str(i);ET.SubElement(item,'ETag').text='"'+e.upper()+'"'
    payload=ET.tostring(tree,encoding='utf-8')
    try:status,headers,d=request('POST',tickets['complete'],body=payload)
    except (OSError,http.client.HTTPException,RemoteError):
        # A completed multipart request can lose its success reply.
        h=head()
        if int(h.get('content-length',-1))!=total:raise
    else:
        xml=ET.fromstring(d)
        assert xml.tag.rsplit('}',1)[-1]=='CompleteMultipartUploadResult'
    h=head(); assert int(h['content-length'])==total
    write(final_receipt,{'bucket':tickets['bucket'],'object':key,'bytes':total,'etag':h['etag'],'parts':count})
os.close(fd)
etag=json.loads(final_receipt.read_bytes())['etag']
returned=root/'cloud-return'/key
if not returned.exists():
    partial=root/'cloud-return'/(key+'.downloading')
    if not partial.exists():
        assert shutil.disk_usage(root).free>total+1212287459+256*1048576, 'space for returned ciphertext and recovered room needed'
        with partial.open('xb') as out:out.truncate(total)
    dst=os.open(partial,os.O_RDWR);chunk=2*1024**2
    def mark(i):return ledger/f'download-{i:04d}.json'
    def fetch(i):
        off=i*chunk;n=min(total-off,chunk);end=off+n-1
        def once():
            status,h,data=request('GET',tickets['get'],headers={'Range':f'bytes={off}-{end}','If-Match':etag},limit=n)
            assert status==206 and h['content-range']==f'bytes {off}-{end}/{total}' and len(data)==n
            assert h['etag']==etag
            return data
        data=retry(once);assert os.pwrite(dst,data,off)==n
        os.fsync(dst);write(mark(i),{'sha256':hashlib.sha256(data).hexdigest(),'bytes':n})
        return n
    todo=[]
    for i in range(math.ceil(total/chunk)):
        if not mark(i).exists():todo.append(i);continue
        r=json.loads(mark(i).read_bytes());n=min(chunk,total-i*chunk)
        if r['bytes']!=n or hashlib.sha256(os.pread(dst,n,i*chunk)).hexdigest()!=r['sha256']:todo.append(i)
    print('download',len(todo),'ranges pending',flush=True)
    try:run_batch('download',todo,fetch)
    finally:os.close(dst)
    assert digest(partial)==seal['cipherSHA256']
    partial.rename(returned)
assert not returned.samefile(source) and digest(returned)==seal['cipherSHA256']
write(root/'oss-roundtrip.public.json',{'bucket':tickets['bucket'],'region':'oss-cn-hangzhou','key':key,'bytes':total,'sha256':seal['cipherSHA256'],'uploadParts':count,'etag':etag,'downloadedRanges':math.ceil(total/(2*1024**2)),'downloadMethod':'authenticated HTTPS Range GET with OSS object ETag','cloudTransferVerified':True})
print('R27-CLOUD-RETURN-VERIFIED',total,flush=True)
