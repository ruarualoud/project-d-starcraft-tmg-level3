import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';import {qualify} from './final-geometry.mjs';
const D=import.meta.dirname;const rt=path.resolve(D,'../wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime');
const local=p=>import(path.join(rt,p));const {hashStarcraftTmgContract:hash}=await local('packages/authoritative-engine/referee-crypto-v1.mjs');
const c={D,local,hash,load:async f=>JSON.parse(await fs.readFile(f)),unpack:async f=>JSON.parse(gunzipSync(await fs.readFile(f)))};
await qualify(c,'Gate');
