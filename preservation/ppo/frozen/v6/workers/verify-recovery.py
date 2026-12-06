"""Regression for an ambiguous commit reply, the archive backlog, and the recovery epoch."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from recovery_io import archive_ticket, wait_capacity, temporary_error
from checkpoint import encode

class RecoveryTests(unittest.TestCase):
    def test_reply_lost_after_commit_does_not_put_twice(self):
        counters={'put':0,'commit':0}
        class Relay:
            def upload(self,row,path):counters['put']+=1
            def verify(self,row):
                counters['commit']+=1
                if counters['commit']==1:raise TimeoutError()
                return dict(row,batch='cloud-selfplay-20261205-pair01',lane='A',verified=True,commit='a'*40)
        with tempfile.TemporaryDirectory() as directory:
            p=Path(directory);sp=p/'spool'
            for x in (sp/'queue',sp/'acks',p/'sent'):x.mkdir(parents=True)
            from checkpoint import digest
            row=dict(kind='checkpoint',revision=70,room='original',file='r000070.zip',size=2,sha256=digest(b'AB'),previousFileSha256='p',stateHash='s',receiptHash='r')
            path=sp/'queue'/row['file'];path.write_bytes(b'AB');path.with_suffix('.json').write_bytes(encode(row))
            with self.assertRaises(TimeoutError):archive_ticket(Relay(),sp,p,'A',row)
            self.assertTrue(path.is_file())
            archive_ticket(Relay(),sp,p,'A',row)
            self.assertFalse(path.exists());self.assertTrue((sp/'acks/r000070.json').exists())
            self.assertEqual(counters,{'put':1,'commit':2})
    def test_queue_releases_after_old_eight_minute_limit(self):
        with tempfile.TemporaryDirectory() as directory:
            p=Path(directory);sp=p/'spool';q=sp/'queue';q.mkdir(parents=True)
            for i in range(8):(q/(str(i)+'.zip')).touch()
            now=[100.]
            def sleep(seconds):
                now[0]+=seconds
                if now[0]>590 and (q/'7.zip').exists():(q/'7.zip').unlink()
            with patch('recovery_io.time.time',side_effect=lambda:now[0]),patch('recovery_io.time.sleep',side_effect=sleep),patch('recovery_io.shutil.disk_usage') as disk:
                disk.return_value.free=4*1024**3
                wait_capacity(sp,p,1000)
            self.assertGreater(now[0],580);self.assertFalse((p/'archive-failure.json').exists())
    def test_integrity_error_is_never_retried(self):
        self.assertFalse(temporary_error(ValueError('wrong sha256')))
        self.assertTrue(temporary_error(TimeoutError()))
if __name__=='__main__':unittest.main()
