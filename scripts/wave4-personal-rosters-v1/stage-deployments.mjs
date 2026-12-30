import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'

// Rebind unchanged, reviewed transcriptions only. Public card bytes are
// verified during packaging and omitted from the web and server artifacts.
export async function stageDeployments(root,out){
  const dir=join(out,'packages/source-data')
  const {loadWave4V31FrozenReleaseV1}=await import(join(out,'scripts/support/wave4-v31-frozen-release-v1.mjs'))
  const {verifyOfficialReleaseManifestV2,createOfficialReleaseManifestV2}=await import(join(dir,'official-release-context-v2.mjs'))
  const {rebindOfficialUnchangedReviewedDeploymentGeometryV1:rebind,readOfficialReviewedDeploymentGeometryV1:verify}=await import(join(dir,'official-reviewed-deployment-geometry-v1.mjs'))
  const bytes=ref=>{
    const path=resolve(root,ref)
    assert(path.startsWith(root+'/'))
    return readFileSync(path)
  }
  const old=verifyOfficialReleaseManifestV2(JSON.parse(bytes('content/source-releases/wave3-20261126-human-match-v2.json')))
  const previousBundle=JSON.parse(bytes(old.components.deploymentCardGeometry.ref))
  const previousContext={manifest:old,dataset:JSON.parse(bytes(old.source.datasetRef)),resources:{deploymentCardGeometry:previousBundle}}
  const sourceBytesByRef=new Map(previousBundle.cards.map(({evidence:e})=>[e.sourceRef,bytes(e.sourceRef)]))
  const {context,dataset,snapshot}=await loadWave4V31FrozenReleaseV1(out)
  const bundle=rebind({context,previousContext,previousBundle,sourceBytesByRef})
  const {source,components,releaseId}=context.manifest
  const ref='scripts/personal/reviewed-deployments.json'
  assert.equal(bundle.cards.length,3)
  assert.deepEqual(bundle.cards.slice(0,2),context.resources.deploymentCardGeometry.cards)
  const manifest=createOfficialReleaseManifestV2({releaseId,dataset,snapshot,sourcePolicy:source.policy,
    snapshotRef:source.snapshotRef,datasetRef:source.datasetRef,sourceRevisionRef:source.sourceRevisionRef,
    sourceRevision:JSON.parse(readFileSync(join(out,source.sourceRevisionRef))),referenceSources:source.references,
    components:{...components,deploymentCardGeometry:{ref,version:'1.0.0',integrity:{field:'bundleHash',value:bundle.bundleHash}}}})
  assert.deepEqual(manifest.source,source)
  verify({dataset,releaseContext:{manifest,resources:{deploymentCardGeometry:bundle}}})
  writeFileSync(join(out,ref),JSON.stringify(bundle),{flag:'wx'})
  writeFileSync(join(out,'scripts/personal/meeting-manifest.json'),JSON.stringify(manifest),{flag:'wx'})
}
