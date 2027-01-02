import { readFile, readdir } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import { readTemplates, templatePage } from '../site/scripts/template-projects.mjs';

export const siteAddress = 'https://idenflu.github.io/idenflu-ui/';

const linkPattern = /https:\/\/idenflu\.github\.io\/idenflu-ui\/(?:#\/([^)\s?>#]*)(?:\?section=([^)\s>&#]+))?)?/g;

/** Links from repository documents to the published docs site: route and optional section. */
export function siteLinks(markdown) {
  return [...markdown.matchAll(linkPattern)].map(match => ({
    href: match[0],
    route: match[1] === undefined ? undefined : match[1].replace(/\/+$/, '') || 'overview',
    section: match[2] && decodeURIComponent(match[2]),
  }));
}

/** Map each registered route to the page folder that site/pages/index.ts imports for it. */
export function pageFolders(indexSource) {
  const modules = new Map();
  for (const match of indexSource.matchAll(/import\s*\{([^}]+)\}\s*from\s*["']\.\/([^"']+)\/page["']/g)) {
    for (const name of match[1].split(',').map(part => part.trim().split(/\s+as\s+/).pop())) modules.set(name, match[2]);
  }
  const folders = new Map();
  for (const match of indexSource.matchAll(/["']([^"']+)["']\s*:\s*\{\s*Page\s*:\s*(\w+)/g)) {
    if (modules.has(match[2])) folders.set(match[1], modules.get(match[2]));
  }
  return folders;
}

/** Explicit element IDs in page sources. Generated section numbers are not stable link targets. */
export function explicitIds(source) {
  return [...source.matchAll(/(?<![\w-])id\s*(?:=\s*\{?\s*|:\s*)["'`]([\w-]+)["'`]/g)].map(match => match[1]);
}

/**
 * A section link opens the element with that ID; the docs contents link to a Section's
 * heading, whose ID is the Section ID followed by -title. Sections named as examples in routes.json
 * are accepted as well as the IDs written in page sources.
 */
export function checkSiteLinks(documents, routes, sectionIds) {
  const known = new Map(routes.map(item => [item.route, (item.examples ?? []).map(example => example.section)]));
  const problems = [];
  for (const { file, text } of documents) {
    for (const link of siteLinks(text)) {
      if (link.route === undefined) continue;
      if (!known.has(link.route)) {
        problems.push(`${file}: 문서 사이트에 없는 경로입니다: ${link.href}`);
        continue;
      }
      if (!link.section) continue;
      const ids = new Set([...sectionIds.get(link.route) ?? [], ...known.get(link.route)]);
      const target = link.section.replace(/-title$/, '');
      if (!ids.has(link.section) && !ids.has(target)) problems.push(`${file}: ${link.route} 문서에 없는 섹션입니다: ${link.href}`);
    }
  }
  if (problems.length) throw new Error(problems.join('\n'));
}

/** The component reference links every component document, so a new page cannot be left out. */
export function checkComponentIndex(markdown, routes) {
  const linked = new Set(siteLinks(markdown).map(link => link.route));
  const missing = routes.filter(item => item.group.split(' / ')[0] === 'Components' && !linked.has(item.route)).map(item => item.route);
  if (missing.length) throw new Error(`docs/reference/react-components.md의 컴포넌트 문서 표에 없는 문서입니다: ${missing.join(', ')}`);
}

async function filesIn(directory, pattern) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  return entries
    .filter(entry => entry.isFile() && pattern.test(entry.name))
    .map(entry => resolve(entry.parentPath ?? entry.path, entry.name));
}

export async function readSectionIds(siteRoot) {
  const folders = pageFolders(await readFile(resolve(siteRoot, 'pages/index.ts'), 'utf8'));
  // The index takes the template documents from a module generated from the catalog.
  for (const { route, folder } of (await readTemplates(siteRoot)).map(templatePage)) folders.set(route, folder);
  const sections = new Map();
  for (const [route, folder] of folders) {
    const ids = new Set();
    for (const file of await filesIn(resolve(siteRoot, 'pages', folder), /\.tsx?$/)) {
      for (const id of explicitIds(await readFile(file, 'utf8'))) ids.add(id);
    }
    sections.set(route, ids);
  }
  return sections;
}

/** Repository documents that readers follow to the site. CHANGELOG keeps its historical links. */
export async function readLinkedDocuments(root) {
  const files = [
    resolve(root, 'README.md'),
    resolve(root, 'CONTRIBUTING.md'),
    resolve(root, 'packages/react/README.md'),
    ...await filesIn(resolve(root, 'docs'), /\.md$/),
    ...await filesIn(resolve(root, 'packages/react/skills'), /\.md$/),
  ];
  return Promise.all(files.map(async file => ({ file: relative(root, file), text: await readFile(file, 'utf8') })));
}

export async function checkRepositorySiteLinks(root) {
  const siteRoot = resolve(root, 'site');
  const routes = JSON.parse(await readFile(resolve(siteRoot, 'routes.json'), 'utf8'));
  const documents = await readLinkedDocuments(root);
  checkSiteLinks(documents, routes, await readSectionIds(siteRoot));
  checkComponentIndex(documents.find(item => item.file === 'docs/reference/react-components.md').text, routes);
  return documents.reduce((count, item) => count + siteLinks(item.text).length, 0);
}
