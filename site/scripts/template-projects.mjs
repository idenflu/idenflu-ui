import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { packageRequire, siteRoot } from './runtime.mjs';

const ts = packageRequire('typescript');
const root = join(siteRoot, 'templates');

/**
 * The oldest published package every template runs on. Templates use only what this version
 * exports, so a download installs from the registry while the docs follow newer source.
 */
export const minimumPackageVersion = '0.26.0';

const manifest = id => JSON.stringify({
  name: `idenflu-template-${id}`,
  version: '0.0.0',
  private: true,
  type: 'module',
  scripts: { dev: 'vite', build: 'tsc --noEmit && vite build', preview: 'vite preview', typecheck: 'tsc --noEmit' },
  dependencies: {
    '@idenflu/idf-ui-react': `^${minimumPackageVersion}`,
    react: '^19.2.0',
    'react-dom': '^19.2.0',
  },
  devDependencies: {
    '@types/react': '^19.2.14',
    '@types/react-dom': '^19.2.3',
    '@vitejs/plugin-react': '^6.3.0',
    typescript: '^5.9.3',
    vite: '^8.3.8',
  },
}, null, 2) + '\n';

const tsconfig = JSON.stringify({
  compilerOptions: {
    target: 'ES2022',
    module: 'ESNext',
    moduleResolution: 'Bundler',
    jsx: 'react-jsx',
    lib: ['ES2022', 'DOM', 'DOM.Iterable'],
    types: ['vite/client'],
    strict: true,
    noUnusedLocals: true,
    noUnusedParameters: true,
    skipLibCheck: true,
    noEmit: true,
  },
  include: ['src', 'vite.config.ts'],
}, null, 2) + '\n';

const viteConfig = `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // 어느 경로에 올려도 파일을 찾도록 상대 주소로 빌드합니다.
  base: './',
  plugins: [react()],
});
`;

const page = title => `<!DOCTYPE html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <script>
      // 첫 화면을 그리기 전에 저장한 테마를 적용합니다. 키는 src/shared/theme.ts와 같습니다.
      (() => {
        let theme = null;
        try { theme = localStorage.getItem('idenflu-ui-theme'); } catch {}
        if (theme !== 'light' && theme !== 'dark') {
          theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        document.documentElement.dataset.theme = theme;
        document.documentElement.style.colorScheme = theme;
      })();
    </script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;

const entry = ({ id, layouts }) => `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@idenflu/idf-ui-react/normalize.css';
import '@idenflu/idf-ui-react/styles.css';
import './shared/shared.css';
${layouts ? "import './shared/enhanced.css';\n" : ""}import './${id}/app.css';
import { App } from './${id}/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;

// The three styles are in the CSS of every download; the attribute picks one.
const surfaceGuide = id => `
## 표면 스타일

\`index.html\`의 \`<html>\`에 \`data-surface-style\`을 지정해 화면의 영역을 나누는 방법을 고릅니다.

| 값 | 모습 |
| --- | --- |
| \`outline\` | 테두리형입니다. 선으로 나눕니다. 속성을 지정하지 않아도 같습니다. |
| \`flat\` | 평면형입니다. 바탕색과 여백으로 나눕니다. |
| \`shadow\` | 그림자형입니다. 카드와 그림자로 나눕니다. \`data-shadow-strength\`에 \`weak\`, \`medium\`, \`strong\`을 지정해 강도를 바꿉니다. |

화면에 패널을 추가할 때는 \`app-panel\`이나 \`app-surface\` 클래스를 지정합니다. 스타일은 \`src/shared/shared.css\`와 \`src/${id}/app.css\`에 있습니다.
`;

const readme = ({ id, title, description, tasks, kept, surfaces, layouts }) => `# ${title}

${description}

${tasks.map(task => `- ${task}`).join('\n')}

## 실행

Node.js 22.12 이상이 필요합니다. \`@idenflu/idf-ui-react\`는 GitHub Packages에서 받으므로 이 컴퓨터에서
처음 설치한다면 먼저 로그인합니다. 비밀번호에는 \`read:packages\` 권한이 있는 토큰(classic)을 입력하세요.

\`\`\`sh
npm login --scope=@idenflu --registry=https://npm.pkg.github.com --auth-type=legacy
npm install
npm run dev
\`\`\`

터미널에 나온 주소를 브라우저에서 엽니다. 배포할 파일은 \`npm run build\`로 \`dist/\`에 만듭니다.
이미 있는 앱에 넣을 때는 \`src/${id}\`와 \`src/shared\`를 복사하고 \`src/main.tsx\`처럼 스타일을 불러옵니다.
패키지 스타일을 이미 불러오고 있다면 두 CSS 파일만 그 뒤에 추가하세요.

## 앱에 맞게 바꾸기

| 파일 | 할 일 |
| --- | --- |
| \`src/${id}/api.ts\` | \`respond(...)\`를 \`fetch\` 호출로 바꿉니다. 화면은 반환값만 사용합니다. 입력 오류는 \`Rejection\`에 필드 이름을 담아 던집니다. |
| \`src/${id}/data.ts\` | 예제 데이터와 타입입니다. API를 연결하면 타입만 남깁니다. |
| \`src/shared/AppFrame.tsx\` | 서비스 이름, 메뉴와 상단 도구입니다. '예제 상황' 메뉴는 \`SituationMenu\`와 \`useExample\`을 지워 제거합니다. |
| \`src/shared/shared.css\`, \`src/${id}/app.css\` | 앱 틀과 화면 배치입니다. 색과 간격은 디자인 시스템 토큰을 읽습니다. |

예제 데이터는 브라우저 메모리에만 있어 새로고침하면 처음으로 돌아갑니다.${kept ? ` 다만 ${kept}` : ''} 권한 확인과 입력 검증은 서버에서도 다시 해야 합니다.
${layouts ? `
## 화면 구성

기본형과 응용형은 같은 데이터를 씁니다. 응용형은 \`index.html\`의 \`<html>\`에 \`data-layout="enhanced"\`를 지정합니다.
기본 테마의 응용형에는 화면 조정에서 고른 \`--ids-control-radius\`도 들어갑니다. 기본형으로 돌아가려면 위 두 설정을 지우세요.
응용형의 공통 배치는 \`src/shared/enhanced.css\`에 있습니다. 패널에는 \`pane\` 클래스를 씁니다.
편집한 테마를 쓰면 테마 파일에서 모서리를 정합니다.
` : ''}${surfaces ? surfaceGuide(id) : ''}`;

/** IDs name folders, addresses and generated files, so each is unique and free of names already in use. */
export function checkTemplateIds(templates) {
  const seen = new Set();
  for (const { id } of templates) {
    if (typeof id !== 'string' || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id) || /^(?:shared|overview|styles-.*)$/.test(id)) throw new Error(`템플릿 ID로 쓸 수 없습니다: ${id}`);
    if (seen.has(id)) throw new Error(`템플릿 ID가 중복되었습니다: ${id}`);
    seen.add(id);
  }
  return templates;
}

/** The catalog is the only list of templates: everything below and the document pages follow it. */
export async function readTemplates(siteDirectory = siteRoot) {
  const { outputText } = ts.transpileModule(await readFile(join(siteDirectory, 'templates/catalog.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return checkTemplateIds((await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)).templates);
}

/** Route, folder under site/pages and exported component of a template's document: excel-import → ExcelImportTemplate. */
export const templatePage = ({ id }) => ({
  route: `templates/${id}`,
  folder: `templates/${id}`,
  component: `${id.replace(/(?:^|-)([a-z0-9])/g, (_, letter) => letter.toUpperCase())}Template`,
});

/**
 * Modules the site imports from site/dist, by file name. Paths are written out, so the bundler makes
 * one chunk per template and TypeScript checks every export. Screens, downloads and documents stay in
 * separate modules because each is loaded on its own.
 */
export function createTemplateModules(templates) {
  const pages = templates.map(templatePage);
  const loaders = (name, path) => `export const ${name} = {\n${templates.map(({ id }) => `  "${id}": () => import("${path(id)}"),\n`).join('')}};\n`;
  const note = '// site/templates/catalog.ts에서 생성한 파일입니다. 직접 수정하지 마세요.\n';
  return {
    'template-screens.ts': note + loaders('templateApps', id => `../templates/${id}/App`) + loaders('templateStyles', id => `./template-styles-${id}.json`),
    'template-files.ts': note + loaders('templateFiles', id => `./template-${id}.json`),
    'template-pages.ts': `${note}${pages.map(({ folder, component }) => `import { ${component} } from "../pages/${folder}/page";\n`).join('')}
export const templatePages = {\n${pages.map(({ route, component }) => `  "${route}": { Page: ${component} },\n`).join('')}};\n`,
  };
}

async function sources(folder) {
  const names = (await readdir(join(root, folder))).filter(name => /\.(?:tsx?|css)$/.test(name)).sort();
  return Promise.all(names.map(async name => [`src/${folder}/${name}`, await readFile(join(root, folder, name), 'utf8')]));
}

/**
 * Complete projects by template id: path to text. The src/<id> and src/shared files are the ones
 * the preview runs, byte for byte; only the files around them are generated.
 */
export async function createTemplateProjects(templates) {
  const shared = await sources('shared');
  return Object.fromEntries(await Promise.all((templates ?? await readTemplates()).map(async template => [template.id, Object.fromEntries([
    ['README.md', readme(template)],
    ...await sources(template.id),
    ...shared.filter(([path]) => template.layouts || path !== 'src/shared/enhanced.css'),
    ['src/main.tsx', entry(template)],
    ['index.html', page(template.title)],
    ['package.json', manifest(template.id)],
    ['tsconfig.json', tsconfig],
    ['vite.config.ts', viteConfig],
    // Registry only: the token stays in the user's own npm configuration.
    ['.npmrc', '@idenflu:registry=https://npm.pkg.github.com\n'],
    ['.gitignore', 'node_modules\ndist\n'],
  ])])));
}

/** Site metadata: one source file and one style file per template, so a reader downloads only the opened one. */
export async function createTemplateMetadata(templates) {
  const projects = await createTemplateProjects(templates);
  return {
    ...Object.fromEntries(Object.entries(projects).map(([id, files]) => [`template-${id}.json`, files])),
    ...Object.fromEntries(Object.entries(projects).map(([id, files]) =>
      [`template-styles-${id}.json`, { css: `${files['src/shared/shared.css']}\n${files['src/shared/enhanced.css'] ?? ''}\n${files[`src/${id}/app.css`]}` }])),
  };
}
