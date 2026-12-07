"""Use the production signer and consumer with a temporary recipient and fixture credentials."""

import datetime as dt
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

from wave3_mailbox import Consumer, Hold, META, parse


ROOT = Path(__file__).resolve().parents[2]
SIGN = """
import { readFileSync } from 'node:fs';
import { createHash, createPublicKey } from 'node:crypto';
import { buildPollRenewal } from './.github/wave3-oss-mailbox.mjs';
import { sealMailboxPayload, signOssUrl } from './.github/wave3-oss-ticket.mjs';
const { pem, short, legacy } = JSON.parse(readFileSync(0, 'utf8'));
const at = new Date('2026-12-07T06:00:00.555Z');
const recipient = createPublicKey(pem);
const credentials = { AccessKeyId: 'fixture', AccessKeySecret: 'fixture', SecurityToken: 'fixture',
  Expiration: new Date(at.getTime() + (short ? 240 : 3600) * 1000).toISOString() };
const headers = buildPollRenewal('fixture', credentials, recipient, at, 3300);
if (legacy) {
  const poll = signOssUrl('fixture', 'starcraft/v1/wave3/control/archive-ticket', credentials, 'HEAD', {}, at, 3300);
  const validUntil = Number(headers['x-oss-meta-wave3-poll-until']) - 15;
  const envelope = sealMailboxPayload({ control: { kind: 'wave3.mailbox-head-renewal.v1', poll, validUntil } }, recipient);
  headers['x-oss-meta-wave3-poll-until'] = String(validUntil);
  headers['x-oss-meta-wave3-poll-renewal'] = envelope.toString('base64');
  headers['x-oss-meta-wave3-poll-renewal-sha256'] = createHash('sha256').update(envelope).digest('hex');
}
process.stdout.write(JSON.stringify(headers));
"""


class RenewalContract(unittest.TestCase):
    def test_signed_expiry_is_accepted_and_survives_restart(self):
        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        pem = key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo).decode()
        start = dt.datetime(2026, 12, 7, 6, tzinfo=dt.timezone.utc)
        for short, legacy in [(False, True), (False, False), (True, False)]:
            with self.subTest(short=short, legacy=legacy), tempfile.TemporaryDirectory() as temp:
                home = Path(temp)
                def client():
                    return Consumer(home, {'items': []}, key, None, None, clock=lambda: start + dt.timedelta(seconds=1))
                result = subprocess.run(['node', '--input-type=module', '-e', SIGN], cwd=ROOT,
                                        input=json.dumps(dict(pem=pem, short=short, legacy=legacy)),
                                        text=True, capture_output=True, check=True)
                headers = json.loads(result.stdout)
                with patch('wave3_mailbox.HOST', 'fixture.oss-cn-hangzhou.aliyuncs.com'):
                    if legacy:
                        with self.assertRaisesRegex(Hold, 'poll_renewal_exceeds_declared_limit'):
                            client().renew_head(headers)
                        self.assertFalse((home / 'poll.json').exists())
                    else:
                        self.assertTrue(client().renew_head(headers))
                        expiry = dt.datetime.fromisoformat(parse((home / 'poll.json').read_bytes())['valid_until_utc'])
                        self.assertEqual(int(expiry.timestamp()), int(headers[META + 'poll-until']))
                        self.assertEqual((expiry - start).total_seconds(), 225 if short else 3300)
                        self.assertFalse(client().renew_head(headers))


if __name__ == '__main__':
    unittest.main()
