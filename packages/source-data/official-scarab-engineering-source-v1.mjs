import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';

const recordBindings = Object.freeze({
  'army_units:scarab': [
    '4617fbbec0b2610aa8cec785aa889b3dff16e5dff93af214c95994845161c9fc',
    'e16a85bc1004c005f5f45d5abc1db064ef278e14e6441e44a74947d1e74439d6',
  ],
  'army_units:solarite_scarab': [
    '44cc4955bc754e07e96d542814052bd04158fe21fe88a9125b01d6673889f8ad',
    '76734f0e6ec30afe8e274e762f534654c19958a66a8df118d14875a5c539b98f',
  ],
  'army_units:phasing_scarab': [
    'c946cf0f307a05b4b72eaba81f0c216fff8ae53a4a12ec80c4389f275db99c7d',
    '9a5cab51beb1c92b93b19a65fcb928531dd93b5f13f9b67f9ffd19ab351c5fb7',
  ],
});
export const OFFICIAL_SCARAB_RECORD_KEYS = Object.freeze(Object.keys(recordBindings).sort());

function estimateBody(recordKey) {
  const binding = recordBindings[recordKey];
  if (!binding) throw Error('OFFICIAL_SCARAB_ESTIMATE_RECORD_INVALID');
  return {
    schema: 'starcraft_tmg_engineering_image_base_estimate_v1',
    recordKey, sourceRecordHash: binding[0], payloadHash: binding[1], shape: 'round',
    diameterMillimetres: 50, uncertaintyMillimetres: {minimum: 40, maximum: 65},
    measurement: {
      viewportPixels: [1280, 720], scarabHorizontalExtentPixels: [507, 594],
      reaverHorizontalExtentPixels: [660, 898], reaverReferenceDiameterMillimetres: 150,
      selectedNearestPublishedBoxDiameter: true, perspectiveUncertaintyRetained: true,
    },
    sourceImage: {
      ref: 'docs/development/wave4/scarab-geometry-review.zh-CN.md',
      url: 'https://starcraft-tmg.com/files/scaled-thumbs/news/double-the-action-with-the-new-starcraft-tabletop-miniatures-game-2-player-starter-set/5%20w4%20-%20content%20-%2016x9.png.jpg/1920_1080.webp?ts=1795704275',
      byteLength: 300484,
      byteHash: '41f6ded099ef47c3505a94d68e869ec231814555e462b6c8dc46c95d9eb9be39',
    },
    officialPhysicalAuthority: false, usageScope: 'conditional_engineering',
    productionRoomEligible: false, trainingTruth: false,
  };
}

export function createOfficialScarabEngineeringEstimateV1(record) {
  const body = estimateBody(record?.recordKey);
  if (record.sourceRecordHash !== body.sourceRecordHash || record.payloadHash !== body.payloadHash ||
    record.payload?.unitType !== 'Other') throw Error('OFFICIAL_SCARAB_ESTIMATE_RECORD_DRIFT');
  return {...body, estimateHash: hash(body)};
}

export function verifyOfficialScarabEngineeringEstimateV1(estimate) {
  const {estimateHash, ...body} = estimate || {};
  if (estimateHash !== hash(body) || !isDeepStrictEqual(body, estimateBody(body.recordKey))) {
    throw Error('OFFICIAL_SCARAB_ENGINEERING_ESTIMATE_INVALID');
  }
  return true;
}
