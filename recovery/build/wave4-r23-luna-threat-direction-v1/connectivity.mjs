import https from 'node:https';import dns from 'node:dns/promises';
const addresses=await dns.lookup('api.openai.com',{all:true});if(!addresses.length)throw Error('No address');
await new Promise((resolve,reject)=>{const req=https.get('https://api.openai.com/v1/models',{signal:AbortSignal.timeout(12000)},r=>{r.resume();r.once('end',()=>r.statusCode===401?resolve():reject(Error('Endpoint health HTTP '+r.statusCode)));});req.once('error',reject);});
console.log('DNS and TLS endpoint verified without model invocation');
