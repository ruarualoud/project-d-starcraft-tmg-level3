import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';

export const OFFICIAL_REAVER_RECORD_KEY = 'army_units:reaver';
const reviewedSource = Object.freeze({
  schema: 'starcraft_tmg_official_reaver_base_source_v1',
  recordKey: OFFICIAL_REAVER_RECORD_KEY,
  sourceRecordHash: '810a2738bbbd8aa2feb073d4022793d2436de7459c8a42e32b5746ff6fc3b513',
  payloadHash: '805aeeac45247bc579d25907f3ee8b3fcf74ce072f9db650356f9db4236e3112',
  shape: 'round',
  widthMillimetres: 150,
  depthMillimetres: 150,
  printedBase: 'Ø 150mm',
  authority: 'official_publisher_model_annotation',
  reviewedOn: '2026-11-28',
  announcement: Object.freeze({
    url: 'https://starcraft-tmg.com/news/development/starcraft-tabletop-miniatures-game-wave-4-pre-orders-now-open',
    byteLength: 180332,
    byteHash: 'ff078ae3d79fd9ba96c3879bc4126e6b9831c72bce864a6790494da4e543d7c2',
  }),
  annotatedModelPhoto: Object.freeze({
    url: 'https://starcraft-tmg.com/files/scaled-thumbs/news/double-the-action-with-the-new-starcraft-tabletop-miniatures-game-2-player-starter-set/10%20w4%20-%20content%20-%2016x9.png.jpg/1920_1080.webp?ts=1795704275',
    byteLength: 187046,
    byteHash: '395427f4d59c9411c16d6f66cd7c5b3be5cfb3d23d020d58f1e4520186ceff03',
  }),
  trainingTruth: false,
});

export function verifyOfficialReaverBaseSourceV1(source) {
  const {sourceHash, ...body} = source || {};
  if (sourceHash !== hash(body) || !isDeepStrictEqual(body, reviewedSource)) {
    throw Error('OFFICIAL_REAVER_BASE_SOURCE_INVALID');
  }
  return true;
}

export function createOfficialReaverBaseSourceV1(record) {
  if (record?.recordKey !== reviewedSource.recordKey ||
    record.sourceRecordHash !== reviewedSource.sourceRecordHash ||
    record.payloadHash !== reviewedSource.payloadHash) {
    throw Error('OFFICIAL_REAVER_BASE_RECORD_DRIFT');
  }
  return Object.freeze({...reviewedSource, sourceHash: hash(reviewedSource)});
}
