// Run against one production build with local gzip and a fresh context per sample.
// Only the served HTML varies. No test styles are written into the site or the build.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile, readdir } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const folder = resolve(process.argv[2] ?? 'dist');
const repeat = Number(process.argv[3] ?? 5);
if (!Number.isSafeInteger(repeat) || repeat < 1) throw new Error('반복 횟수를 확인하세요.');
const variants = [
  ['baseline', ''],
  ['sections', 'main .idenflu-ui-section{content-visibility:auto;contain-intrinsic-block-size:auto 800px}'],
  ['code', 'main .idsCodeBlock-body{content-visibility:auto;contain-intrinsic-block-size:auto 320px}'],
];
const devices = {
  desktop: { viewport:{ width:1440, height:900 }, colorScheme:'light' },
  mobile: { viewport:{ width:320, height:740 }, colorScheme:'dark', isMobile:true, hasTouch:true },
};
const types = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.woff2':'font/woff2', '.svg':'image/svg+xml' };

async function loadSite(folder) {
  const files = new Map();
  for (const path of await readdir(folder, { recursive:true })) {
    const type = types[extname(path)];
    if (!type) continue;
    const raw = await readFile(resolve(folder, path));
    const gzip = !type.startsWith('font');
    files.set('/' + path.replaceAll('\\', '/'), { raw, body: gzip ? gzipSync(raw) : raw, type, gzip });
  }
  if (!files.has('/index.html')) throw new Error('npm run build를 먼저 실행하세요.');
  return files;
}

/** Serves the build like measure-docs.mjs and adds the current variant's style to index.html. */
function createDocsServer(files, styleFor) {
  return createServer((req, res) => {
    const path = req.url.split('?')[0];
    const file = files.get(path === '/' ? '/index.html' : path);
    if (!file) return res.writeHead(404).end();
    let body = file.body;
    const css = file.type === 'text/html' ? styleFor() : '';
    if (css) {
      const html = file.raw.toString('utf8');
      if (!html.includes('</head>')) return res.writeHead(500).end('index.html has no </head>');
      body = gzipSync(html.replace('</head>', `<style id="measure-variant">${css}</style></head>`));
    }
    res.writeHead(200, {
      'Content-Type': file.type, 'Content-Length': body.length,
      'Cache-Control': file.type === 'text/html' ? 'no-store' : 'public,max-age=3600',
      ...(file.gzip ? { 'Content-Encoding':'gzip' } : {}),
    }).end(body);
  });
}

const settle = page => page.evaluate(async () => {
  await document.fonts.ready;
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
  return performance.now();
});
const routeView = (page, route) => page.locator(`.route-view[data-route="${route}"]`).first();
async function ready(page, route) {
  await routeView(page, route).waitFor();
  return settle(page);
}
/** Time of an action from the page clock until two frames after it, like measure-docs.mjs. */
async function timed(page, action) {
  const start = await page.evaluate(() => performance.now());
  await action();
  return await settle(page) - start;
}

// Measure layout drift once per condition. Reading every section before scrolling
// would force the browser to render the off-screen contents we want to measure.
async function inspectLayout(page, heading) {
  return page.evaluate(async id => {
    const main = document.querySelector('main'), target = document.getElementById(id);
    const geometry = () => [document.documentElement.scrollHeight, Math.round(target.getBoundingClientRect().top + scrollY)];
    const nodes = main.querySelectorAll('*').length;
    const code = main.querySelectorAll('.idsCodeBlock-root, .idsCodeBlock-root *').length;
    const before = geometry();
    for (let y = 0; y < document.documentElement.scrollHeight; y += Math.round(innerHeight * 0.8)) {
      scrollTo(0, y);
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    }
    const after = geometry();
    return { nodes, code, height:before[0], heightChange:after[0]-before[0], anchorChange:after[1]-before[1] };
  }, heading);
}

async function sample(browser, device, url, route, section, measureLayout) {
  const page = await browser.newPage(device);
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const session = await page.context().newCDPSession(page);
    await session.send('Performance.enable');
    const view = routeView(page, route);
    const result = {};
    await page.goto(url + route);
    result.cold = await ready(page, route);
    const {metrics} = await session.send('Performance.getMetrics');
    const times = Object.fromEntries(metrics.map(({name, value}) => [name, value * 1000]));
    result.script = times.ScriptDuration;
    result.styleLayout = times.RecalcStyleDuration + times.LayoutDuration;
    const layout = measureLayout ? await inspectLayout(page, section + '-title') : undefined;
    await page.goto('about:blank');
    await page.goto(url + route);
    result.warm = await ready(page, route);
    if (route === 'components/data-grid') {
      const input = view.getByRole('searchbox', { name:'프로젝트 검색', exact:true });
      result.action = await timed(page, () => input.fill('디자인'));
      await input.fill('');
    } else {
      const trigger = view.locator('button[aria-label^="담당 팀"]').first();
      result.action = await timed(page, async () => {
        await trigger.click();
        await page.getByRole('listbox').first().waitFor();
      });
      await page.keyboard.press('Escape');
    }
    await settle(page);
    const hash = '#/' + route + '?section=' + section;
    result.jump = await timed(page, async () => {
      await page.evaluate(value => { location.hash = value; }, hash);
      await page.locator('#' + section + '-title:focus').waitFor();
    });
    if (errors.length) throw new Error(errors.join(' '));
    return {result, layout};
  } finally {
    await page.close();
  }
}

/** Median and range of every numeric key, rounded to 0.1. Non-numeric keys keep the distinct values. */
function summarize(samples) {
  const keys = [...new Set(samples.flatMap(sample => Object.keys(sample)))];
  return Object.fromEntries(keys.map(key => {
    const values = samples.map(sample => sample[key]).filter(value => value !== undefined && value !== null);
    if (!values.length || typeof values[0] !== 'number') return [key, [...new Set(values.map(String))].join(' | ')];
    const sorted = [...values].sort((a, b) => a - b);
    const round = value => Math.round(value * 10) / 10;
    const middle = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
    return [key, { median:round(middle), min:round(sorted[0]), max:round(sorted.at(-1)), n:sorted.length }];
  }));
}

let style = '';
const server = createDocsServer(await loadSite(folder), () => style);
const browser = await chromium.launch();
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/#/';
  console.log(browser.version(), process.platform, process.arch, repeat);
  for (const [screen, device] of Object.entries(devices)) {
    for (const [route, section] of [['components/data-grid','data-grid-keyboard'], ['components/select','select-props']]) {
      const results = new Map(variants.map(([name]) => [name, {samples:[]}]));
      for (let round = 0; round < repeat; round++) {
        // Rotate the order to spread browser warm-up across all variants.
        for (let k = 0; k < variants.length; k++) {
          const [name, css] = variants[(round+k) % variants.length];
          style = css;
          const {result, layout} = await sample(browser, device, url, route, section, round === 0);
          const group = results.get(name);
          group.samples.push(result);
          if (layout) group.layout = layout;
        }
      }
      for (const [name, {samples, layout}] of results) {
        console.log(JSON.stringify({screen, route, name, ...summarize(samples), ...layout}));
      }
    }
  }
} finally {
  server.close();
  await browser.close();
}
