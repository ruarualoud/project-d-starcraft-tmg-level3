import {publishWave4DualAuthoredSimulation as publish} from '../code/scripts/support/wave4-dual-authored-simulation-release.mjs';
import path from 'node:path';
import fs from 'node:fs';
const release=await publish({root:path.resolve('frozen'),directory:path.resolve('release-original')});
const expected=JSON.parse(fs.readFileSync('original/opening.public.json')).identity.release.manifestHash;
console.log('MATCH',release.manifest.manifestHash===expected,release.manifest.manifestHash,expected);
release.close();if(release.manifest.manifestHash!==expected)process.exitCode=2;
