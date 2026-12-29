import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

// Compare the PR merge commit to its base, or the entire push to its previous tip.
// A rename must include the old path, even if the new path affects neither suite.
export function changedPaths(base, cwd = process.cwd()) {
  if (!base || /^0+$/.test(base)) return null;
  try {
    return execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', '--end-of-options', base, 'HEAD', '--'],
      { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).split('\0').filter(Boolean);
  } catch {
    console.warn('기준 커밋을 비교할 수 없어 두 검사 묶음을 모두 실행합니다.');
    return null;
  }
}

export function coreTests(paths) {
  const all = !paths || paths.some(path =>
    /^(?:\.nvmrc|\.github\/workflows\/quality\.yml|scripts\/core-tests\.mjs|tests\/core-tests\.test\.mjs)$/.test(path)
    || /^(?:packages\/react\/)?(?:package(?:-lock)?\.json|\.npmrc|tsconfig\.json)$/.test(path));
  const release = all || paths.some(path =>
    /^(?:scripts\/(?:release|check-release-changelog|notify-google-chat|test-package|package-consumer|test-react-compat)|tests\/release)/.test(path)
    || /^\.github\/workflows\/(?:publish-react|pages|full-checks)\.yml$/.test(path)
    || /^packages\/react\/scripts\/(?:build|esm-modules|css-tokens|check-styles|public-states)\./.test(path));
  const apiChecker = all || paths.some(path =>
    /^site\/(?:scripts\/(?:check-api-docs|runtime)\.mjs|tests\/api-docs|tsconfig)/.test(path));

  const testsIn = dir => readdirSync(dir).filter(name => name.endsWith('.test.mjs')).map(name => dir + '/' + name);
  const files = [
    ...testsIn('tests').filter(file => file !== 'tests/tooling.test.mjs' && (release || !file.startsWith('tests/release'))),
    ...testsIn('packages/react/tests'),
    'site/tests/api-docs.test.mjs',
    'site/tests/complete-examples.test.mjs',
    'site/tests/document-search.test.mjs',
    'site/tests/token-usages.test.mjs',
  ];
  if (apiChecker) files.push('site/tests/api-docs-checker.test.mjs');
  return { files, release, apiChecker };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { base: { type: 'string' } } });
  const { files, release, apiChecker } = coreTests(changedPaths(values.base));
  console.log('검사 파일', files.length, '· 릴리스', release ? '포함' : '생략', '· API 검사기 자체 테스트', apiChecker ? '포함' : '생략');
  const result = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
