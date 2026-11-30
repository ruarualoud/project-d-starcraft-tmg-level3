#!/usr/bin/env node
/** Research extractor, 2026-11-28. Built-in Node modules only; Node 20+.
 * Reads only official public downloader metadata and selected hash-verified CDN pieces.
 * Never executes installer, installs packages, saves signed cookies, raw maps or long dialogue.
 * Usage: node scripts/research/extract-sc1-character-source-receipts.mjs [output-manifest.json]
 * All response bodies are hard-capped at 20 MiB. Not a general MPQ implementation.
 * PKWARE decoder below is an altered JavaScript adaptation of the algorithm/tables in blast:
 * https://github.com/madler/zlib/tree/master/contrib/blast
 *
 * Copyright (C) 2003, 2012, 2013 Mark Adler
 * This software is provided 'as-is', without any express or implied warranty.
 * In no event will the author be held liable for any damages arising from the use of this software.
 * Permission is granted to anyone to use this software for any purpose, including commercial
 * applications, and to alter it and redistribute it freely, subject to the following restrictions:
 * 1. The origin of this software must not be misrepresented; you must not claim that you wrote
 * the original software. If you use this software in a product, an acknowledgment in the product
 * documentation would be appreciated but is not required.
 * 2. Altered source versions must be plainly marked as such, and must not be misrepresented
 * as being the original software.
 * 3. This notice may not be removed or altered from any source distribution.
 * Mark Adler    madler@alumni.caltech.edu
 */
import * as kcFs from 'node:fs/promises';
import * as kcCrypto from 'node:crypto';
import * as kcZlib from 'node:zlib';
const kcExtraLimit=20*1024*1024, kcPieceCache=new Map(), kcPieceReceipts=[];
let kcNetworkBytes=0;
const kcReadBudgetedBody=async response=>{
const declared=Number(response.headers.get('content-length'));
if(Number.isFinite(declared)&&declared>kcExtraLimit-kcNetworkBytes){await response.body?.cancel();throw Error('20 MiB total network limit');}
if(!response.body)throw Error('Missing public download response body');
const reader=response.body.getReader(),chunks=[];let bytes=0;
try{for(;;){const part=await reader.read();if(part.done)break;
if(kcNetworkBytes+part.value.byteLength>kcExtraLimit){await reader.cancel();throw Error('20 MiB total network limit');}
kcNetworkBytes+=part.value.byteLength;bytes+=part.value.byteLength;chunks.push(Buffer.from(part.value));}}finally{reader.releaseLock();}
return Buffer.concat(chunks,bytes);};
const kcCryptTable=new Uint32Array(0x500); let seed=0x100001;
for(let a=0;a<256;a++)for(let j=0;j<5;j++){seed=(seed*125+3)%0x2aaaab;let hi=(seed&0xffff)<<16;seed=(seed*125+3)%0x2aaaab;kcCryptTable[a+j*256]=(hi|(seed&0xffff))>>>0;}
const kcDclLit={"count":[0,0,0,0,1,11,20,21,16,7,5,10,91,74],"symbol":[32,69,97,101,105,108,110,111,114,115,116,117,45,49,65,67,68,73,76,78,79,82,83,84,98,99,100,102,103,104,109,112,10,13,40,41,44,46,48,50,51,52,53,55,56,61,66,70,77,80,85,107,119,9,34,39,42,47,54,57,58,71,72,87,91,95,118,120,121,43,62,75,86,88,89,93,33,36,38,113,122,0,60,63,74,81,90,92,106,123,124,1,2,3,4,5,6,7,8,11,12,14,15,16,17,18,19,20,21,22,23,24,25,27,28,29,30,31,35,37,59,64,94,96,125,126,127,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,225,229,233,238,242,243,244,26,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,224,226,227,228,230,231,232,234,235,236,237,239,240,241,245,246,247,248,249,250,251,252,253,254,255]};
const kcDclLen={"count":[0,0,1,3,3,4,3,2,0,0,0,0,0,0],"symbol":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]};
const kcDclDist={"count":[0,0,1,0,2,4,15,26,16,0,0,0,0,0],"symbol":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63]};
const kcDclBase=[3,2,4,5,6,7,8,9,10,12,16,24,40,72,136,264];
const kcDclExtra=[0,0,0,0,0,0,0,0,1,2,3,4,5,6,7,8];
const kcDecodeBencode = (b,pos)=>{var t=b[pos];if(t===0x69){var e=b.indexOf(0x65,pos+1);return [Number(b.subarray(pos+1,e).toString()),e+1];}if(t===0x6c||t===0x64){var isDict=t===0x64,out=isDict?{}:[],i=pos+1;while(b[i]!==0x65){if(isDict){var [k,j]=kcDecodeBencode(b,i);var [v,n]=kcDecodeBencode(b,j);out[k.toString()]=v;i=n;}else{var [v,n]=kcDecodeBencode(b,i);out.push(v);i=n;}}return [out,i+1];}var c=b.indexOf(0x3a,pos),len=Number(b.subarray(pos,c).toString());return[b.subarray(c+1,c+1+len),c+1+len];};

const kcHash = (name,type)=>{var s1=0x7fed7fed,s2=0xeeeeeeee;for(var c of Buffer.from(name.toUpperCase(),'latin1')){s1=(kcCryptTable[type*256+c]^((s1+s2)>>>0))>>>0;s2=(c+s1+s2+(s2<<5)+3)>>>0;}return s1;};

const kcDecrypt = (buf,key)=>{var out=Buffer.from(buf),s2=0xeeeeeeee;for(var i=0;i+4<=out.length;i+=4){s2=(s2+kcCryptTable[0x400+(key&0xff)])>>>0;var v=(out.readUInt32LE(i)^((key+s2)>>>0))>>>0;out.writeUInt32LE(v,i);key=(((~key<<21)+0x11111111)|(key>>>11))>>>0;s2=(v+s2+(s2<<5)+3)>>>0;}return out;};

const kcFindFile = (ar,name)=>{var h1=kcHash(name,1),h2=kcHash(name,2),init=kcHash(name,0)%ar.hashCount;for(var n=0;n<ar.hashCount;n++){var p=((init+n)%ar.hashCount)*16,ix=ar.hashes.readUInt32LE(p+12);if(ix===0xffffffff)return null;if(ix!==0xfffffffe&&ar.hashes.readUInt32LE(p)===h1&&ar.hashes.readUInt32LE(p+4)===h2){var q=ix*16;return{name,index:ix,offset:ar.blocks.readUInt32LE(q),compressedSize:ar.blocks.readUInt32LE(q+4),size:ar.blocks.readUInt32LE(q+8),flags:ar.blocks.readUInt32LE(q+12)};}}return null;};

const kcBlast = (input,limit=4096)=>{var at=0,buf=0,cnt=0,out=[];
var bits=n=>{while(cnt<n){if(at>=input.length)throw Error('DCL input exhausted');buf|=input[at++]<<cnt;cnt+=8;}var v=buf&((1<<n)-1);buf>>>=n;cnt-=n;return v;};
var decode=h=>{var code=0,first=0,index=0;for(var len=1;len<=13;len++){code|=bits(1)^1;var n=h.count[len];if(code<first+n)return h.symbol[index+code-first];index+=n;first=(first+n)<<1;code<<=1;}throw Error('DCL invalid code');};
var lit=bits(8),dict=bits(8);if(lit>1||dict<4||dict>6)throw Error('DCL header invalid');
for(;;){if(bits(1)){var sym=decode(kcDclLen),len=kcDclBase[sym]+bits(kcDclExtra[sym]);if(len===519)break;var db=len===2?2:dict,dist=(decode(kcDclDist)<<db)+bits(db)+1;if(dist>out.length)throw Error('DCL distance invalid');if(out.length+len>limit)throw Error('DCL output limit');for(var n=0;n<len;n++)out.push(out[out.length-dist]);}else{if(out.length>=limit)throw Error('DCL output limit');out.push(lit?decode(kcDclLit):bits(8));}}
return Buffer.from(out);};

const kcDecodeSectorV2 = (b,size)=>{if(b.length===size)return b;var method=b[0];if(method===2)return kcZlib.inflateSync(b.subarray(1));if(method===8)return kcBlast(b.subarray(1),size);throw Error('Unsupported compression 0x'+method.toString(16));};

const kcReadMission = async(ar,f)=>{
var b=await kcReadGlobalV2(ar.start+f.offset,f.compressedSize),key=kcHash(f.name.split('\\').pop(),3);
if(f.flags&0x20000)key=((key+f.offset)^f.size)>>>0;
var sectors=Math.ceil(f.size/ar.sectorSize),tb=b.subarray(0,(sectors+1)*4);if(f.flags&0x10000)tb=kcDecrypt(tb,(key-1)>>>0);
var out=[];for(var i=0;i<sectors;i++){var a=tb.readUInt32LE(i*4),z=tb.readUInt32LE((i+1)*4);if(a>z||z>b.length)throw Error('Sector bounds');var c=b.subarray(a,z);if(f.flags&0x10000)c=kcDecrypt(c,(key+i)>>>0);out.push(kcDecodeSectorV2(c,Math.min(ar.sectorSize,f.size-i*ar.sectorSize)));}
var r=Buffer.concat(out);if(r.length!==f.size)throw Error('Size mismatch');return r;};

const kcReadGlobalV2 = async(start,length)=>{var first=Math.floor(start/kcPieceSize),last=Math.floor((start+length-1)/kcPieceSize),arr=[];for(var n=first;n<=last;n++)arr.push(await kcGetPiece(n));return Buffer.concat(arr).subarray(start-first*kcPieceSize,start-first*kcPieceSize+length);};

const kcParseChk = b=>{var sections=[];for(var p=0;p+8<=b.length;){var tag=b.subarray(p,p+4).toString('latin1'),len=b.readUInt32LE(p+4);if(p+8+len>b.length)throw Error('CHK section bounds');sections.push({tag,offset:p,size:len,data:b.subarray(p+8,p+8+len)});p+=8+len;}var str=sections.find(x=>x.tag==='STR ');if(!str)throw Error('No STR section');var count=str.data.readUInt16LE(0),strings=[];for(var i=0;i<count;i++){var at=str.data.readUInt16LE(2+i*2),end=str.data.indexOf(0,at);if(end<0)end=str.data.length;strings.push({id:i+1,offset:str.offset+8+at,text:str.data.subarray(at,end).toString('utf8')});}return{sections,strings};};

const kcActionRefs = p=>{var out=[];for(var s of p.sections.filter(s=>s.tag==='TRIG'||s.tag==='MBRF'))for(var t=0;t<s.size/2400;t++)for(var a=0;a<64;a++){var q=t*2400+320+a*32,type=s.data[q+26];if(!type)continue;var str=s.data.readUInt32LE(q+4),wav=s.data.readUInt32LE(q+8);out.push({section:s.tag,trigger:t+1,action:a+1,type,stringId:str,wavId:wav,unitId:s.data.readUInt16LE(q+24),player:s.data.readUInt32LE(q+16),number:s.data.readUInt32LE(q+20),offset:s.offset+8+q});}return out;};

const kcCondRefs = (p,triggerNo)=>{var s=p.sections.find(s=>s.tag==='TRIG'),o=[];for(var i=0;i<16;i++){var q=(triggerNo-1)*2400+i*20,t=s.data[q+15];if(t)o.push({condition:i+1,type:t,locationId:s.data.readUInt32LE(q),player:s.data.readUInt32LE(q+4),amount:s.data.readUInt32LE(q+8),unitId:s.data.readUInt16LE(q+12),comparison:s.data[q+14]});}return o;};

const kcGetPiece = async n=>{if(kcPieceCache.has(n))return kcPieceCache.get(n);if(kcPieceReceipts.reduce((s,r)=>s+r.bytes,0)+kcPieceSize>kcExtraLimit)throw Error('20 MiB payload read limit');var r=await fetch(kcDirect+'/'+n,{headers:{Cookie:kcCookie},signal:AbortSignal.timeout(18000)});if(!r.ok)throw Error('Official piece HTTP '+r.status);var b=await kcReadBudgetedBody(r);var hash=kcCrypto.createHash('sha1').update(b).digest('hex'),expected=kcTorrent.info.pieces.subarray(n*20,n*20+20).toString('hex');if(hash!==expected)throw Error('Piece hash mismatch '+n);kcPieceCache.set(n,b);kcPieceReceipts.push({piece:n,bytes:b.length,sha1:hash});return b;};
const primaryOrigin='https://downloader.battle.net/download/getLegacy?product=STAR&locale=en-US&os=WIN';
const response=await fetch(primaryOrigin,{signal:AbortSignal.timeout(25000)}); if(!response.ok)throw Error('Official stub HTTP '+response.status);
const stub=await kcReadBudgetedBody(response);
const at=stub.indexOf(Buffer.from('d8:announce')); if(at<0)throw Error('No legacy torrent metadata');
const [kcTorrent]=kcDecodeBencode(stub,at);
if(kcTorrent.info.name.toString()!=='StarCraft 1.15.2 enUS Installer')throw Error('Installer version changed: re-locate indexes before use');
const cookieMatch=stub.toString('latin1').match(/bcac=expires=[0-9]+~access=[^\x00\r\n\s]+?~md5=[a-fA-F0-9]+/);
if(!cookieMatch)throw Error('No fresh public download signature');
const kcCookie=cookieMatch[0],kcDirect=kcTorrent['direct download'].toString(),kcPieceSize=kcTorrent.info['piece length'];
if(kcPieceSize!==262144)throw Error('Unexpected piece size');
if(kcDirect!=='http://rogue.blizzard.com.edgesuite.net/applications/StarCraft/1.15.2/Combo/enUS-2')throw Error('Official payload CDN/version changed; stop before downloading pieces');
const archiveDefinitions=[{"name":"Common\\BrooDat.mpq","start":1295457,"headerHex":"4d50511a20000000326e4c010000030002344b0102344c0100100000a3030000"},{"name":"Common\\BroodWar.mpq","start":23376531,"headerHex":"4d50511a200000000834112200000300c8651022c8e5102200080000e4040000"},{"name":"Common\\StarDat.mpq","start":627943814,"headerHex":"4d50511a200000008a00a403000003006a4ba2036a4ba30300100000520b0000"},{"name":"Common\\Starcraft.mpq","start":689293840,"headerHex":"4d50511a200000002ec72724000003006e4f27246e8f2724000400007c030000"}];
const archives=new Map();
for(const def of archiveDefinitions){const header=await kcReadGlobalV2(def.start,32);
if(header.toString('hex')!==def.headerHex)throw Error('Archive header changed '+def.name);
const ar={name:def.name,start:def.start,sectorSize:512*(2**header.readUInt16LE(14)),hashCount:header.readUInt32LE(24),blockCount:header.readUInt32LE(28)};
ar.hashes=kcDecrypt(await kcReadGlobalV2(ar.start+header.readUInt32LE(16),ar.hashCount*16),kcHash('(hash table)',3));
ar.blocks=kcDecrypt(await kcReadGlobalV2(ar.start+header.readUInt32LE(20),ar.blockCount*16),kcHash('(block table)',3));
archives.set(ar.name,ar);}
const expectedMaps=[{"resource":"campaign\\terran\\terran05\\staredit\\scenario.chk","archive":"Common\\Starcraft.mpq","sha256":"35cd98bc0590c0f36e5d8f75e41a29b254db2d6cf8dec5480e6ffd7602609829","selectedStringIds":[700,698,697,696,701,717,716,715,714,602,16,18,19,20,22,23]},{"resource":"campaign\\zerg\\zerg04\\staredit\\scenario.chk","archive":"Common\\Starcraft.mpq","sha256":"535c6d75f4225224abf36965627d7e7889c3e3b245a97d95843933d5cfb9de2a","selectedStringIds":[14,15,16,23,24,26,11,18,19,20,21,22,30,31,33,34,35,36]},{"resource":"campaign\\zerg\\zerg05\\staredit\\scenario.chk","archive":"Common\\Starcraft.mpq","sha256":"d758f917aebef2775b76bf90a5637fc7308ef4540334b05567e3c0caa6666e45","selectedStringIds":[69,70,71,72,73,74,75,30,31,86]},{"resource":"campaign\\zerg\\zerg06\\staredit\\scenario.chk","archive":"Common\\Starcraft.mpq","sha256":"f441dcbdc4878d16a0e71790464d9ef8d677aad0c85e2463d0fa4ff2616af1f1","selectedStringIds":[29,30,32,34,36,37,43,3,10,12,23,26,28,18,21]},{"resource":"campaign\\zerg\\zerg08\\staredit\\scenario.chk","archive":"Common\\Starcraft.mpq","sha256":"ea8af2d5458e5c27ad53419a80420f32619c60a7830eefd4742b767f3dc0cac2","selectedStringIds":[24,23,22,21,20,25,26,27,29,30,34,36,39]},{"resource":"campaign\\expzerg\\zerg03\\staredit\\scenario.chk","archive":"Common\\BroodWar.mpq","sha256":"3d4db669c12a60a60ee7edcebcaf77ebc79fd2e30e2418dc37dcb2701efa8eb2","selectedStringIds":[63,64,65,66,67,68,69,70,71,72,73,74,75,76,35,130,101,88,90,93,94,95,103]},{"resource":"campaign\\expzerg\\zerg05\\staredit\\scenario.chk","archive":"Common\\BroodWar.mpq","sha256":"cd85a53ed3c9345dd4f8987421b5709d8bf87faa7d038fe149790151c70ac6b9","selectedStringIds":[8,29,86,87,88,89,90,91,92,94,97,104,126,127,134,135,136,143,144,145,147,122,130,131,124,137,138,139,140,141]},{"resource":"campaign\\expzerg\\zerg08\\staredit\\scenario.chk","archive":"Common\\BroodWar.mpq","sha256":"22ac125001ebb5835a697f3186160d3bdfd2de8913e24ff9eb3adb25ba41423a","selectedStringIds":[23,76,46,47,48,49,50,51,52,53,54,55,56,57,93,94,95,96,97,98,99,100]},{"resource":"campaign\\expzerg\\zerg09\\staredit\\scenario.chk","archive":"Common\\BroodWar.mpq","sha256":"f7987c26f0b990d5b13e3e5dbd0f3788d11cf8bbe67c73aa5904bdbfc591b9a9","selectedStringIds":[34,45,76,77,78,79,80,81,38,123,28,29,30,31,32,33,36]},{"resource":"campaign\\expzerg\\zerg10\\staredit\\scenario.chk","archive":"Common\\BroodWar.mpq","sha256":"856026e96c23b5080bfb11a185fb86bdb8accf4f46c4113bfd3588192d97fbc4","selectedStringIds":[9,10,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,85,87,89,90]}];
const maps=[];
for(const target of expectedMaps){
const archive=archives.get(target.archive);
const file=kcFindFile(archive,target.resource);if(!file)throw Error('Missing target '+target.resource);
const decoded=await kcReadMission(archive,file),sha256=kcCrypto.createHash('sha256').update(decoded).digest('hex');if(sha256!==target.sha256)throw Error('Decoded map hash mismatch '+target.resource);
const parsed=kcParseChk(decoded);parsed.actions=kcActionRefs(parsed);
maps.push({resource:file.name,archive:archive.name,archiveGlobalStart:archive.start,mpqBlock:file,bytes:decoded.length,sha256,sections:parsed.sections.map(s=>({tag:s.tag,offset:s.offset,size:s.size})),selectedStrings:parsed.strings.filter(s=>target.selectedStringIds.includes(s.id)).map(s=>({id:s.id,offset:s.offset,utf8Bytes:Buffer.byteLength(s.text),sha256:kcCrypto.createHash('sha256').update(s.text).digest('hex')})),selectedActions:parsed.actions.filter(a=>target.selectedStringIds.includes(a.stringId)),victoryActions:parsed.actions.filter(a=>a.section==='TRIG'&&a.type===1).map(a=>({...a,conditions:kcCondRefs(parsed,a.trigger)}))});
}
const routingTargets=[{"archive":"Common\\BrooDat.mpq","resource":"arr\\mapdata.tbl","sha256":"ab4715c36e3af0062fffa5308953ef8c40850790144523b90ccd19529862f15b"},{"archive":"Common\\BrooDat.mpq","resource":"arr\\mapdata.dat","sha256":"06ce3127b9c77739f32ad606637943f022e5d0344afcf1e978494449ace37967"},{"archive":"Common\\StarDat.mpq","resource":"arr\\mapdata.tbl","sha256":"504a6f1250cc425255ffb98985af803403a75e6e5f9bc9f4f2da1b2f1279580f"},{"archive":"Common\\StarDat.mpq","resource":"arr\\mapdata.dat","sha256":"473a07e1d68b01e24d3e8aac95bc72de9100bc60efe8d53ea900e54386360b93"}];
const campaignRouting={tables:[],executable:null};
for(const target of routingTargets){const ar=archives.get(target.archive),f=kcFindFile(ar,target.resource);
if(!f)throw Error('Missing campaign routing table '+target.resource);
const b=await kcReadMission(ar,f),sha256=kcCrypto.createHash('sha256').update(b).digest('hex');if(sha256!==target.sha256)throw Error('Campaign routing table hash mismatch');
let entries=[];if(target.resource.endsWith('.tbl')){const n=b.readUInt16LE(0);for(let i=0;i<n;i++){const o=b.readUInt16LE(2+i*2),e=b.indexOf(0,o);entries.push({id:i+1,offset:o,path:b.subarray(o,e<0?b.length:e).toString('latin1')});}}else{for(let i=0;i<b.length/4;i++)entries.push({datIndex:i,byteOffset:i*4,tblId:b.readUInt32LE(i*4)});}
campaignRouting.tables.push({archive:ar.name,resource:f.name,bytes:b.length,sha256,entries});}
const exeReceipt={"globalOffset":1302812725,"compressedBytes":632550,"bytes":1220608,"sha256":"b1bf37ab5c6286c19d31c582e7ff73119edbbb162d227e06a99d3d77430daaf5"};
const exe=kcDecodeSectorV2(await kcReadGlobalV2(exeReceipt.globalOffset,exeReceipt.compressedBytes),exeReceipt.bytes);
if(kcCrypto.createHash('sha256').update(exe).digest('hex')!==exeReceipt.sha256)throw Error('Static executable hash mismatch');
campaignRouting.executable={...exeReceipt,executed:false,retained:false,resourceNameOffsets:[{offset:1055104,path:'arr\\mapdata.tbl'},{offset:1055120,path:'arr\\mapdata.dat'}]};
for(const r of campaignRouting.executable.resourceNameOffsets){if(exe.subarray(r.offset,r.offset+r.path.length).toString('latin1')!==r.path)throw Error('Campaign resource name mismatch');}
const route=campaignRouting.tables.find(t=>t.archive==='Common\\BrooDat.mpq'&&t.resource==='arr\\mapdata.tbl');
for(const m of maps){const dir=m.resource.replace('\\staredit\\scenario.chk',''),entry=route.entries.find(e=>e.path===dir);if(!entry)throw Error('Target not registered in official campaign table');m.canonLinkage={status:'official_campaign_registered_static',tblId:entry.id,datIndex:entry.id-1,tblByteOffset:entry.offset};}
const out={observedAt:new Date().toISOString(),networkRead:{responseBodyLimitBytes:kcExtraLimit,responseBodyBytes:kcNetworkBytes,stubBytes:stub.length,rawDataSaved:false},campaignRouting,schemaVersion:'starcraft-public-mpq-research-receipt-v1',primaryOrigin,payload:{name:kcTorrent.info.name.toString(),pieceBytes:kcPieceSize,publicPieceBase:kcDirect},downloadBudget:{limitBytes:kcExtraLimit,extraPayloadBytes:kcPieceReceipts.reduce((s,r)=>s+r.bytes,0),verifiedPieces:kcPieceReceipts},maps,copyrightScope:'Only hashes and action positions. No raw map, full dialogue or signed download data retained.'};
await kcFs.writeFile(process.argv[2]||'sc1-reproduced-mission-receipts.json',JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify({maps:maps.length,payloadBytes:out.downloadBudget.extraPayloadBytes,output:process.argv[2]||'sc1-reproduced-mission-receipts.json'}));
