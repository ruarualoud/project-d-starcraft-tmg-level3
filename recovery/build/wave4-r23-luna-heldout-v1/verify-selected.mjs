import {validate} from '../wave4-r23-raptor-intervention-20261204/native-lib.mjs';
import fs from 'node:fs/promises';
const pairs=[[-1650,350,-950,350],[-1600,350,-950,350],[-1550,350,-950,350],[-1650,200,-900,200]];
for(const [cx,cy,sx,sy] of pairs){
 try{
  if(!validate(cx,cy).action||!validate(sx,sy).action)continue;
  await fs.writeFile(new URL('selected-offsets.json',import.meta.url),JSON.stringify({Gate:[cx,cy],Far:[sx,sy]},null,2));console.log('approved paired entries',cx,cy,sx,sy);break;
 }catch(e){console.log('entry rejected',cx,cy,sx,sy,e.message.slice(0,90));}
}
