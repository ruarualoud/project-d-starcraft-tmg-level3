import assert from 'node:assert/strict';
import {parentPort,workerData} from 'node:worker_threads';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader} from './poland-equipped-history.mjs';
import {restoreOriginalReply,unpublishedChoiceParents} from './poland-original-reply-replay.mjs';
import {provePlayerDraft} from './poland-original-player-draft.mjs';

const {scene,from,env,raw,ruleHash}=workerData;
const room=restoreEquippedPolandRoom().room;
const original=scene.branch?restoreOriginalReply(scene,room):createEquippedReplayReader(room).at(from.revision);
assert(original&&original.stateHash===from.state&&original.journalHeadHash===from.parent);
const cold=restoreEquippedPolandRoom({reuse:false}).room;
const parents=scene.branch?unpublishedChoiceParents(from.root,scene.branch.job,from.parent):[];assert(parents);
parentPort.postMessage(provePlayerDraft({original,env,room,cold,raw,ruleHash,root:from.root,parents}));
