import fs from 'node:fs';
const commit=process.argv[2];
if(!/^[0-9a-f]{40}$/.test(commit))throw Error('Expected Git SHA');
for(const lab of [false,true]){
 const output=new URL('./planner/'+commit+'/'+(lab?'proof':'battle')+'-loader.mjs',import.meta.url);
 const source="import {usePlanner} from '../../apply-snapshot.mjs';\nusePlanner('"+commit+"',import.meta.url,{lab:"+lab+"});\n";
 if(fs.existsSync(output)){if(fs.readFileSync(output,'utf8')!==source)throw Error('Loader drift');}else fs.writeFileSync(output,source,{flag:'wx'});
}
