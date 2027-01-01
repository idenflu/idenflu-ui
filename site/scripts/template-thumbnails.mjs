import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { chromium } from 'playwright';
import titles from '../template-titles.cjs';

// Open the real static application. Fresh contexts keep drafts and menus out of the captures.
const server = spawn(process.execPath, ['scripts/serve.mjs', process.argv[2] ?? 'dist'], {
  env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
try {
  const lines = createInterface({ input: server.stdout });
  const { value: origin } = await lines[Symbol.asyncIterator]().next();
  if (!origin) throw new Error('Could not start the documentation server');
  browser = await chromium.launch();
  for (const mode of ['light', 'dark']) {
    const directory = 'site/assets/template-previews/' + mode;
    await mkdir(directory, { recursive: true });
    for (const id of Object.keys(titles)) {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 800 }, colorScheme: mode, reducedMotion: 'reduce',
        locale: 'ko-KR', timezoneId: 'Asia/Seoul',
      });
      page.setDefaultTimeout(10000);
      await page.clock.setFixedTime(new Date('2027-01-05T10:00:00+09:00'));
      await page.goto(origin + '/?template=' + id);
      await page.getByRole('heading', { level: 1 }).first().waitFor();
      await page.waitForLoadState('networkidle');
      const detail = {
        contracts: /새 계약/, surveys: /하반기 직무 교육 만족도$/, support: /세금계산서를/,
        cms: /새해 연휴/, orders: /^O-\d+$/, approvals: /교통비/, quotes: /^창고 무선망 증설$/,
        inspections: /제어 모듈 CM-2612-06/, audit: /보온 텀블러 AL-/,
      }[id];
      if (detail) {
        await page.locator('main').getByRole('button', { name: detail }).first().click();
        await page.mouse.move(0, 0);
      }
      await page.locator('.idsSkeleton-root:visible, [aria-busy="true"]:visible, [role="menu"]:visible').first().waitFor({ state: 'hidden' });
      await page.waitForFunction(theme => document.documentElement.dataset.theme === theme, mode);
      await page.evaluate(() => document.fonts.ready);
      const shot = await page.screenshot({ animations: 'disabled' });
      const webp = await page.evaluate(async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 864;
        canvas.height = 540;
        const context = canvas.getContext('2d');
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/webp', 0.78).split(',')[1];
      }, 'data:image/png;base64,' + shot.toString('base64'));
      await writeFile(directory + '/' + id + '.webp', Buffer.from(webp, 'base64'));
      console.log(mode, id);
      await page.close();
    }
  }
} finally {
  server.kill();
  await browser?.close();
}
