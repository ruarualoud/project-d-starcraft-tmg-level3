"""Encrypted, bounded application messages; checkpoint payloads always go straight to HF."""
import fcntl
import math
import os
from email.utils import parsedate_to_datetime
import json
from pathlib import Path
import queue
import subprocess
import ssl
import sys
import threading
import time
from urllib import error,request
from checkpoint import atomic,encode

class RelayCooldown(TimeoutError):
    def __init__(self,limit):
        self.retry_at=limit['retryAt']
        self.provider_code=limit.get('providerCode')
        super().__init__('relay publication temporarily rate-limited')

class RelayQuotaDeadline(RuntimeError):
    def __init__(self,limit):
        self.retry_at=limit['retryAt']
        self.provider_code=limit.get('providerCode')
        super().__init__('relay publication embargo exceeds this task deadline')

def retry_after_seconds(raw,now):
    if raw is None:return 5
    value=str(raw).strip()
    if value.isdecimal():return max(1,int(value))
    try:return max(1,math.ceil(parsedate_to_datetime(value).timestamp()-now))
    except (TypeError,ValueError,OverflowError):return 5

def record_publish_limit(path,limit):
    # Share the restrictive timestamp across heartbeat, permit and commit
    # publications, including a restarted process on the same batch workspace.
    with path.with_suffix('.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        if path.exists():
            previous=json.loads(path.read_bytes())
            if previous['retryAt']>limit['retryAt']:return previous
        atomic(path,encode(limit))
        return limit

class Channel:
    def __init__(self,keys,route,deadline):
        self.keys=Path(keys).resolve();self.route=route;self.deadline=deadline
        settings=json.loads(self.keys.read_bytes())
        self.epoch=settings.get('epoch');self.since=settings.get('since','all')
        self.url='https://ntfy.sh/'+self.codec('topic',b'').decode()
        self.stop=threading.Event();self.messages=queue.Queue(maxsize=128)
        self.opened=threading.Event()
        self.known=set()
        self.context=ssl.create_default_context()
        if sys.platform=='darwin':
            roots=subprocess.check_output(['security','find-certificate','-a','-p','/System/Library/Keychains/SystemRootCertificates.keychain'],timeout=10)
            self.context.load_verify_locations(cadata=roots.decode())

    def codec(self,operation,raw):
        p=subprocess.run(['node',str(Path(__file__).with_name('channel.mjs')),operation,self.route,str(self.keys)],input=raw,capture_output=True,timeout=10)
        if p.returncode:raise ValueError('invalid control frame')
        return p.stdout

    def post(self,event,budget=90):
        raw=self.codec('seal',encode(dict(event,epoch=self.epoch) if self.epoch else event))
        deadline=min(time.time()+budget,self.deadline)
        limit_path=Path(os.environ.get('PAIR_NTFY_LIMIT_FILE',self.keys.parent/'ntfy-publish-limit.json'))
        while time.time()<deadline:
            if limit_path.exists():
                limit=json.loads(limit_path.read_bytes())
                remaining=limit['retryAt']-time.time()
                if remaining>0:
                    if limit['retryAt']>=self.deadline:raise RelayQuotaDeadline(limit)
                    if limit['retryAt']>=deadline:raise RelayCooldown(limit)
                    self.stop.wait(remaining)
                    continue
            req=request.Request(self.url,data=raw,headers={'Firebase':'no','Content-Type':'text/plain'})
            try:
                with request.urlopen(req,timeout=20,context=self.context) as resp:
                    result=json.load(resp)
                    if result.get('message')!=raw.decode():raise ValueError('message publication mismatch')
                return
            except error.HTTPError as ex:
                if ex.code not in (408,429,500,502,503,504):raise
                now=time.time()
                delay=retry_after_seconds(ex.headers.get('Retry-After'),now)
                if ex.code==429:
                    try:
                        data=json.loads(ex.read(4096))
                        code=data.get('code') if isinstance(data,dict) else None
                    except (OSError,ValueError):code=None
                    finally:ex.close()
                    limit=record_publish_limit(limit_path,dict(http=429,providerCode=code if type(code)==int else None,retryAt=now+delay,observedUtc=now))
                    if limit['retryAt']>=self.deadline:raise RelayQuotaDeadline(limit) from None
                    if limit['retryAt']>=deadline:raise RelayCooldown(limit) from None
                    continue
            except (error.URLError,TimeoutError,OSError):delay=3
            if time.time()+delay>=deadline:break
            self.stop.wait(delay)
        raise TimeoutError('control publication deadline')

    def listen(self):
        def reader():
            delay=2
            while not self.stop.is_set() and time.time()<self.deadline:
                try:
                    req=request.Request(self.url+'/json?since='+str(self.since),headers={'Cache-Control':'no-cache','Accept':'application/x-ndjson'})
                    with request.urlopen(req,timeout=75,context=self.context) as response:
                        for line in response:
                            if self.stop.is_set() or time.time()>=self.deadline:return
                            row=json.loads(line)
                            if row.get('event')=='open':self.opened.set()
                            if row.get('event')!='message' or row['id'] in self.known:continue
                            try:msg=json.loads(self.codec('open',row.get('message','').encode()))
                            except (ValueError,TypeError):continue
                            if self.epoch and msg.get('epoch')!=self.epoch:continue
                            self.known.add(row['id'])
                            self.messages.put(msg,timeout=8)
                except error.HTTPError as ex:
                    if ex.code not in (408,429,500,502,503,504):return
                    delay=retry_after_seconds(ex.headers.get('Retry-After'),time.time())
                except (TimeoutError,OSError,error.URLError,ValueError,queue.Full):delay=3
                self.stop.wait(min(delay,max(0,self.deadline-time.time())))
        threading.Thread(target=reader,name='encrypted-'+self.route,daemon=True).start()
        return self

