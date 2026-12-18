import { readFile, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const routesPath = resolve(root, 'studio/routes.json');
const guidePath = resolve(root, 'docs/guides/studio-guide.md');
const start = '<!-- generated:document-count:start -->';
const end = '<!-- generated:document-count:end -->';

/** Count registered documents by top-level group in menu order, with nested groups. */
export function countDocuments(routes) {
  const groups = new Map();
  for (const { group } of routes) {
    const [parent, ...rest] = group.split(' / ');
    if (!groups.has(parent)) groups.set(parent, { name: parent, count: 0, children: new Map() });
    const entry = groups.get(parent);
    entry.count += 1;
    if (rest.length) {
      const child = rest.join(' / ');
      entry.children.set(child, (entry.children.get(child) || 0) + 1);
    }
  }
  return {
    total: routes.length,
    groups: [...groups.values()].map(({ name, count, children }) => ({
      name,
      count,
      children: [...children].map(([child, value]) => ({ name: child, count: value })),
    })),
  };
}

export function renderDocumentCount(routes) {
  const { total, groups } = countDocuments(routes);
  const parts = groups.map(({ name, count, children }) => {
    const nested = children.map(child => `${child.name} ${child.count}개`).join(', ');
    return `${name} ${count}개${nested ? `(${nested} 포함)` : ''}`;
  });
  return `${parts.join(', ')}로 총 ${total}개 문서입니다.`;
}

export function syncStudioGuide(routes, markdown) {
  const first = markdown.indexOf(start), last = markdown.indexOf(end);
  if (first < 0 || last < first || markdown.indexOf(start, first + start.length) >= 0 || markdown.indexOf(end, last + end.length) >= 0) {
    throw new Error('Studio 사용 안내의 문서 수 생성 구간 마커를 확인하세요.');
  }
  return `${markdown.slice(0, first + start.length)}\n${renderDocumentCount(routes)}\n${markdown.slice(last)}`;
}

export function checkStudioGuide(routes, markdown) {
  if (syncStudioGuide(routes, markdown) !== markdown) {
    throw new Error('Studio 사용 안내의 문서 수가 routes.json과 다릅니다. npm run docs:tokens를 실행하세요.');
  }
}

export async function readStudioGuideSources() {
  return {
    routes: JSON.parse(await readFile(routesPath, 'utf8')),
    markdown: await readFile(guidePath, 'utf8'),
  };
}

export async function updateStudioGuide({ check = false } = {}) {
  const { routes, markdown } = await readStudioGuideSources();
  if (check) checkStudioGuide(routes, markdown);
  else await writeFile(guidePath, syncStudioGuide(routes, markdown));
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) {
  const check = process.argv.includes('--check');
  updateStudioGuide({ check })
    .then(() => console.log(`Studio 사용 안내의 문서 수를 ${check ? '확인' : '갱신'}했습니다.`))
    .catch(error => { console.error(error.message); process.exitCode = 1; });
}
