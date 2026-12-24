import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { collectTokenUsages, generateTokenUsages } from '../scripts/token-usages.mjs';

const sample = (text, names=['--ink', '--unused']) => collectTokenUsages({
  sheets: [{ file: 'src/components/button/button.css', text }],
  document: { color: Object.fromEntries(names.map(name => [name, {}])) },
});
test('component reads follow the package CSS, including aliases, fallback conditions and cycles', () => {
  const value = sample(`
    .idsButton-root { --_ids-local: var(--ink); color:var(--_ids-local); }
    .idsButton-root:hover { color:var(--override,var(--ink)); }
    .idsButton-root:active { background:var(--ink); }
  `);
  const reads = value.tokens['--ink'].reads;
  assert.deepEqual(reads.map(row => row.kind).sort(), ['alias','direct','fallback']);
  assert.deepEqual(reads.find(row => row.kind === 'fallback').overrides, ['--override']);
  assert.equal(value.tokens['--unused'].reads.length, 0);
  assert.equal(sample('').tokens['--ink'].reads.length, 0);
  assert.deepEqual(Object.keys(sample('', ['--added']).tokens), ['--added']);
  const cycle = sample('.idsButton-root { --a:var(--b, var(--ink)); --b:var(--a); color:var(--a); }');
  assert.ok(cycle.tokens['--ink'].cycles?.length);
});
test('the generated index and name lookup match the current public token source', async () => {
  const index = await generateTokenUsages();
  const rows = index.tokens['--ids-primary-pressed'].reads;
  // Grouped buttons resolve their own pressed text, just like standalone buttons.
  assert.ok(rows.some(row => row.component === 'Button' && row.at.some(site => index.sites[site].selector.includes(':active'))));
  // Theme areas define tokens like the root does, so a definition is not a component's read.
  assert.ok(!index.tokens['--ids-surface-hover'].reads.some(row => row.property === '--ids-control-bg-hover'));
  // Control sizes have no public name. Their inputs lead through the private value to the components.
  assert.ok(Object.keys(index.tokens).every(name => name.startsWith('--ids-')));
  assert.ok(index.tokens['--ids-control-base-height'].reads.some(row => row.component === 'Button' && row.via.includes('--_ids-control-height')));
  for (const file of ['token-usages', 'token-names']) {
    const data = JSON.parse(await readFile(new URL('../dist/' + file + '.json', import.meta.url)));
    assert.deepEqual(data, file === 'token-names' ? Object.keys(index.tokens) : index);
  }
});
