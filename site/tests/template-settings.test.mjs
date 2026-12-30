import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { packageRequire, siteRoot } from '../scripts/runtime.mjs';

const { build } = packageRequire('esbuild');
const bundle = await build({
  stdin: { contents: ['data', 'rules', 'api', '../shared/server'].map(name => `export * from './${name}';`).join('\n'), resolveDir: join(siteRoot, 'templates/settings'), loader: 'ts' },
  bundle: true, write: false, format: 'esm', platform: 'node',
});
const settings = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`);
const { applied } = settings.sampleStore;

test('one group returns to the defaults and the others keep their edits', () => {
  const draft = { ...applied, serviceName: '새 포털', loginAttempts: 3 };
  const restored = settings.replaceGroup(draft, settings.defaultSettings, 'security');
  assert.equal(restored.serviceName, '새 포털');
  assert.deepEqual([restored.sessionMinutes, restored.loginAttempts, restored.twoFactor], [30, 5, false]);
  assert.deepEqual(settings.changedSettings(applied, restored).map(({ key }) => key), ['serviceName', 'sessionMinutes', 'twoFactor']);
});

test('the first history matches the applied values, and every value has a readable text', () => {
  const values = Object.fromEntries(settings.sampleStore.history.flatMap(({ items }) => items).map(({ key, to }) => [key, to]));
  const changed = settings.changedSettings(settings.defaultSettings, applied);
  assert.deepEqual(changed.map(({ key }) => key).sort(), Object.keys(values).sort());
  for (const setting of changed) assert.equal(settings.valueText(setting, applied[setting.key]), values[setting.key]);
  assert.deepEqual(settings.settingErrors(applied), {});
  assert.deepEqual(settings.settingErrors(settings.defaultSettings), {});
  assert.deepEqual(settings.allSettings.map(({ key }) => key).sort(), Object.keys(settings.defaultSettings).sort());
});

test('a request changes all or nothing and is recorded once', async () => {
  const api = settings.createSettingsApi(false), changes = { uploadLimit: 200, digest: 'weekly' };
  settings.failNext('write');
  await assert.rejects(api.apply({ changes, reason: '' }));
  assert.deepEqual((await api.load()).applied, applied);
  await assert.rejects(api.apply({ changes: { ...changes, logDays: 1 }, reason: '' }), /90~1,825일/);
  assert.equal((await api.load()).applied.uploadLimit, 100);
  const saved = await api.apply({ changes, reason: ' 용량 확대 ' });
  assert.equal(saved.history.length, 3);
  assert.deepEqual(saved.history[0].items, [{ key: 'digest', from: '매일 오전 9시에 모아서', to: '매주 월요일에 모아서' }, { key: 'uploadLimit', from: '100MB', to: '200MB' }]);
  assert.equal(saved.history[0].reason, '용량 확대');
  // The same request after a lost answer finds nothing left to change.
  assert.equal((await api.apply({ changes, reason: '' })).history.length, 3);
  assert.equal((await settings.createSettingsApi(true).load()).history.length, 0);
});
