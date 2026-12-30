const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { mountPackage } = require('./fixtures/mount-package.cjs');

// The files that chartImage() makes from a chart: an SVG that needs nothing else and a PNG that looks the same.
// The button and its menu are checked with the export option.
const image = buildSync({
  stdin: { resolveDir: resolve(__dirname, '../packages/react'), loader: 'ts', contents: `import {chartImage} from './src/components/chart/chart-image'; window.chartImage = chartImage;` },
  bundle: true, write: false,
}).outputFiles[0].text;

const source = `
  const data = [28,19,24,31].map((web, index) => ({id:'w' + index, name:(index + 1) + '주차', web:web * 1000, phone:[21,23,null,26][index] && [21,23,0,26][index] * 1000, mail:[17,18,27,19][index] * 1000}));
  const series = [['web', '홈페이지'], ['phone', '전화 <접수> & 상담'], ['mail', '이메일']].map(([key, label]) => ({key, label}));
  const base = {data, series, categoryKey:'id', formatCategory:row => row.name, formatValue:value => value.toLocaleString('ko') + '건'};
  const items = [['a', '휴가', 42], ['b', '출장', 23], ['c', '교육', 18], ['d', '재택', 11], ['e', '기타', 6]].map(([id, label, value]) => ({id, label, value}));
  const charts = {
    bar: <ui.BarChart label="막대" {...base} colors={['#ffe08a', '#0b7285', 'oklch(0.6 0.2 300)']} incompleteKeys={['w3']} reference={{value:20000, label:'목표 20,000'}} legend="bottom" />,
    across: <ui.BarChart label="가로" {...base} stacked orientation="horizontal" formatCategory={row => row.name + ' 아주 긴 이름의 항목'} />,
    line: <ui.LineChart label="선" {...base} markers="all" />,
    combo: <ui.ComboChart label="복합" {...base} legend="right" series={series.map((item, index) => ({...item, type:index ? 'line' : 'bar', ...(index === 2 ? {axis:'right'} : {})}))} />,
    pie: <ui.PieChart label="파이" items={items} markers="all" valueLabelPlacement="outside" formatSliceLabel={(item, share) => item.label + ' ' + Math.round(share * 100) + '%'} />,
    donut: <ui.PieChart label="도넛" variant="donut" items={items} legend="bottom" valueLabels="share" center={<><b>1,204</b><span>전체 인원</span><img alt="" src="/missing.png" /></>} />,
    hidden: <ui.BarChart label="숨김" {...base} legendToggle rangeSelection defaultHiddenSeries={['phone']} defaultValue="w1" />,
    empty: <ui.BarChart label="모두 숨김" {...base} legendToggle defaultHiddenSeries={['web', 'phone', 'mail']} />,
  };
  export default () => <>{Object.entries(charts).map(([name, chart]) => <section id={name} key={name}>{chart}</section>)}<button id="outside">밖</button></>;
`;
const drawn = ['bar', 'across', 'line', 'combo', 'pie', 'donut', 'hidden'];

async function mount(page, testInfo) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await mountPackage(page, source, { css: 'section { margin-bottom:24px; padding:16px; background:var(--ids-surface-raised); }' });
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({ content: image });
  await page.evaluate(() => {
    /** Opens a file as an image of its own and reads its pixels, in the given size if there is one. */
    window.pixels = async (blob, width, height) => {
      const url = URL.createObjectURL(blob), image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = [width ?? image.naturalWidth, height ?? image.naturalHeight];
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      return { width: canvas.width, height: canvas.height, natural: [image.naturalWidth, image.naturalHeight], data: context.getImageData(0, 0, canvas.width, canvas.height).data };
    };
    window.root = name => document.querySelector(`#${name} .idsChart-root`);
  });
  return errors;
}

test('every chart becomes an SVG that stands alone and a sharp PNG with the same picture @theme @mobile', async ({ page }, testInfo) => {
  const errors = await mount(page, testInfo);
  for (const name of drawn) {
    const result = await page.evaluate(async name => {
      const svgBlob = await chartImage(root(name), 'svg', '제목 <b> & "이름"'), pngBlob = await chartImage(root(name), 'png', '제목');
      const text = await svgBlob.text(), svg = new DOMParser().parseFromString(text, 'image/svg+xml');
      const png = await pixels(pngBlob), small = [png.natural[0] / 3, png.natural[1] / 3];
      // Compared at the size of the PNG, so no browser has to shrink its thin lines.
      const a = await pixels(svgBlob, ...png.natural), b = png;
      let different = 0, drawn = 0;
      for (let at = 0; at < a.data.length; at += 4) {
        const far = (one, other) => Math.max(...[0, 1, 2].map(part => Math.abs(one[part] - other[part])));
        const first = a.data.subarray(at, at + 3);
        if (far(first, a.data.subarray(0, 3)) <= 40) continue;
        drawn++;
        // The two draw texts with less than a pixel of the layout between them.
        let found = false;
        for (let y = -3; y <= 3 && !found; y++) for (let x = -3; x <= 3 && !found; x++) {
          const near = at + 4 * (y * a.width + x);
          found = near >= 0 && near < b.data.length && far(first, b.data.subarray(near, near + 3)) <= 90;
        }
        if (!found) different++;
      }
      // Every text of the file inside its edges, also where the browser lays it out again.
      const live = document.body.appendChild(document.importNode(svg.documentElement, true)), frame = live.getBoundingClientRect();
      const cut = [...live.querySelectorAll('text')].filter(node => {
        const box = node.getBoundingClientRect();
        return box.left < frame.left - 0.5 || box.right > frame.right + 0.5 || box.top < frame.top - 0.5 || box.bottom > frame.bottom + 0.5;
      }).map(node => node.textContent);
      live.remove();
      return {
        types: [svgBlob.type, pngBlob.type], broken: !!svg.querySelector('parsererror'), title: svg.querySelector('title')?.textContent,
        names: [...new Set([...svg.querySelectorAll('*')].map(node => node.localName))], outside: /href|var\(|class=|style=|<script|foreignObject|url\((?!#)/.test(text),
        lost: [...text.matchAll(/url\(#([^)]+)\)/g)].filter(([, id]) => !svg.getElementById(id)).length,
        size: a.natural, small, share: different / drawn, drawn, cut, opaque: png.data[3],
      };
    }, name);
    const allowed = ['svg', 'title', 'defs', 'pattern', 'clipPath', 'g', 'path', 'rect', 'line', 'circle', 'text'];
    expect(result, name).toMatchObject({ types: ['image/svg+xml', 'image/png'], broken: false, title: '제목 <b> & "이름"', outside: false, lost: 0, cut: [], opaque: 255 });
    expect(result.names.filter(item => !allowed.includes(item)), name).toEqual([]);
    expect(result.size, `${name} is three pixels for each one of the layout`).toEqual(result.small);
    expect(result.drawn, name).toBeGreaterThan(500);
    expect(result.share, `${name}: PNG and SVG`).toBeLessThan(0.01);
  }
  expect(errors).toEqual([]);
});

test('the image has the texts, colors and places of the chart on the page @theme', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  for (const name of drawn.filter(name => name !== 'hidden')) {
    const { page: shown, file, tall, wide } = await page.evaluate(async name => {
      const svg = new DOMParser().parseFromString(await (await chartImage(root(name), 'svg', '차트')).text(), 'image/svg+xml');
      const live = document.body.appendChild(document.importNode(svg.documentElement, true)), frame = live.getBoundingClientRect(), box = root(name).getBoundingClientRect();
      const words = text => text.replace(/\s+/g, ' ').trim();
      // Only texts of one line, because each line is a text of its own in the file.
      const page = [...root(name).querySelectorAll('.idsChart-svg text:not(:has(tspan)), .idsChart-svg tspan, .idsPieChart-center b, .idsPieChart-center span')].map(node => {
        const rect = node.getBoundingClientRect();
        return [words(node.textContent), rect.left - box.left, rect.top - box.top, getComputedStyle(node.closest('text') ?? node)[node.closest('text') ? 'fill' : 'color']];
      });
      const file = [...live.querySelectorAll('text:not([aria-hidden])')].map(node => {
        const rect = node.getBoundingClientRect();
        return [words(node.textContent), rect.left - frame.left - 16, rect.top - frame.top - 16, getComputedStyle(node).fill];
      });
      const size = { tall: frame.height - 32 - box.height, wide: frame.width - 32 - box.width };
      live.remove();
      return { page, file, ...size };
    }, name);
    expect([tall, wide].every(rest => rest >= -1 && rest < 24), `${name}: ${tall}, ${wide}`).toBe(true);
    expect(shown.length).toBeGreaterThan(4);
    for (const [text, left, top, color] of shown) {
      const same = file.filter(item => item[0] === text && Math.abs(item[1] - left) < 1.5 && Math.abs(item[2] - top) < 2.5);
      expect(same.length, `${name}: ${text} at ${left}, ${top}`).toBeGreaterThan(0);
      if (color.startsWith('rgb')) expect(same.map(item => item[3])).toContain(color);
    }
  }
  const colors = await page.evaluate(async () => {
    const text = await (await chartImage(root('bar'), 'svg', '막대')).text();
    return ['#ffe08a', '#0b7285'].map(color => text.includes(`fill="${color}"`)).concat(/oklch|color\(/.test(text));
  });
  expect(colors, 'the colors of the app, written for every program').toEqual([true, true, false]);
});

test('the lines to the labels outside a pie keep their shape in the file @theme', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const { shown, file } = await page.evaluate(async () => {
    const text = await (await chartImage(root('pie'), 'svg', '차트')).text();
    const svg = new DOMParser().parseFromString(text, 'image/svg+xml');
    return {
      shown: [...root('pie').querySelectorAll('.idsPieChart-leader')].map(node => node.getAttribute('d')),
      file: [...svg.querySelectorAll('path')].map(node => node.getAttribute('d')),
    };
  });
  expect(shown).toHaveLength(5);
  for (const line of shown) {
    expect(file).toContain(line);
    const points = [...line.matchAll(/[ML](\S+) ([^ML]+)/g)].map(match => Number(match[2]));
    expect(points.at(-1)).toBeCloseTo(points.at(-2), 5);
  }
});

test('controls, hidden series and the chosen item stay out, and the page stays as it is', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  await page.locator('#hidden').getByRole('slider').hover();
  await expect(page.locator('.idsChart-tooltip')).toBeVisible();
  await page.locator('#outside').focus();
  const result = await page.evaluate(async () => {
    const requests = [], observer = new PerformanceObserver(list => requests.push(...list.getEntries().map(entry => entry.name)));
    observer.observe({ type: 'resource' });
    const before = document.body.innerHTML, scroll = [scrollX, scrollY], focused = document.activeElement;
    const file = chartImage(root('hidden'), 'svg', '숨김'), donut = chartImage(root('donut'), 'png', '도넛');
    const same = document.body.innerHTML === before, scrolled = scrollX !== scroll[0] || scrollY !== scroll[1];
    // The chart may change as soon as the call returns.
    const chart = root('hidden'), place = chart.parentNode;
    chart.remove();
    const text = await (await file).text();
    await donut;
    place.append(chart);
    await new Promise(done => setTimeout(done, 100));
    observer.disconnect();
    return { same, focused: document.activeElement === focused, scrolled, text, requests: requests.filter(name => !name.startsWith('data:')),
      band: getComputedStyle(chart.querySelector('.idsChart-band')).fill };
  });
  expect(result).toMatchObject({ same: true, focused: true, scrolled: false, requests: [] });
  const texts = [...result.text.matchAll(/<text[^>]*>([^<]*)</g)].map(([, text]) => text);
  expect(texts).toEqual(expect.arrayContaining(['홈페이지', '이메일', '1주차', '4주차']));
  expect(texts.filter(text => /전화|모두 표시|전체 보기|시작|끝|28,000건/.test(text))).toEqual([]);
  const [red, green, blue] = result.band.match(/\d+/g).map(Number);
  expect(result.text).not.toContain(`#${[red, green, blue].map(part => part.toString(16).padStart(2, '0')).join('')}`);
});

test('a missing font, a scaled parent and a list that wraps keep every text in place', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const result = await page.evaluate(async () => {
    const section = document.querySelector('#line'), read = async () => {
      const svg = new DOMParser().parseFromString(await (await chartImage(root('line'), 'svg', '선')).text(), 'image/svg+xml').documentElement;
      return { svg, texts: [...svg.querySelectorAll('text')].map(node => [node.textContent, ...['x', 'y', 'textLength'].map(name => Number(node.getAttribute(name)))]) };
    };
    const usual = await read();
    section.style.transform = 'scale(0.5)';
    const scaled = await read();
    section.style.transform = '';
    // On a computer without the font of the page.
    for (const text of usual.svg.querySelectorAll('text')) text.setAttribute('font-family', 'monospace');
    const live = document.body.appendChild(document.importNode(usual.svg, true));
    const widths = [...live.querySelectorAll('text')].map(node => [node.getBoundingClientRect().width, Number(node.getAttribute('textLength'))]);
    live.remove();
    return { usual: usual.texts, scaled: scaled.texts, widths };
  });
  expect(result.scaled.map(([text]) => text)).toEqual(result.usual.map(([text]) => text));
  for (const [index, [text, ...places]] of result.usual.entries()) {
    for (const [at, place] of places.entries()) expect(Math.abs(result.scaled[index][at + 1] - place), text).toBeLessThan(1.5);
  }
  for (const [width, wanted] of result.widths) expect(Math.abs(width - wanted)).toBeLessThan(1.5);
});

test('forced colors keep the patterns and nothing to draw is an error', async ({ page }, testInfo) => {
  await mount(page, testInfo);
  const result = await page.evaluate(async () => {
    const reasons = [];
    for (const format of ['svg', 'png']) await chartImage(root('empty'), format, '없음').catch(error => reasons.push(error.message));
    const source = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, set() { this.dispatchEvent(new Event('error')); } });
    await chartImage(root('bar'), 'png', '막대').catch(error => reasons.push(error.message));
    Object.defineProperty(HTMLImageElement.prototype, 'src', source);
    return { reasons, copies: document.querySelectorAll('#empty .idsChart-root, #bar .idsChart-root').length };
  });
  expect(result).toEqual({ reasons: ['이미지로 만들 차트가 화면에 없습니다.', '이미지로 만들 차트가 화면에 없습니다.', '차트 이미지를 그리지 못했습니다.'], copies: 2 });
  await page.emulateMedia({ forcedColors: 'active' });
  const forced = await page.evaluate(async () => {
    const svg = new DOMParser().parseFromString(await (await chartImage(root('bar'), 'svg', '막대')).text(), 'image/svg+xml');
    return { patterns: svg.querySelectorAll('pattern').length, ground: svg.querySelector('svg > rect').getAttribute('fill'), colored: /#ffe08a|#0b7285/.test(svg.documentElement.outerHTML) };
  });
  expect(forced.colored).toBe(false);
  expect(forced.patterns).toBeGreaterThanOrEqual(3);
  expect(['#ffffff', '#000000']).toContain(forced.ground);
});
