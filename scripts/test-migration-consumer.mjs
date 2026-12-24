import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const repo = fileURLToPath(new URL('../', import.meta.url));
const reactPackage = join(repo, 'packages/react');
const require = createRequire(join(reactPackage, 'package.json'));
const { build } = require('esbuild');
const pkg = '@idenflu/idf-ui-react';
const [previousDist, candidateDist = join(reactPackage, 'dist')] = process.argv.slice(2);
const artifacts = process.env.MIGRATION_CONSUMER_ARTIFACTS;

assert.ok(previousDist, '사용법: node scripts/test-migration-consumer.mjs <이전 packages/react/dist> [후보 packages/react/dist]');
const temporary = await realpath(await mkdtemp(join(tmpdir(), 'idf-migration-consumer-')));

const appSource = `import { createRoot } from 'react-dom/client';
import { useRef, useState, type CSSProperties, type MouseEventHandler } from 'react';
import { Button, Icon as IdsIcon, iconNames, fillIconNames, type IconName, type FillIconName } from '${pkg}';
import type { IconProps, IconVariant } from '${pkg}';
import { Icon } from './other-library';
import '${pkg}/styles.css';
import './app.css';
import '../brand.css';

const PlusIcon = () => <span id="local-icon">local plus</span>;
const appStyle = { '--button-text': 'var(--app-ink)' } as CSSProperties;
const fill: FillIconName = 'bell';
const variant: IconVariant = 'outline';

function App() {
  const [name, setName] = useState<IconName>('arrow-left');
  const legacyRef = useRef<HTMLSpanElement>(null);
  const onIconClick: MouseEventHandler<HTMLSpanElement> = () => {};
  const runtimeProps: IconProps = { name, variant, size: 20 };
  return <main className="surface">
    <Button id="action" className="app-action" style={appStyle}>
      <IdsIcon id="static-icon" name="plus" size={20} />
      <IdsIcon id="dynamic-icon" {...runtimeProps} />
      <IdsIcon id="fill-icon" name="bell" variant="fill" size={20} />
      <IdsIcon id="legacy-icon" name="plus" size={20} ref={legacyRef} onClick={onIconClick} />
      Save
    </Button>
    <div className="other-theme"><Icon name="plus" /><Button id="collision">Collision</Button></div>
    <PlusIcon />
    <label>Icon <select id="names" value={name} onChange={event => {
      const selected = iconNames.find(item => item === event.target.value);
      if (selected) setName(selected);
    }}>{iconNames.map(item => <option key={item}>{item}</option>)}</select></label>
    <p id="fill-names">{fillIconNames.includes(fill) ? fillIconNames.length : 0}</p>
  </main>;
}

createRoot(document.getElementById('root')!).render(<App />);
`;
const appCss = `/* Preserve var(--button-bg) in a comment. */
.app-action {
  --app-ink: rgb(255, 250, 240);
  --button-bg: rgb(15, 83, 123);
  --button-bg-hover: rgb(43, 41, 118);
}
.other-theme { --primary: rgb(111, 30, 95); color: var(--primary); }
.surface { padding: 24px; }
`;
const brandCss = '.surface { background-color: var(--canvas); color: var(--text); }\n';
const otherIcon = 'export const Icon = ({ name }: { name: string }) => <span id="other-icon">{name}</span>;\n';
const files = {
  'src/main.tsx': appSource,
  'src/app.css': appCss,
  'src/other-library.tsx': otherIcon,
  'src/styles.d.ts': "declare module '*.css';\n",
  'src/user-note.txt': 'unsaved work with var(--button-bg)\n',
  'brand.css': brandCss,
  'tsconfig.json': JSON.stringify({
    compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx',
      strict: true, noEmit: true, noUncheckedSideEffectImports: true },
    include: ['src'],
  }),
};

function run(args, cwd, expected = 0) {
  const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', timeout: 60_000 });
  if (result.error) throw result.error;
  const output = result.stdout + result.stderr;
  assert.equal(result.status, expected, output);
  return output;
}

function migrate(args, expected) {
  return run(['packages/react/scripts/migrate.mjs', ...args], repo, expected);
}

async function makeApp(name, dist) {
  const app = join(temporary, name);
  const installed = join(app, 'node_modules', pkg);
  await mkdir(join(app, 'src'), { recursive: true });
  await mkdir(installed, { recursive: true });
  await cp(join(dist, '..', 'package.json'), join(installed, 'package.json'));
  await cp(dist, join(installed, 'dist'), { recursive: true });
  await Promise.all(Object.entries(files).map(([file, content]) => writeFile(join(app, file), content)));
  return app;
}

async function migrateSources(app) {
  const planPath = join(temporary, 'plan.json');
  const backupDir = join(temporary, 'backups');
  const src = join(app, 'src');
  const main = join(src, 'main.tsx');
  const read = file => readFile(join(app, file), 'utf8');
  const planArgs = [src, '--plan', planPath];
  const preview = migrate(planArgs);
  assert.match(preview, /변경 대상 2/);
  assert.match(preview, /\+\s*<IdsPlusIcon id="static-icon"/);
  assert.match(preview, /main\.tsx:25 \[수동\].*ref·이벤트/);
  assert.match(preview, /main\.tsx:23 \[수동\].*펼친 속성/);
  assert.match(preview, /app\.css:7 \[수동\] --primary:.*--confirm --primary/);
  for (const [file, content] of Object.entries(files)) assert.equal(await read(file), content, file);

  const edited = appSource + '// Edited by the app author after preview.\n';
  await writeFile(main, edited);
  assert.match(migrate([...planArgs, '--write', '--backup-dir', backupDir], 1), /main\.tsx: 미리보기 뒤에/);
  assert.equal(await read('src/main.tsx'), edited);
  assert.equal(await read('src/app.css'), appCss);
  await writeFile(main, appSource);

  const apply = migrate([...planArgs, '--write', '--backup-dir', backupDir]);
  assert.match(apply, /변경함: .*main\.tsx/);
  assert.match(apply, /변경함: .*app\.css/);
  const saved = JSON.parse(await readFile(planPath, 'utf8'));
  for (const file of ['src/main.tsx', 'src/app.css']) {
    const actual = await read(file);
    assert.equal(createHash('sha256').update(actual).digest('hex'), saved.files[join(app, file)].after, file);
  }
  const [backup] = await readdir(backupDir);
  const manifest = JSON.parse(await readFile(join(backupDir, backup, 'manifest.json'), 'utf8'));
  assert.equal(manifest.length, 2);
  for (const { path, backup: copy } of manifest) {
    assert.equal(await readFile(copy, 'utf8'), files[path.slice(app.length + 1)]);
  }

  const jsx = await read('src/main.tsx');
  assert.match(jsx, /import \{ Button \} from '@idenflu\/idf-ui-react';/);
  assert.match(jsx, /import type \{ IconProps, IconVariant \} from '@idenflu\/idf-ui-react\/icons\/dynamic';/);
  assert.match(jsx, /import \{ Icon as IdsIcon \} from '@idenflu\/idf-ui-react\/icons\/dynamic';/);
  assert.match(jsx, /import \{ iconNames, fillIconNames, type IconName, type FillIconName \} from '@idenflu\/idf-ui-react\/icons\/names';/);
  assert.match(jsx, /<BellFillIcon id="fill-icon" size=\{20\} \/>/);
  assert.match(jsx, /'--ids-button-text': 'var\(--app-ink\)'/);
  assert.match(jsx, /<Icon name="plus" \/>/);
  assert.match(jsx, /<PlusIcon \/>/);
  assert.equal(await read('src/app.css'), appCss.replaceAll('  --button-bg', '  --ids-button-bg'));
  assert.equal(await read('src/other-library.tsx'), otherIcon);
  assert.equal(await read('src/user-note.txt'), files['src/user-note.txt']);
  assert.match(migrate([src]), /변경 대상 0.*실패 0/);

  // The guide scopes confirmation to the file that owns these theme references.
  const brandArgs = [join(app, 'brand.css'), '--confirm', '--canvas,--text'];
  const brandPlan = [...brandArgs, '--plan', join(temporary, 'brand-plan.json')];
  assert.match(migrate(brandPlan), /변경 대상 1/);
  assert.equal(await read('brand.css'), brandCss);
  migrate([...brandPlan, '--write', '--backup-dir', backupDir]);
  assert.equal(await read('brand.css'), brandCss.replace('--canvas', '--ids-canvas').replace('--text', '--ids-text'));
  assert.match(migrate(brandArgs), /변경 대상 0.*실패 0/);

  // The CLI warns about this change because the old ref and event types are span-specific.
  const tsc = [require.resolve('typescript/bin/tsc')];
  const diagnostics = run(tsc, app, 2);
  assert.match(diagnostics, /HTMLSpanElement/);
  assert.match(diagnostics, /SVGSVGElement/);
  await writeFile(main, jsx.replaceAll('HTMLSpanElement', 'SVGSVGElement'));
  run(tsc, app);
  assert.match(migrate([src]), /변경 대상 0.*실패 0/);
}

async function bundle(app, candidate) {
  const { metafile } = await build({
    absWorkingDir: app, entryPoints: ['src/main.tsx'], outdir: 'build',
    bundle: true, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    loader: { '.woff2': 'file' }, metafile: true,
  });
  const inputs = Object.keys(metafile.inputs);
  assert.ok(inputs.includes(`node_modules/${pkg}/dist/index.js`));
  assert.ok(inputs.includes(`node_modules/${pkg}/dist/styles.css`));
  assert.ok(inputs.every(file => !/\/(?:migrate[^/]*\.mjs|typescript\/lib\/)/.test(file)));
  if (candidate) {
    for (const entry of ['index', 'dynamic', 'names']) {
      assert.ok(inputs.includes(`node_modules/${pkg}/dist/icons/${entry}.js`), entry);
    }
  }
  const html = join(app, 'build/index.html');
  await writeFile(html, '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="main.css"><div id="root"></div><script src="main.js"></script>');
  return pathToFileURL(html).href;
}

async function inspectPage(browser, url, version, theme) {
  const page = await browser.newPage({
    colorScheme: theme, reducedMotion: 'reduce', viewport: { width: 500, height: 220 },
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(url);
    await page.locator('#action').waitFor();
    await page.evaluate(async theme => {
      document.documentElement.dataset.theme = theme;
      await document.fonts.ready;
    }, theme);

    const snapshot = () => page.evaluate(() => {
      const action = document.getElementById('action');
      const style = getComputedStyle(action);
      const button = action.getBoundingClientRect();
      const icons = [...action.querySelectorAll('[aria-hidden="true"]')].map(icon => {
        const { width, height, x, y } = icon.getBoundingClientRect();
        const css = getComputedStyle(icon);
        const svg = icon.localName === 'svg';
        return { tag: icon.localName, color: css.color, width, height,
          x: x - button.x, y: y - button.y,
          ink: svg ? getComputedStyle(icon.firstElementChild)[icon.id === 'fill-icon' ? 'fill' : 'stroke'] : css.backgroundColor,
          drawing: svg ? icon.innerHTML : css.maskImage };
      });
      return { background: style.backgroundColor, text: style.color, shadow: style.boxShadow,
        focus: action.matches(':focus-visible'), hover: action.matches(':hover'), icons,
        canvas: getComputedStyle(document.querySelector('main')).backgroundColor,
        surfaceText: getComputedStyle(document.querySelector('main')).color,
        otherColor: getComputedStyle(document.getElementById('other-icon')).color,
        collision: getComputedStyle(document.getElementById('collision')).backgroundColor,
        local: document.getElementById('local-icon').textContent,
        names: document.querySelector('#names').options.length,
        fillNames: document.querySelector('#fill-names').textContent };
    });
    const capture = async state => {
      const result = await snapshot();
      if (artifacts) await page.screenshot({ path: join(artifacts, `${version}-${theme}-${state}.png`) });
      return result;
    };
    const base = await capture('base');
    await page.locator('#action').hover();
    const hover = await capture('hover');
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    const focus = await capture('focus');
    await page.locator('#names').selectOption('arrow-right');
    assert.notEqual((await snapshot()).icons[1].drawing, base.icons[1].drawing, 'runtime icon selection');
    assert.deepEqual(errors, []);
    return { base, hover, focus };
  } finally {
    await page.close();
  }
}

function compare(theme, previous, candidate) {
  for (const state of ['base', 'hover', 'focus']) {
    const { icons: oldIcons, shadow: oldShadow, collision: oldCollision, ...old } = previous[state];
    const { icons: newIcons, shadow: newShadow, collision: newCollision, ...current } = candidate[state];
    const label = `${theme} ${state}`;
    assert.deepEqual(current, old, label);
    assert.ok(current.names > Number(current.fillNames) && Number(current.fillNames) > 0, label);
    assert.equal(current.otherColor, 'rgb(111, 30, 95)', label);
    assert.equal(current.local, 'local plus', label);
    assert.equal(oldCollision, current.otherColor, label);
    assert.notEqual(newCollision, current.otherColor, label);
    assert.equal(current.background, state === 'hover' ? 'rgb(43, 41, 118)' : 'rgb(15, 83, 123)', label);
    assert.equal(current.text, 'rgb(255, 250, 240)', label);
    assert.equal(current.hover, state === 'hover', label);
    assert.equal(current.focus, state === 'focus', label);
    if (state === 'focus') {
      assert.notEqual(oldShadow, previous.base.shadow, label);
      assert.notEqual(newShadow, candidate.base.shadow, label);
      assert.notEqual(newShadow, 'none', label);
    }
    assert.equal(oldIcons.length, 4, label);
    assert.equal(newIcons.length, 4, label);
    for (const [index, icon] of newIcons.entries()) {
      const oldIcon = oldIcons[index];
      assert.equal(oldIcon.tag, 'span', label);
      assert.match(oldIcon.drawing, /^url\("data:image\/svg\+xml,/);
      assert.equal(icon.tag, 'svg', label);
      assert.match(icon.drawing, /<(?:path|circle|rect|line|polyline)\b/);
      assert.equal(icon.color, oldIcon.color, label);
      assert.equal(oldIcon.ink, current.text, label);
      assert.equal(icon.ink, oldIcon.ink, label);
      assert.equal(icon.width, 20, label);
      assert.equal(icon.height, 20, label);
      assert.equal(icon.width, oldIcon.width, label);
      assert.equal(icon.height, oldIcon.height, label);
      assert.equal(icon.x, oldIcon.x, label);
      assert.equal(icon.y, oldIcon.y, label);
    }
    assert.equal(newIcons[0].drawing, newIcons[3].drawing, label);
    assert.notEqual(newIcons[2].drawing, newIcons[0].drawing, label);
  }
}

try {
  const sharedModules = join(temporary, 'node_modules');
  await mkdir(join(sharedModules, '@types'), { recursive: true });
  // Mirror an installed app using only dependencies already available in this checkout.
  for (const name of ['react', 'react-dom', '@types/react', '@types/react-dom', 'class-variance-authority', '@tanstack/react-virtual']) {
    await mkdir(dirname(join(sharedModules, name)), { recursive: true });
    await symlink(join(reactPackage, 'node_modules', name), join(sharedModules, name), process.platform === 'win32' ? 'junction' : 'dir');
  }

  const previous = await makeApp('previous', resolve(previousDist));
  const candidate = await makeApp('candidate', resolve(candidateDist));
  run([require.resolve('typescript/bin/tsc')], previous);
  const previousUrl = await bundle(previous, false);
  await migrateSources(candidate);
  console.log('미리보기·적용·재실행·원본 사본·후보 타입 검사 통과');
  const candidateUrl = await bundle(candidate, true);
  console.log('이전·후보 패키지의 소비 앱 번들 빌드 통과');

  const browser = await chromium.launch();
  try {
    const canvases = [];
    for (const theme of ['light', 'dark']) {
      const before = await inspectPage(browser, previousUrl, 'previous', theme);
      const after = await inspectPage(browser, candidateUrl, 'candidate', theme);
      compare(theme, before, after);
      canvases.push(after.base.canvas);
    }
    assert.notEqual(...canvases, 'light and dark canvas colors');
    console.log('Chromium 라이트·다크 기본·호버·키보드 포커스 비교 통과');
  } finally {
    await browser.close();
  }
} finally {
  await rm(temporary, { recursive: true, force: true });
}
