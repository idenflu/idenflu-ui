import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import profile from '../../design-system.json' with { type: 'json' };
import { repositoryRoot } from './runtime.mjs';

export const principlesFile = resolve(repositoryRoot, profile.paths.principles);

// Overview uses the document's heading levels and plain paragraphs, never raw HTML.
export async function readDesignPrinciples() {
  const source = (await readFile(principlesFile, 'utf8')).trim().replaceAll('\r\n', '\n');
  const [intro, principles, foundations, ...extra] = source.split(/^## /m);
  const [heading, motto, description, ...rest] = intro.trim().split(/\n\s*\n/);
  if (!heading.startsWith('# ') || !motto || !description || rest.length || !principles || !foundations || extra.length) {
    throw new Error(`${principlesFile}의 제목, 소개 두 문단, 원칙과 기본값 섹션을 확인하세요.`);
  }

  function section(text) {
    const [title, ...blocks] = text.trim().split(/^### /m);
    const items = blocks.map(block => {
      const [label, ...description] = block.trim().split('\n');
      const [name, term] = label.split(' · ');
      const body = description.join(' ').trim();
      if (!name || !term || !body) throw new Error(`${principlesFile}의 소제목과 설명을 확인하세요: ${label}`);
      return { name, term, body };
    });
    if (!items.length || new Set(items.map(item => item.term)).size !== items.length) {
      throw new Error(`${principlesFile}의 누락되거나 중복된 항목을 확인하세요: ${title.trim()}`);
    }
    return { title: title.trim(), items };
  }

  return { title: heading.slice(2), motto, description, principles: section(principles), foundations: section(foundations) };
}
