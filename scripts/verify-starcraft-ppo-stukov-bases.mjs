import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {atomicWrite} from './lib/development-context.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=async name=>fs.readFile(path.join(root,name));
const json=async name=>JSON.parse(await read(name));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const release='content/source-releases/wave4-20261127';
const estimates=await json(release+'/geometry-engineering/stukov-unit-base-estimates.json');
const dataset=await json(release+'/dataset.json');
const rawFile=release+'/raw/army_units.json';
const rawBytes=await read(rawFile);
const index=await json(release+'/source-index.json');
assert.equal(digest(rawBytes),index.entries.find(entry=>entry.path===rawFile).byteHash);
const raw=JSON.parse(rawBytes).documents;
const reviewed=await json('content/source-releases/wave3-20261112-geometry-references-v1.json');
const prior=await json('content/source-releases/wave3-20261112-geometry-v2.json');
const bulletinFile='content/release-inputs/wave3-human-v1/c5fe1cf4b776-wave3-bases-official-news.json.gz';
const bulletin=JSON.parse(gunzipSync(await read(bulletinFile))).fields.content.stringValue;
const rows=[];
for(const unit of ['stukov','infested_marine','infested_trooper']){
  const key='army_units:'+unit,record=dataset.recordsByKey[key];
  const document=raw.find(row=>row.name.split('/').at(-1)===unit);
  const estimate=estimates.find(row=>row.recordKey===key);
  assert.ok(document && record && estimate);
  assert.equal(estimate.sourceRecordHash,record.sourceRecordHash);
  assert.equal(estimate.payloadHash,record.payloadHash);
  const image=await read(estimate.sourceImage.ref);
  assert.equal(image.length,estimate.sourceImage.byteLength);
  assert.equal(digest(image),estimate.sourceImage.byteHash);
  const dimensionFields=Object.keys(document.fields).filter(k=>/base|diameter|millimet|footprint/i.test(k));
  const printed=[...reviewed.profiles,...prior.profiles].filter(profile=>profile.recordKey===key);
  const bulletinMentionsUnit=bulletin.toLowerCase().includes(record.payload.name.toLowerCase());
  rows.push({key,sourceRecordHash:record.sourceRecordHash,payloadHash:record.payloadHash,
    unitCardPhysicalFields:dimensionFields,printedProfiles:printed.map(p=>p.printedBase),bulletinMentionsUnit,
    cardSizeCharacteristic:record.payload.stats.size,engineeringEstimateMm:estimate.diameterMillimetres,
    estimateBoundsMm:estimate.uncertaintyMillimetres,imageSource:estimate.sourceImage.ref,
    imageDigest:digest(image),estimateMethod:estimate.method,officialPhysicalAuthority:estimate.officialPhysicalAuthority});
}
const result={datasetHash:dataset.datasetHash,rawArmySourceHash:digest(rawBytes),officialBulletin:bulletinFile,
  reviewedSheetSources:Object.keys(reviewed.sourceFiles),reviewedReferenceEntries:reviewed.profiles.length,
  priorGeometryEntries:prior.profiles.length,rows,trainingTruth:false};
await atomicWrite(path.join(root,'docs/development/ppo/evidence/stukov-physical-bases-local.public.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(rows.map(({key,engineeringEstimateMm,unitCardPhysicalFields,printedProfiles,bulletinMentionsUnit})=>
  ({key,engineeringEstimateMm,unitCardPhysicalFields,printedProfiles,bulletinMentionsUnit}))));
