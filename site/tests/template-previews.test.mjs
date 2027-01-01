import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import titles from '../template-titles.cjs';

test('each template has a real WebP screenshot in both themes', async () => {
  const screens = new Set();
  for (const id of Object.keys(titles)) {
    for (const theme of ['light', 'dark']) {
      const name = theme + '/' + id + '.webp';
      const bytes = await readFile(new URL('../assets/template-previews/' + name, import.meta.url));
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', name);
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, name);
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', name);
      const data = bytes.toString('base64');
      assert.ok(!screens.has(data), name + ' duplicates another screenshot');
      screens.add(data);
    }
  }
});
