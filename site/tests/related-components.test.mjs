import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readSectionIds } from '../../scripts/check-site-links.mjs';

const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const pages = resolve(siteRoot, 'pages');
const routes = new Set(JSON.parse(await readFile(resolve(siteRoot, 'routes.json'), 'utf8')).map(item => item.route));

/** Components readers often have to choose between. Every document in a group links to the others. */
const groups = [
  ['select', 'tree-select', 'segmented'],
  ['dialog', 'drawer', 'popover'],
  ['tooltip', 'popover'],
  ['alert', 'toast'],
  ['spinner', 'skeleton', 'progress'],
  ['table', 'data-grid'],
  ['date-picker', 'datetime-picker', 'time-picker'],
  ['segmented', 'tabs'],
  ['buttons', 'link'],
];

/** Component documents that point to a pattern using them; the pattern links back. */
const patterns = {
  'patterns/project-list': ['data-grid', 'date-picker', 'filter-bar'],
  'patterns/project-detail': ['drawer'],
  'patterns/master-detail': ['segmented', 'spinner', 'list'],
  'patterns/bulk-actions': ['data-grid', 'dialog'],
  'patterns/save-form': ['alert', 'dialog'],
  'patterns/dashboard': ['skeleton', 'table'],
  'patterns/files': ['file-upload', 'progress'],
  'patterns/form/project': ['date-picker', 'select'],
};

async function sources(folder) {
  const entries = await readdir(resolve(pages, folder), { withFileTypes: true });
  const files = entries.filter(entry => entry.isFile() && /\.tsx$/.test(entry.name));
  return (await Promise.all(files.map(entry => readFile(resolve(pages, folder, entry.name), 'utf8')))).join('\n');
}

/** Routes and optional sections written as href="#/…" or documentHref("…", "…"). */
function links(source) {
  return [
    ...[...source.matchAll(/["'`]#\/([\w/-]+)(?:\?section=([\w-]+))?["'`]/g)],
    ...[...source.matchAll(/documentHref\(\s*["']([^"']+)["'](?:\s*,\s*["']([^"']+)["'])?/g)],
  ].map(match => ({ route: match[1], section: match[2] }));
}

const linkedRoutes = source => new Set(links(source).map(link => link.route));

async function usageLinks(component) {
  const source = await sources(`components/${component}`);
  const title = source.search(/title="사용 기준"/);
  assert.notEqual(title, -1, `${component} 문서에 사용 기준 섹션이 없습니다`);
  return linkedRoutes(source.slice(title, source.indexOf('</Section>', title)));
}

test('components that are easy to confuse link to each other in their usage sections', async () => {
  for (const group of groups) {
    for (const component of group) {
      const linked = await usageLinks(component);
      const missing = group.filter(other => other !== component && !linked.has(`components/${other}`));
      assert.deepEqual(missing, [], `${component} 문서의 사용 기준에서 연결하지 않은 컴포넌트`);
    }
  }
});

test('components and the patterns that use them link to each other', async () => {
  for (const [pattern, components] of Object.entries(patterns)) {
    const linked = linkedRoutes(await sources(pattern));
    for (const component of components) {
      assert.ok(linked.has(`components/${component}`), `${pattern} 문서에서 ${component} 문서로 가는 링크가 없습니다`);
      assert.ok((await usageLinks(component)).has(pattern), `${component} 문서의 사용 기준에서 ${pattern} 문서로 가는 링크가 없습니다`);
    }
  }
});

test('links between component and pattern documents open registered documents and sections', async () => {
  const sections = await readSectionIds(siteRoot);
  const entries = await readdir(pages, { recursive: true, withFileTypes: true });
  const files = entries
    .filter(entry => entry.isFile() && /\.tsx$/.test(entry.name))
    .map(entry => resolve(entry.parentPath ?? entry.path, entry.name))
    .filter(file => /\/pages\/(?:components|patterns)\//.test(file));
  const problems = [];
  for (const file of files) {
    for (const { route, section } of links(await readFile(file, 'utf8'))) {
      const name = file.slice(pages.length + 1);
      if (!routes.has(route)) problems.push(`${name}: 없는 문서 ${route}`);
      // Numbered sections get their IDs when the page renders, so sources do not contain them.
      else if (section && !section.startsWith('doc-')) {
        const ids = sections.get(route) ?? new Set();
        if (!ids.has(section) && !ids.has(section.replace(/-title$/, ''))) problems.push(`${name}: ${route} 문서에 없는 섹션 ${section}`);
      }
    }
  }
  assert.deepEqual(problems, []);
});
