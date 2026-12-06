"""B-only HF operations for the two fixed games. Shared head updates use parent-CAS."""
import base64
import hashlib
import json
import os
import re
import threading
import time
from urllib import error,parse,request
from checkpoint import encode
from archive_ack import BATCH

REPO='rualoud/starcraftai'
PREFIX='experiments/'+BATCH
ORIGIN='https://huggingface.co'
LOCK=threading.Lock()

class Redirect(request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        u=parse.urlsplit(newurl)
        if u.scheme!='https' or u.username or u.password or not (u.hostname=='huggingface.co' or (u.hostname or '').endswith(('.huggingface.co','.hf.co')) or re.fullmatch(r'hf-hub-lfs-[a-z0-9-]+\.s3(?:-accelerate|\.[a-z0-9-]+)?\.amazonaws\.com',u.hostname or '')):raise ValueError('unexpected HF redirect')
        nw=super().redirect_request(req,fp,code,msg,headers,newurl)
        if nw and u.hostname!='huggingface.co':nw.remove_header('Authorization')
        return nw

class Hub:
    def __init__(self):
        self.token=os.environ.get('HF_TOKEN') or os.environ.get('HF_token')
        if not self.token:raise RuntimeError('B read/write identity unavailable')
        self.opener=request.build_opener(Redirect())
        self.head()

    def call(self,path,body=None,ctype='application/json',want_hash=False):
        headers={'User-Agent':'project-d-cloud-selfplay/1','Authorization':'Bearer '+self.token,'Content-Type':ctype}
        if 'info/lfs/' in path:headers['Accept']='application/vnd.git-lfs+json'
        req=request.Request(ORIGIN+'/'+path,data=body,headers=headers)
        with self.opener.open(req,timeout=75) as response:
            if not want_hash:return response.read()
            h=hashlib.sha256();n=0
            for chunk in iter(lambda:response.read(512*1024),b''):h.update(chunk);n+=len(chunk)
            return h.hexdigest(),n

    def head(self):
        info=json.loads(self.call('api/datasets/'+REPO+'/revision/main'))
        if info.get('private') is not True or info.get('id')!=REPO or not re.fullmatch('[0-9a-f]{40}',info.get('sha','')):raise ValueError('unexpected private repo identity')
        return info['sha']

    def file(self,commit,path,digest_only=False):
        try:return self.call('datasets/'+REPO+'/resolve/'+commit+'/'+path,want_hash=digest_only)
        except error.HTTPError as exc:
            if exc.code==404 and exc.headers.get('X-Error-Code','') in ('EntryNotFound','RemoteEntryNotFound'):return None
            raise

    def batch(self,row,op='upload'):
        sha=row['sha256'];size=row['size']
        if not re.fullmatch('[0-9a-f]{64}',sha) or type(size)!=int or not 0<size<=512*1024**2:raise ValueError('invalid object')
        body={'operation':op,'hash_algo':'sha256','transfers':['basic'],'ref':{'name':'main'},'objects':[{'oid':sha,'size':size}]}
        result=json.loads(self.call('datasets/'+REPO+'.git/info/lfs/objects/batch',encode(body),'application/vnd.git-lfs+json'))
        obj,=result['objects']
        if result.get('transfer','basic')!='basic' or (obj['oid'],obj['size'])!=(sha,size) or obj.get('error'):raise ValueError('unexpected HF batch reply')
        action=obj.get('actions',{}).get(op)
        if not action:return None
        hdr=action.get('header',{})
        if any(k.lower() in ('authorization','proxy-authorization') or k.isdecimal() or k=='chunk_size' for k in hdr) or self.token in str(action):raise ValueError('object capability cannot be delegated')
        return dict(href=action['href'],header=hdr,sha256=sha,size=size)

    def jsonop(self,path,raw):
        return {'key':'file','value':{'path':path,'encoding':'base64','content':base64.b64encode(raw).decode()}}

    def commit(self,parent,ops):
        lines=[{'key':'header','value':{'summary':'Archive cloud self-play evidence','parentCommit':parent}},*ops]
        result=json.loads(self.call('api/datasets/'+REPO+'/commit/main',b'\n'.join(encode(x) for x in lines)+b'\n','application/x-ndjson'))
        oid=result['commitOid']
        if not re.fullmatch('[0-9a-f]{40}',oid):raise ValueError('invalid fixed revision')
        return oid

    def record_failure(self,lane,event):
        if lane not in ('A','B') or event.get('kind')!='failed' or event.get('batch')!=BATCH or event.get('lane')!=lane:
            raise ValueError('incorrect alarm scope')
        path=PREFIX+'/'+lane+'/events/failed.json'
        raw=encode({k:event[k] for k in ('batch','lane','kind','revision','code','utc')})
        for attempt in range(4):
            try:
                with LOCK:
                    parent=self.head()
                    prior=self.file(parent,path)
                    if prior is not None:return parent
                    oid=self.commit(parent,[self.jsonop(path,raw)])
                    if self.file(oid,path)!=raw:raise ValueError('alarm readback differs')
                    return oid
            except error.HTTPError as exc:
                if exc.code not in (409,412,429,500,502,503,504):raise
                delay=max(1,int(exc.headers.get('Retry-After') or 2**attempt))
            except (TimeoutError,error.URLError):delay=2**attempt
            time.sleep(delay)
        raise TimeoutError('alarm archive deadline')

    def fixed(self,lane,row):
        if lane not in ('A','B') or not isinstance(row.get('room'),str) or not re.fullmatch(r'ppo-v31-[0-9a-f-]{36}',row['room']):raise ValueError('invalid lane or room')
        rev=row['revision'];kind=row['kind']
        if type(rev)!=int or not 0<=rev<=4096 or kind not in ('checkpoint','terminal'):raise ValueError('invalid revision')
        name='final' if kind=='terminal' else f'r{rev:06d}'
        folder=PREFIX+'/'+lane+'/'
        path=folder+'checkpoints/'+name+'.zip';receipt=folder+'receipts/'+name+'.json'
        identity={k:row[k] for k in ('revision','kind','room','sha256','size','stateHash','receiptHash','previousFileSha256')}
        raw=encode(dict(identity,batch=BATCH,lane=lane))
        # Each lane has one ordered writer. Parent-commit CAS arbitrates concurrent lanes.
        # Never hold the other lane behind a slow GET, Retry-After or readback.
        for attempt in range(6):
            try:
                head=self.head()
                seen=self.file(head,receipt)
                if seen is not None:
                    if seen!=raw:raise ValueError('receipt identity collision')
                    oid=head
                else:
                    if (rev or kind=='terminal'):
                        previous_rev=rev if kind=='terminal' else rev-1
                        previous=self.file(head,folder+f'receipts/r{previous_rev:06d}.json')
                        if previous is None:raise ValueError('previous HF receipt missing')
                        prev=json.loads(previous)
                        if prev['room']!=row['room'] or prev['sha256']!=row['previousFileSha256']:raise ValueError('HF checkpoint chain mismatch')
                    if self.file(head,path,True) is not None:raise ValueError('unclaimed archive path exists')
                    op={'key':'lfsFile','value':{'path':path,'oid':row['sha256'],'size':row['size'],'algo':'sha256'}}
                    oid=self.commit(head,[op,self.jsonop(receipt,raw)])
                if self.file(oid,receipt)!=raw or self.file(oid,path,True)!=(row['sha256'],row['size']):raise ValueError('fixed commit readback mismatch')
                return dict(identity,batch=BATCH,lane=lane,commit=oid,verified=True)
            except error.HTTPError as exc:
                if exc.code not in (409,412,429,500,502,503,504):raise
                wait=max(min(2**attempt,15),float(exc.headers.get('Retry-After') or 0))
            except (error.URLError,TimeoutError):wait=min(2**attempt,15)
            if attempt<5:time.sleep(wait)
        raise TimeoutError('HF CAS retry budget exhausted')

