import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readSessionCredential} from './wave4-session-key-v1.mjs';

const helper = fileURLToPath(new URL('./wave4-development-keychain.js', import.meta.url));

export async function readWave4DevelopmentCredential() {
  const child = spawn('/usr/bin/osascript', ['-l', 'JavaScript', helper], {
    env: {}, stdio: ['ignore', 'ignore', 'ignore', 'pipe'], timeout: 8000,
  });
  const closed = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', resolve);
  });
  const [status, credential] = await Promise.allSettled([closed, readSessionCredential(child.stdio[3])]);
  if (status.status === 'fulfilled' && status.value === 0 && credential.status === 'fulfilled')
    return credential.value;
  if (credential.status === 'fulfilled') credential.value.fill(0);
  throw Error('WAVE4_SAVED_DEVELOPMENT_KEY_UNAVAILABLE');
}
