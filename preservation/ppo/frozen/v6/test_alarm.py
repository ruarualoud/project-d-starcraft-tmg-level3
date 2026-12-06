"""Offline task-alarm contract checks; no network is used."""
import json,tempfile,time,unittest
from pathlib import Path
from unittest.mock import patch
import alarm_io as a

class Scope:
    def action(self,value,method):
        assert value['method']==method
        return value
class Http:
    fail=False
    def __init__(self,deadline):self.events=[]
    def put(self,action,path,size,digest,phase,revision):
        row=json.loads(path.read_bytes());assert set(row)=={'kind','run','room','revision','code','utc'}
        assert size==path.stat().st_size
        self.events.append({'attempt':1})
        if self.fail:raise a.Stop('OFFLINE_INJECTED_HTTP_FAILURE')
        return {'httpStatus':200}
class Checks(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
        self.action={'method':'PUT','url':'https://fixture.hf.co/private/one','headers':{}}
        self.patch=patch.object(a,'signed_info',return_value=({'host'},time.time(),time.time()+600));self.patch.start()
        self.obj=a.TaskAlarm({'alarmRun':'fixture-run','alarmPut':self.action},self.root,time.time()+300,Scope())
    def tearDown(self):self.patch.stop();self.tmp.cleanup()
    def test_exact_payload_delivered(self):
        with patch.object(a,'Http',Http):r=self.obj.send('test','A_ALARM_TEST',270,'fixture-room')
        assert r['delivered'] and r['httpStatus']==200
    def test_unknown_code_rejected(self):
        with self.assertRaises(a.Stop):self.obj.send('failed','PRIVATE_ERROR_TEXT',270,'fixture-room')
        assert not list(self.root.glob('*.status.json'))
    def test_changed_object_rejected(self):
        with self.assertRaises(a.Stop):self.obj.refresh({**self.action,'url':'https://fixture.hf.co/private/two'},'fixture-run')
    def test_changed_run_rejected(self):
        with self.assertRaises(a.Stop):self.obj.refresh(self.action,'another-run')
    def test_failure_preserves_local_evidence(self):
        with patch.object(a,'Http',Http),patch.object(Http,'fail',True):
            with self.assertRaises(a.Stop):self.obj.send('failed','A_INPUT_CONTRACT_REJECTED',270,'fixture-room')
        row=json.loads((self.root/'last.safe.json').read_bytes());assert not row['delivered'] and row['attempts']==1
        assert len(list(self.root.glob('*.status.json')))==1
if __name__=='__main__':unittest.main()
