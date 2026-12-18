import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const ts = createRequire(resolve(root, 'packages/react/package.json'))('typescript');
const visual = resolve(root, 'tests/visual');
const fixture = resolve(visual, 'components-fixture.tsx');
const format = errors => ts.formatDiagnostics(errors, { getCanonicalFileName: x => x, getCurrentDirectory: () => root, getNewLine: () => '\n' });

function diagnostics(source) {
  const config = ts.readConfigFile(resolve(visual, 'tsconfig.json'), ts.sys.readFile);
  assert.equal(config.error, undefined);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, visual);
  assert.deepEqual(parsed.errors, []);
  assert.deepEqual(parsed.fileNames, [fixture]);
  const host = ts.createCompilerHost(parsed.options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, languageVersion, ...args) => file === fixture && source !== undefined
    ? ts.createSourceFile(file, source, languageVersion, true, ts.ScriptKind.TSX)
    : original(file, languageVersion, ...args);
  const program = ts.createProgram(parsed.fileNames, parsed.options, host);
  assert.ok(program.getSourceFile(resolve(root, 'packages/react/src/index.ts')), 'the sample uses the package entry');
  return ts.getPreEmitDiagnostics(program);
}

test('the visual regression sample type checks against the public package exports', () => {
  const source = readFileSync(fixture, 'utf8');
  assert.ok(source.includes('<Button color="danger" variant="outline">삭제</Button>'));
  assert.doesNotMatch(source, /from ['"](?:\.|\/)[^'"]*dist/, 'the sample imports public package paths, not build files');
  const errors = diagnostics();
  assert.equal(errors.length, 0, format(errors));
});

test('removed Button props in the visual sample fail the type check', () => {
  const source = readFileSync(fixture, 'utf8')
    .replace('<Button color="danger" variant="outline">삭제</Button>', '<Button variant="danger" appearance="outline">삭제</Button>');
  const errors = diagnostics(source);
  assert.ok(errors.length > 0 && errors.every(error => error.file?.fileName === fixture), format(errors));
  assert.ok(errors.some(error => error.code === 2322 || error.code === 2769), format(errors));
});
