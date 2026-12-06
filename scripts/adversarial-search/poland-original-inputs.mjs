import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

export function openingReactionStamp(folder){
  const root=folder instanceof URL?fileURLToPath(folder):folder,dir=path.join(root,'opening-reaction-search');
  const digest=createHash('sha256');
  if(fs.existsSync(dir))for(const name of fs.readdirSync(dir).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()){
    digest.update(name);digest.update(createHash('sha256').update(fs.readFileSync(path.join(dir,name))).digest());
  }
  return digest.digest('hex');
}

export function originalChoiceStamp(folder){
  const root=folder instanceof URL?fileURLToPath(folder):folder;
  const endingDir=path.join(root,'ending-tree');
  const proofs=fs.existsSync(endingDir)?fs.readdirSync(endingDir).filter(n=>/^(?:root-menu|case-[a-f0-9]{64})\.json$/.test(n)).sort().map(n=>'ending-tree/'+n):[];
  const tableDir=path.join(root,'original-table-deployment');
  const replies=fs.existsSync(tableDir)?fs.readdirSync(tableDir).filter(n=>/^[a-f0-9]{64}\.replies\.json$/.test(n)).sort().map(n=>'original-table-deployment/'+n):[];
  const requestDir=path.join(root,'original-reply-requests');
  const lines=fs.existsSync(requestDir)?fs.readdirSync(requestDir).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()
    .flatMap(n=>['original-reply-requests/'+n,'original-score-lines/'+n.slice(0,-5)+'/status.public.json']):[];
  const generic=path.join(root,'original-graph-requests');
  const selected=fs.existsSync(generic)?fs.readdirSync(generic).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()
    .flatMap(n=>['original-graph-requests/'+n,'original-score-lines/'+n.slice(0,-5)+'/status.public.json']):[];
  const geometry=['coordinate-search','relocation-search'].flatMap(name=>{
    const dir=path.join(root,name);
    return fs.existsSync(dir)?fs.readdirSync(dir).filter(n=>/^[a-f0-9]{64}$/.test(n)).sort().map(n=>name+'/'+n+'/attempts.sqlite'):[];
  });
  const scenario=path.join(root,'terminal-scenarios');
  const scenarios=fs.existsSync(scenario)?fs.readdirSync(scenario).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()
    .flatMap(n=>['terminal-scenarios/'+n,'original-score-lines/'+n.slice(0,-5)+'/status.public.json']):[];
  return [...scenarios,...geometry,'opening-status-abilities','opening-menu-scans','final-supply-alternative.public.json','final-marker-alternative.public.json','original-opening-replies.public.json','original-table-deployment/index.public.json','ending-tree/positions','original-menu-proofs','terminal-reply-trials','terminal-menu-scans','finite-forks',...replies,...proofs,...lines,...selected].map(name=>{
    const f=fs.statSync(path.join(root,name),{throwIfNoEntry:false});
    return f?[f.ino,f.size,f.mtimeMs].join('/'):'';
  }).join('|')+'|'+openingReactionStamp(root);
}
