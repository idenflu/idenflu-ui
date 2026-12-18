import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { designSystem } from '../scripts/design-system.mjs';

const root = resolve(import.meta.dirname, '..');

function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ds-skills-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function json(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value));
}

test('the repository profile resolves its sources and published package identity', () => {
  const system = designSystem(root);
  assert.ok(system.paths.package);
  const pkg = JSON.parse(readFileSync(join(root, system.paths.package), 'utf8'));
  assert.equal(system.package.name, pkg.name);
  assert.equal(system.package.version, pkg.version);
  assert.ok(pkg.exports[system.styleEntry]);
  for (const path of Object.values(system.paths)) assert.ok(existsSync(join(root, path)), path);
});

test('the profile is read from the repository root as written', t => {
  const dir = workspace(t);
  assert.throws(() => designSystem(dir), { code: 'ENOENT' });
  mkdirSync(join(dir, 'src'));
  json(join(dir, 'design-system.json'), { name: 'sample', paths: { components: 'src' } });
  assert.deepEqual(designSystem(dir), { name: 'sample', paths: { components: 'src' } });
});

test('invalid system paths and unavailable style exports fail early', t => {
  const dir = workspace(t);
  const profile = join(dir, 'design-system.json');
  json(profile, { name: 'sample', paths: { entry: '..' } });
  assert.throws(() => designSystem(dir), /paths.entry/);
  json(join(dir, 'package.json'), { name: 'sample', exports: { '.': './index.js' } });
  json(profile, { name: 'sample', paths: { package: 'package.json' }, styleEntry: './ui.css' });
  assert.throws(() => designSystem(dir), /ui\.css/);
});

test('ds-use works independently and finds the nearest installed version without loading it', t => {
  const dir = workspace(t);
  const app = join(dir, 'apps', 'shop');
  const name = '@example/ui';
  const install = (base, version) => json(join(base, 'node_modules', name, 'package.json'), {
    name, version, exports: { '.': { types: './ui.d.ts', default: './missing.js' } },
  });
  cpSync(join(root, '.agents/skills/ds-use'), join(dir, 'ds-use'), { recursive: true });
  mkdirSync(app, { recursive: true });
  const inspect = () => JSON.parse(execFileSync(process.execPath,
    ['ds-use/scripts/inspect-package.mjs', name, app], { cwd: dir, encoding: 'utf8' }));
  install(dir, '1.0.0');
  assert.equal(inspect().version, '1.0.0');
  install(app, '2.0.0');
  const result = inspect();
  assert.equal(result.version, '2.0.0');
  assert.equal(result.exports['.'].types, './ui.d.ts');
});
