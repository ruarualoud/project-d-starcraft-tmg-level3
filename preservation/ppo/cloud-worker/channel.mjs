import {createHmac,createCipheriv,createDecipheriv,hkdfSync,randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
const [mode, route, configPath]=process.argv.slice(2);
const config=JSON.parse(readFileSync(configPath));
if(config.batch!=='cloud-selfplay-20261205-pair01'||!['request','reply','alertA','alertB','armA','armB'].includes(route))throw Error('scope');
const seed=Buffer.from(config.keys[route],'hex');if(seed.length!==32)throw Error('key');
const aad=Buffer.from(config.batch+'/'+route+'/v1');
const key=Buffer.from(hkdfSync('sha256',seed,Buffer.from(config.batch),aad,32));
if(mode==='topic')process.stdout.write('sc-'+createHmac('sha256',seed).update(aad).digest('hex').slice(0,48));
else if(mode==='seal'){
 const plain=readFileSync(0);if(plain.length>12000)throw Error('length');
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(aad);
 const body=Buffer.concat([cipher.update(deflateRawSync(plain)),cipher.final()]);
 const wire=Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url');if(wire.length>3900)throw Error('length');
 process.stdout.write(wire);
}else if(mode==='open'){
 const wire=readFileSync(0,'utf8').trim();if(!/^[A-Za-z0-9_-]{40,3900}$/.test(wire))throw Error('frame');
 const raw=Buffer.from(wire,'base64url'),cipher=createDecipheriv('aes-256-gcm',key,raw.subarray(0,12));
 cipher.setAAD(aad);cipher.setAuthTag(raw.subarray(12,28));const z=Buffer.concat([cipher.update(raw.subarray(28)),cipher.final()]);
 process.stdout.write(inflateRawSync(z,{maxOutputLength:12000}));
}else throw Error('mode');

