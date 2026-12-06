import {validate} from '../wave4-r23-raptor-intervention-20261204/native-lib.mjs';
import fs from 'node:fs/promises';
const pairs=[[-1500,-650,-1000,-650],[-1450,-450,-950,-450],[-1500,350,-950,350],[-1450,-250,-900,-250]];
for(const [cx,cy,sx,sy] of pairs){
 try{
  if(!validate(cx,cy).action||!validate(sx,sy).action)continue;
  await fs.writeFile(new URL('offsets.json',import.meta.url),JSON.stringify({Gate:[cx,cy],Far:[sx,sy]},null,2));console.log('approved paired entries',cx,cy,sx,sy);break;
 }catch(e){console.log('entry rejected',cx,cy,sx,sy,e.message.slice(0,90));}
}
