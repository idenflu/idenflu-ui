const { test, expect } = require('@playwright/test');
const { packageStyleLinks } = require('../tests/package-styles.cjs');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');

const packageRoot = resolve(__dirname, '../packages/react');
const { build } = createRequire(resolve(packageRoot, 'package.json'))('esbuild');

test('Segmented has its own document with working selection', {tag:'@mobile'}, async ({page, isMobile}) => {
  const logs = [];
  page.on('console', message => logs.push(message.text()));
  await page.goto('/index.html#/components/buttons');
  if (isMobile) await page.getByRole('button', {name:'메뉴', exact:true}).click();
  const menu = page.getByRole('navigation', {name:'문서 탐색'});
  await menu.getByRole('treeitem', {name:'Segmented', exact:true}).click();
  await expect(page.getByRole('heading', {level:1, name:'Segmented'})).toBeVisible();

  const views = page.getByRole('group', {name:'보기 방식', exact:true});
  await expect(views.getByRole('button', {name:'목록'})).toHaveAttribute('aria-pressed', 'true');
  await views.getByRole('button', {name:'격자'}).click();
  await expect(views.getByRole('button', {name:'격자'})).toHaveAttribute('aria-pressed', 'true');
  await expect(views.getByRole('button', {name:'목록'})).toHaveAttribute('aria-pressed', 'false');
  // The demo reports onValueChange through the console instead of a status message.
  await expect.poll(() => logs).toContain('격자 보기를 선택했습니다.');
  await expect(page.getByRole('group', {name:'조회 기간'}).getByRole('button', {name:'주간'})).toHaveAttribute('aria-pressed', 'true');
  const options = page.locator('#segmented-options');
  await expect(options.getByRole('region', {name:'선택형 버튼 예제 코드', exact:true})).toContainText('<Segmented');
});

test('Segmented compares synchronized transitions and copies the example', {tag:['@mobile','@theme']}, async ({page, context}) => {
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/index.html#/components/segmented?section=segmented-motion-title');
  const section = page.locator('#segmented-motion');
  await expect(section.getByRole('heading', {name:'선택 전환'})).toBeFocused();
  await expect(section.getByRole('button', {name:'격자', pressed:true})).toHaveCount(3);
  const calendar = section.getByRole('group', {name:'240ms 전환'}).getByRole('button', {name:'캘린더'});
  await calendar.press('Enter');
  await expect(calendar).toBeFocused();
  await expect(section.getByRole('button', {name:'캘린더', pressed:true})).toHaveCount(3);
  await expect(section.getByRole('group', {name:'즉시 전환'}).locator('.idsSegmented-indicator')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  const code = section.getByRole('region', {name:'선택 전환 예제 코드'});
  await expect(code).toContainText('motionDuration={240}');
  await expect(code).toContainText('motion={false}');
  await section.getByRole('button', {name:'코드 복사'}).click();
  await expect(section.getByRole('status')).toHaveText('코드를 복사했습니다.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await code.textContent());
});

test('Segmented disables the whole group or single options and submits the selected value', {tag:'@mobile'}, async ({page}) => {
  // The site no longer shows disabled examples, so check the documented disabled and name props with the public component.
  const fixture = await build({
    stdin: {
      resolveDir: packageRoot,
      loader: 'tsx',
      contents: `
        import * as React from 'react';
        import { createRoot } from 'react-dom/client';
        import { Segmented } from './src';

        const views = [{ value: 'list', label: '목록' }, { value: 'grid', label: '격자' }];
        createRoot(document.getElementById('fixture')).render(
          <form aria-label="보기 설정">
            <Segmented label="비활성 보기 방식" name="view" disabled options={views} defaultValue="grid" />
            <Segmented label="조회 기간" name="period" options={[
              { value: 'day', label: '일간', disabled: true },
              { value: 'week', label: '주간' },
              { value: 'month', label: '월간' },
            ]} />
          </form>
        );
      `,
    },
    bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020',
  });
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
    ${packageStyleLinks}</head><body><div id="fixture"></div></body></html>`);
  await page.addScriptTag({ content: fixture.outputFiles[0].text });
  const values = () => page.getByRole('form', {name:'보기 설정'}).evaluate(form => Object.fromEntries(new FormData(form)));

  const disabledGroup = page.getByRole('group', {name:'비활성 보기 방식', exact:true});
  await expect(disabledGroup.getByRole('button')).toHaveCount(2);
  for (const button of await disabledGroup.getByRole('button').all()) await expect(button).toBeDisabled();
  await disabledGroup.getByRole('button', {name:'목록'}).click({force:true});
  await expect(disabledGroup.getByRole('button', {name:'격자'})).toHaveAttribute('aria-pressed', 'true');

  const period = page.getByRole('group', {name:'조회 기간', exact:true});
  const day = period.getByRole('button', {name:'일간'});
  await expect(day).toBeDisabled();
  await expect(period.getByRole('button', {name:'주간'})).toHaveAttribute('aria-pressed', 'true');
  expect(await values()).toEqual({period:'week'});

  await page.keyboard.press('Tab');
  await expect(period.getByRole('button', {name:'주간'})).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(period.getByRole('button', {name:'월간'})).toBeFocused();
  await page.keyboard.press('Space');
  await expect(period.getByRole('button', {name:'월간'})).toHaveAttribute('aria-pressed', 'true');
  await day.click({force:true});
  await expect(day).toHaveAttribute('aria-pressed', 'false');
  expect(await values()).toEqual({period:'month'});
});
