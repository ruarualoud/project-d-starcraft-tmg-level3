"""No-network regression for a provider embargo shared by both publishing roles."""
import io
import json
import os
import tempfile
import time
import unittest
from email.message import Message
from email.utils import formatdate
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
from transport import Channel, RelayQuotaDeadline, RelayCooldown, retry_after_seconds

class LimitTests(unittest.TestCase):
    def setUp(self):
        saved=patch.dict(os.environ)
        saved.start()
        self.addCleanup(saved.stop)
        os.environ.pop('PAIR_NTFY_LIMIT_FILE',None)

    def channel(self,config,route,deadline):
        c=object.__new__(Channel)
        c.keys=config;c.route=route;c.deadline=deadline;c.url='https://example.invalid/topic'
        c.epoch='test';c.context=None;c.codec=lambda op,raw:b'sealed-test'
        import threading
        c.stop=threading.Event()
        return c
    def rejection(self,seconds):
        h=Message();h['Retry-After']=str(seconds)
        return HTTPError('https://example.invalid',429,'limited',h,io.BytesIO(b'{"code":42908}'))
    def test_embargo_persists_and_heartbeat_does_not_publish_again(self):
        with tempfile.TemporaryDirectory() as d:
            config=Path(d)/'config.json';end=time.time()+90
            with patch('transport.request.urlopen',side_effect=self.rejection(3600)) as send:
                with self.assertRaises(RelayQuotaDeadline) as first:self.channel(config,'request',end).post({},budget=2)
                with self.assertRaises(RelayQuotaDeadline):self.channel(config,'alertA',end).post({},budget=2)
            self.assertEqual(send.call_count,1)
            self.assertEqual(first.exception.provider_code,42908)
            self.assertGreater(first.exception.retry_at,end)
    def test_embargo_inside_job_beyond_one_request_budget(self):
        with tempfile.TemporaryDirectory() as d, patch('transport.request.urlopen',side_effect=self.rejection(60)) as send:
            with self.assertRaises(RelayCooldown) as result:self.channel(Path(d)/'config.json','reply',time.time()+600).post({},budget=1)
            self.assertGreater(result.exception.retry_at,time.time()+50)
            self.assertEqual(send.call_count,1)
    def test_http_date_is_respected(self):
        self.assertEqual(retry_after_seconds(formatdate(1200,usegmt=True),1000),200)
if __name__=='__main__':unittest.main()
