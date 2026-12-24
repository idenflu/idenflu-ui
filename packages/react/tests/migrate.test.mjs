import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ts from 'typescript';
import { applyEdits } from '../scripts/migrate-shared.mjs';
import { migrateCss } from '../scripts/migrate-css.mjs';
import { migrateScript } from '../scripts/migrate-js.mjs';
import { run } from '../scripts/migrate.mjs';

const map = {
  tokens: {
    '--button-bg': { to: '--ids-button-bg', mode: 'auto' },
    '--primary': { to: '--ids-primary', mode: 'confirm' },
    '--control-height': { to: null, mode: 'manual' },
  },
  icons: { plus: 'PlusIcon', bell: 'BellIcon', ban: 'BanIcon' },
  fill: { bell: 'BellFillIcon' },
};
const none = { all: false, names: new Set() };
const primary = { all: false, names: new Set(['--primary']) };
const pkg = '@idenflu/idf-ui-react';

const css = (text, confirm = none) => {
  const result = migrateCss(text, { map, confirm });
  return { ...result, output: applyEdits(text, result.edits) };
};
const script = (text, file = 'app.tsx', confirm = none) => {
  const result = migrateScript(text, { ts, file, map, confirm });
  return { ...result, output: applyEdits(text, result.edits) };
};
const reasons = result => result.findings.map(finding => `${finding.line} ${finding.reason}`).join('\n');

test('CSS는 선언·var()만 바꾸고 주석·문자열·확인 전 변수는 남긴다', () => {
  const input = [
    '/* --button-bg: red; */',
    '.a::after { content: "var(--button-bg)"; }',
    '.a { --button-bg: red; color: var( --button-bg, var(--primary)); --control-height: 60px; --mine: 1 }',
    '@property --button-bg { syntax: "*"; inherits: true }',
    '.idsDataGrid-search, .icon-plus:hover { width: 1px; }',
    '.b { background: url(data:image/svg+xml;utf8,<svg>) }',
  ].join('\n');
  const result = css(input);
  assert.match(result.output, /\/\* --button-bg: red; \*\//);
  assert.match(result.output, /content: "var\(--button-bg\)"/);
  assert.match(result.output, /--ids-button-bg: red; color: var\( --ids-button-bg, var\(--primary\)\)/);
  assert.match(result.output, /@property --ids-button-bg/);
  assert.match(reasons(result), /3 --primary: .*--confirm --primary/);
  assert.match(reasons(result), /3 --control-height/);
  assert.match(reasons(result), /5 \.idsDataGrid-search/);
  assert.match(reasons(result), /5 \.icon-plus/);
  assert.equal(css(result.output).edits.length, 0);
  assert.match(css(input, primary).output, /var\(--ids-primary\)/);
});

test('CSS 구문 오류는 실패한다', () => {
  for (const input of ['.a { color: red;', '.a { } }', '/* open', '.a { content: "x }']) {
    assert.throws(() => css(input), /CSS 구문 오류/, input);
  }
});

test('정적·동적·채움형·목록 전용 사용을 한 파일에서 나눈다', () => {
  const input = `import { Button, Icon, iconNames, type IconName } from '${pkg}';
import { Icon as OtherIcon } from 'other-library';

export function App({ name }: { name: IconName }) {
  return <Button>
    <Icon name="plus" size={20} />
    <Icon name={"bell"} variant="fill"></Icon>
    <Icon name="ban" variant="fill" />
    <Icon name={name} />
    <OtherIcon name="plus" />
    {iconNames.length}
  </Button>;
}
`;
  const result = script(input);
  assert.equal(result.output, `import { Button } from '${pkg}';
import { iconNames, type IconName } from '${pkg}/icons/names';
import { Icon } from '${pkg}/icons/dynamic';
import { PlusIcon, BellFillIcon, BanIcon } from '${pkg}/icons';
import { Icon as OtherIcon } from 'other-library';

export function App({ name }: { name: IconName }) {
  return <Button>
    <PlusIcon size={20} />
    <BellFillIcon></BellFillIcon>
    <BanIcon />
    <Icon name={name} />
    <OtherIcon name="plus" />
    {iconNames.length}
  </Button>;
}
`);
  assert.match(reasons(result), /8 "ban"에는 Fill 도형이 없어/);
  assert.equal(script(result.output).edits.length, 0);
});

test('같은 이름의 로컬 컴포넌트와 충돌하는 이름을 구분한다', () => {
  const input = `import { Icon } from "${pkg}";
const PlusIcon = () => null;
function Local() { const Icon = (p: { name: string }) => null; return <Icon name="plus" />; }
export const a = <Icon name="plus"/>;
`;
  const result = script(input);
  assert.match(result.output, /^import \{ PlusIcon as IdsPlusIcon \} from "@idenflu\/idf-ui-react\/icons";/);
  assert.match(result.output, /return <Icon name="plus" \/>; \}/);
  assert.match(result.output, /a = <IdsPlusIcon\/>;/);
  assert.match(reasons(result), /IdsPlusIcon/);
});

test('확정할 수 없는 JSX와 JSX 밖의 사용은 dynamic Icon을 유지한다', () => {
  const input = `import { Icon, type IconProps, type IconVariant } from '${pkg}';
export const a = (p: IconProps, r: any) => <><Icon {...p} /><Icon name="plus" ref={r} /><Icon name="nope" /></>;
export const b: IconVariant = 'fill';
export { Icon };
`;
  const result = script(input);
  assert.match(result.output, /^import \{\n?\s*Icon,\s*type IconProps,\s*type IconVariant,?\s*\} from '@idenflu\/idf-ui-react\/icons\/dynamic';|^import \{ Icon, type IconProps, type IconVariant \} from '@idenflu\/idf-ui-react\/icons\/dynamic';/);
  assert.match(result.output, /<Icon \{\.\.\.p\} \/><Icon name="plus" ref=\{r\} \/>/);
  assert.match(reasons(result), /펼친 속성/);
  assert.match(reasons(result), /ref·이벤트/);
  assert.match(reasons(result), /알 수 없는 아이콘/);
});

test('타입만 가져오기, 재수출, import() 타입을 옮긴다', () => {
  const input = `import type { IconName, ButtonProps } from '${pkg}';
export { iconNames as names, Icon, Button } from '${pkg}';
export type A = import('${pkg}').FillIconName;
export * from '${pkg}';
`;
  const result = script(input, 'a.ts');
  assert.equal(result.output, `import type { ButtonProps } from '${pkg}';
import type { IconName } from '${pkg}/icons/names';
export { Button } from '${pkg}';
export { iconNames as names } from '${pkg}/icons/names';
export { Icon } from '${pkg}/icons/dynamic';
export type A = import('${pkg}/icons/names').FillIconName;
export * from '${pkg}';
`);
  assert.match(reasons(result), /4 export \*/);
});

test('정적인 style 키와 값만 바꾸고 다른 문자열은 알린다', () => {
  const input = `import type { CSSProperties } from 'react';
const shared = { '--button-bg': 'var(--primary)' };
const typed: CSSProperties = { color: 'var(--button-bg)' };
export const a = <div style={shared} />;
export const b = (on: boolean, n: number) => <div style={{ ['--button-bg' as string]: on ? 'var(--button-bg)' : \`var(--button-bg) \${n}px\` }} />;
export const c = 'var(--button-bg)'; // var(--button-bg)
element.style.setProperty('--button-bg', 'var(--button-bg)');
map.setProperty('--button-bg', 1);
export const d = <div className="idsTable-root" />;
`;
  const result = script(input);
  assert.match(result.output, /shared = \{ '--ids-button-bg': 'var\(--primary\)' \}/);
  assert.match(result.output, /color: 'var\(--ids-button-bg\)'/);
  assert.match(result.output, /\['--ids-button-bg' as string\]: on \? 'var\(--ids-button-bg\)' : `var\(--ids-button-bg\) \$\{n\}px`/);
  assert.match(result.output, /export const c = 'var\(--button-bg\)'; \/\/ var\(--button-bg\)/);
  assert.match(result.output, /element\.style\.setProperty\('--ids-button-bg', 'var\(--ids-button-bg\)'\)/);
  assert.match(result.output, /map\.setProperty\('--button-bg', 1\)/);
  assert.match(reasons(result), /2 --primary/);
  assert.match(reasons(result), /6 --button-bg: 정적인 style 객체 밖/);
  assert.match(reasons(result), /9 \.idsTable-root/);
});

test('tokens.json의 scoped를 알리고 구문 오류는 실패한다', () => {
  assert.match(reasons(script(`import tokens from '${pkg}/tokens.json';\nexport default tokens.scoped;`, 'a.js')), /2 tokens\.json/);
  assert.throws(() => script('const = ;', 'a.ts'), /구문 오류 1번째 줄/);
});

function project(t, files) {
  const root = fs.mkdtempSync(join(tmpdir(), 'idf-migrate-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(join(root, name, '..'), { recursive: true });
    fs.writeFileSync(join(root, name), content);
  }
  fs.writeFileSync(join(root, 'map.json'), JSON.stringify(map));
  const output = [];
  const execute = (argv, overrides) => run([...argv, '--map', 'map.json', '--backup-dir', 'backup'],
    { cwd: root, fs: overrides, log: line => output.push(line), error: line => output.push(line) });
  const read = name => fs.readFileSync(join(root, name), 'utf8');
  return { root, execute, read, output: () => output.join('\n') };
}
const sources = {
  'src/a.css': '\ufeff.a { color: var(--button-bg); }\r\n',
  'src/b.tsx': `import { Icon } from '${pkg}';\nexport const b = <Icon name="plus" />;\n`,
  'src/node_modules/c.css': '.a { color: var(--button-bg); }',
  'src/dist/d.css': '.a { color: var(--button-bg); }',
};

test('미리보기는 파일을 바꾸지 않고, 적용 뒤 다시 실행하면 변경이 없다', async t => {
  const app = project(t, sources);
  assert.equal(await app.execute(['src', '--plan', 'plan.json']), 0);
  assert.equal(app.read('src/a.css'), sources['src/a.css']);
  assert.equal(app.read('src/b.tsx'), sources['src/b.tsx']);
  assert.match(app.output(), /\+export const b = <PlusIcon \/>;/);
  assert.equal(await app.execute(['src', '--plan', 'plan.json', '--write']), 0, app.output());
  assert.equal(app.read('src/a.css'), '\ufeff.a { color: var(--ids-button-bg); }\r\n');
  assert.equal(app.read('src/b.tsx'), `import { PlusIcon } from '${pkg}/icons';\nexport const b = <PlusIcon />;\n`);
  assert.equal(app.read('src/node_modules/c.css'), sources['src/node_modules/c.css']);
  assert.equal(app.read('src/dist/d.css'), sources['src/dist/d.css']);
  assert.equal(await app.execute(['src', '--write']), 0);
  assert.match(app.output(), /변경 대상 0/);
});

test('미리보기 뒤에 바뀐 파일이 있으면 아무것도 쓰지 않는다', async t => {
  const app = project(t, sources);
  assert.equal(await app.execute(['src', '--plan', 'plan.json']), 0);
  const edited = `${sources['src/b.tsx']}// 사용자 수정\n`;
  fs.writeFileSync(join(app.root, 'src/b.tsx'), edited);
  assert.equal(await app.execute(['src', '--plan', 'plan.json', '--write']), 1);
  assert.equal(app.read('src/a.css'), sources['src/a.css']);
  assert.equal(app.read('src/b.tsx'), edited);
  assert.match(app.output(), /b\.tsx: 미리보기 뒤에/);
});

test('변환 대상이 아닌 입력을 편집하거나 추가해도 기존 계획을 적용하지 않는다', async t => {
  const app = project(t, { ...sources, 'src/plain.css': '.original {}\n' });
  const plan = ['src', '--plan', 'plan.json'];
  assert.equal(await app.execute(plan), 0);
  fs.writeFileSync(join(app.root, 'src/plain.css'), '.edited {}\n');
  fs.writeFileSync(join(app.root, 'src/new.css'), '.new {}\n');
  assert.equal(await app.execute([...plan, '--write']), 1);
  assert.equal(app.read('src/a.css'), sources['src/a.css']);
  assert.equal(app.read('src/b.tsx'), sources['src/b.tsx']);
  assert.equal(app.read('src/plain.css'), '.edited {}\n');
  assert.equal(app.read('src/new.css'), '.new {}\n');
  assert.match(app.output(), /plain\.css: 미리보기 뒤에/);
  assert.match(app.output(), /new\.css: 미리보기 뒤에/);
});

test('변환 결과가 같아도 미리보기 뒤에 대상이나 확인 옵션을 바꾸면 적용하지 않는다', async t => {
  const app = project(t, sources);
  assert.equal(await app.execute(['src', '--plan', 'plan.json']), 0);
  assert.equal(await app.execute(['src', '--plan', 'plan.json', '--confirm', '--primary', '--write']), 1);
  assert.equal(await app.execute(['src/a.css', 'src/b.tsx', '--plan', 'plan.json', '--write']), 1);
  assert.equal(app.read('src/a.css'), sources['src/a.css']);
  assert.equal(app.read('src/b.tsx'), sources['src/b.tsx']);
  assert.match(app.output(), /미리보기 뒤에 대상이나 --confirm 옵션이 바뀌었습니다/);
});

test('계획 경로가 기존 계획으로 연결된 심볼릭 링크면 원본을 보존한다', async t => {
  const app = project(t, sources);
  assert.equal(await app.execute(['src', '--plan', 'plan.json']), 0);
  const original = app.read('plan.json');
  fs.symlinkSync('plan.json', join(app.root, 'linked.json'), 'file');
  assert.equal(await app.execute(['src/a.css', '--plan', 'linked.json']), 1);
  assert.equal(app.read('plan.json'), original);
  assert.equal(fs.readlinkSync(join(app.root, 'linked.json')), 'plan.json');
  assert.equal(app.read('src/a.css'), sources['src/a.css']);
});

test('한 파일이라도 구문 오류면 아무것도 쓰지 않는다', async t => {
  const app = project(t, { ...sources, 'src/z.ts': 'const = ;' });
  assert.equal(await app.execute(['src', '--write']), 1);
  assert.equal(app.read('src/a.css'), sources['src/a.css']);
  assert.match(app.output(), /z\.ts \[실패\] 구문 오류/);
});

const failSecond = (app, before = () => {}) => {
  let count = 0;
  return {
    renameSync(from, to) {
      if (++count === 2) { before(); throw new Error('디스크 오류'); }
      fs.renameSync(from, to);
    },
  };
};

test('두 번째 파일 쓰기가 실패하면 첫 파일을 되돌린다', async t => {
  const app = project(t, sources);
  assert.equal(await app.execute(['src', '--write'], failSecond(app)), 1);
  assert.equal(app.read('src/a.css'), sources['src/a.css']);
  assert.equal(app.read('src/b.tsx'), sources['src/b.tsx']);
  assert.match(app.output(), /복구함: src\/a\.css/);
  assert.deepEqual(fs.readdirSync(join(app.root, 'src')).filter(name => name.includes('idf-migrate')), []);
});

test('실행 중 사용자가 고친 파일은 덮지 않고 사본을 안내한다', async t => {
  const app = project(t, sources);
  const edit = () => fs.writeFileSync(join(app.root, 'src/a.css'), '.mine {}');
  assert.equal(await app.execute(['src', '--write'], failSecond(app, edit)), 1);
  assert.equal(app.read('src/a.css'), '.mine {}');
  assert.match(app.output(), /복구하지 않음: src\/a\.css[\s\S]*원본 사본 /);
});

test('사용법 오류는 종료 코드 2다', async t => {
  const app = project(t, sources);
  assert.equal(await app.execute([]), 2);
  assert.equal(await app.execute(['src', '--confirm', '--button-bg']), 2);
});

test('저장소 대응표의 아이콘 이름과 변수 형식이 유효하다', () => {
  const real = JSON.parse(fs.readFileSync(new URL('../scripts/migration-map.json', import.meta.url), 'utf8'));
  for (const [name, { to, mode }] of Object.entries(real.tokens)) {
    assert.match(name, /^--/);
    assert.ok(['auto', 'confirm', 'manual'].includes(mode), name);
    if (to !== null) {
      assert.match(to, /^--ids-/, name);
      assert.ok(!Object.hasOwn(real.tokens, to), `${to}를 다시 변환하면 안 됩니다.`);
    }
  }
  for (const component of [...Object.values(real.icons), ...Object.values(real.fill)]) assert.match(component, /^[A-Z]\w*Icon$/);
  for (const name of Object.keys(real.fill)) assert.ok(Object.hasOwn(real.icons, name), name);
});
