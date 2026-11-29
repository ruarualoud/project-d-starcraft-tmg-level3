import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createStarcraftTmgLevel3HttpAdapter } from '../packages/http-adapter/handler-v1.mjs';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { createRosterWorkspaceServerV1 } from './serve-ticket-27-slice-271-roster-workspace-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = path.resolve(root, 'build/wave4-web');
const directory = path.resolve(process.argv[2]);
assert.ok(path.dirname(directory) === parent && path.basename(directory).startsWith('siege-form-'));
const proofFile = 'docs/development/wave4/evidence/pvp-siege-template-aftershock-sizes-native.public.json';
const read = async file => JSON.parse(await fs.readFile(path.resolve(root, file), 'utf8'));
const sourceProof = await read(proofFile);
const sourceDirectory = path.resolve(root, sourceProof.directoryRef);
const scope = await read(path.join(sourceDirectory, 'scope.json'));
const authority = await read(path.join(sourceDirectory, 'authority.json'));
const inputs = await compileWave4PvpDataCandidate(root);
const source = await bindWave4TurretRoom({
  inputs, ...scope, state: authority.state, directory: path.join(directory, 'source-binding'),
});
const readOnly = source.open({ readOnly: true, directory: sourceDirectory });
const revisionCount = sourceProof.settlement.attackRevision - 1;
let prefix;
try {
  await readOnly.restoreDependencies(sourceProof.roomId, authority);
  const saved = await readOnly.store.loadReplayBundle(sourceProof.roomId);
  const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition')
    .map(row => row.payload.payload.receipt);
  const replay = readOnly.engine.replay({ initialEnvelope: saved.initialEnvelope, journal: journal.slice(0, revisionCount) });
  assert.equal(replay.ok, true);
  prefix = replay.envelope;
  assert.equal(prefix.stateHash, journal[revisionCount].preStateHash);
} finally { readOnly.close(); }

const roomId = 'product-wave4-web-siege-center';
const bound = await bindWave4TurretRoom({
  inputs, ...scope, state: prefix.state, directory, humanConfirmed: true,
  scenario: { ...scope.scenario, kind: 'web_from_signed_native_siege_center_prefix',
    sourceRoomId: sourceProof.roomId, sourceStateHash: prefix.stateHash, sourcePrefixReceipts: revisionCount },
});
const native = bound.open();
let server, browser;
try {
  const seats = await native.create(roomId, bound.authority);
  const adapter = createStarcraftTmgLevel3HttpAdapter({ roomRuntime: native.room, assetRoot: root });
  const reply = response => ({ status: 200, headers: { 'content-type': 'application/json' }, response });
  server = await createRosterWorkspaceServerV1({ root, webRoot: path.join(directory, 'web'),
    dataDirectory: directory, lazyWorkspace: true, port: 0, liveEnabled: false,
    productHandler: request => {
      if (request.pathname.endsWith('/provider-key')) return reply({ ok: true, provider: { configured: false, liveEnabled: false } });
      return request.pathname.startsWith('/starcraft-tmg-level3/api/v1/') ? adapter.handle(request) : null;
    },
  });
  browser = await chromium.launch({ headless: true,
    ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}) });
  const pages = {};
  const recover = async (page, side) => {
    const { recovery } = await native.room.issueSeatRecovery({ roomId, seatToken: seats[side].seatToken });
    await page.goto('about:blank');
    const response = page.waitForResponse(row => row.url().endsWith('/recovery-exchange'), { timeout: 240000 });
    await page.goto(server.origin + '/room/' + roomId + '#recovery=' + encodeURIComponent(recovery.recoveryToken));
    const { credential } = (await (await response).json()).result;
    assert.equal(credential.seatKey, side);
    seats[side] = credential;
    await page.getByTestId('battlefield-map-contract-v1').waitFor();
  };
  for (const [side, width] of [['player1', 390], ['player2', 1500]]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(240000);
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === server.origin || ['data:', 'blob:'].includes(url.protocol) ? route.continue() : route.abort();
    });
    pages[side] = page;
    await recover(page, side);
  }
  const { player1: attacker } = pages;
  const before = await native.store.loadRoom(roomId);
  await attacker.getByRole('button', { name: '行动', exact: true }).click();
  const legalResponse = attacker.waitForResponse(row => row.url().endsWith('/legal-space') && row.request().method() === 'POST');
  await attacker.getByRole('button', { name: 'Load LegalSpace', exact: true }).click();
  const { legalSpace } = (await (await legalResponse).json()).result;
  const domain = legalSpace.parameterDomains.find(row => row.actionType === 'blast_template_attack');
  assert.ok(domain);
  const raw = domain.constraints?.delegateDomain ?? domain.sourceDomain ?? domain;
  const target = raw.constraints.targets.find(row => row.unitId === sourceProof.settlement.primaryTargetUnitId
    && row.modelId === sourceProof.settlement.primaryTargetModelId);
  const batchOrder = sourceProof.settlement.batchOrderUnitIds;
  assert.ok(target && batchOrder.length > 1);
  const center = { xInches: (target.targetPoint.xMilliInches + 10) / 1000, yInches: target.targetPoint.yMilliInches / 1000 };
  const card = attacker.getByTestId('native-domain-' + domain.domainId);
  await card.getByRole('button', { name: '设置行动', exact: true }).click();
  const form = attacker.getByTestId('native-action-form');
  for (const [name, id] of [['primaryTargetUnitId', target.unitId], ['primaryTargetModelId', target.modelId]]) {
    await form.getByTestId('native-choice-' + name + '-' + raw.parameterSchema[name].enum.indexOf(id)).click();
  }
  await form.getByRole('button', { name: '设置盖板中心（可选）', exact: true }).click();
  assert.ok(await form.getByRole('button', { name: '在战桌上选择盖板中心', exact: true }).isVisible());
  await form.getByLabel('横向位置（英寸）', { exact: true }).fill(String(center.xInches));
  await form.getByLabel('纵向位置（英寸）', { exact: true }).fill(String(center.yInches));
  await form.getByRole('button', { name: '设置结算顺序（可选）', exact: true }).click();
  for (const [index, unitId] of batchOrder.entries()) {
    await form.getByRole('button', { name: '添加结算顺序', exact: true }).click();
    const row = form.getByText('第 ' + (index + 1) + ' 项', { exact: true }).locator('..');
    await row.getByTestId('native-choice-batchOrderUnitIds-' + raw.parameterSchema.batchOrderUnitIds.items.enum.indexOf(unitId)).click();
  }
  const dimensions = await form.evaluate(el => ({ clientWidth: el.clientWidth, scrollWidth: el.scrollWidth }));
  assert.ok(dimensions.scrollWidth <= dimensions.clientWidth + 1);
  const previewResponse = attacker.waitForResponse(row => row.url().endsWith('/preview') && row.request().method() === 'POST');
  await form.getByRole('button', { name: '预览此行动', exact: true }).click();
  const preview = (await (await previewResponse).json()).result;
  assert.equal(preview.ok, true, JSON.stringify(preview));
  assert.equal((await native.store.loadRoom(roomId)).envelope.stateHash, before.envelope.stateHash);
  const applyResponse = attacker.waitForResponse(row => row.url().endsWith('/apply') && row.request().method() === 'POST');
  await attacker.getByRole('button', { name: '确认并应用', exact: true }).click();
  assert.equal((await (await applyResponse).json()).result.ok, true);
  const after = await native.store.loadRoom(roomId);
  assert.equal(after.stateRevision, 1);
  const replay = await native.store.loadReplayBundle(roomId);
  const receipt = replay.privateJournal.find(row => row.payload.type === 'accepted_transition').payload.payload.receipt;
  let action = receipt.action;
  while (action.sourceAction) action = action.sourceAction;
  assert.ok(receipt.confirmationProofHash && receipt.refereeSignature);
  assert.equal(receipt.applyingSeatKey, 'player1');
  assert.deepEqual(action.canonicalParameters.templateCenter, center);
  assert.deepEqual(action.canonicalParameters.batchOrderUnitIds, batchOrder);
  assert.equal(after.envelope.stateHash, receipt.postStateHash);
  for (const [side, page] of Object.entries(pages)) await recover(page, side);
  const proof = { schema: 'starcraft_tmg_wave4_siege_center_web_v1', roomId,
    directoryRef: path.relative(root, directory), sourceRoomId: sourceProof.roomId, sourcePrefixReceipts: revisionCount,
    sourceStateHash: prefix.stateHash, center, batchOrder, revision: after.stateRevision, stateHash: after.envelope.stateHash,
    previewReadOnly: true, explicitConfirmation: true, bothSeatsRecovered: true,
    form: { viewportWidth: attacker.viewportSize().width, ...dimensions }, sourceHeldDefinitions: 39,
    newGameAtoms: 0, fullMatchAdmission: false, trainingTruth: false, modelCalls: 0 };
  await atomicWrite(path.join(directory, 'siege-center-web.public.json'), JSON.stringify(proof, null, 2) + '\n');
  console.log(JSON.stringify(proof));
} finally {
  await browser?.close();
  await server?.close();
  native.close();
}
