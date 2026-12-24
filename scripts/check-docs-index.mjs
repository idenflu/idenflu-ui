import { readFile, readdir } from 'node:fs/promises';
import { posix, resolve } from 'node:path';

/** Relative Markdown links in the documentation index, as paths under docs/. */
export function indexedDocuments(markdown) {
  return new Set([...markdown.matchAll(/\]\(([^)\s#]+\.md)(?:#[^)]*)?\)/g)]
    .map(match => match[1])
    .filter(link => !/^[a-z]+:/i.test(link))
    .map(link => posix.normalize(link)));
}

/** The index is the only list of repository documents, so a file left out of it cannot be found. */
export function checkDocumentIndex(markdown, files) {
  const linked = indexedDocuments(markdown);
  const missing = files.filter(file => file !== 'README.md' && !linked.has(file));
  if (missing.length) throw new Error(`docs/README.md의 문서 목록에 없는 문서입니다: ${missing.join(', ')}`);
}

export async function readDocumentFiles(directory) {
  return (await readdir(directory, { recursive: true }))
    .map(file => file.replaceAll('\\', '/'))
    .filter(file => file.endsWith('.md')).sort();
}

export async function checkRepositoryDocumentIndex(root) {
  const docs = resolve(root, 'docs');
  checkDocumentIndex(await readFile(resolve(docs, 'README.md'), 'utf8'), await readDocumentFiles(docs));
}
