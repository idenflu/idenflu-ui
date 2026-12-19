import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { repositoryRoot, siteRoot } from '../scripts/runtime.mjs';

// npm run test:package type checks, bundles and runs this example against the installed tokens.json.
const legend = text => text.match(/const tokenLegend = `((?:\\.|[^`\\])*)`/)?.[1].trim();

test('the installation canvas legend is the example the package test runs', async () => {
  const page = await readFile(resolve(siteRoot, 'pages/getting-started/installation/page.tsx'), 'utf8');
  const verified = await readFile(resolve(repositoryRoot, 'scripts/package-consumer.mjs'), 'utf8');
  assert.ok(legend(page), 'the installation page shows the legend example');
  assert.equal(legend(page), legend(verified));
  assert.match(legend(page), /from '@idenflu\/idf-ui-react\/tokens\.json' with \{ type: 'json' \}/);
});
