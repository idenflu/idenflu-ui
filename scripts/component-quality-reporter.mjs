import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

// A second node:test reporter alongside spec. Emit only a completed run, never console text.
export default async function* report(source) {
  const tests = [];
  for await (const { type, data } of source) {
    if (type !== 'test:pass' && type !== 'test:fail') continue;
    if (!data.file || data.nesting !== 0) continue;
    tests.push({
      file: relative(root, data.file).replaceAll('\\', '/'),
      title: data.name,
      status: data.skip || data.todo ? 'skipped' : type === 'test:pass' ? 'passed' : 'failed',
    });
  }
  yield JSON.stringify({ sha: process.env.GITHUB_SHA, environment: `${process.platform} Node ${process.version}`, tests });
}
