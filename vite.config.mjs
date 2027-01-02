import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync } from 'node:fs';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { componentStyles, documentStyleFiles } from './packages/react/scripts/styles.mjs';
import { componentStyleFiles, documentStyles } from './site/scripts/styles.mjs';
import { collectDemoSources } from './site/scripts/inline-examples.mjs';
import { createCompleteExamples } from './site/scripts/complete-examples.mjs';
import { generateTokenUsages } from './site/scripts/token-usages.mjs';
import { principlesFile, readDesignPrinciples } from './site/scripts/design-principles.mjs';
import { packageRequire } from './site/scripts/runtime.mjs';
import { generateSearchIndex } from './site/scripts/search-index.mjs';
import { createTemplateMetadata, createTemplateModules, readTemplates } from './site/scripts/template-projects.mjs';

const root = process.cwd();
const pkg = resolve(root, 'packages/react');
const site = resolve(root, 'site');
const generated = resolve(site, 'dist');
const { JSDOM } = packageRequire('jsdom');

const writeChanged = (name, value) => writeChangedText(name, JSON.stringify(value, null, 2));
async function writeChangedText(name, content) {
  const file = resolve(generated, name);
  if (await readFile(file, 'utf8').catch(() => '') !== content) await writeFile(file, content);
}
async function updateMetadata() {
  await mkdir(generated, { recursive: true });
  const templates = await readTemplates();
  const routes = JSON.parse(await readFile(resolve(site, 'routes.json'), 'utf8'));
  if (routes[0]?.route !== 'overview' || new Set(routes.map(item => item.route)).size !== routes.length) throw new Error('문서 경로 목록을 확인해주세요.');
  const dom = new JSDOM(await readFile(resolve(pkg, 'assets/icons/icons.svg'), 'utf8'), { contentType: 'image/svg+xml' });
  const icons = [...dom.window.document.documentElement.children].map(symbol => symbol.getAttribute('id')).sort();
  dom.window.close();
  const usage = await generateTokenUsages();
  await Promise.all([
    writeChanged('token-usages.json', usage),
    writeChanged('token-names.json', Object.keys(usage.tokens)),
    writeChanged('design-principles.json', await readDesignPrinciples()),
    writeChanged('routes.json', routes), writeChanged('navigation.json', routes.map(item => item.route)),
    writeChanged('sprite-icons.json', icons), writeChanged('complete-examples.json', await createCompleteExamples()),
    writeChanged('demo-sources.json', await collectDemoSources()),
    writeChanged('search-index.json', await generateSearchIndex()),
    ...Object.entries(await createTemplateMetadata(templates)).map(([name, value]) => writeChanged(name, value)),
  ]);
  // Last, so a new template's files exist before the modules that import them.
  await Promise.all(Object.entries(createTemplateModules(templates)).map(([name, source]) => writeChangedText(name, source)));
}

function siteDevelopment() {
  let timer, running = Promise.resolve();
  return {
    name: 'site-development',
    apply: 'serve',
    async buildStart() { await updateMetadata(); },
    configureServer(server) {
      const assetPrefix = '/assets/';
      server.middlewares.use((req, _res, next) => {
        const url = new URL(req.url, 'http://localhost');
        if (url.pathname.startsWith(assetPrefix)) {
          const name = decodeURIComponent(url.pathname.slice(assetPrefix.length));
          for (const dir of [resolve(pkg, 'assets'), resolve(site, 'assets')]) {
            const file = resolve(dir, name);
            if (file.startsWith(dir + sep) && existsSync(file)) {
              req.url = '/' + file.slice(root.length + 1).split(sep).join('/') + url.search;
              break;
            }
          }
        }
        next();
      });
      const schedule = file => {
        // Written by updateMetadata itself.
        if (file.startsWith(generated + sep)) return;
        const tokenInput = file === resolve(pkg, 'src/tokens.json') || (file.startsWith(pkg + sep) && file.endsWith('.css') && !file.startsWith(resolve(pkg, 'dist') + sep));
        const templateStyle = file.startsWith(resolve(site, 'templates') + sep) && file.endsWith('.css');
        if (!(tokenInput || templateStyle || file === principlesFile || file === resolve(site, 'routes.json') || file === resolve(pkg, 'assets/icons/icons.svg') || (file.startsWith(site + sep) && /\.[jt]sx?$/.test(file) && !/\.(spec|test)\./.test(file)))) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          running = running.catch(() => {}).then(updateMetadata).catch(error => server.config.logger.error(`[dev] 문서 데이터 갱신 실패: ${error.stack || error}`));
        }, 250);
      };
      server.watcher.on('change', schedule).on('add', schedule).on('unlink', schedule);
      server.httpServer?.once('close', () => clearTimeout(timer));
    },
    // Runs before Vite rewrites relative URLs, so the source entry replaces any stale docs-dist build.
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        if (context.filename !== resolve(root, 'index.html')) return html;
        const result = html.replace('    <link rel="stylesheet" href="./docs-dist/components.css" />\n    <link rel="stylesheet" href="./docs-dist/docs.css" />', '')
          .replace('./docs-dist/app.js', '/@id/virtual:site-entry');
        if (result.includes('docs-dist/')) throw new Error('개발 서버가 index.html의 docs-dist 참조를 소스 진입점으로 바꾸지 못했습니다.');
        return result;
      },
    },
    resolveId(id) { if (id === 'virtual:site-entry') return '\0virtual:site-entry'; },
    load(id) {
      if (id !== '\0virtual:site-entry') return;
      const packageStyles = ['normalize.css', ...componentStyleFiles].flatMap(name =>
        name === 'styles.css' ? componentStyles : [documentStyleFiles[name]]);
      const styles = [...packageStyles.map(name => resolve(pkg, name)), ...documentStyles.map(name => resolve(site, 'styles', name)), resolve(site, 'styles/site.css')];
      return [...styles.map(file => `import ${JSON.stringify(file)};`), `import ${JSON.stringify(resolve(site, 'app.tsx'))};`].join('\n');
    },
    transform(code, id) {
      if (id === resolve(pkg, 'src/styles/fonts.css')) return code.replaceAll('./assets/fonts/', '/packages/react/assets/fonts/');
    },
  };
}

function typecheckDevelopment() {
  const children = new Set();
  let stopping = false;
  return {
    name: 'development-typecheck',
    apply: 'serve',
    configureServer(server) {
      const http = server.httpServer;
      if (!http) return;
      http.once('listening', () => {
        const tsc = packageRequire.resolve('typescript/bin/tsc');
        for (const [name, config] of [
          ['패키지', resolve(pkg, 'tsconfig.json')],
          ['문서 사이트', resolve(site, 'tsconfig.dev.json')],
        ]) {
          const child = spawn(process.execPath, [tsc, '-p', config, '--noEmit', '--watch', '--preserveWatchOutput', '--pretty', 'false'], { stdio: ['ignore', 'pipe', 'pipe'] });
          children.add(child);
          for (const stream of [child.stdout, child.stderr]) {
            createInterface({ input: stream }).on('line', line => { if (line) console.log(`[타입 검사:${name}] ${line}`); });
          }
          child.on('error', error => server.config.logger.error(`[타입 검사:${name}] 실행 실패: ${error.message}`));
          child.on('exit', (code, signal) => {
            children.delete(child);
            if (!stopping) server.config.logger.error(`[타입 검사:${name}] 감시가 종료되었습니다 (${signal || code}). 개발 서버를 다시 시작하세요.`);
          });
        }
      });
      http.once('close', () => {
        stopping = true;
        for (const child of children) child.kill();
      });
    },
  };
}

export default defineConfig({
  plugins: [siteDevelopment(), typecheckDevelopment(), react()],
  resolve: {
    alias: [
      { find: '@idenflu/idf-ui-react/icons/dynamic', replacement: resolve(pkg, 'src/icons/dynamic.tsx') },
      { find: '@idenflu/idf-ui-react/icons/names', replacement: resolve(pkg, 'src/icons/names.ts') },
      { find: '@idenflu/idf-ui-react/icons', replacement: resolve(pkg, 'src/icons/index.ts') },
      { find: '@idenflu/idf-ui-react/theme', replacement: resolve(pkg, 'src/theme.ts') },
      { find: '@idenflu/idf-ui-react/package.json', replacement: resolve(pkg, 'package.json') },
      { find: '@idenflu/idf-ui-react/tokens.json', replacement: resolve(pkg, 'src/tokens.json') },
      { find: /^@idenflu\/idf-ui-react$/, replacement: resolve(pkg, 'src/index.ts') },
      ...['styles.css', ...Object.keys(documentStyleFiles)].map(name => ({
        find: `@idenflu/idf-ui-react/${name}`,
        replacement: resolve(pkg, 'dist', name),
      })),
      { find: /^react$/, replacement: resolve(pkg, 'node_modules/react/index.js') },
      { find: /^react\/(.*)$/, replacement: resolve(pkg, 'node_modules/react/$1') },
      { find: /^react-dom$/, replacement: resolve(pkg, 'node_modules/react-dom/index.js') },
      { find: /^react-dom\/(.*)$/, replacement: resolve(pkg, 'node_modules/react-dom/$1') },
    ],
    dedupe: ['react', 'react-dom'],
  },
  server: { host: '127.0.0.1', port: Number(process.env.PORT || 4173), strictPort: true },
});
