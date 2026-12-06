import fs from 'node:fs/promises';
import path from 'node:path';
const roomPattern=/^authored-[a-f0-9]{40}$/;
export function assertFrozenWave4RoomsMatchReleaseV1(rooms,manifestHash){
 if(!/^[a-f0-9]{64}$/.test(manifestHash))throw Error('WAVE4_PROPOSED_MANIFEST_INVALID');
 for(const room of rooms){
  if(!roomPattern.test(room.roomId)||!/^[a-f0-9]{64}$/.test(room.manifestHash||''))throw Error('WAVE4_SAVED_FREEZE_BINDING_INVALID');
  if(room.manifestHash!==manifestHash){const error=Error('WAVE4_FROZEN_MATCH_RELEASE_MISMATCH:'+room.roomId);
   error.details={roomId:room.roomId,savedManifestHash:room.manifestHash,proposedManifestHash:manifestHash,providerCallsAllowed:false};throw error;}
 }
 return {savedRoomCount:rooms.length,releaseMatches:true};
}
export async function assertPersistedWave4RoomReleaseV1(directory,manifestHash){
 let entries;try{entries=await fs.readdir(path.join(directory,'rooms'),{withFileTypes:true});}
 catch(error){if(error.code==='ENOENT')return assertFrozenWave4RoomsMatchReleaseV1([],manifestHash);throw error;}
 const rooms=[];
 for(const entry of entries){
  if(!entry.isDirectory()||!roomPattern.test(entry.name))continue;
  let opening;try{opening=JSON.parse(await fs.readFile(path.join(directory,'rooms',entry.name,'opening.public.json'),'utf8'));}
  catch(error){if(error.code==='ENOENT')throw Error('WAVE4_SAVED_FREEZE_BINDING_MISSING:'+entry.name);throw error;}
  if(opening.roomId!==entry.name)throw Error('WAVE4_SAVED_ROOM_ID_MISMATCH');
  rooms.push({roomId:opening.roomId,manifestHash:opening.release?.manifestHash});
 }
 return assertFrozenWave4RoomsMatchReleaseV1(rooms,manifestHash);
}
