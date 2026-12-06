import {usePlanner} from '../../apply-snapshot.mjs';
usePlanner('23cc39c065b6656e0d95c29eedd378f78f9c13dd',import.meta.url,{lab:false});
import {registerHooks} from 'node:module';
const frozenRule="file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/first-movement-model-validation/frozen/packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs";
const interceptedRule="file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs";
registerHooks({resolve(specifier,context,next){
  if(specifier.startsWith('file:') || (specifier.startsWith('.') && context.parentURL?.startsWith('file:'))){
    if(new URL(specifier,context.parentURL).href===frozenRule)return next(interceptedRule,context);
  }
  return next(specifier,context);
}});

