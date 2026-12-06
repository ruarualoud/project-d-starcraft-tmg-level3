"""Encrypted, bounded application messages; checkpoint payloads always go straight to HF."""
import hashlib
import json
from pathlib import Path
import queue
import subprocess
import ssl
import sys
import threading
import time
from urllib import error,request
from checkpoint import encode

class Channel:
    def __init__(self,keys,route,deadline):
        self.keys=Path(keys).resolve();self.route=route;self.deadline=deadline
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
        raw=self.codec('seal',encode(event))
        deadline=min(time.time()+budget,self.deadline)
        while time.time()<deadline:
            req=request.Request(self.url,data=raw,headers={'Firebase':'no','Content-Type':'text/plain'})
            try:
                with request.urlopen(req,timeout=20,context=self.context) as resp:
                    result=json.load(resp)
                    if result.get('message')!=raw.decode():raise ValueError('message publication mismatch')
                return
            except error.HTTPError as ex:
                if ex.code not in (408,429,500,502,503,504):raise
                delay=max(2,int(ex.headers.get('Retry-After') or 5))
            except (error.URLError,TimeoutError,OSError):delay=3
            if time.time()+delay>=deadline:break
            self.stop.wait(delay)
        raise TimeoutError('control publication deadline')

    def listen(self):
        def reader():
            delay=2
            while not self.stop.is_set() and time.time()<self.deadline:
                try:
                    req=request.Request(self.url+'/json?since=all',headers={'Cache-Control':'no-cache','Accept':'application/x-ndjson'})
                    with request.urlopen(req,timeout=75,context=self.context) as response:
                        for line in response:
                            if self.stop.is_set() or time.time()>=self.deadline:return
                            row=json.loads(line)
                            if row.get('event')=='open':self.opened.set()
                            if row.get('event')!='message' or row['id'] in self.known:continue
                            try:msg=json.loads(self.codec('open',row.get('message','').encode()))
                            except (ValueError,TypeError):continue
                            self.known.add(row['id'])
                            self.messages.put(msg,timeout=8)
                except error.HTTPError as ex:
                    if ex.code not in (408,429,500,502,503,504):return
                    delay=max(2,int(ex.headers.get('Retry-After') or 5))
                except (TimeoutError,OSError,error.URLError,ValueError):delay=3
                self.stop.wait(min(delay,max(0,self.deadline-time.time())))
        threading.Thread(target=reader,name='encrypted-'+self.route,daemon=True).start()
        return self

