import {mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readCharacterKnowledgeCorpusV1,applyCharacterKnowledgeProfileV1} from '../packages/character-agent/character-knowledge-corpus-v1.mjs';
import {readStandardCharacterCardV1} from '../packages/companion-backend-module-v1/standard-roleplay-v1.mjs';
import {exportStandardCharacterCardPngV1,importStandardCharacterCardPngV1} from '../packages/character-agent/standard-character-card-png-v1.mjs';
import {companionPortraitPresentationAssetsV1} from '../content/characters/companion-portrait-asset-registry-v1.mjs';
const output=path.resolve('build/playtest-web/adjutant-roleplay-v1');
const corpusFile='content/characters/corpus/starcraft/character-knowledge-v1.json';
const corpus=readCharacterKnowledgeCorpusV1(await readFile(corpusFile,'utf8'));
const input=JSON.parse(await readFile('content/characters/standard-cards/manifest.json','utf8'));
const artifacts=[],cards=[];
async function save(relative,bytes){const absolute=path.join(output,relative);await mkdir(path.dirname(absolute),{recursive:true});await writeFile(absolute,bytes);
  artifacts.push({file:relative,bytes:Buffer.byteLength(bytes),sha256:createHash('sha256').update(bytes).digest('hex')});}
for(const binding of input.cards){
  const base=readStandardCharacterCardV1(await readFile('content/characters/standard-cards/'+binding.file,'utf8'));
  const project=base.card.data.extensions.projectD,slug=project.characterId.split('.')[1];
  const selections=corpus.corpus.profiles.filter(p=>p.characterId===project.characterId&&p.eraId===binding.eraId);
  const portrait=await readFile(companionPortraitPresentationAssetsV1(project.characterId).idle.assetId);
  for(const profile of selections){
    const snapshot=profile.defaultForEra===false?readStandardCharacterCardV1(applyCharacterKnowledgeProfileV1(base,corpus,
      {characterId:project.characterId,eraId:binding.eraId,profileId:profile.profileId})):base;
    const name=slug+'/'+binding.eraId+(profile.defaultForEra===false?'.'+profile.profileId:'');
    const json=JSON.stringify(snapshot.card,null,2)+'\n',png=exportStandardCharacterCardPngV1(portrait,snapshot);
    if(importStandardCharacterCardPngV1(png.png).snapshot.cardHash!==snapshot.cardHash)throw Error('PNG roundtrip mismatch: '+name);
    await save(name+'.json',json);await save(name+'.png',png.png);
    await save(name+'.worldbook.json',JSON.stringify({spec:'lorebook_v3',data:snapshot.card.data.character_book},null,2)+'\n');
    cards.push({characterId:project.characterId,eraId:binding.eraId,profileId:profile.profileId||'default',defaultForEra:profile.defaultForEra!==false,
      cardHash:snapshot.cardHash,files:[name+'.json',name+'.png',name+'.worldbook.json']});
  }
}
await save('character-knowledge-v1.json',await readFile(corpusFile));
for(const filename of ['sc1-primary-mission-receipts.json','raynor-primary-mission-receipts.json','raynor-tarsonis-mission-receipts.json'])
  await save('content/characters/corpus/starcraft/evidence/'+filename,await readFile('content/characters/corpus/starcraft/evidence/'+filename));
await save('scripts/research/extract-sc1-character-source-receipts.mjs',await readFile('scripts/research/extract-sc1-character-source-receipts.mjs'));
await save('SOP.zh-CN.md',await readFile('docs/development/wave3/character-knowledge-roleplay-SOP.zh-CN.md'));
for(const filename of ['character-corpus-to-roleplay-sop-research-2026-11-28.zh-CN.md',
  'character-knowledge-roleplay-long-task-2026-11-28.zh-CN.md','character-roleplay-source-judge-final-2026-11-28.zh-CN.md',
  'character-roleplay-delivery-2026-11-28.zh-CN.md'])
  await save(filename,await readFile('docs/development/wave3/'+filename));
const evaluationDirectory='build/playtest-web/character-knowledge/live-evaluation';
for(const filename of (await readdir(evaluationDirectory)).sort()){
  if(!filename.endsWith('.public.json')&&!/^plan(?:-revision-\d+)?\.(?:initial-)?frozen\.json$/.test(filename))continue;
  const bytes=await readFile(path.join(evaluationDirectory,filename));
  const parsed=JSON.parse(bytes);
  // Only explicitly public proof and frozen plans; no host files or credentials.
  if(filename.endsWith('.public.json')&&!parsed.caseId&&!parsed.onlyKerriganPersonalityChanged&&!parsed.onlyOrderedScenePlacementChanged)continue;
  await save('evaluation/'+filename,bytes);
}
for(const filename of ['live-evaluation-summary.public.json','user-ready.public.json','roleplay-samples.zh-CN.md'])
  await save('evaluation/'+filename,await readFile('build/playtest-web/character-knowledge/'+filename));
await save('evaluation/duo-meeting.r8.png',await readFile(evaluationDirectory+'/duo-meeting.r8.png'));
await save('source-catalogue.zh-CN.md',await readFile('docs/development/wave3/starcraft-character-source-catalogue-2026-11-28.zh-CN.md'));
await save('README.zh-CN.md',`# 六位副官标准资料包\n\n31个默认时代档案与2个精确任务阶段，共33份完整CCv3 JSON、33份PNG卡、33份lorebook_v3世界书。导入JSON或PNG任选其一；世界书已内含于卡，不必重复导入。原始未知字段、旧资料与本轮来源定位保留在扩展中。\n\n先使用凯瑞甘与雷诺的HotS末档案进行同场对话，避免二人的默认时代不同。额外档案：just_after_zerus为凯瑞甘得知雷诺生还之前；keep_completed_pre_covert_ops为诺娃Keep结尾、后续清洗之前。默认诺娃75采用Waking Dreams末。\n\n每份卡均用标准enabled字段关闭该截点尚未知晓、失忆或过期的当前关系条目，完整原始记录仍保留。Project D还会执行extensions.projectD门槛，防止误启用条目绕过时序。其他酒馆应用不会自动推进这些扩展；若改变故事阶段，请换用相应档案并重新验收。\n\n这是已核验片段、官方概述与原创扮演配置的知识库，不是版权小说或所有游戏对白的原文全集。115项索引不等于115项已读；完整小说与SC2全任务文本仍有缺口，详见知识库coverageLedger及SOP。原文引用保持极短，角色记忆、示例与开场均为原创释义/演绎。\n\n实答样本见 evaluation/roleplay-samples.zh-CN.md，调用与费用见 evaluation/live-evaluation-summary.public.json；完整旧失败与逐题评判随包附带。界面截图来自早期实测，最终阶段的实际服务回复单独标明证据来源。PNG复用每位副官已有的头像，时代由卡内档案区分。

corpus hash: ${corpus.corpusHash}\n`);
await writeFile(path.join(output,'manifest.json'),JSON.stringify({schemaVersion:'project_d.adjutant_roleplay_bundle_v1',corpusHash:corpus.corpusHash,
  format:'chara_card_v3',cards,artifacts,wholeFranchiseComplete:false,realModelProof:'separate live-evaluation report; this exporter only proves file roundtrip'},null,2)+'\n');
console.log(JSON.stringify({passed:true,output,characters:new Set(cards.map(c=>c.characterId)).size,cards:cards.length,pngRoundtrips:cards.length,files:artifacts.length+1,corpusHash:corpus.corpusHash}));
