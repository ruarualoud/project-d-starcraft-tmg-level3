"""Task-scoped single-object alarm PUT. No route or credential is logged."""
import argparse,hashlib,json,time,urllib.parse
from pathlib import Path
from chain_common import Scope,Http,Stop,need,atomic,read,signed_info
FAILED={'A_FINAL_ARCHIVE_CAPABILITY_MISSING','A_STARTUP_FAILED','A_INPUT_CONTRACT_REJECTED','A_NATIVE_EXITED','A_ARCHIVE_FAILED','A_SAFE_STOP_FAILED','A_DEADLINE'}
class TaskAlarm:
    def __init__(self,descriptor,directory,deadline,scope=None):
        self.directory=Path(directory);self.directory.mkdir(mode=0o700,parents=True,exist_ok=True);self.deadline=deadline;self.scope=scope or Scope();self.target=None;self.run=None
        self.refresh(descriptor['alarmPut'],descriptor['alarmRun'])
    def refresh(self,put,run):
        need(isinstance(run,str) and 1<=len(run)<=128,'ALARM_RUN_FORMAT')
        action=self.scope.action(put,'PUT');p=urllib.parse.urlsplit(action['url']);target=(p.netloc.lower(),p.path)
        if self.target is not None:need(self.target==target and self.run==run,'ALARM_OBJECT_CHANGED')
        h={k.lower():v for k,v in action['headers'].items()};need('if-none-match' not in h and 'if-match' not in h,'ALARM_MUST_ALLOW_TEST_AND_FAILURE_OVERWRITE')
        _,_,expires=signed_info(action);self.target=target;self.run=run;self.put=action;self.expires=expires
        atomic(self.directory/'capability.safe.json',{'configured':True,'objectIdentitySha256':hashlib.sha256((target[0]+target[1]).encode()).hexdigest(),'expiresUtc':expires,'taskDeadlineUtc':self.deadline})
    def send(self,kind,code,revision,room):
        need((kind=='test' and code=='A_ALARM_TEST') or (kind=='failed' and code in FAILED),'ALARM_CODE_WHITELIST')
        need(type(revision) is int and 0<=revision<=4096,'ALARM_REVISION')
        value={'kind':kind,'run':self.run,'room':room,'revision':revision,'code':code,'utc':round(time.time(),3)}
        raw=json.dumps(value,ensure_ascii=True,separators=(',',':')).encode();need(len(raw)<=2048,'ALARM_BODY_LIMIT')
        h=dict(self.put['headers']);lengths=[(k,v) for k,v in h.items() if k.lower()=='content-length']
        if lengths:
            size=int(lengths[0][1]);need(len(raw)<=size<=2048,'ALARM_SIGNED_LENGTH');raw+=b' '*(size-len(raw))
        else:h['Content-Length']=str(len(raw))
        if not any(k.lower()=='content-type' for k in h):h['Content-Type']='application/json'
        digest=hashlib.sha256(raw).hexdigest();need(all(v in (digest,'UNSIGNED-PAYLOAD') for k,v in h.items() if k.lower()=='x-amz-content-sha256'),'ALARM_BODY_HASH_SCOPE')
        action={**self.put,'headers':h};event_id=str(time.time_ns());body=self.directory/(event_id+'.json');body.write_bytes(raw)
        status={'kind':kind,'code':code,'revision':revision,'utc':value['utc'],'bytes':len(raw),'bodySha256':digest,'delivered':False};atomic(self.directory/(event_id+'.status.json'),status)
        http=Http(min(self.deadline+60,self.expires));started=time.monotonic()
        try:
            result=http.put(action,body,len(raw),digest,'alarm_'+kind,revision);status.update(delivered=True,httpStatus=result['httpStatus'],seconds=time.monotonic()-started,attempts=len(http.events));atomic(self.directory/'last.safe.json',status)
        except Exception as e:
            status.update(errorType=type(e).__name__,seconds=time.monotonic()-started,attempts=len(http.events));atomic(self.directory/'last.safe.json',status);atomic(self.directory/(event_id+'.status.json'),status);raise
        atomic(self.directory/(event_id+'.status.json'),status);return status
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--test',action='store_true');a=p.parse_args();root=Path(__file__).resolve().parent
    cfg=read(root/'config.safe.json');alarm=TaskAlarm(read(root/'alarm-config.private.json'),root/'alarm-preflight',cfg['archiveDeadlineUtc'])
    if a.test:print(json.dumps(alarm.send('test','A_ALARM_TEST',270,cfg['room']),separators=(',',':')))
