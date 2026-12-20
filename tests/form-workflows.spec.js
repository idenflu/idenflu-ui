const { test, expect } = require('@playwright/test');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { resolve } = require('node:path');

// Exercise the browser's actual constraint validation, FileList and FormData.
const script = buildSync({
  stdin: {
    resolveDir: resolve(__dirname, '../packages/react'),
    loader: 'jsx',
    contents: `
      import React from 'react';
      import { createRoot } from 'react-dom/client';
      import { Button, DatePicker, FileUpload, FilterBar, SearchSelect, TextField, TreeSelect } from './dist/index.js';
      const unavailable = date => date === '2026-12-24' || date.startsWith('2027-01-');
      const departments = ['본사', '지사'].map((label, i) => ({
        label, value: 'office-' + i,
        children: [{ label: '운영팀', value: 'ops-' + i }],
      }));
      departments.push(['해외사업부', '아시아태평양', '서비스 기획', '고객센터', '국제서비스고객지원전담부서'].reduceRight(
        (child, label) => ({ label, value: label, children: child ? [child] : undefined }), null
      ));
      function ProjectSearch() {
        const [filters, setFilters] = React.useState([
          { id: 'key', label: '키워드', value: 'very-long-project-id-'.repeat(4) },
          { id: 'owner', label: '담당자', value: '이수현' },
        ]);
        const [count, setCount] = React.useState(0);
        return <FilterBar label="프로젝트 검색" filters={filters} filtersLabel="적용된 조건"
          onSubmit={() => setCount(n => n + 1)}
          onFilterRemove={item => setFilters(filters.filter(f => f.id !== item.id))}
          actions={<Button type="submit">조회 {count}회</Button>}>
          <TextField label="프로젝트명" />
        </FilterBar>;
      }
      function Assignee() {
        const [status, setStatus] = React.useState('success');
        const [employee, setEmployee] = React.useState(null);
        return <SearchSelect name="assignee" label="담당자" searchMode="server"
          searchStatus={status}
          options={employee ? [employee] : [{ value: 'old', label: '이전 결과' }]}
          onQueryChange={query => {
            setStatus(query === '103' ? 'error' : query ? 'loading' : 'success');
            if (!query) setEmployee(null);
          }}
          onRetry={query => {
            setEmployee({ value: query, label: '김민수' });
            setStatus('success');
          }} />;
      }
      createRoot(document.querySelector('main')).render(
        <><form onSubmit={e => e.preventDefault()}>
          <Assignee />
          <TreeSelect name="department" label="부서" items={departments} required clearable />
          <DatePicker name="date" label="예약일" defaultValue="2026-12-23"
            isDateDisabled={unavailable} />
          <FileUpload name="files" label="서류" multiple append maxFiles={3}
            maxTotalSizeBytes={1000} invalidFileBehavior="keep" />
          <button type="reset">초기화</button>
        </form><ProjectSearch /></>
      );
    `,
  },
  bundle: true, write: false,
}).outputFiles[0].text;

test.beforeEach(async ({ page }, info) => {
  await page.clock.setFixedTime(new Date(2026, 11, 24, 12));
  await page.goto('/tests/fixtures/blank.html');
  await page.evaluate(theme => {
    document.documentElement.dataset.theme = theme;
    document.body.append(document.createElement('main'));
  }, info.project.use.colorScheme);
  await page.addStyleTag({ url: '/packages/react/dist/styles.css' });
  await page.addScriptTag({ content: script });
});

test('retry keeps the employee number and the selection survives result replacement', {
  tag: ['@theme', '@mobile'],
}, async ({ page }) => {
  const field = page.getByRole('combobox', { name: '담당자', exact: true });
  const value = () => field.evaluate(el => new FormData(el.form).get('assignee'));
  await field.click();
  await expect(page.getByRole('option', { name: '이전 결과' })).toBeVisible();
  await field.fill('10');
  await field.press('Enter');
  await expect(field).toHaveAttribute('aria-expanded', 'true');
  expect(await value()).toBe('');
  await field.fill('103');
  await expect(page.getByRole('button', { name: /다시 시도/ })).toBeVisible();
  await field.press('Enter');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('103');
  await expect(page.getByRole('option', { name: '김민수' })).toBeVisible();
  await field.press('Enter');
  await expect(field).toHaveValue('김민수');
  expect(await value()).toBe('103');
  await field.fill('104');
  await field.press('Escape');
  await expect(field).toHaveValue('김민수');
  expect(await value()).toBe('103');
});

test('closed dates block native submission and the calendar remains navigable', {
  tag: ['@theme', '@mobile'],
}, async ({ page }) => {
  const field = page.locator('input[name=date]');
  const button = name => page.getByRole('button', { name, exact: true });
  const valid = () => field.evaluate(el => el.checkValidity());
  await field.fill('20261224');
  await field.press('Enter');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  expect(await valid()).toBe(false);
  const trigger = button('달력 열기');
  await trigger.click();
  const closed = button('2026년 12월 24일');
  await expect(closed).toBeDisabled();
  await expect(closed).toHaveAttribute('aria-pressed', 'false');
  await expect(closed).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(closed).toBeFocused();
  await page.keyboard.press('Escape');
  await field.fill('2026-12-23');
  await field.press('Tab');
  await expect.poll(valid).toBe(true);
  await trigger.click();
  await expect(button('오늘')).toBeDisabled();
  await button('다음 달').click();
  await expect(button('2027년 1월 1일')).toBeDisabled();
  await page.keyboard.press('PageDown');
  await expect(button('2027년 2월 23일')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(field).toHaveValue('2026-12-23');
});

test('TreeSelect distinguishes duplicate names and restores field focus on cancel and clear', {
  tag: ['@theme', '@mobile'],
}, async ({ page }) => {
  const trigger = page.getByRole('combobox', { name: /^부서:/ });
  const value = () => trigger.evaluate(el => new FormData(el.form).get('department'));
  await trigger.press('ArrowDown');
  const search = page.getByRole('searchbox', { name: '부서 검색' });
  await expect(search).toBeFocused();
  await search.fill('운영팀');
  const leaves = page.getByRole('treeitem', { name: /운영팀/ });
  await expect(leaves).toHaveCount(2);
  await search.press('ArrowDown');
  await expect(leaves.first()).toBeFocused();
  await page.keyboard.press('End');
  await expect(leaves.last()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAccessibleName(/지사.*운영팀/);
  expect(await value()).toBe('ops-1');
  await trigger.click();
  await search.press('ArrowDown');
  await expect(page.locator('[role=treeitem][aria-current=true]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  expect(await value()).toBe('ops-1');
  await trigger.press('Space');
  await search.fill('운영팀');
  await search.press('ArrowDown');
  await page.keyboard.press('Space');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(await value()).toBe('ops-0');
  await page.getByRole('button', { name: '부서 선택 지우기' }).press('Enter');
  await expect(trigger).toBeFocused();
  expect(await value()).toBe('');
  expect(await trigger.evaluate(el => el.form.checkValidity())).toBe(false);
  await expect(trigger).toHaveAttribute('aria-invalid', 'true');
});

test('long tree paths and filter values fit the viewport and filter removal restores focus', {
  tag: ['@theme', '@mobile'],
}, async ({ page }) => {
  const fits = element => element.scrollWidth <= element.clientWidth + 1;
  const bar = page.getByRole('search', { name: '프로젝트 검색' });
  expect(await bar.evaluate(fits)).toBe(true);
  expect(await bar.locator('.idsFilterBar-filter').first().evaluate(fits)).toBe(true);
  const field = bar.getByRole('textbox');
  await field.press('Enter');
  await expect(bar.getByRole('button', { name: '조회 1회' })).toBeVisible();
  await bar.getByRole('button', { name: /very-long-project/ }).press('Enter');
  await expect(bar.getByRole('button', { name: /이수현/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(field).toBeFocused();
  const trigger = page.getByRole('combobox', { name: /^부서:/ });
  await trigger.click();
  await page.getByRole('searchbox', { name: '부서 검색' }).fill('고객지원전담');
  const leaf = page.getByRole('treeitem', { name: /국제서비스고객지원전담부서/ });
  await expect(leaf).toBeVisible();
  expect(await page.locator('.idsTreeSelect-tree').evaluate(fits)).toBe(true);
  await leaf.click();
  await expect(trigger).toHaveAccessibleName(/해외사업부.*국제서비스고객지원전담부서/);
  expect(await trigger.evaluate(fits)).toBe(true);
});

test('a rejected pick or drop keeps exactly the previous files for submission', {
  tag: ['@theme', '@mobile'],
}, async ({ page }) => {
  const input = page.locator('input[type=file]');
  const pick = (name, bytes) => input.setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.alloc(bytes) });
  const submitted = () => input.evaluate(el => new FormData(el.form).getAll('files').map(f => [f.name, f.size]));
  await pick('A.txt', 400);
  await pick('B.txt', 500);
  await pick('C.txt', 101);
  await expect(page.getByRole('alert')).toBeVisible();
  expect(await submitted()).toEqual([['A.txt', 400], ['B.txt', 500]]);
  await page.locator('.idsFileUpload-dropzone').evaluate(zone => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([new Uint8Array(100)], 'C.txt'));
    zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
  });
  await expect(page.getByRole('alert')).toHaveCount(0);
  await pick('D.txt', 0);
  await expect(page.getByRole('alert')).toBeVisible();
  expect(await submitted()).toEqual([['A.txt', 400], ['B.txt', 500], ['C.txt', 100]]);
  await page.getByRole('button', { name: 'B.txt 제거' }).click();
  expect(await submitted()).toEqual([['A.txt', 400], ['C.txt', 100]]);
  await page.getByRole('button', { name: '초기화' }).click();
  await expect.poll(() => input.evaluate(el => el.files.length)).toBe(0);
});
