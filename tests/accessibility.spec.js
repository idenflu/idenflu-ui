const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');
const { auditAxe, axeExceptions } = require('./axe.cjs');
const { mountPackage } = require('./fixtures/mount-package.cjs');

test('SVG labels, decoration and button names survive invalid dynamic names and icon font styles', async ({page}) => {
  const errors = await mountPackage(page, `
    import { BellFillIcon, PlusIcon } from './dist/icons/index.js';
    import { Icon } from './dist/icons/dynamic.js';
    export default function () {
      const [step, setStep] = React.useState(0);
      const name = ['bell', 'unknown', '', 'plus', 'bell'][step];
      return <>
        <BellFillIcon label="알림" />
        <PlusIcon />
        <Icon name={name} variant="fill" label="상태" data-step={step} />
        <ui.IconButton label="다음" onClick={() => setStep(step + 1)}>
          <Icon name={name} variant="fill" />
        </ui.IconButton>
      </>;
    }
  `, { css:'[class^="icon-"], [class*=" icon-"] { display:none !important; }' });
  const button = page.getByRole('button', {name:'다음'});
  const dynamic = page.getByRole('img', {name:'상태'});
  const decorative = button.locator('svg[aria-hidden="true"]');
  const bell = page.getByRole('img', {name:'알림'});
  const plus = page.locator('#root > svg[aria-hidden="true"]');
  await expect(bell).toBeVisible();
  await expect(plus).toBeVisible();
  await expect(page.getByRole('img')).toHaveCount(2);
  const shapes = icon => icon.evaluate(node => node.innerHTML);
  const fill = await shapes(bell), outline = await shapes(plus);
  expect(fill).toContain('fill="currentColor"');
  expect(outline).toContain('<path');
  // Unknown and empty names keep the SVG. Plus has no Fill and falls back to Outline.
  for (const [step, expected] of [fill, '', '', outline, fill].entries()) {
    if (step) await button.click();
    await expect(dynamic).toHaveAttribute('data-step', String(step));
    await expect(button).toHaveAccessibleName('다음');
    await expect(decorative).toBeVisible();
    await expect(dynamic).toBeVisible();
    expect(await shapes(dynamic)).toBe(expected);
    expect(await shapes(decorative)).toBe(expected);
  }
  expect(errors).toEqual([]);
});

// Representative components rendered only from the public package and styles.css.
// Results here belong to the package; documentation layout results are checked in
// site/accessibility.spec.cjs. The page paints --ids-canvas and --ids-text like a consumer
// app shell because styles.css does not style body.
const fixture = `
  import {createElement as h, Fragment, useState} from 'react';
  import {createRoot} from 'react-dom/client';
  import * as C from './dist/index.js';
  import {PlusIcon, SearchIcon} from './dist/icons/index.js';
  const options = [{value:'design', label:'디자인'}, {value:'dev', label:'개발'}];
  const rows = Array.from({length:12}, (_, index) => ({id:'P-' + (index + 1), name:'프로젝트 ' + (index + 1), team:index % 2 ? '개발' : '디자인', budget:(index + 1) * 125000}));
  const columns = [
    {id:'name', header:'프로젝트', accessor:row => row.name, width:200, pinned:'start', filter:'text'},
    {id:'team', header:'담당 팀', accessor:row => row.team, width:140, filter:'select', filterOptions:options.map(o => ({value:o.label, label:o.label}))},
    {id:'budget', header:'예산', accessor:row => row.budget, width:140, align:'end', filter:'number'},
  ];
  const tree = [
    {value:'work', label:'업무 공간', children:[{value:'projects', label:'프로젝트', children:[{value:'all', label:'전체 프로젝트'}, {value:'active', label:'진행 중'}]}]},
    {value:'help', label:'도움말'},
  ];
  // Section headings give CardTitle's default h3 its h2 parent, like an app page.
  const section = (title, ...children) => h('section', {'aria-labelledby':'section-' + title}, h('h2', {id:'section-' + title}, title), ...children);
  function App() {
    const [page, setPage] = useState(1);
    const [dialogOpen, setDialogOpen] = useState(false);
    return h('main', null,
      h('h1', null, '패키지 접근성 표본'),
      section('동작',
        h(C.Button, null, '저장'), h(C.Button, {variant:'outline'}, '취소'), h(C.Button, {variant:'soft'}, '새 프로젝트'), h(C.Button, {variant:'ghost', color:'danger'}, '삭제'),
        h(C.Button, {disabled:true}, '비활성'), h(C.Button, {loading:true}, '저장 중'),
        h(C.IconButton, {label:'추가'}, h(PlusIcon)),
        h(C.ButtonGroup, {'aria-label':'파일 작업'}, h(C.Button, {variant:'outline'}, '열기'), h(C.Button, {variant:'outline'}, '내보내기')),
        h(C.Segmented, {label:'보기 방식', defaultValue:'list', options:[{value:'list', label:'목록'}, {value:'card', label:'카드'}]})),
      section('입력',
        h(C.TextField, {label:'프로젝트 이름', helperText:'2자 이상 입력합니다.', required:true}),
        h(C.TextField, {label:'담당자 이메일', error:'이메일 형식을 확인해주세요.', defaultValue:'kim'}),
        h(C.TextField, {label:'검색', type:'search', prefix:h(SearchIcon), prefixDecorative:true, defaultValue:'디자인'}),
        h(C.TextArea, {label:'설명', defaultValue:'상세 설명'}),
        h(C.Select, {label:'팀', options, defaultValue:'design'}),
        h(C.SearchSelect, {label:'담당자 검색', options:[], searchMode:'server', searchStatus:'error', onRetry:() => {}}),
        h(C.TreeSelect, {label:'작업 위치', items:tree, defaultValue:'all', clearable:true}),
        h(C.FilterBar, {label:'상태 검색', filtersLabel:'적용된 조건', filters:[{id:'status', label:'상태', value:'진행 중'}], onFilterRemove:() => {}},
          h(C.TextField, {label:'작업명', type:'search'})),
        h(C.MultiSelect, {label:'참여 팀', options, defaultValue:['design']}),
        h(C.NumberField, {label:'예산', defaultValue:'1250000', grouping:true, unit:'원', min:'0'}),
        h(C.DatePicker, {label:'시작일', defaultValue:'2026-12-19', isDateDisabled:date => date === '2026-12-24'}),
        h(C.TimePicker, {label:'시작 시간', defaultValue:'09:30'}),
        h(C.Checkbox, {label:'이용 약관 동의', defaultChecked:true}),
        h('fieldset', null, h('legend', null, '공개 범위'), h(C.Radio, {name:'scope', label:'팀', defaultChecked:true}), h(C.Radio, {name:'scope', label:'전체'})),
        h(C.Switch, {label:'알림 받기', defaultChecked:true}),
        h(C.Slider, {label:'진행률', defaultValue:40}),
        h(C.FileUpload, {label:'첨부 파일', helperText:'PDF 파일을 선택하세요.', multiple:true, maxFiles:3, maxTotalSizeBytes:1000}),
        h(C.FileUpload, {label:'비활성 첨부 파일', disabled:true})),
      section('상태',
        h(C.Alert, {severity:'warning'}, h(C.AlertTitle, null, '확인 필요'), h(C.AlertDescription, null, '입력 내용을 확인해주세요.')),
        ...['primary', 'success', 'warning', 'danger', 'neutral'].map(color => h(C.Badge, {key:color, color}, color)),
        h(C.Progress, {value:60, max:100, 'aria-label':'처리 진행률'}),
        h(C.Stepper, {steps:['기본 정보', '검토', '완료'], currentStep:1}),
        h(C.Chip, {closable:true, closeLabel:'디자인 필터 제거'}, '디자인')),
      section('탐색',
        h(C.Tabs, {label:'프로젝트 보기', items:[{value:'list', label:'목록', content:h('p', null, '목록 내용')}, {value:'board', label:'보드', content:h('p', null, '보드 내용')}]}),
        h(C.Tree, {label:'카테고리 메뉴', variant:'category', items:tree, defaultExpanded:['projects'], defaultValue:'all'}),
        h(C.Tree, {label:'프로젝트 파일', items:tree, defaultExpanded:['work']}),
        h(C.Pagination, {page, pageCount:5, onPageChange:setPage, 'aria-label':'목록 페이지 탐색'}),
        h(C.Accordion, null, h(C.AccordionItem, {title:'공유 범위', open:true}, h('p', null, '팀원에게만 공유됩니다.')))),
      section('표면',
        h(C.Card, null, h(C.CardLabel, null, '진행 중'), h(C.CardTitle, null, '컨베이어 점검'), h(C.CardDescription, null, '다음 점검은 12월 23일입니다.'), h(C.CardFooter, null, h(C.Button, {variant:'outline', size:'sm'}, '상세 보기'))),
        h(C.Button, {variant:'outline', onClick:() => setDialogOpen(true)}, '삭제 확인 열기'),
        h(C.Dialog, {open:dialogOpen, onOpenChange:setDialogOpen},
          h(C.DialogTitle, null, '프로젝트 삭제'),
          h(C.DialogContent, null, h('p', null, '삭제한 프로젝트는 복구할 수 없습니다.')),
          h(C.DialogActions, null, h(C.Button, {variant:'outline', onClick:() => setDialogOpen(false)}, '취소'), h(C.Button, {color:'danger', onClick:() => setDialogOpen(false)}, '삭제')))),
      section('데이터',
        h(C.Table, {'aria-label':'점검 일정'},
          h(C.TableHeader, null, h(C.TableRow, null, h(C.TableHeaderCell, null, '설비'), h(C.TableHeaderCell, null, '점검일'))),
          h(C.TableBody, null, h(C.TableRow, null, h(C.TableCell, null, '컨베이어 A'), h(C.TableCell, null, '2026-12-23')))),
        h(C.DataGrid, {label:'프로젝트 목록', rows, columns, getRowId:row => row.id, getRowLabel:row => row.name, selectable:true, defaultPageSize:5, pageSizeOptions:[5, 10], exportable:true})));
  }
  createRoot(document.getElementById('root')).render(h(App));
`;

test('representative package components have no axe violations outside reviewed exceptions', {tag:['@theme','@mobile']}, async ({page}, testInfo) => {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent('<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>패키지 접근성 표본</title><style>body{margin:0;padding:16px;background:var(--ids-canvas);color:var(--ids-text)}section{display:grid;gap:12px;margin-block:16px}</style></head><body><div id="root"></div></body></html>');
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  const bundle = buildSync({stdin:{contents:fixture, resolveDir:resolve(__dirname, '../packages/react')}, bundle:true, write:false});
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await expect(page.getByRole('grid', {name:'프로젝트 목록'}).or(page.getByRole('table', {name:'프로젝트 목록'}))).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const audits = {};
  const audit = async state => {
    const result = await auditAxe(page);
    expect(result.unexpected, state).toEqual([]);
    expect(result.incomplete, state).toEqual([]);
    audits[state] = result;
  };
  await audit('기본');

  // Open popups render outside their fields, so each one is checked while open.
  await page.getByRole('button', {name:'달력 열기'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await audit('날짜 선택 열림');
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name:'시작 시간 선택 열기'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await audit('시간 선택 열림');
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', {name:/^팀/}).click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await audit('선택 목록 열림');
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', {name:/^참여 팀/}).click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await audit('다중 선택 목록 열림');
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', {name:/^작업 위치/}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await audit('계층 선택 열림');
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', {name:'담당자 검색'}).click();
  await expect(page.getByRole('button', {name:'다시 시도'})).toBeVisible();
  await audit('서버 검색 실패');
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name:'삭제 확인 열기'}).click();
  await expect(page.getByRole('dialog', {name:'프로젝트 삭제'})).toBeVisible();
  // Contrast is measured after the dialog has faded in.
  await page.getByRole('dialog').evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)));
  await audit('대화상자 열림');
  await page.keyboard.press('Escape');

  // Exceptions describe current markup; remove an entry once nothing in this sample matches it.
  const accepted = new Set(Object.values(audits).flatMap(result => Object.keys(result.accepted)));
  expect(axeExceptions.filter(entry => entry.checks.includes('package')).map(entry => entry.id).filter(id => !accepted.has(id))).toEqual([]);
  const reviewReasons = {};
  for (const result of Object.values(audits))
    for (const [reason, count] of Object.entries(result.reviewReasons)) reviewReasons[reason] = (reviewReasons[reason] ?? 0) + count;
  const reviewCount = Object.values(reviewReasons).reduce((sum, count) => sum + count, 0);
  testInfo.annotations.push({type:'axe review', description:`${reviewCount} color-contrast results need manual review ${JSON.stringify(reviewReasons)}`});
});
