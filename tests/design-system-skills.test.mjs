import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { designSystem } from '../scripts/design-system.mjs';

const root = resolve(import.meta.dirname, '..');
const skillRoot = join(root, '.agents/skills');
const designSkills = dir => readdirSync(dir).filter(name => name.startsWith('ds-')).sort();

function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ds-skills-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function json(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value));
}

test('the repository profile reads the local package manifest and resolves its sources', () => {
  const system = designSystem(root);
  assert.ok(system.paths.package);
  const pkg = JSON.parse(readFileSync(join(root, system.paths.package), 'utf8'));
  assert.equal(system.package.name, pkg.name);
  assert.equal(system.package.version, pkg.version);
  assert.ok(pkg.exports[system.styleEntry]);
  for (const path of Object.values(system.paths)) assert.ok(existsSync(join(root, path)), path);
});

function checkSettings(system, text, source) {
  const groups = { paths: system.paths, commands: system.commands, devServer: system.devServer };
  for (const [reference, group, key] of text.matchAll(/\b(paths|commands|devServer)\.([\w-]+)/g)) {
    assert.ok(Object.hasOwn(groups[group] ?? {}, key), `${source}: ${reference}`);
  }
}

test('setting checks distinguish qualified references from API names and commands', () => {
  const system = { paths: { site: 'site' }, commands: { check: 'npm run check' }, devServer: { url: 'http://localhost' } };
  checkSettings(system, '`paths.site` `commands.check` `devServer.url` `iframe` `classNames` `createDensityCss` `gh`', 'sample');
  for (const reference of ['paths.check', 'commands.site', 'devServer.url2', 'paths.missing']) {
    assert.throws(() => checkSettings(system, reference, 'sample'), { message: `sample: ${reference}` });
  }
});

test('settings named in the skill instructions and guide exist in the repository profile', () => {
  const system = designSystem(root);
  for (const name of designSkills(skillRoot)) {
    checkSettings(system, readFileSync(join(skillRoot, name, 'SKILL.md'), 'utf8'), name);
  }
  const guide = 'docs/guides/design-system-skills.md';
  checkSettings(system, readFileSync(join(root, guide), 'utf8'), guide);
});

test('npm commands in the profile refer to scripts in the corresponding package', () => {
  const { commands, devServer } = designSystem(root);
  for (const command of [devServer.command, ...Object.values(commands)]) {
    if (!command.startsWith('npm ')) continue;
    const match = /^npm (?:--prefix (\S+) )?(?:run )?(\S+)/.exec(command);
    const [, directory = '.', script] = match;
    const { scripts } = JSON.parse(readFileSync(join(root, directory, 'package.json'), 'utf8'));
    assert.ok(Object.hasOwn(scripts, script), command);
  }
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
  json(profile, { name: 'sample', paths: { package: 'package.json' }, devServer: { command: 'npm run dev', url: 'localhost:4173' } });
  assert.throws(() => designSystem(dir), /devServer/);
});

test('Codex and Claude Code resolve the same design system skills', () => {
  const claude = join(root, '.claude/skills');
  const skills = designSkills(skillRoot);
  assert.deepEqual(designSkills(claude), skills);
  for (const name of skills) {
    assert.equal(realpathSync(join(claude, name)), realpathSync(join(skillRoot, name)), name);
  }
});

test('guide links, invocation names and cross-skill references resolve to the installed skills', () => {
  const guide = join(root, 'docs/guides/design-system-skills.md');
  const text = readFileSync(guide, 'utf8');
  const links = [...text.matchAll(/\]\(([^)]+\/(ds-[a-z-]+)\/SKILL\.md)\)/g)];
  const skills = designSkills(skillRoot);
  assert.deepEqual([...new Set(links.map(([, , name]) => name))].sort(), skills);
  for (const [, path, name] of links) {
    const file = join(skillRoot, name, 'SKILL.md');
    assert.equal(realpathSync(resolve(dirname(guide), path)), realpathSync(file));
    const instructions = readFileSync(file, 'utf8');
    assert.equal(instructions.match(/^name: (\S+)$/m)?.[1], name);
    const ui = readFileSync(join(skillRoot, name, 'agents/openai.yaml'), 'utf8');
    assert.equal(ui.match(/default_prompt: "\$(ds-[a-z-]+)\s/)?.[1], name);
    for (const [, other] of instructions.matchAll(/`(ds-[a-z-]+)`/g)) {
      assert.ok(skills.includes(other), `${name} references missing skill ${other}`);
    }
  }
});

test('ds-use ships in the package and the repository agents link to that copy', () => {
  const source = realpathSync(join(root, 'packages/react/skills/ds-use'));
  for (const folder of ['.agents/skills/ds-use', '.claude/skills/ds-use']) assert.equal(realpathSync(join(root, folder)), source, folder);
  assert.ok(JSON.parse(readFileSync(join(root, 'packages/react/package.json'), 'utf8')).files.includes('skills'));
});

test('ds-use works independently and finds the nearest installed version without loading it', t => {
  const dir = workspace(t);
  const app = join(dir, 'apps', 'shop');
  const name = '@example/ui';
  const install = (base, version) => json(join(base, 'node_modules', name, 'package.json'), {
    name, version, exports: { '.': { types: './ui.d.ts', default: './missing.js' } },
  });
  cpSync(join(root, 'packages/react/skills/ds-use'), join(dir, 'ds-use'), { recursive: true });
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
