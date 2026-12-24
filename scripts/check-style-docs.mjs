import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cssBlocks, cssClasses } from '../packages/react/scripts/style-css.mjs';
import { checkExceptions } from '../packages/react/scripts/style-exceptions.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));
const exceptions = new URL('./style-doc-exceptions.json', import.meta.url);

export function inspectStyleDocs(files) {
  const findings = [];
  const local = new Set(files.filter(({ file }) => file.endsWith('.css'))
    .flatMap(({ text }) => [...text.matchAll(/(--_[\w-]+)\s*:/g)].map(match => match[1])));
  for (const { file, text } of files) {
    const report = (rule, offset, detail) => {
      findings.push({ rule, file, line: text.slice(0, offset).split('\n').length, detail });
    };
    if (file.endsWith('.css')) {
      for (const { header, offset } of cssBlocks(text)) {
        for (const match of cssClasses(header)) {
          if (/^ids[A-Z]/.test(match[1]))
            report('site-selector', offset + match.index, header.replace(/\s+/g, ' '));
        }
      }
    }
    const source = text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, comment => ' '.repeat(comment.length));
    if (!file.endsWith('.css')) {
      // Also catch JSX and literal HTML classes without the leading dot.
      for (const match of source.matchAll(/\bids[A-Z][a-zA-Z0-9]*-[\w*-]*|\bids(?:Control|Icon|Selection)\b/g))
        report('document-class', match.index, match[0].replace(/^\./, ''));
    }
    for (const match of source.matchAll(/--_[a-zA-Z][\w-]*/g)) {
      if (match[0] !== '--_ids-' && (match[0].startsWith('--_ids-') || !local.has(match[0])))
        report('document-variable', match.index, match[0]);
    }
  }
  return findings;
}

export async function readStyleDocs(root = repository) {
  const paths = ['README.md', 'packages/react/README.md'];
  for (const dir of ['docs/guides', 'docs/reference', 'site']) {
    for (const name of await readdir(resolve(root, dir), { recursive: true })) {
      const path = name.replaceAll('\\', '/');
      if (/(^|\/)(?:dist|node_modules|scripts|tests|test-results)\//.test(path)) continue;
      if (/\.(?:mdx?|tsx?|jsx?|css|html)$/.test(path)) paths.push(dir + '/' + path);
    }
  }
  return Promise.all(paths.sort().map(async file => ({
    file, text: await readFile(resolve(root, file), 'utf8'),
  })));
}

export async function checkStyleDocs(options = {}) {
  const findings = inspectStyleDocs(await readStyleDocs());
  await checkExceptions(findings, exceptions, options);
  return findings;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const findings = await checkStyleDocs({ prune: process.argv.includes('--prune') });
  console.log(`Style documentation checked, ${findings.length} tracked exceptions`);
}
