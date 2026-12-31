/** Compare the same production build with optional column and option virtualization on and off. */
import { chromium } from '@playwright/test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../packages/react/', import.meta.url));
const { build } = createRequire(root + 'package.json')('esbuild');
const { outputFiles } = await build({
  stdin: {
    resolveDir: root,
    loader: 'jsx',
    contents: `
      import React from 'react';
      import { createRoot } from 'react-dom/client';
      import { flushSync } from 'react-dom';
      import { DataGrid, SearchSelect } from './dist/index.js';

      window.mount = (width, enabled) => {
        const rows = Array.from({ length: 1000 }, (_, id) => ({ id: String(id) }));
        const columns = Array.from({ length: width }, (_, i) => ({
          id: 'week' + i, header: '주차 ' + i, width: 124, accessor: row => row.id + '-' + i,
          pinned: i === 0 ? 'start' : i === width - 1 ? 'end' : undefined,
        }));
        const options = Array.from({ length: 3000 }, (_, i) => ({ value: 'id' + i, label: '항목 ' + i }));
        const root = createRoot(document.querySelector('main'));
        const start = performance.now();
        flushSync(() => root.render(width
          ? <DataGrid label="주간 실적" rows={rows} columns={columns} getRowId={row => row.id}
              searchable={false} maxHeight={380} virtualized virtualizedColumns={enabled}
              classNames={{ scroll: 'report-scroll' }} />
          : <SearchSelect label="거래처" options={options} virtualized={enabled} />));
        return start;
      };`,
  },
  define: { 'process.env.NODE_ENV': '"production"' },
  bundle: true, write: false, minify: true, logLevel: 'error',
});

async function measure({ width, enabled }) {
  async function frames(n) {
    for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame);
  }
  let start = window.mount(width, enabled);
  await frames(3);
  if (!width) {
    const field = document.querySelector('[role="combobox"]');
    start = performance.now();
    field.focus();
    field.click();
    await frames(3);
  }
  const elapsed = performance.now() - start;
  const nodes = document.querySelectorAll(width ? 'tbody td' : '[role="option"]').length;
  if (!nodes) throw Error('내용이 표시되지 않았습니다.');
  const scroll = [];
  if (width) {
    const view = document.querySelector('.report-scroll');
    const distance = view.scrollWidth - view.clientWidth;
    for (let i = 1; i <= 14; i++) {
      const at = performance.now();
      view.scrollLeft = Math.round(distance * i / 14);
      await frames(2);
      scroll.push(performance.now() - at);
    }
    // The last column is pinned, so check the one before it.
    if (!Array.from(document.querySelectorAll('tbody td')).some(cell => cell.innerText === '0-' + (width - 2))) {
      throw Error('가로로 이동한 뒤 마지막 일반 열이 보이지 않습니다.');
    }
  }
  return { elapsed, nodes, scroll };
}

function timing(values) {
  if (!values.length) return '';
  const sorted = values.toSorted((a, b) => a - b);
  return [sorted[Math.floor(sorted.length / 2)], sorted.at(-1)].map(value => value.toFixed(1)).join(' / ');
}

const browser = await chromium.launch();
try {
  console.log('Chromium', browser.version(), '· 시간은 중앙값 / 최댓값(ms)');
  for (const width of [200, 400, 0]) {
    for (const enabled of width === 400 ? [true] : [false, true]) {
      const samples = [];
      for (let i = 0; i <= 5; i++) {
        const page = await browser.newPage({ viewport: { width: 1250, height: 810 } });
        await page.setContent('<!doctype html><html lang="ko"><main style="width:1080px"></main></html>');
        await page.addStyleTag({ path: root + 'dist/styles.css' });
        await page.addScriptTag({ content: outputFiles[0].text });
        const result = await page.evaluate(measure, { width, enabled });
        if (i) samples.push(result);
        await page.close();
      }
      console.log(width ? width + '열' : '3,000개 옵션', enabled ? '켬' : '끔',
        '표시', timing(samples.map(s => s.elapsed)), '요소 수', [...new Set(samples.map(s => s.nodes))],
        width ? '가로 이동 ' + timing(samples.flatMap(s => s.scroll)) : '');
    }
  }
} finally {
  await browser.close();
}
