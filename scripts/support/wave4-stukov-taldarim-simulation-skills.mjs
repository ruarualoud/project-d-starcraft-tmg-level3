import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {seal,verifySeal} from '../../packages/skill-production/common.mjs';

const directory='build/wave4-stukov-taldarim-skills-v31';
const stukov='tactical_cards:stukov_s_forces',tal='tactical_cards:tal_darim';
const jobs=[
  ['general','general'],
  ['stukov','faction',stukov],['tal-darim','faction',tal],
  ['skill-diffs/stukov-to-tal','matchup',stukov,tal],
  ['skill-diffs/tal-to-stukov','matchup',tal,stukov],
];

export async function loadStukovTaldarimSimulationSkills(root,release) {
  const read=async(file)=>verifySeal(JSON.parse(await readFile(path.join(root,directory,file),'utf8')));
  const entries=[];
  for (const [folder,role,ownFaction,opponentFaction] of jobs) {
    const directed=role==='matchup';
    const [skill,review]=await Promise.all([
      read(folder+'/skill.public.json'),
      read(folder+'/'+(directed?'model-review.public.json':'qualification.public.json')),
    ]);
    assert.equal(review.skillHash,skill.hash);
    assert.equal(skill.gameId,'starcraft-tmg');
    assert.equal(skill.rulesVersion,release.releaseId);
    assert.equal(skill.sourceBinding.manifest,release.manifestHash);
    assert.equal(skill.sourceBinding.dataset,release.source.datasetHash);
    assert.equal(skill.runtimeAccepted,false);
    assert.equal(skill.canAffectRules,false);
    assert.equal(skill.trainingTruth,false);
    assert.equal(skill.scope.family,role);
    assert.equal(skill.scope.ownFaction,ownFaction);
    assert.equal(skill.scope.opponentFaction,opponentFaction);
    if (directed) {
      assert.equal(review.skillId,skill.skillId);
      assert.equal(review.sourceAndCasesPassed,true);
      assert.equal(review.sourceReview.findings.length,0);
    } else assert.equal(review.passed,true);
    const grades=review.grades.filter(g=>!directed||g.skillHash===skill.hash);
    assert.equal(grades.length,directed?3:9);
    assert.ok(grades.every(g=>g.passed===true));
    const general=entries.find(e=>e.role==='general');
    if(general) assert.deepEqual(skill.sourceBinding,general.skill.sourceBinding);
    const factionHash=f=>entries.find(e=>e.role==='faction'&&e.factionRecordKey===f).skill.hash;
    const expected=directed?[general.skill.hash,factionHash(ownFaction),factionHash(opponentFaction)]
      :role==='faction'?[general.skill.hash]:[];
    assert.deepEqual(skill.dependencies,expected);
    entries.push({role,...(directed?{ownFaction,opponentFaction}:role==='faction'?{factionRecordKey:ownFaction}:{}),
      skill,qualificationRef:{hash:review.hash}});
  }
  const manifest=seal({schema:'wave4_named_simulation_skills_v1',sourceBinding:entries[0].skill.sourceBinding,
    entries:entries.map(e=>({skillId:e.skill.skillId,skillHash:e.skill.hash,qualificationHash:e.qualificationRef.hash})),
    runtimeAccepted:false,trainingTruth:false});
  return {manifest,foundational:{entries},receipt:seal({manifestHash:manifest.hash,purpose:'isolated_match_validation'})};
}
