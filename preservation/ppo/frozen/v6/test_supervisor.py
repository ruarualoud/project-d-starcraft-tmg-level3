"""Mock transport only; every file operation is in a disposable fixture spool."""
import contextlib,io,json,shutil,tempfile,time,unittest
from pathlib import Path
from unittest.mock import patch
import run_segment_a as run

class FakeScope:
    def action(self,value,*args,**kwargs):return value
    def slot(self,value,n):assert value['revision']==n;return value
class FakeHttp:
    def __init__(self,receipt):self.events=[];self.receipt=receipt;self.puts=[]
    def put(self,action,path,size,digest,phase,n):
        assert path.stat().st_size==size and run.sha(path)==digest;self.puts.append(phase);return {'httpStatus':200}
    def get(self,action,phase,n,*args):return b'encrypted-fixture' if phase=='grant' else json.dumps(self.receipt).encode()

class Checks(unittest.TestCase):
    def case(self,bad_receipt=False,bad_grant=False):
        with tempfile.TemporaryDirectory(dir=run.HERE,prefix='mock-cas-') as temp:
            root=Path(temp);spool=root/'spool';queue=spool/'queue';queue.mkdir(parents=True);(spool/'acks').mkdir()
            for name in ('r000271.zip','r000271.json'):shutil.copy2(run.HERE/'offline-step/spool/queue'/name,queue/name)
            shutil.copy2(run.SPOOL/'acks/r000270.json',spool/'acks/r000270.json')
            row=json.loads((queue/'r000271.json').read_bytes());receipt={**{k:row[k] for k in run.FIELDS},'batch':run.BATCH,'lane':'A','verified':True,'commit':'f'*40}
            if bad_receipt:receipt['sha256']='0'*64
            instance=run.Supervisor.__new__(run.Supervisor);instance.run=root/'driver';instance.run.mkdir()
            for name in ('requests','grants','continue'):(instance.run/name).mkdir()
            instance.m=json.loads((run.HERE/'payload/manifest.json').read_bytes());instance.scope=FakeScope();instance.slot={'revision':271,'req':{},'grant':{}};instance.http=FakeHttp(receipt);instance.child=None;instance.alarm=type('Alarm',(),{'refresh':lambda *args:None})();instance.steps=[];instance.state='prepared';instance.t0=None;instance.deadline=time.time()+300;instance.cutoff=time.time()+200
            offer={'revision':271,'sha256':'0'*64 if bad_grant else row['sha256'],'put':{},'get':{},'next':None}
            with patch.object(run,'SPOOL',spool),patch.object(run,'Q',queue),patch.object(run,'ROOMPATH',Path(run.CFG['isolatedRoom'])),patch.object(run,'cms',return_value=offer),contextlib.redirect_stdout(io.StringIO()):
                if bad_receipt or bad_grant:
                    with self.assertRaises(run.Stop):instance.archive(271)
                    assert (queue/'r000271.zip').exists() and (queue/'r000271.json').exists() and not (spool/'acks/r000271.json').exists()
                    if bad_grant:assert instance.http.puts==['request']
                else:
                    instance.archive(271)
                    assert json.loads((spool/'acks/r000271.json').read_bytes())==receipt
                    assert not (queue/'r000271.zip').exists() and not (queue/'r000271.json').exists()
                    assert instance.steps[0]['coldAckVerified'] and instance.steps[0]['zipTicketRemoved']
    def test_matching_fixed_receipt_cold_read_then_gc(self):self.case()
    def test_wrong_fixed_identity_retains_both_source_files(self):self.case(bad_receipt=True)
    def test_wrong_grant_identity_prevents_data_upload(self):self.case(bad_grant=True)

if __name__=='__main__':unittest.main()
