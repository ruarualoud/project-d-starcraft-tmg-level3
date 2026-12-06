"""Finite desktop observer for one original game and its read-only status objects."""
import argparse
from datetime import datetime
import fcntl
import json
import math
import os
from pathlib import Path
import re
import subprocess
import time
from urllib.parse import urlsplit

from alarm import notify
from checkpoint import atomic, encode


def fetch(url):
    parsed = urlsplit(url)
    if not (parsed.scheme == 'https' and parsed.hostname and
            parsed.hostname.endswith(('.hf.co', '.huggingface.co')) and
            not parsed.username and not parsed.password and
            all(32 < ord(ch) < 127 and ch not in '"\\' for ch in url)):
        raise ValueError('invalid capability')
    # The system curl uses the desktop trust store. Keep the URL off argv and logs.
    result = subprocess.run(
        ['/usr/bin/curl', '-q', '--config', '-', '--proto', '=https',
         '--proto-redir', '=https', '--location', '--max-redirs', '4',
         '--max-time', '18', '--max-filesize', '8192', '--fail', '--silent'],
        input=('url = "' + url + '"\n').encode(), capture_output=True, timeout=22)
    if result.returncode:
        raise OSError('status GET unavailable')
    return json.loads(result.stdout)


def parse_event(row, run, room, now):
    if row.get('run') != run or row.get('room') != room:
        raise ValueError('wrong status identity')
    kind, revision, utc = row['kind'], row['revision'], row['utc']
    if kind not in {'test', 'failed', 'heartbeat', 'completed'}:
        raise ValueError('unknown status kind')
    if type(revision) is not int or not 0 <= revision <= 1000000:
        raise ValueError('invalid revision')
    if isinstance(utc, str):
        utc = datetime.fromisoformat(utc.replace('Z', '+00:00')).timestamp()
    if type(utc) not in {int, float} or not math.isfinite(utc) or not 0 < utc <= now + 180:
        raise ValueError('invalid event time')
    code = row.get('code') or kind.upper()
    if not isinstance(code, str) or not re.fullmatch(r'[A-Z0-9_]{1,96}', code):
        raise ValueError('invalid event code')
    return dict(kind=kind, revision=revision, utc=utc, code=code)


def alert(root, code, revision, message, source_time):
    event = root / f'{code}-r{revision}.json'
    if event.exists():
        return
    result = dict(code=code, revision=revision, sourceUtc=source_time, observedUtc=time.time())
    result['notification'] = notify(message)
    atomic(event, encode(result))


def observe(config, root):
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    lock = (root / 'observer.lock').open('a')
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    state_file = root / 'observer.json'
    now = time.time()
    state = (json.loads(state_file.read_bytes()) if state_file.exists() else
             dict(run=config['run'], room=config['room'], revision=config['fromRevision'],
                  armed=False, lastProgress=now, lastStatus=now, lastAlarmRead=now))
    if (state['run'], state['room']) != (config['run'], config['room']):
        raise ValueError('observer directory belongs to another run')
    if state.get('finished'):
        return
    while time.time() < config['deadline']:
        for channel in ('alarmGet', 'statusGet'):
            try:
                event = parse_event(fetch(config[channel]), config['run'], config['room'], time.time())
            except (OSError, ValueError, TypeError, KeyError, subprocess.TimeoutExpired):
                continue
            now = time.time()
            kind, rev, utc, code = (event[k] for k in ('kind', 'revision', 'utc', 'code'))
            if channel == 'alarmGet':
                state['lastAlarmRead'] = now
            else:
                state['lastStatus'] = max(state['lastStatus'], utc)
            if kind == 'test':
                alert(root, code, rev, f'云端原 A 归档报警演练 · {code} · R{rev}', utc)
            if rev > state['revision']:
                state.update(revision=rev, lastProgress=now, armed=True)
            if kind == 'failed':
                alert(root, code, rev, f'云端原 A 已停止 · {code} · R{rev}', utc)
                state['finished'] = 'failed'
            elif kind == 'completed':
                state['finished'] = 'completed'
            if state.get('finished'):
                break
        now = time.time()
        for last, delay, code, message in [
            ('lastAlarmRead', 300, 'ALARM_CHANNEL_LOST', '连续五分钟无法读取报警对象'),
            ('lastStatus', 300, 'ARCHIVER_HEARTBEAT_LOST', '连续五分钟未收到归档端新心跳'),
            ('lastProgress', 1200, 'CHECKPOINT_STALLED', '连续二十分钟没有新的已归档检查点')]:
            if not state.get('finished') and (last != 'lastProgress' or state['armed']) and now - state[last] >= delay:
                alert(root, code, state['revision'], f"云端原 A · {message} · R{state['revision']}", now)
        state.update(observedUtc=now, pid=os.getpid(), deadline=config['deadline'])
        atomic(state_file, encode(state))
        if state.get('finished'):
            return
        time.sleep(max(0, min(25, config['deadline'] - time.time())))
    alert(root, 'OBSERVER_DEADLINE', state['revision'], '原 A 的限时观测窗口已结束，请核对终局记录。', time.time())
    state['finished'] = 'observation_deadline'
    atomic(state_file, encode(state))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('config', type=Path)
    parser.add_argument('journal', type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    observe(json.loads(args.config.read_bytes()), args.journal)
