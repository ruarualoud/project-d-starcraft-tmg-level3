"""Scoped HTTPS/CMS primitives. No plaintext capability is persisted or logged."""
import base64,datetime,email.utils,hashlib,json,os,re,subprocess,time,urllib.error,urllib.parse,urllib.request,ssl
from pathlib import Path
B=Path('/workspace/cloud-selfplay-20261205-pair01')
IDENTITY_DIR=B/'r251-direct-p3pwhqk0'
FIELDS=('revision','kind','room','sha256','size','stateHash','receiptHash','previousFileSha256')
BATCH='cloud-selfplay-20261205-pair01'
ROOM='ppo-v31-0a8c24c7-65ae-4903-98cf-e2f8e18aaa71'
TEMP={408,425,429,500,502,503,504}

class Stop(Exception):pass
def need(ok,code):
    if not ok:raise Stop(code)
def read(p):return json.loads(Path(p).read_bytes())
def sha(p):
    h=hashlib.sha256()
    with Path(p).open('rb') as f:
        for c in iter(lambda:f.read(1048576),b''):h.update(c)
    return h.hexdigest()
def atomic(p,v):
    p=Path(p);p.parent.mkdir(mode=0o700,parents=True,exist_ok=True);tmp=p.with_suffix('.partial')
    with tmp.open('w') as f:json.dump(v,f,separators=(',',':'));f.flush();os.fsync(f.fileno())
    os.replace(tmp,p)
def cms(raw):
    if not raw.startswith(b'\x30'):raw=base64.b64decode(b''.join(raw.split()),validate=True)
    need(4<=len(raw)<=262144 and raw[0]==48,'CMS_FORMAT')
    n=raw[1]&127 if raw[1]&128 else 0;need(n<=4,'CMS_LENGTH_HEADER')
    size=int.from_bytes(raw[2:2+n],'big') if n else raw[1]
    need(2+n+size==len(raw),'CMS_TRUNCATED')
    r=subprocess.run(['openssl','cms','-decrypt','-binary','-inform','DER','-recip',str(IDENTITY_DIR/'public-cert.pem'),'-inkey',str(IDENTITY_DIR/'private-key.pem')],input=raw,capture_output=True,timeout=10)
    need(r.returncode==0,'CMS_DECRYPTION');v=json.loads(r.stdout);need(isinstance(v,dict),'CMS_JSON');return v
def official(host):
    return bool(host and (host=='huggingface.co' or host.endswith(('.huggingface.co','.hf.co')) or re.fullmatch(r'hf-hub-lfs-[a-z0-9-]+\.s3(?:-accelerate|\.[a-z0-9-]+)?\.amazonaws\.com',host)))
def signed_info(action):
    h={k.lower():v for k,v in action['headers'].items()};q=urllib.parse.parse_qs(urllib.parse.urlsplit(action['url']).query)
    auth=h.get('authorization','')
    if auth:
        need(auth.startswith('AWS4-HMAC-SHA256 '),'AUTH_SCHEME')
        parts=dict(x.strip().split('=',1) for x in auth.split(' ',1)[1].split(','))
        credential=parts.get('Credential','');signed=parts.get('SignedHeaders','');signature=parts.get('Signature','')
        stamp=h.get('x-amz-date','');ttl=900
    else:
        need(q.get('X-Amz-Algorithm')==['AWS4-HMAC-SHA256'],'SIGNED_CAPABILITY_REQUIRED')
        credential=q.get('X-Amz-Credential',[''])[0];signed=q.get('X-Amz-SignedHeaders',[''])[0];signature=q.get('X-Amz-Signature',[''])[0]
        stamp=q.get('X-Amz-Date',[''])[0];ttl=int(q.get('X-Amz-Expires',['0'])[0])
    need(credential.split('/')[-2:]==['s3','aws4_request'] and re.fullmatch('[a-fA-F0-9]{64}',signature),'SIGNATURE_SCOPE')
    start=datetime.datetime.strptime(stamp,'%Y%m%dT%H%M%SZ').replace(tzinfo=datetime.timezone.utc).timestamp()
    need(ttl>0 and start+ttl>time.time(),'CAPABILITY_EXPIRED')
    return set(signed.split(';')),start,start+ttl

class Scope:
    def __init__(self):
        prior=cms((IDENTITY_DIR/'sealed-permit.der').read_bytes());p=urllib.parse.urlsplit(prior['put']['url'])
        self.put_host=p.netloc.lower();parts=urllib.parse.unquote(p.path).strip('/').split('/')
        need(len(parts)>=3,'REFERENCE_BUCKET_SCOPE');self.prefix='/'+('/'.join(parts[:2]))+'/'
    def action(self,value,method,body_size=None,body_sha=None,conditional=False):
        need(isinstance(value,dict) and value.get('method')==method,'METHOD_SCOPE')
        url=value.get('url');need(isinstance(url,str) and not any(ord(c)<33 for c in url),'URL_ENCODING')
        p=urllib.parse.urlsplit(url);need(p.scheme=='https' and not p.username and not p.password and not p.fragment and p.port in (None,443),'HTTPS_SCOPE')
        need(official((p.hostname or '').lower()),'OFFICIAL_HF_ENDPOINT')
        path=urllib.parse.unquote(p.path);need('..' not in path.split('/') and path!='/' and not path.endswith('/'),'EXACT_OBJECT_KEY')
        headers=value.get('headers',{});need(isinstance(headers,dict),'HEADERS_FORMAT')
        for k,v in headers.items():
            need(isinstance(k,str) and re.fullmatch('[A-Za-z0-9-]+',k) and isinstance(v,str) and all(32<=ord(c)<=126 for c in v),'HEADER_ENCODING')
            need(k.lower() not in ('cookie','proxy-authorization','transfer-encoding','connection'),'UNEXPECTED_HEADER')
            if k.lower()=='host':need(v.lower()==p.netloc.lower(),'SIGNED_HOST')
        out={'method':method,'url':url,'headers':headers};h={k.lower():v for k,v in headers.items()}
        if method=='PUT':
            need(p.netloc.lower()==self.put_host and path.startswith(self.prefix),'ORIGINAL_BUCKET_SCOPE')
            signed,_,_=signed_info(out)
            need('host' in signed,'SIGNED_HOST_MISSING')
            if conditional:need(h.get('if-none-match')=='*' and 'if-none-match' in signed,'CONDITIONAL_CREATE_REQUIRED')
            if body_size is not None:
                need(h.get('content-length')==str(body_size),'SIGNED_BODY_LENGTH')
                need('content-length' in signed,'SIGNED_BODY_LENGTH_MISSING')
            value=h.get('x-amz-content-sha256')
            if value is not None and body_sha is not None:need(value in (body_sha,'UNSIGNED-PAYLOAD'),'BODY_HASH_SCOPE')
        elif p.netloc.lower()==self.put_host:need(path.startswith(self.prefix),'ORIGINAL_BUCKET_READ_SCOPE')
        return out
    def slot(self,v,revision):
        need(isinstance(v,dict) and type(v.get('revision')) is int and v['revision']==revision,'SLOT_REVISION')
        req=self.action(v.get('req'),'PUT',2048,conditional=True);grant=self.action(v.get('grant'),'GET')
        need(urllib.parse.urlsplit(req['url']).path!=urllib.parse.urlsplit(grant['url']).path,'DISTINCT_CONTROL_KEYS')
        return {'revision':revision,'req':req,'grant':grant}

class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        p=urllib.parse.urlsplit(newurl)
        need(req.get_method()=='GET' and p.scheme=='https' and not p.username and not p.password and not p.fragment and p.port in (None,443) and official((p.hostname or '').lower()),'GET_REDIRECT_SCOPE')
        out=super().redirect_request(req,fp,code,msg,headers,newurl);need(out is not None,'GET_REDIRECT')
        if urllib.parse.urlsplit(req.full_url).netloc.lower()!=p.netloc.lower():
            for key in list(out.headers)+list(out.unredirected_hdrs):
                if key.lower() not in ('accept','cache-control','user-agent'):out.remove_header(key)
        return out

def after(header,default):
    if not header:return default
    try:return max(default,float(header))
    except ValueError:
        try:return max(default,email.utils.parsedate_to_datetime(header).timestamp()-time.time())
        except (ValueError,TypeError):raise Stop('INVALID_RETRY_AFTER') from None

class Http:
    def __init__(self,deadline):self.deadline=deadline;self.events=[];self.opener=urllib.request.build_opener(Redirect(),urllib.request.HTTPSHandler(context=ssl.create_default_context()))
    def remaining(self):
        r=self.deadline-time.time();need(r>0,'ARCHIVE_DEADLINE');return r
    def sleep(self,seconds):
        need(seconds<self.remaining(),'RETRY_AFTER_OUTSIDE_WINDOW');time.sleep(seconds)
    def put(self,action,path,size,digest,phase,revision):
        h={k.lower():v for k,v in action['headers'].items()}
        need(h.get('content-length')==str(size) and path.stat().st_size==size and sha(path)==digest,'PUT_SOURCE_IDENTITY')
        for attempt in range(1,4):
            signed_info(action);start=time.monotonic();utc=time.time();limit=min(60,self.remaining())
            quote=lambda s:'"'+s.replace('\\','\\\\').replace('"','\\"')+'"'
            config=['url = '+quote(action['url'])]+['header = '+quote(k+': '+v) for k,v in action['headers'].items()]
            try:
                p=subprocess.run(['curl','--disable','--silent','--retry','0','--max-redirs','0','--proto','=https','--connect-timeout',str(min(10,limit)),'--max-time',str(limit),'--request','PUT','--upload-file',str(path),'--dump-header','-','--output','/dev/null','--write-out','\nCHAIN_METRICS %{http_code} %{size_upload}\n','--config','-'],input='\n'.join(config)+'\n',text=True,capture_output=True,timeout=limit+3)
                m=re.search(r'^CHAIN_METRICS (\d{3}) ([0-9.]+)$',p.stdout,re.M);need(m is not None,'PUT_METRICS')
                status=int(m[1]);sent=int(float(m[2]));exitcode=p.returncode;delays=re.findall(r'^Retry-After:\s*(.*?)\r?$',p.stdout,re.I|re.M);delay=delays[-1] if delays else None
            except subprocess.TimeoutExpired:status=None;sent=None;exitcode=28;delay=None
            event={'phase':phase,'revision':revision,'attempt':attempt,'httpStatus':status,'actualUploadBytes':sent,'curlExitCode':exitcode,'startUtc':utc,'endUtc':time.time(),'startMonotonic':start,'endMonotonic':time.monotonic(),'seconds':time.monotonic()-start};self.events.append(event)
            if exitcode==0 and status in (200,201,204):need(sent==size,'PUT_SENT_LENGTH');return event
            if exitcode==0 and status==412:need(h.get('if-none-match')=='*','UNEXPECTED_412');event['alreadyExists']=True;return event
            retry=(status in TEMP or exitcode in (5,6,7,18,28,35,52,55,56,92))
            need(retry and attempt<3,'PUT_AUTH_SCOPE_OR_RETRY_LIMIT');seconds=after(delay,2**attempt);event['retryAfterSeconds']=seconds;self.sleep(seconds)
    def get(self,action,phase,revision,limit=262144,poll=True):
        errors=0
        for attempt in range(1,601):
            start=time.monotonic();utc=time.time();delay=None;body=None;status=None
            try:
                req=urllib.request.Request(action['url'],headers=action['headers'],method='GET')
                with self.opener.open(req,timeout=min(20,self.remaining())) as r:status=r.status;body=r.read(limit+1)
                need(status==200 and len(body)<=limit,'GET_RESPONSE_SCOPE')
            except urllib.error.HTTPError as e:
                status=e.code;delay=e.headers.get('Retry-After');e.close();need((poll and status==404) or status in TEMP,'GET_AUTH_OR_SCOPE')
                if status!=404:errors+=1
            except (urllib.error.URLError,TimeoutError,OSError):errors+=1
            finally:self.events.append({'phase':phase,'revision':revision,'attempt':attempt,'httpStatus':status,'startUtc':utc,'endUtc':time.time(),'startMonotonic':start,'endMonotonic':time.monotonic(),'seconds':time.monotonic()-start})
            need(errors<=3,'GET_TRANSIENT_LIMIT')
            if body is not None:return body
            seconds=after(delay,2);self.events[-1]['retryAfterSeconds']=seconds;self.sleep(seconds)
        raise Stop('GET_POLL_LIMIT')

def control_body(row):
    content=json.dumps({'batch':BATCH,'lane':'A','row':row},ensure_ascii=False,sort_keys=True,separators=(',',':')).encode('utf-8')
    need(len(content)<=2048,'CONTROL_ROW_TOO_LARGE');return content+b' '*(2048-len(content))
def fixed(value,row):
    if isinstance(value,dict) and isinstance(value.get('receipt'),dict):value=value['receipt']
    need(isinstance(value,dict) and value.get('batch')==BATCH and value.get('lane')=='A' and value.get('verified') is True and re.fullmatch('[a-f0-9]{40}',value.get('commit','')),'FIXED_RECEIPT_SCOPE')
    need(all(value.get(k)==row[k] for k in FIELDS),'FIXED_RECEIPT_IDENTITY')
    return {k:value[k] for k in (*FIELDS,'batch','lane','verified','commit')}
