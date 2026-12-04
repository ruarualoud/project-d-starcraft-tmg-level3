const bytes=v=>JSON.stringify(v).length;
const clone=v=>structuredClone(v);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function runs(values){const out=[];for(const value of values){if(out.length&&same(out.at(-1)[0],value))out.at(-1)[1]++;else out.push([clone(value),1]);}return out;}
function vector(values){
 const options=[{encoding:'values',values:clone(values)},{encoding:'runs',runs:runs(values)}];
 const unique=[],indices=[],index=new Map();for(const v of values){const k=JSON.stringify(v);if(!index.has(k)){index.set(k,unique.length);unique.push(clone(v));}indices.push(index.get(k));}
 options.push({encoding:'dictionary',values:unique,indices});
 if(values.length&&values.every(v=>typeof v==='string')){
  let previous=values[0];const suffixes=[];for(const value of values.slice(1)){let prefix=0;while(prefix<previous.length&&prefix<value.length&&previous[prefix]===value[prefix])prefix++;suffixes.push([prefix,value.slice(prefix)]);previous=value;}
  options.push({encoding:'prefix_strings',first:values[0],suffixes});
 }
 if(values.length&&values.every(Number.isSafeInteger)){
  const deltas=values.slice(1).map((v,i)=>v-values[i]);
  if(deltas.every(Number.isSafeInteger))options.push({encoding:'integer_delta_runs',first:values[0],deltaRuns:runs(deltas)});
 }
 return options.sort((a,b)=>bytes(a)-bytes(b))[0];
}
function expandRuns(rows,limit){const out=[];for(const [value,n]of rows){if(!Number.isSafeInteger(n)||n<1||out.length+n>limit)throw Error('GEOMETRY_VECTOR_RUN_INVALID');for(let i=0;i<n;i++)out.push(clone(value));}return out;}
function decodeVector(v,count){
 let out;
 if(v.encoding==='values')out=clone(v.values);
 else if(v.encoding==='runs')out=expandRuns(v.runs,count);
 else if(v.encoding==='dictionary')out=v.indices.map(i=>{if(!Number.isSafeInteger(i)||i<0||i>=v.values.length)throw Error('GEOMETRY_VECTOR_DICTIONARY_INVALID');return clone(v.values[i]);});
 else if(v.encoding==='prefix_strings'){out=[v.first];for(const [prefix,suffix]of v.suffixes){if(!Number.isSafeInteger(prefix)||prefix<0||prefix>out.at(-1).length||typeof suffix!=='string')throw Error('GEOMETRY_VECTOR_PREFIX_INVALID');out.push(out.at(-1).slice(0,prefix)+suffix);}}
 else if(v.encoding==='integer_delta_runs'){out=[v.first];for(const delta of expandRuns(v.deltaRuns,Math.max(0,count-1))){const next=out.at(-1)+delta;if(!Number.isSafeInteger(delta)||!Number.isSafeInteger(next))throw Error('GEOMETRY_VECTOR_DELTA_INVALID');out.push(next);}}
 else throw Error('GEOMETRY_VECTOR_ENCODING_INVALID');
 if(out.length!==count)throw Error('GEOMETRY_VECTOR_COUNT_INVALID');return out;
}
export function encodeExactGeometryVectorsV3(table){
 if(!['exact_geometry_column_reuse_v2','exact_geometry_columns_v1'].includes(table?.encoding))return clone(table);
 const result={...clone(table),encoding:'exact_geometry_vectors_v3',sourceEncoding:table.encoding,sourceMeaning:table.meaning,
 meaning:'Exact original columns: values are literal; runs repeat [value,count]; dictionary uses zero-based indices; prefix_strings takes prefix UTF-16 code units of the previous complete string plus suffix; integer_delta_runs starts at first and adds each repeated integer delta. Expand each vector to rowCount and transpose columns into original rows. All fields, record order, units and original hashes are preserved. No approximation.',
 groups:table.groups.map(g=>{const {rows,...rest}=g;return {...clone(rest),rowCount:rows.length,columnVectors:g.columns.map((_,i)=>vector(rows.map(row=>row[i])))};})};
 return bytes(result)<bytes(table)?result:clone(table);
}
export function decodeExactGeometryVectorsV3(table){
 if(table?.encoding!=='exact_geometry_vectors_v3')return clone(table);
 const {sourceEncoding,sourceMeaning,...rest}=table;
 if(!['exact_geometry_column_reuse_v2','exact_geometry_columns_v1'].includes(sourceEncoding))throw Error('GEOMETRY_VECTOR_SOURCE_INVALID');
 return {...clone(rest),encoding:sourceEncoding,meaning:sourceMeaning,groups:table.groups.map(g=>{
  const {rowCount,columnVectors,...other}=g;
  if(!Number.isSafeInteger(rowCount)||rowCount<0||rowCount>1000000||columnVectors.length!==g.columns.length)throw Error('GEOMETRY_VECTOR_SHAPE_INVALID');
  const columns=columnVectors.map(v=>decodeVector(v,rowCount));return {...clone(other),rows:Array.from({length:rowCount},(_,i)=>columns.map(c=>c[i]))};
 })};
}
export function projectExactGeometryVectorsV3(value){
 if(!value||typeof value!=='object')return value;
 if(Array.isArray(value))return value.map(projectExactGeometryVectorsV3);
 if(value.encoding==='exact_geometry_vectors_v3')return clone(value);
 if(['exact_geometry_column_reuse_v2','exact_geometry_columns_v1'].includes(value.encoding))return encodeExactGeometryVectorsV3(value);
 return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,projectExactGeometryVectorsV3(v)]));
}
export function restoreExactGeometryVectorsV3(value){
 if(!value||typeof value!=='object')return value;
 if(Array.isArray(value))return value.map(restoreExactGeometryVectorsV3);
 if(value.encoding==='exact_geometry_vectors_v3')return decodeExactGeometryVectorsV3(value);
 return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,restoreExactGeometryVectorsV3(v)]));
}
