import {usePlanner} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-r27-fire-direction-20261206/apply-snapshot.mjs';
usePlanner('2c3b3671dccedf96e38c9a9aa5869c2b880b7f34',import.meta.url,{lab:false});
import {registerHooks} from 'node:module';
const frozenUnit="file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/first-movement-model-validation/frozen/packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs";
const currentUnit="file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs";
registerHooks({resolve(specifier,context,next){
  if(specifier.startsWith('file:') || (specifier.startsWith('.') && context.parentURL?.startsWith('file:'))){
    const url=new URL(specifier,context.parentURL).href;
    for(const name of ['official-unit-lifecycle-family-adapter-v1.mjs','official-psionic-transfer-runtime-v1.mjs']){
      if(url===new URL(name,frozenUnit).href)return next(new URL(name,currentUnit).href,context);
    }
  }
  return next(specifier,context);
}});

