import argparse,datetime as dt,hashlib,json,tempfile
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit
from cryptography.hazmat.primitives import serialization
from archive_release import Archives
from wave3_mailbox import Consumer,Hold,MAILBOX,META,Reply,atomic,parse,ticket_envelope,unseal,valid_attempt
args = argparse.ArgumentParser(description='Run the Python consumer against a synthetic Node-issued envelope without network access.')
args.add_argument('--fixture', required=True, type=Path)
args.add_argument('--fixture-sha256', required=True)
args.add_argument('--output', required=True, type=Path)
opts = args.parse_args()
data = opts.fixture.read_bytes()
digest = hashlib.sha256(data).hexdigest()
assert len(data) <= 65536 and digest == opts.fixture_sha256
f=parse(data);assert f['fixtureOnly'] is True
begin=f['atUnixSeconds'];end=f['expected']['deadlineUnixSeconds'];assert type(begin) is int and type(end) is int and 10**9<begin<end<10**10
obj=f['object'];want=f['expected']['attempt'];issued=f['issuedHeaders'];assert valid_attempt(want) and len(want)==36 and issued[META+'attempt']==want and int(issued[META+'deadline'])==end
assert type(obj['crc64Ecma']) is str and obj['crc64Ecma']==f['expected']['crc64'] and int(obj['crc64Ecma'])>2**53
key=serialization.load_pem_private_key(f['testPrivateKeyPem'].encode(),None)
decrypted=unseal(ticket_envelope(issued),key)
routes=decrypted['tickets'][obj['sha256']]
hosts={urlsplit(x).netloc for x in (routes['head'],routes['put'],decrypted['control']['ack'],decrypted['control']['poll'])}
assert len(hosts)==1
test_host=hosts.pop()
clock=lambda:dt.datetime.fromtimestamp(begin,dt.timezone.utc)
home=Path(tempfile.mkdtemp(prefix='wave3-node-ack-proof-'))
marker=home/'fixture-already-released.json'
atomic(marker,{'request':f['requestId'],'status':'already_released','unlink_count':0})
class SimulatedAirGap:
    def __init__(self):
        self.headers=issued.copy();self.acks=[];self.interrupt=True
    def call(self,method,url,resource,headers=None,file=None):
        assert resource==MAILBOX and file is None
        if method=='HEAD':return Reply(200,self.headers.copy())
        assert method=='PUT' and headers[META+'state']=='ack' and headers[META+'attempt']==want
        self.acks.append(headers.copy())
        self.headers={k:v for k,v in headers.items() if k.startswith(META) or k=='content-length'}
        if self.interrupt:
            self.interrupt=False
            raise Hold('simulated_exit_after_receiving_ack')
        return Reply(200,{})
class TerminalArchive:
    def __init__(self):self.proofs=[]
    def admit_new(self, request, item):
        assert request == f['requestId'] and item == obj and parse(marker.read_bytes())['status'] == 'already_released'
    def consume(self,request,item,urls,fresh):
        assert request==f['requestId'] and item==obj and parse(marker.read_bytes())['unlink_count']==0
        fresh()
        proof=Archives.head_proof(None,Reply(200,{'content-length':str(item['bytes']),'x-oss-hash-crc64ecma':item['crc64Ecma'],
                                   'x-oss-request-id':'fixture-crc64-head'}),item)
        assert proof['crc64_ecma']==f['expected']['crc64']
    def publish(self,request,attempt):
        assert request==f['requestId'] and attempt==want
        self.proofs.append(attempt)
io=SimulatedAirGap();archive=TerminalArchive()
def client():return Consumer(home,f['manifest'],key,io,archive,clock=clock,stable_issuer=True)
try:
    with patch('wave3_mailbox.HOST',test_host):
        try:client().run_ticket(Reply(200,issued));raise AssertionError('expected crash')
        except Hold as error:assert str(error)=='simulated_exit_after_receiving_ack',str(error)
        assert client().run_ticket(Reply(200,io.headers))=='mailbox_acknowledged'
        assert client().run_ticket(Reply(200,issued))=='repeat_acknowledged_attempt'
    assert len(io.acks)==1 and archive.proofs==[want]
    ack=io.acks[0]
    assert set(ack)=={META+x for x in ('channel','request','attempt','deadline','queue','state')}|{'content-type','content-length'}
    assert ack['content-length']=='0' and ack['content-type']=='application/octet-stream' and ack[META+'queue']==issued[META+'queue'] and ack[META+'deadline']==str(end)
    proof={'fixtureOnly':True,'fixtureSha256':digest,'ackHeaders':ack,'checks':{'uuid_preserved':True,'deadline_unix_seconds':end,'at_unix_seconds':begin,
      'crc64_ecma_as_decimal_string':obj['crc64Ecma'],'reconciled_after_restart':True,'simulated_ack_writes':1,'network_requests':0,'archive_unlinks':0}}
    out=opts.output
    atomic(out,proof);x=out.read_bytes()
    print(json.dumps({'path':str(out),'bytes':len(x),'sha256':hashlib.sha256(x).hexdigest(),'checks':proof['checks']},ensure_ascii=False))
except (AssertionError,Hold,ValueError,KeyError) as e:
    print({'fixture_passed':False,'error_type':type(e).__name__,'reason':str(e) if isinstance(e,Hold) else 'fixture_assertion'})
    raise SystemExit(2)
