// Compare built sites on the same machine. No dev server, registry or external fonts.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile, readdir } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const folder = resolve(process.argv[2] ?? 'dist');
const repeat = Number(process.argv[3] ?? 5);
if (!Number.isSafeInteger(repeat) || repeat < 1) throw new Error('반복 횟수를 확인하세요.');
const types = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.woff2':'font/woff2', '.svg':'image/svg+xml' };
const files = new Map();
for (const path of await readdir(folder, { recursive:true })) {
  const type = types[extname(path)];
  if (!type) continue;
  const body = await readFile(resolve(folder, path));
  const gzip = !type.startsWith('font');
  files.set('/' + path.replaceAll('\\', '/'), {
    body: gzip ? gzipSync(body) : body, type, gzip,
  });
}
if (!files.has('/index.html')) throw new Error('npm run build를 먼저 실행하세요.');
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  const file = files.get(path === '/' ? '/index.html' : path);
  if (!file) return res.writeHead(404).end();
  res.writeHead(200, {
    'Content-Type': file.type, 'Content-Length': file.body.length,
    'Cache-Control': file.type === 'text/html' ? 'no-store' : 'public,max-age=3600',
    ...(file.gzip ? { 'Content-Encoding':'gzip' } : {}),
  }).end(file.body);
});
const browser = await chromium.launch();
try {
  server.listen(0,'127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/#/';
  const paint = async page => page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    return performance.now();
  });
  console.log(browser.version(), process.platform, process.arch, repeat);
  for (const route of ['overview','components/buttons','foundations/tokens']) {
    const samples = [];
    for (let i=0; i<repeat; ++i) {
      const page = await browser.newPage({viewport:{ width:1280, height:900 }});
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const result = {};
      for (const label of ['cold','warm']) {
        await page.goto(base+route);
        await page.locator('.route-view[data-route="'+route+'"]').first().waitFor();
        result[label] = await paint(page);
        // Sizes reported by the browser, excluding the navigation request.
        const bytes = await page.evaluate(() => {
          const resources=performance.getEntriesByType('resource').filter(e=>e.transferSize>0);
          const sum=rows=>rows.reduce((n,e)=>n+e.encodedBodySize,0);
          return [sum(resources),sum(resources.filter(e=>e.name.endsWith('.js')))];
        });
        result[label+'Bytes'] = bytes[0];
        result[label+'JS'] = bytes[1];
        if (label==='cold') await page.goto('about:blank');
      }
      if (route==='foundations/tokens') {
        const input=page.locator('#design-tokens-query');
        const count=await page.locator('[data-token]').count();
        const act=async (key, action) => {
          const start=await page.evaluate(()=>performance.now());
          await action();
          result[key]=await paint(page)-start;
        };
        await act('search',()=>input.fill('--ids-space-06'));
        if (await page.locator('[data-token]').count()!==1) throw Error('검색 결과 불일치');
        await act('reset',()=>input.fill(''));
        if (await page.locator('[data-token]').count()!==count) throw Error('초기화 실패');
        await act('theme',()=>page.evaluate(()=>window.IdenfluTheme.set('dark')));
        const link=page.locator('[data-token="--ids-space-06"] .design-tokens-link');
        await link.focus();
        await act('detail', async()=>{
          await link.press('Enter');
          await page.locator('#token-web-react-space-06-title').waitFor();
          await page.getByText('패키지 CSS 사용처를 불러오는 중입니다.', {exact:true}).waitFor({state:'hidden'});
          if (await page.getByText('사용처를 불러오지 못했습니다.', {exact:false}).count()) throw Error('사용처 로드 실패');
        });
      }
      if (errors.length) throw new Error(errors.join(' '));
      samples.push(result);
      await page.close();
    }
    console.log(route,JSON.stringify(Object.fromEntries(Object.keys(samples[0]).map(key=>{
      const values=samples.map(s=>s[key]).sort((a,b)=>a-b);
      return [key,Math.round(values[Math.floor(values.length/2)])];
    }))));
  }
} finally {
  server.close();
  await browser.close();
}
