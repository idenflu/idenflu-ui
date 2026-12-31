const { test, expect } = require('@playwright/test');
const { resolve } = require('node:path');
const { buildSync } = require('../packages/react/node_modules/esbuild');

// #191, #194 and #195: the charts with the built package and styles.css alone, inside a host page
// that has styles of its own. Marks need a measured width, so the fixture renders in the browser.
const bundle = buildSync({
  stdin: {
    contents: `
      import {createElement as h, useState} from 'react';
      import {createRoot} from 'react-dom/client';
      import {BarChart, ChartMarker, Dialog, LineChart, PieChart, ProportionBar, Sparkline} from './dist/index.js';
      const weeks = [[42,38],[51,44],[47,46],[58,52]].map(([received, completed], index) => ({id:'w' + index, name:'11월 ' + (index + 1) + '주', dates:'11/' + (index * 7 + 1) + '–11/' + (index * 7 + 7), received, completed}));
      const list = (length, read) => Array.from({length}, (_, index) => ({id:'n' + index, name:(1 + Math.floor(index / 4)) + '월 ' + (index % 4 + 1) + '주', a:read(index), b:read(index + 3)}));
      const pair = [{key:'a', label:'접수', tone:'muted'}, {key:'b', label:'처리 완료'}];
      const named = {categoryKey:'id', formatCategory:row => row.name, formatValue:value => value.toLocaleString('ko-KR') + '건'};
      const large = list(4, index => 12345 + 137 * index);
      const pairOf = rows => rows.map(([a, b], index) => ({id:'e' + index, name:index + 1 + '주', a, b}));
      const ends = pairOf([[46, 1], [40, 0], [30, null], [0, 0], [null, null], [12, 30]]), mixed = pairOf([[60, -130], [-45, 15], [80, 20], [-130, -10], [15, 0]]);
      const data = {
        missing:list(8, index => index === 5 ? null : index === 2 ? 0 : 40 + index),
        decimal:list(8, index => (3 + index % 5) / 10),
        negative:list(8, index => [6, -4, 8, 3][index % 4]),
        thousands:list(8, index => 3120 + 170 * index),
        half:list(26, index => 60 + index * 13 % 37),
        year:list(52, index => 60 + index * 13 % 37),
        empty:[],
      };
      const channels = ['web', 'phone', 'mail', 'visit'].map((key, index) => ({key, label:['홈페이지', '전화', '이메일', '방문'][index]}));
      const trend = [15,19,17,23,18,21,24,28].map((web, index) => ({id:'c' + index, name:(10 + Math.floor(index / 4)) + '월 ' + (index % 4 + 1) + '주', web, phone:[11,13,12,13,12,13,12,15][index], mail:[7,8,7,9,8,12,7,10][index], visit:[3,4,4,4,4,5,4,5][index], gold:9, navy:9, last:9}));
      const pairs = [{key:'received', label:'접수', tone:'muted'}, {key:'completed', label:'처리 완료'}];
      const own = ['#c2377f', '#607890'], painted = channels.map(item => item.key === 'phone' ? {...item, color:'#9065d0'} : item);
      const charts = {
        default:() => h(BarChart, {label:'기본', data:weeks, ...named, formatCategoryDetail:row => row.dates, series:[{key:'received', label:'접수', tone:'muted'}, {key:'completed', label:'처리 완료'}]}),
        stacked:() => h(BarChart, {label:'누적', stacked:true, data:weeks.map(row => ({...row, returned:20})), ...named, series:[{key:'completed', label:'처리 완료'}, {key:'received', label:'접수', tone:'muted'}, {key:'returned', label:'반려'}]}),
        // Numbers wider than their bars, one missing value and stacks with every kind of end.
        numbers:() => h('div', {style:{display:'grid', gap:24}}, [
          {label:'세 항목', data:large.slice(0, 3), series:pair.slice(0, 1)},
          {label:'묶음', data:large, series:pair},
          {label:'가는 묶음', data:large.map(row => ({...row, a:row.a % 90, b:row.b % 80})), series:pair, maxBarSize:9},
          {label:'하나 없음', data:list(12, index => index === 7 ? null : 40 + index * 7 % 50), series:pair},
          {label:'하루', data:list(24, index => index === 5 ? 0 : index % 9 === 4 ? null : 30 + index * 7 % 50), series:pair},
          {label:'가는 가로', data:large, series:pair.slice(0, 1), orientation:'horizontal', maxBarSize:6},
          {label:'가는 가로 묶음', data:list(5, index => index === 1 ? null : 40 + index), series:pair, orientation:'horizontal', maxBarSize:6},
          ...['vertical', 'horizontal'].flatMap(orientation => [
            {label:'누적 끝 ' + orientation, data:ends, series:pair, stacked:true, orientation},
            {label:'누적 증감 ' + orientation, data:mixed, series:pair, stacked:true, orientation},
          ]),
          {label:'누적 큰 수', data:large, series:pair, stacked:true},
          {label:'누적 53주', data:list(53, index => 60 + index * 13 % 37), series:pair, stacked:true},
        ].map(props => h('div', {key:props.label, 'data-numbers':props.label}, h(BarChart, {...named, ...props})))),
        large:() => h(BarChart, {label:'큰 수', data:large, ...named, series:pair}),
        horizontal:() => h(BarChart, {label:'가로', orientation:'horizontal', data:weeks, ...named, series:[{key:'completed', label:'처리 완료'}]}),
        channels:() => h(LineChart, {label:'채널', data:trend, ...named, series:channels}),
        'bar-channels':() => h(BarChart, {label:'채널 막대', data:trend, ...named, series:channels}),
        'stacked-channels':() => h(BarChart, {label:'채널 누적', height:640, stacked:true, data:trend, ...named, series:[...channels, {key:'gold', label:'금색', color:'#ffd166'}, {key:'navy', label:'남색', color:'#12305e'}, {key:'last', label:'끝', tone:'muted'}]}),
        rate:() => h(LineChart, {label:'처리율', data:[974, 975].map((rate, index) => ({id:'r' + index, name:index + 1 + '주', rate:rate / 10})), categoryKey:'id', formatCategory:row => row.name, formatValue:value => value + '%', domain:'auto', referenceLine:{value:90, label:'목표 90%'}, series:[{key:'rate', label:'처리율'}]}),
        share:() => h(ProportionBar, {label:'비중', items:[['홈페이지', 91], ['전화', 52], ['이메일', 37], ['방문', 18]].map(([label, value]) => ({id:label, label, value}))}),
        pies:() => h('div', {style:{display:'grid', gap:24}}, ['pie', 'donut'].flatMap(variant => [4, 5].map(count => h(PieChart, {key:variant + count, label:variant + ' ' + count, variant, center:h('b', null, '198건'), formatValue:value => value + '건', valueLabels:'share', legendValues:variant === 'donut' ? 'both' : 'share',
          items:[['홈페이지', 91], ['전화', 52], ['이메일', 37], ['방문', 18], ['기타', 9]].slice(0, count).map(([label, value]) => ({id:label, label, value}))})))),
        'pie-edges':() => h('div', null, ['pie', 'donut'].map((variant, index) =>
          h(PieChart, {key:variant, label:variant + ' 테두리', variant, bordered:true, sliceGap:index * 2,
            legend:'none', valueLabels:'none', tooltip:'none', size:210,
            items:[44, 25, 18, 12.95, 0.05].map((value, i) => ({id:String(i), label:'항목 ' + i, value}))}))),
        scroller:() => h('div', {style:{overflow:'auto', height:210}}, h(charts.default), h('div', {style:{height:600}})),
        dialog:() => {
          const [open, setOpen] = useState(false);
          return h('div', null, h('button', {onClick:() => setOpen(true)}, '차트 열기'), h(Dialog, {open, onOpenChange:setOpen, 'aria-label':'차트 대화상자'}, h(charts.default)));
        },
        given:() => h('div', {style:{'--ids-chart-series-2':'#101010', '--ids-chart-series-3':'#0d8a80', '--ids-chart-bar-emphasis':'#101010'}},
          h(BarChart, {label:'지정 막대', colors:own, data:trend, ...named, series:[{key:'gold', label:'비교', tone:'muted'}, ...painted]}),
          h(LineChart, {label:'지정 선', colors:own, legend:'top', data:trend, ...named, series:painted}),
          h(ProportionBar, {label:'지정 비중', colors:own, items:painted.map(({key, ...item}) => ({...item, id:key, value:25}))})),
        themed:() => h('div', null, [undefined, 'dark', 'dark'].map((theme, index) => h('div', {key:index, 'data-theme':theme},
          h(LineChart, {label:'테마 ' + index, area:true, colors:index === 2 ? {light:['#c2377f'], dark:[]} : {light:['#c2377f'], dark:['#e58ac6']}, data:trend, ...named, series:[channels[0]]})))),
        shape:() => h(LineChart, {label:'모양', colors:['#101010', '#202020', '#303030'], legend:'top', data:trend, ...named, series:[{...channels[0], marker:'diamond'}, channels[1]]}),
        legends:() => h('div', {style:{display:'grid', gap:24}}, ['top', 'bottom', 'right'].flatMap(legend => ['start', 'center', 'end'].flatMap(legendAlign => {
          const place = {legend, legendAlign}, long = channels.map(item => ({...item, label:item.label + ' 담당 부서 이름'}));
          return [
            h(BarChart, {label:'범례 막대', data:weeks, ...named, ...place, incompleteKeys:['w3'], referenceLine:{value:57, label:'목표 57건'}, series:pairs}),
            h(LineChart, {label:'범례 선', data:trend, ...named, ...place, series:legendAlign === 'center' ? long : channels}),
            h(ProportionBar, {label:'범례 비중', ...place, items:channels.map(({key, label}, index) => ({id:key, label, value:index + 1}))}),
          ];
        })).map((chart, index) => h('div', {key:index}, chart))),
        spark:() => h(Sparkline, {label:'접수 추이', data:[36, 44, 40, 49, 42, 51, 47, 58], area:true, height:40}),
        palette:() => h('div', {style:{'--ids-primary':'#c2377f'}},
          ...channels.map(({key, label}, i) => h(Sparkline, {key, label, data:trend.map(row => row[key]), color:'series-' + (i + 1), area:true})),
          ...[undefined, 0, 2].map((sliceGap, i) => h(PieChart, {
            key:i, label:'간격 ' + i, variant:'donut', size:210, sliceGap, center:'100건',
            items:[{id:'a', label:'가', value:60}, {id:'b', label:'나', value:40}],
          }))),
        curves:() => h('div', null, ['linear', 'smooth', 'step'].map(curve => h('div', {key:curve},
          h(LineChart, {label:'연결 ' + curve, curve, area:true, markers:'all', data:list(8, index => [6, 48, 12, 30, null, 0, 22, 41][index]), ...named, referenceLine:{value:30, label:'목표 30건'}, series:[{key:'a', label:'접수'}]})))),
        marker:() => h('p', null, h(ChartMarker, {marker:'diamond'}), '이메일'),
        five:() => {
          const items = [['홈페이지', 91], ['전화', 52], ['이메일', 37], ['방문', 18], ['기타', 16]].map(([label, value]) => ({id:label, label, value}));
          return h('div', {style:{display:'grid', gap:24}}, h(ProportionBar, {label:'다섯 비중', items}), h(ProportionBar, {label:'다섯 비중 범례', legend:'top', items}),
            ['top', 'right'].map(legend => h(PieChart, {key:legend, label:'다섯 원 ' + legend, legend, legendValues:'both', items})));
        },
        outside:() => {
          const list = values => values.map((value, index) => ({id:'p' + index, label:['홈페이지', '전화', '이메일', '방문', '기타', '우편', '팩스', '메신저'][index], value, color:['#c2377f', '#0d8a80', '#9065d0'][index - 5]}));
          const five = list([91, 52, 37, 18, 9]), formatSliceLabel = (item, share) => item.label + ' ' + Math.round(share * 100) + '%';
          const base = {items:five, legend:'none', valueLabelPlacement:'outside', formatSliceLabel, formatValue:value => value + '건'};
          return h('div', {style:{display:'grid', gap:24}}, Object.entries({
            pie:{}, donut:{variant:'donut', center:h('b', null, '207건'), sliceGap:2}, markers:{markers:'auto'},
            list:{legend:'right', legendValues:'both', formatSliceLabel:undefined}, chosen:{valueLabels:'value', formatSliceLabel:undefined, defaultValue:'p1'},
            eight:{items:list([91, 52, 37, 18, 9, 8, 7, 6])}, tiny:{items:list([400, 2, 2, 1, 1, 300, 1, 2])}, whole:{items:list([7])},
          }).map(([name, props]) => h(PieChart, {key:name, id:'outside-' + name, label:'바깥 ' + name, ...base, ...props})));
        },
        'custom-pie':() => h(PieChart, {label:'지정 배경', motion:false, legend:'none', valueLabels:'value',
          style:{'--ids-chart-surface':'#dcf2ee', background:'#dcf2ee'},
          items:['#12305e','#be0032'].map((color,i) => ({id:String(i), label:String(i), color, value:50}))}),
        written:() => h(PieChart, {label:'직접 쓴 라벨', items:[['web', '홈페이지', 91], ['phone', '전화', 52], ['mail', '이메일 문의 게시판', 37]].map(([id, label, value]) => ({id, label, value})),
          formatSliceLabel:(item, share) => item.id === 'phone' ? '' : item.label + ' ' + Math.round(share * 100) + '%'}),
      };
      for (const [name, rows] of Object.entries(data)) {
        const values = name === 'decimal' ? {...named, formatValue:value => value + '시간'} : named;
        charts['bar-' + name] = () => h(BarChart, {label:name + ' 막대', data:rows, ...values, series:pair});
        charts['line-' + name] = () => h(LineChart, {label:name + ' 선', data:rows, ...values, series:pair.map(({key, label}) => ({key, label}))});
      }
      createRoot(document.getElementById('chart-fixture')).render(Object.entries(charts).map(([name, Chart]) => h('section', {key:name, id:name}, h(Chart))));
    `,
    resolveDir: resolve(__dirname, '../packages/react'),
  },
  bundle: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});

async function mount(page, testInfo) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width"><style>
    body { margin:0; padding:16px; font:18px/1.6 Georgia,serif; color:#353535; background:#fff4e5; }
    main { display:grid; grid-template-columns:minmax(0, 1fr); gap:24px; }
    section { min-width:0; padding:16px; background:var(--ids-surface-raised); }
  </style></head><body><p id="host">기존 앱 본문</p><svg id="host-svg" width="20" height="20"><text y="14">가</text><rect width="4" height="4"></rect></svg><main id="chart-fixture"></main></body></html>`);
  const host = () => page.evaluate(() => ['#host', '#host-svg', '#host-svg text', '#host-svg rect'].map(selector => {
    const style = getComputedStyle(document.querySelector(selector));
    return [style.font, style.color, style.fill, style.stroke, style.display].join('|');
  }));
  const before = await host();
  await page.addStyleTag({url:'/packages/react/dist/styles.css'});
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await expect(page.locator('#default .idsBarChart-bar').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return { before, host };
}
const labelProblems = page => page.locator('.idsChart-plot > svg').evaluateAll(charts => charts.flatMap(svg => {
  const frame = svg.getBoundingClientRect(), found = [], name = svg.parentElement.getAttribute('aria-label');
  const labels = [...svg.querySelectorAll('text')].map(node => [node.textContent, node.getBoundingClientRect()]);
  labels.forEach(([text, a], index) => {
    if (a.left < frame.left - 1 || a.right > frame.right + 1 || a.top < frame.top - 1 || a.bottom > frame.bottom + 1) found.push(`${name}: ${text} outside`);
    for (const [other, b] of labels.slice(index + 1)) {
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) found.push(`${name}: ${text} / ${other}`);
    }
  });
  // A number beside the bars touches none of them. One inside a stack touches only its own part.
  const bars = [...svg.querySelectorAll('.idsBarChart-bar[data-series]')].map(({x, y, width, height}) => {
    const left = frame.left + x.baseVal.value, top = frame.top + y.baseVal.value;
    return {left, right:left + width.baseVal.value, top, bottom:top + height.baseVal.value};
  });
  for (const node of [...svg.querySelectorAll('text')].filter(node => bars.length && !node.matches('.idsChart-referenceLabel'))) {
    const box = node.getBoundingClientRect(), [top, bottom] = [box.top + 3, box.bottom - 3];
    const touched = bars.filter(bar => Math.min(box.right, bar.right) - Math.max(box.left, bar.left) > 0.5 && Math.min(bottom, bar.bottom) - Math.max(top, bar.top) > 0);
    if (touched.length > (node.matches('.idsBarChart-inside') ? 1 : 0)) found.push(`${name}: ${node.textContent} on a bar`);
  }
  return found;
}));
const luminance = color => {
  const [r, g, b] = color.match(/[\d.]+/g).slice(0, 3).map(value => {
    const channel = Number(value) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
};
/** Each number inside a stack with the fill of the bar under its middle, both as sRGB. */
const numbersOnBars = (page, id) => page.locator(`#${id} .idsBarChart-inside`).evaluateAll(numbers => {
  const context = Object.assign(document.createElement('canvas'), {width:1, height:1}).getContext('2d');
  const srgb = color => {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return `rgb(${[...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ')})`;
  };
  return numbers.map(number => {
    const box = number.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
    const bar = [...number.ownerSVGElement.querySelectorAll('.idsBarChart-bar[data-series]')].find(node => {
      const area = node.querySelector('.idsBarChart-fill').getBoundingClientRect();
      return area.left < x && x < area.right && area.top < y && y < area.bottom;
    });
    return {text:number.textContent, number:srgb(getComputedStyle(number).fill), bar:srgb(getComputedStyle(bar.querySelector('.idsBarChart-fill')).fill)};
  });
});
const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

test('charts need only styles.css, keep 3:1 against a card and leave the host page alone', {tag:['@mobile','@theme']}, async ({page}, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const { before, host } = await mount(page, testInfo);
  expect(await host()).toEqual(before);
  expect(errors).toEqual([]);

  const colors = await page.evaluate(() => {
    const style = (selector, property) => [...document.querySelectorAll(selector)].map(node => getComputedStyle(node)[property]);
    return {
      card:style('#default', 'backgroundColor')[0],
      bars:style('#default .idsBarChart-bar[data-series] .idsBarChart-fill', 'fill').slice(0, 2),
      lines:style('#channels .idsLineChart-line', 'stroke'),
      share:style('#share .idsProportionBar-segment', 'fill'),
    };
  });
  // Lines and segments of the same slot share one color, and the four slots differ.
  expect(colors.share).toEqual(colors.lines);
  expect(new Set(colors.lines).size).toBe(4);
  expect(new Set(colors.bars).size).toBe(2);
  for (const color of [...colors.bars, ...colors.lines]) expect(contrast(color, colors.card), color).toBeGreaterThanOrEqual(3);
  await expect(page.locator('#default .idsBarChart-outline:visible')).toHaveCount(0);
  // Numbers inside a stacked bar sit on the fill itself, so they need the contrast of text, also on
  // a color given by the app. The last part writes its number inside too, and the total stands above the bar.
  for (const [id, count] of [['stacked', 3], ['stacked-channels', 7]]) {
    const pairs = await numbersOnBars(page, id);
    expect(new Set(pairs.map(({bar}) => bar)).size, id).toBe(count);
    for (const {number, bar, text} of pairs) expect(contrast(number, bar), `${id}: ${text} on ${bar}`).toBeGreaterThanOrEqual(4.5);
  }
  // Without a tone or a color, bars and legend marks repeat the colors of the lines in the same order.
  const channel = selector => page.locator(`#bar-channels ${selector} .idsBarChart-fill`).evaluateAll(nodes => nodes.slice(0, 4).map(node => getComputedStyle(node).fill));
  expect(await channel('.idsBarChart-bar[data-series]')).toEqual(colors.lines);
  expect(await channel('.idsChart-key')).toEqual(colors.lines);

  // The visible size of the number text follows the package, not the 18px host page.
  await expect(page.locator('#default .idsChart-value').first()).toHaveCSS('font-size', '12px');
  // Values inside bars and slices sit between the axis and the totals or main legend values.
  for (const [selector, weight] of [
    ['#stacked .idsChart-value', '600'], ['#stacked .idsBarChart-inside', '500'],
    ['#stacked .idsChart-axis', '400'], ['#pies .idsPieChart-number:last-child', '600'],
    ['#pies .idsPieChart-root:first-child .idsPieChart-label', '500'],
    ['#pies .idsPieChart-root:last-child .idsPieChart-label', '500'],
  ]) {
    const label = page.locator(selector).first();
    await expect(label).toHaveCSS('font-size', '12px');
    await expect(label).toHaveCSS('font-weight', weight);
  }
  // A narrow axis starts near the data, and the two values keep a visible distance.
  const [first, second] = await page.locator('#rate .idsLineChart-line').evaluate(node => node.getAttribute('d').match(/ ([\d.]+)/g).map(Number));
  expect(first - second).toBeGreaterThan(0.5);
  await expect(page.locator('#rate .idsChart-axis').filter({hasText:/^0$/})).toHaveCount(0);
});

test('the nearest theme sets the palette and donut gap unless the app overrides them', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const palette = page.locator('#palette');
  const read = () => palette.evaluate(root => {
    const plots = [...root.querySelectorAll('.idsPieChart-root')];
    const fills = selector => [...root.querySelectorAll(selector)].map(node => getComputedStyle(node).fill);
    const slices = plots.map(plot => plot.querySelector('.idsPieChart-slice'));
    return {
      colors:fills('.idsSparkline-dot'),
      strokes:[...root.querySelectorAll('.idsSparkline-line')].map(node => getComputedStyle(node).stroke),
      first:getComputedStyle(slices[0]).fill,
      holes:plots.map(plot => plot.querySelector('.idsPieChart-center').getBoundingClientRect().width),
      gap:slices.map(slice => getComputedStyle(slice).strokeWidth),
      paths:slices.map(slice => slice.getAttribute('d')),
    };
  });
  const light = ['rgb(67, 138, 245)', 'rgb(0, 132, 102)', 'rgb(228, 105, 32)', 'rgb(149, 81, 189)'];
  const dark = ['rgb(143, 189, 255)', 'rgb(16, 195, 123)', 'rgb(244, 117, 11)', 'rgb(185, 94, 242)'];
  const check = async (colors, spaced) => {
    await expect.poll(read).toMatchObject({
      colors, strokes:colors, first:colors[0], gap:[spaced ? '0px' : '1px', '1px', '0px'],
      // A 210px frame reserves 5px on each side. The hole is 70% of the resulting 200px circle.
      holes:[140, 140, 140],
    });
    const {paths:[automatic, joined, apart]} = await read();
    expect(joined).not.toBe(apart);
    expect(automatic).toBe(spaced ? apart : joined);
  };
  await check(light, true);
  await palette.evaluate(node => { node.dataset.theme = 'dark'; });
  await check(dark, false);
  const inner = palette.locator(':scope > div');
  await inner.evaluate(node => { node.dataset.theme = 'light'; });
  await check(light, true);
  await inner.evaluate(node => { node.style.setProperty('--ids-chart-series-1', '#112233'); });
  await check(['rgb(17, 34, 51)', ...light.slice(1)], true);
  await inner.evaluate(node => { node.style.removeProperty('--ids-chart-series-1'); delete node.dataset.theme; });
  await check(dark, false);
});

// #198: a chart with its own list of colors inside an area that sets the variables.
test('a series color comes before the colors of the chart, then the area and the default', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const dark = testInfo.project.use.colorScheme === 'dark';
  const paint = (selector, property = 'fill') => page.locator(selector).evaluateAll((nodes, name) => nodes.map(node => getComputedStyle(node)[name]), property);
  const expected = ['rgb(194, 55, 127)', 'rgb(144, 101, 208)', 'rgb(13, 138, 128)', dark ? 'rgb(185, 94, 242)' : 'rgb(149, 81, 189)'];
  const [bars, lines, share] = [1, 2, 3].map(index => `#given > div > :nth-child(${index})`);
  // The muted series keeps its color and takes no place in the list.
  const muted = dark ? 'rgb(102, 119, 145)' : 'rgb(134, 142, 157)';
  expect((await paint(`${bars} .idsBarChart-bar[data-series] .idsBarChart-fill`)).slice(0, 5)).toEqual([muted, ...expected]);
  expect(await paint(`${bars} .idsChart-key .idsBarChart-fill`)).toEqual([muted, ...expected]);
  expect(await paint(`${lines} .idsLineChart-line`, 'stroke')).toEqual(expected);
  expect(await paint(`${lines} g[data-series] > .idsChart-marker:nth-child(2)`)).toEqual(expected);
  expect(await paint(`${lines} .idsChart-key .idsChart-marker`)).toEqual(expected);
  expect(await paint(`${share} .idsProportionBar-segment`)).toEqual(expected);
  await page.locator(`${lines} .idsChart-plot`).hover();
  expect(await paint(`${lines} .idsChart-tooltip .idsChart-marker`)).toEqual(expected);
  // A given marker takes the color of its place in the list.
  expect(await paint('#shape .idsLineChart-line', 'stroke')).toEqual(['rgb(48, 48, 48)', 'rgb(16, 16, 16)']);

  // Only the style sheet knows the theme: nothing renders again when it changes.
  const plum = 'rgb(194, 55, 127)', pink = 'rgb(229, 138, 198)';
  const themed = () => paint('#themed .idsLineChart-line', 'stroke');
  const tints = async () => (await paint('#themed .idsChart-area')).map(color => color.match(/[\d.]+/g).map(Number)[0]);
  const root = page.locator('html');
  await root.evaluate(node => { node.dataset.theme = 'light'; });
  const light = await themed();
  expect(light.slice(0, 2)).toEqual([plum, pink]);
  // An area in one theme keeps its colors, and an empty list falls back to the chart palette.
  expect(light[2]).not.toBe(plum);
  const [below, ...rest] = await tints();
  await root.evaluate(node => { node.dataset.theme = 'dark'; });
  const after = await themed();
  expect(after).toEqual([pink, pink, light[2]]);
  expect(await tints()).toEqual([rest[0], ...rest]);
  expect(below).not.toBe(rest[0]);
});

const inside = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
/** The open tooltip, the marks of the item it describes and what must not move while reading. */
const reading = (page, id) => page.locator(`#${id}`).evaluate(section => {
  const box = node => { const {left, right, top, bottom} = node.getBoundingClientRect(); return {left, right, top, bottom}; };
  const tooltip = section.querySelector('.idsChart-tooltip'), plot = section.querySelector('.idsChart-plot, .idsProportionBar-plot');
  const band = section.querySelector('.idsChart-band'), cursor = section.querySelector('.idsLineChart-cursor');
  const area = band && box(band), line = cursor && box(cursor).left;
  // A bounding box would add the part of a bar that its own frame cuts off past the zero line.
  const frame = box(plot.querySelector('svg'));
  const drawn = ({x, y, width, height}) => {
    const left = frame.left + x.baseVal.value, top = frame.top + y.baseVal.value;
    return {left, right:left + width.baseVal.value, top, bottom:top + height.baseVal.value};
  };
  // The numbers of the item count too, also where they are wider than its bars.
  const numbers = [...section.querySelectorAll('.idsChart-value')].map(box);
  const marks = band ? [...[...section.querySelectorAll('.idsBarChart-bar[data-series]')].map(drawn), ...numbers].filter(bar => bar.left >= area.left - 1 && bar.right <= area.right + 1 && bar.top >= area.top - 1 && bar.bottom <= area.bottom + 1)
    : cursor ? [...plot.querySelectorAll('.idsChart-marker')].map(box).filter(mark => Math.abs((mark.left + mark.right) / 2 - line) < 1)
    : [...section.querySelectorAll('.idsProportionBar-segment')].map(box);
  return {
    tooltip:tooltip && {...box(tooltip), open:tooltip.matches(':popover-open'), text:tooltip.innerText},
    marks, still:[section, plot, section.querySelector('.idsChart-legend')].map(node => node && Object.values(box(node)).join()),
  };
});

test('a tooltip leaves the marks it describes free, stays in the window and moves nothing', {tag:'@theme'}, async ({page}, testInfo) => {
  test.slow();
  await mount(page, testInfo);
  for (const width of [1440, 760, 360, 320]) {
    await page.setViewportSize({width, height:900});
    for (const [id, vertical] of [['default', false], ['large', false], ['bar-channels', false], ['channels', false], ['horizontal', true], ['share', false]]) {
      const plot = page.locator(`#${id} :is(.idsChart-plot, .idsProportionBar-plot)`);
      await plot.evaluate(node => node.scrollIntoView({block:'center'}));
      await page.mouse.move(1, 1);
      await expect(page.locator('.idsChart-tooltip')).toHaveCount(0);
      const {still} = await reading(page, id), box = await plot.boundingBox();
      for (const part of [0.02, 0.14, 0.33, 0.5, 0.72, 0.86, 0.99]) {
        await page.mouse.move(box.x + box.width * (vertical ? 0.6 : part), box.y + box.height * (vertical ? part * 0.8 : 0.4));
        const now = await reading(page, id), at = `${id} ${width} ${part}`;
        expect(now.tooltip, at).toBeTruthy();
        expect(now.tooltip.open, at).toBe(true);
        expect(now.tooltip.left >= 0 && now.tooltip.right <= width && now.tooltip.top >= 0 && now.tooltip.bottom <= 900, `${at} in the window`).toBe(true);
        expect(now.marks.length, at).toBeGreaterThan(0);
        expect(now.marks.filter(mark => inside(mark, now.tooltip)), `${at} covers its item`).toEqual([]);
        expect(now.still, at).toEqual(still);
      }
    }
  }
  // Names and marks of the tooltip are read on its own surface.
  await page.setViewportSize({width:1240, height:900});
  await page.locator('#channels .idsChart-plot').hover();
  const colors = await page.locator('#channels .idsChart-tooltip').evaluate(node => ({
    surface:getComputedStyle(node).backgroundColor,
    text:[...node.querySelectorAll('p, span, b')].map(item => getComputedStyle(item).color),
    marks:[...node.querySelectorAll('.idsChart-marker')].map(item => getComputedStyle(item).fill),
  }));
  expect(colors.marks).toHaveLength(4);
  for (const color of colors.text) expect(contrast(color, colors.surface), color).toBeGreaterThanOrEqual(4.5);
  for (const color of colors.marks) expect(contrast(color, colors.surface), color).toBeGreaterThanOrEqual(3);
});

test('Escape closes the tooltip before the dialog around the chart', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const dialog = page.getByRole('dialog', {name:'차트 대화상자'}), tooltip = dialog.locator('.idsChart-tooltip');
  const plot = dialog.getByRole('slider');
  for (const open of [() => plot.hover(), () => plot.press('Home'), () => plot.click()]) {
    await page.getByRole('button', {name:'차트 열기'}).click();
    await expect(dialog).toBeVisible();
    await open();
    await expect(tooltip).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tooltip).toHaveCount(0);
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.mouse.move(1, 1);
  }
});

test('a kept tooltip leaves with its item while scrolling and stays off paper', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const area = page.locator('#scroller > div'), tooltip = area.locator('.idsChart-tooltip');
  await area.getByRole('slider').press('End');
  // The top layer keeps it whole although the area cuts off everything else.
  await expect(tooltip).toBeVisible();
  expect(await tooltip.evaluate(node => node.matches(':popover-open'))).toBe(true);
  await area.evaluate(node => { node.scrollTop = 400; });
  await expect(tooltip).toBeHidden();
  await area.evaluate(node => { node.scrollTop = 0; });
  await expect(tooltip).toBeVisible();
  await page.emulateMedia({media:'print'});
  await expect(tooltip).toBeHidden();
});

test('labels never touch for any input from 320 to 1240 pixels', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  for (const width of [1240, 760, 360, 320]) {
    await page.setViewportSize({width, height:900});
    await expect.poll(() => labelProblems(page), {message:String(width)}).toEqual([]);
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    expect(scroll).toBeLessThanOrEqual(inner);
    // Every plot fills its card, also after the resize.
    const loose = await page.locator('.idsChart-plot').evaluateAll(nodes => nodes.filter(node => {
      const view = node.firstElementChild.viewBox.baseVal;
      return Math.abs(view.width - node.clientWidth) > 1;
    }).length);
    expect(loose).toBe(0);
  }
  await expect(page.locator('.idsChart-empty')).toHaveCount(2);
});

test('numbers show by the space between them, and a stack ends in its total', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const read = () => page.locator('#numbers [data-numbers]').evaluateAll(nodes => Object.fromEntries(nodes.map(node => {
    const texts = [...node.querySelectorAll('.idsChart-plot text')].filter(text => text.matches('.idsChart-value, .idsBarChart-inside') || text.textContent === '없음');
    const along = node.querySelector('[aria-orientation="vertical"]') ? 'y' : 'x';
    texts.sort((a, b) => a.getAttribute(along) - b.getAttribute(along));
    const inside = text => text.matches('.idsBarChart-inside');
    return [node.dataset.numbers, {ends:texts.filter(text => !inside(text)).map(text => text.textContent), parts:texts.filter(inside).length}];
  })));
  for (const [width, counts] of Object.entries({
    1240:{'세 항목':3, '묶음':8, '가는 묶음':8, '하나 없음':24, '누적 큰 수':4, '누적 53주':0},
    760:{'세 항목':3, '묶음':8, '가는 묶음':8, '하나 없음':24, '누적 큰 수':4, '누적 53주':0},
    360:{'세 항목':3, '묶음':0, '누적 큰 수':4, '누적 53주':0},
  })) {
    await page.setViewportSize({width:Number(width), height:900});
    await expect.poll(async () => {
      const charts = await read();
      return Object.fromEntries(Object.keys(counts).map(name => [name, charts[name].ends.length]));
    }, {message:width}).toEqual(counts);
    const charts = await read();
    expect(charts['가는 가로'].ends, width).toEqual(['12,345', '12,482', '12,619', '12,756']);
    // A missing value keeps its name and the zeros theirs, whatever the other numbers do.
    if (width === '760') expect(charts['하루'].ends).toEqual(['0', '0']);
    for (const orientation of ['vertical', 'horizontal']) {
      expect(charts['누적 끝 ' + orientation].ends, width).toEqual(['47', '40', '30', '0', '없음', '42']);
      expect([...charts['누적 증감 ' + orientation].ends].sort(), width).toEqual(['60', '-130', '15', '-45', '100', '-140', '15'].sort());
    }
  }
  // The total is read as the value of the axis, not as one of the series.
  const [total, muted] = await page.locator('[data-numbers="누적 끝 vertical"], #default').evaluateAll(nodes => nodes.map(node => getComputedStyle(node.querySelector('.idsChart-value')).fontWeight));
  expect(Number(total)).not.toBe(Number(muted));
});

// #203: jumps, a gap, a zero and a target line that crosses every kind of line.
test('markers sit on every kind of line and the name of a target stays off it', async ({page}, testInfo) => {
  await mount(page, testInfo);
  for (const width of [1240, 760, 360]) {
    await page.setViewportSize({width, height:900});
    const plots = page.locator('#curves .idsChart-plot');
    await expect(plots).toHaveCount(3);
    await expect.poll(() => plots.evaluateAll(nodes => nodes.every(node => Math.abs(node.firstElementChild.viewBox.baseVal.width - node.clientWidth) <= 1))).toBe(true);
    const charts = await plots.evaluateAll(nodes => nodes.map(node => {
      const line = node.querySelector('.idsLineChart-line'), length = line.getTotalLength(), count = Math.ceil(length * 2);
      const points = Array.from({length:count + 1}, (_, index) => line.getPointAtLength(length * index / count));
      const markers = [...node.querySelectorAll('g[data-series] .idsChart-marker')].map(mark => {
        const box = mark.getBBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
        return Math.min(...points.map(point => Math.hypot(point.x - x, point.y - y)));
      });
      const name = node.querySelector('.idsChart-referenceLabel')?.getBBox();
      return {
        markers, areas:node.querySelectorAll('.idsChart-area').length,
        covered:name ? points.filter(({x, y}) => x > name.x && x < name.x + name.width && y > name.y && y < name.y + name.height).length : 0,
      };
    }));
    for (const {markers, areas, covered} of charts) {
      expect(markers, String(width)).toHaveLength(7);
      expect(Math.max(...markers), String(width)).toBeLessThan(1);
      expect([areas, covered], String(width)).toEqual([2, 0]);
    }
  }
});

// #200: every place and alignment of the three charts, with a target line and names of two lengths.
test('a legend stays in its place, apart from the plot and inside the chart', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const read = () => page.locator('#legends > div > div > *').evaluateAll(charts => charts.map((root, index) => {
    const box = node => { const {left, right, top, bottom} = node.getBoundingClientRect(); return {left, right, top, bottom}; };
    const legend = root.querySelector('.idsChart-legend'), items = [...legend.children].map(box);
    return {
      kind:['bar', 'line', 'share'][index % 3], wanted:['top', 'bottom', 'right'][Math.floor(index / 9)], align:['start', 'center', 'end'][Math.floor(index / 3) % 3],
      place:root.dataset.legend, root:box(root), legend:box(legend), items, plot:box(root.querySelector('.idsChart-plot, .idsProportionBar-plot')),
      names:[...root.querySelectorAll('.idsChart-key, .idsLineChart-end')].map(node => node.textContent),
      marks:root.querySelectorAll('.idsChart-key svg').length,
    };
  }));
  for (const width of [1440, 760, 360, 320]) {
    await page.setViewportSize({width, height:900});
    // Below 300px of plot a list on the right moves under it.
    await expect.poll(async () => (await read()).every(({wanted, place}) => place === (wanted === 'right' && width < 400 ? 'bottom' : wanted)), {message:String(width)}).toBe(true);
    const charts = await read();
    expect(charts).toHaveLength(27);
    for (const {kind, align, place, root, legend, items, plot, names, marks} of charts) {
      const message = [kind, place, align, width].join(' ');
      if (place === 'top') expect(legend.bottom, message).toBeLessThanOrEqual(plot.top);
      if (place === 'bottom') expect(legend.top, message).toBeGreaterThanOrEqual(plot.bottom);
      if (place === 'right') {
        expect(legend.left, message).toBeGreaterThanOrEqual(plot.right);
        expect(plot.right - plot.left, message).toBeGreaterThanOrEqual(300);
      }
      items.forEach((item, index) => {
        for (const other of items.slice(index + 1)) expect(inside(item, other), message).toBe(false);
        expect(item.left >= root.left - 0.5 && item.right <= root.right + 0.5 && item.top >= root.top - 0.5 && item.bottom <= root.bottom + 0.5, message).toBe(true);
      });
      // Rows of a horizontal legend, or the one column of a list.
      const [low, high] = place === 'right' ? ['top', 'bottom'] : ['left', 'right'];
      const row = place === 'right' ? items : items.filter(item => Math.abs((item.top + item.bottom) - (items[0].top + items[0].bottom)) < 4);
      const before = Math.min(...row.map(item => item[low])) - legend[low], after = legend[high] - Math.max(...row.map(item => item[high]));
      if (align === 'start') expect(before, message).toBeLessThan(1);
      if (align === 'center') expect(Math.abs(before - after), message).toBeLessThan(1.5);
      if (align === 'end') expect(after, message).toBeLessThan(1);
      expect(new Set(names).size, message).toBe(names.length);
      expect(marks, message).toBeGreaterThanOrEqual(kind === 'bar' ? 2 : 4);
    }
    // Moving a legend from the top to the bottom keeps the height of the chart.
    const heights = place => charts.filter(chart => chart.wanted === place).map(({root}) => Math.round(root.bottom - root.top));
    expect(heights('top')).toEqual(heights('bottom'));
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    expect(scroll).toBeLessThanOrEqual(inner);
  }
});

test('a pie keeps its numbers inside the slices and in line, its legend in reach and every slice at 3:1', {tag:['@mobile','@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  for (const width of [1240, 390, 320]) {
    await page.setViewportSize({width, height:900});
    const pies = page.locator('#pies .idsPieChart-root');
    // Wait for ResizeObserver to move each legend before measuring the plot.
    // Two numbers beside each name leave the chart too little room sooner than one.
    const places = [0, 1, 2, 3].map(index => width === 1240 || (width === 390 && index < 2) ? 'right' : 'bottom');
    await expect.poll(() => pies.evaluateAll(roots => roots.map(root => root.dataset.legend))).toEqual(places);
    const charts = await pies.evaluateAll(roots => roots.map(root => {
      const box = node => { const {left, right, top, bottom, width, height} = node.getBoundingClientRect(); return {left, right, top, bottom, width, height}; };
      const context = Object.assign(document.createElement('canvas'), {width:1, height:1}).getContext('2d');
      const fill = node => {
        context.fillStyle = getComputedStyle(node).fill;
        context.fillRect(0, 0, 1, 1);
        return `rgb(${[...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ')})`;
      };
      const plot = root.querySelector('.idsChart-plot'), hole = root.querySelector('.idsPieChart-center');
      return {
        place:root.dataset.legend, root:box(root), plot:box(plot), legend:box(root.querySelector('.idsChart-legend')), overflow:root.scrollWidth - root.clientWidth,
        hole:hole && {box:box(hole), text:box(hole.firstElementChild)},
        keys:[...root.querySelectorAll('.idsChart-key')].map(key => [...key.children].map(box)),
        markers:[...root.querySelectorAll('.idsChart-plot .idsChart-marker')].filter(node => node.getClientRects().length).length,
        slices:[...root.querySelectorAll('g[data-item]')].map(item => {
          const slice = item.querySelector('.idsPieChart-slice'), label = item.querySelector('.idsPieChart-label'), text = label && box(label);
          // Every corner of the number is painted by its own slice.
          const at = (x, y) => slice.isPointInFill(new DOMPoint(x, y).matrixTransform(slice.getScreenCTM().inverse()));
          return {
            fill:fill(slice), number:label && fill(label), sealed:getComputedStyle(slice).stroke === getComputedStyle(slice).fill && getComputedStyle(slice).strokeWidth === '1px',
            holds:!text || [[text.left, text.top + 3], [text.right, text.top + 3], [text.left, text.bottom - 3], [text.right, text.bottom - 3]].every(([x, y]) => at(x, y)),
          };
        }),
      };
    }));
    const surface = await page.locator('#pies').evaluate(node => { const probe = document.createElement('i'); probe.style.color = 'var(--ids-surface-raised)'; node.append(probe); const {color} = getComputedStyle(probe); probe.remove(); return color; });
    expect(charts).toHaveLength(4);
    for (const [index, chart] of charts.entries()) {
      const name = `${width} ${index}`;
      expect(chart.overflow, name).toBeLessThanOrEqual(0);
      expect(chart.plot.width, name).toBeLessThanOrEqual(240);
      expect(Math.abs(chart.plot.width - chart.plot.height), name).toBeLessThan(1);
      if (chart.place === 'right') {
        expect(chart.legend.left, name).toBeGreaterThanOrEqual(chart.plot.right);
        expect(chart.plot.width, name).toBeGreaterThanOrEqual(180);
        for (let column = 2; column < chart.keys[0].length; column++) expect(new Set(chart.keys.map(key => Math.round(key[column].right))).size, name).toBe(1);
      } else expect(chart.legend.top, name).toBeGreaterThanOrEqual(chart.plot.bottom);
      for (const key of chart.keys) {
        const middles = key.map(({top, bottom}) => (top + bottom) / 2);
        expect(key, name).toHaveLength(index < 2 ? 3 : 4);
        expect(Math.max(...middles) - Math.min(...middles), name).toBeLessThan(2);
        expect(Math.max(...key.map(({height}) => height)), name).toBeLessThan(24);
      }
      expect(chart.markers, name).toBe(0);
      expect(new Set(chart.slices.map(slice => slice.fill)).size, name).toBe(chart.slices.length);
      expect(chart.slices.filter(slice => slice.number).length, name).toBeGreaterThanOrEqual(4);
      for (const slice of chart.slices) {
        expect(slice.holds, name).toBe(true);
        expect(slice.sealed, name).toBe(testInfo.project.use.colorScheme === 'dark');
        expect(contrast(slice.fill, surface), `${name} ${slice.fill}`).toBeGreaterThanOrEqual(3);
        if (slice.number) expect(contrast(slice.number, slice.fill), `${name} ${slice.fill}`).toBeGreaterThanOrEqual(4.5);
      }
      if (index > 1) expect(chart.hole.text.left >= chart.hole.box.left && chart.hole.text.right <= chart.hole.box.right, name).toBe(true);
      else expect(chart.hole, name).toBeNull();
    }
  }
});

/** Every label outside a pie with its line, both measured on the screen, and what they run into. */
const labelsOutside = page => page.locator('#outside .idsPieChart-root').evaluateAll(roots => roots.map(root => {
  const box = node => { const {left, right, top, bottom, width, height} = node.getBoundingClientRect(); return {left, right, top, bottom, width, height}; };
  const context = Object.assign(document.createElement('canvas'), {width:1, height:1}).getContext('2d');
  const srgb = color => {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return `rgb(${[...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ')})`;
  };
  const frame = box(root.querySelector('.idsChart-plot > svg')), center = {x:(frame.left + frame.right) / 2, y:(frame.top + frame.bottom) / 2};
  const away = ({x, y}) => Math.hypot(x - center.x, y - center.y);
  const slices = [...root.querySelectorAll('.idsPieChart-slice')], still = slices.filter(slice => !slice.closest('[data-active]'));
  // The farthest corner of the slices, without the one that grows.
  const radius = Math.max(...still.flatMap(slice => Array.from({length:60}, (_, step) => away(slice.getPointAtLength(slice.getTotalLength() * step / 60).matrixTransform(slice.getScreenCTM())))));
  const markers = [...root.querySelectorAll('.idsChart-plot .idsChart-marker')].filter(node => node.getClientRects().length).map(box);
  const labels = [...root.querySelectorAll('.idsPieChart-outside')].map(node => {
    const line = node.parentElement.querySelector('.idsPieChart-leader'), length = line.getTotalLength();
    return {
      text:node.textContent, item:node.parentElement.dataset.item, box:box(node), side:node.getAttribute('text-anchor'), color:srgb(getComputedStyle(node).fill), line:srgb(getComputedStyle(line).stroke),
      points:Array.from({length:Math.ceil(length) + 1}, (_, step) => line.getPointAtLength(Math.min(step, length)).matrixTransform(line.getScreenCTM())),
    };
  });
  const problems = [], within = ({x, y}, area, space) => x > area.left - space && x < area.right + space && y > area.top - space && y < area.bottom + space;
  for (const [index, label] of labels.entries()) {
    const {left, right, top, bottom} = label.box, corners = [left, right].flatMap(x => [top + 3, bottom - 3].map(y => ({x, y})));
    if (left < frame.left - 1 || right > frame.right + 1 || top < frame.top - 1 || bottom > frame.bottom + 1) problems.push(`${label.text} is cut`);
    // A chosen slice is 4px larger.
    if (corners.some(corner => away(corner) < radius + 4)) problems.push(`${label.text} on the circle`);
    if (label.points.some(point => away(point) < radius - 1)) problems.push(`line of ${label.text} on the circle`);
    if (markers.some(marker => corners.some(corner => within(corner, marker, 0)) || label.points.some(point => within(point, marker, 0)))) problems.push(`${label.text} on a marker`);
    for (const other of labels) if (other !== label && label.points.some(point => within(point, {...other.box, top:other.box.top + 3, bottom:other.box.bottom - 3}, 0))) problems.push(`line of ${label.text} on ${other.text}`);
    for (const other of labels.slice(index + 1)) if (label.points.some(a => other.points.some(b => Math.hypot(a.x - b.x, a.y - b.y) < 1))) problems.push(`lines of ${label.text} and ${other.text}`);
  }
  return {name:root.id.slice(8), place:root.dataset.legend, radius, labels, problems, markers:markers.length, overflow:root.scrollWidth - root.clientWidth, written:root.querySelectorAll('.idsPieChart-label').length};
}));
const shown = charts => Object.fromEntries(charts.map(({name, labels}) => [name, labels.map(({text}) => text)]));

test('labels outside a pie stay clear of each other, the slices and the markers, and are read on a card', {tag:['@mobile','@theme']}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const surface = await page.locator('#outside').evaluate(node => getComputedStyle(node).backgroundColor);
  const five = ['홈페이지 44%', '전화 25%', '이메일 18%', '방문 9%', '기타 4%'];
  for (const width of [1240, 760, 390, 360, 320]) {
    await page.setViewportSize({width, height:900});
    // The labels answer to the width of their own chart, which is measured after the resize.
    if (width >= 360) await expect.poll(async () => shown(await labelsOutside(page)).pie, {message:String(width)}).toEqual(five);
    await expect.poll(async () => (await labelsOutside(page)).flatMap(({name, problems}) => problems.map(problem => `${name}: ${problem}`)), {message:String(width)}).toEqual([]);
    const charts = await labelsOutside(page), texts = shown(charts);
    for (const {name, labels, overflow, written, radius} of charts) {
      expect(overflow, `${width} ${name}`).toBeLessThanOrEqual(0);
      if (labels.length) {
        expect(written, `${width} ${name}`).toBe(0);
        expect(radius, `${width} ${name}`).toBeGreaterThanOrEqual(35);
      }
      // One column on either side, which ends or starts at the same place.
      for (const [side, edge] of [['start', 'left'], ['end', 'right']]) {
        const edges = labels.filter(label => label.side === side).map(label => label.box[edge]);
        if (edges.length) expect(Math.max(...edges) - Math.min(...edges), `${width} ${name}`).toBeLessThan(1.5);
      }
      for (const {text, item, color, line} of labels) {
        expect(contrast(color, surface), `${width} ${name} ${text}`).toBeGreaterThanOrEqual(4.5);
        // The colors after the fifth come from the app.
        if (item < 'p5') expect(contrast(line, surface), `${width} ${name} ${text}`).toBeGreaterThanOrEqual(3);
      }
    }
    if (width < 360) continue;
    expect(texts.donut, String(width)).toEqual(five);
    expect(texts.chosen, String(width)).toEqual(['91건', '52건', '37건', '18건', '9건']);
    expect(texts.whole, String(width)).toEqual(['홈페이지 100%']);
    expect(charts.find(({name}) => name === 'markers').markers, String(width)).toBe(4);
    // The largest shares keep their label where there is no room for all.
    for (const [name, large] of [['eight', 5], ['tiny', 1]]) expect(texts[name].slice(0, large), `${width} ${name}`).toEqual({eight:['홈페이지 40%', '전화 23%', '이메일 16%', '방문 8%', '기타 4%'], tiny:['홈페이지 56%']}[name]);
    if (width >= 760) expect(texts.eight).toHaveLength(8);
  }
});

test('labels outside move inside a narrow pie once, without going back and forth', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const places = await page.evaluate(async () => {
    const section = document.getElementById('outside'), chart = document.getElementById('outside-pie'), found = [];
    const frames = async count => { while (count--) await new Promise(requestAnimationFrame); };
    const read = () => ({outside:chart.querySelectorAll('.idsPieChart-outside').length, html:chart.innerHTML, size:chart.querySelector('svg').getBoundingClientRect().width});
    section.style.boxSizing = 'content-box';
    for (const width of [...Array.from({length:61}, (_, step) => 460 - 4 * step), ...Array.from({length:61}, (_, step) => 220 + 4 * step)]) {
      section.style.width = `${width}px`;
      await frames(4);
      const first = read();
      await frames(4);
      found.push({width, outside:first.outside, size:first.size, steady:read().html === first.html});
    }
    return found;
  });
  expect(places.filter(({steady}) => !steady)).toEqual([]);
  const down = places.slice(0, 61), up = places.slice(61);
  for (const way of [down, up]) expect(way.filter(({outside}, index) => index && outside !== way[index - 1].outside)).toHaveLength(1);
  // The same width gives the same place from either side.
  expect(up.map(({outside}) => outside)).toEqual(down.map(({outside}) => outside).reverse());
  expect(new Set(places.map(({outside}) => outside))).toEqual(new Set([5, 0]));
  for (const {width, size} of places) expect(size, String(width)).toBeLessThanOrEqual(width + 1);
  // A card on a phone of 360px keeps the names outside, and one much narrower uses its whole width for the circle.
  expect(down.find(({width}) => width === 300).outside).toBe(5);
  expect(down.at(-1)).toMatchObject({width:220, outside:0, size:220});
});

test('labels outside come back in a parent as wide as its content, and count the padding of the chart', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const read = await page.evaluate(async () => {
    const section = document.getElementById('outside'), charts = section.firstElementChild, found = {};
    const frames = async count => { while (count--) await new Promise(requestAnimationFrame); };
    const measure = name => {
      const root = document.getElementById(`outside-${name}`), slices = [...root.querySelectorAll('.idsPieChart-slice')].map(node => node.getBBox());
      return {labels:root.querySelectorAll('.idsPieChart-outside').length, legend:root.dataset.legend, height:Math.round(root.querySelector('.idsChart-plot > svg').getBoundingClientRect().height),
        circle:Math.max(...slices.map(box => box.y + box.height)) - Math.min(...slices.map(box => box.y))};
    };
    section.style.boxSizing = 'content-box';
    // Every chart is as wide as its content.
    charts.style.justifyItems = 'center';
    for (const width of [640, 160, 640]) {
      section.style.width = `${width}px`;
      await frames(6);
      (found.fit ??= []).push(['pie', 'markers', 'list'].map(measure));
    }
    charts.style.justifyItems = '';
    section.style.width = '300px';
    for (const padding of [0, 16, 32, 48]) {
      document.getElementById('outside-pie').style.padding = `0 ${padding}px`;
      await frames(6);
      (found.padding ??= []).push(measure('pie'));
    }
    return found;
  });
  const [wide, narrow, again] = read.fit;
  expect(wide.map(({labels, height}) => [labels, height])).toEqual(Array(3).fill([5, 240]));
  expect(narrow.map(({labels}) => labels)).toEqual([0, 0, 0]);
  expect([wide[2].legend, narrow[2].legend]).toEqual(['right', 'bottom']);
  expect(again).toEqual(wide);
  expect(read.padding.map(({labels}) => labels)).toEqual([5, 5, 0, 0]);
  for (const {circle} of read.padding) expect(circle).toBeGreaterThanOrEqual(72);
});

test('pointing at a label outside reads its slice', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const chart = page.locator('#outside-pie'), labels = chart.locator('.idsPieChart-outside');
  await chart.scrollIntoViewIfNeeded();
  await expect(labels).toHaveCount(5);
  const boxes = await labels.evaluateAll(nodes => nodes.map(node => { const {x, y, width, height} = node.getBoundingClientRect(); return [node.textContent.split(' ')[0], x + width / 2, y + height / 2]; }));
  for (const [name, x, y] of boxes) {
    await page.mouse.move(x, y);
    await expect(chart.locator('.idsChart-tooltip')).toContainText(name);
  }
  // A press keeps it, as on the slice itself.
  const [name, x, y] = boxes[1];
  await page.mouse.click(x, y);
  await page.mouse.move(1, 1);
  await expect(chart.locator('g[data-active]')).toHaveAttribute('data-item', 'p1');
  await expect(chart.locator('.idsChart-tooltip')).toContainText(name);
});

test('choosing a slice moves no label outside, and the text of an app stays on its slice', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const plot = page.locator('#outside-pie .idsChart-plot'), read = () => plot.evaluate(node => [node.getBoundingClientRect().width, node.getBoundingClientRect().height,
    ...[...node.querySelectorAll('.idsPieChart-leader, .idsPieChart-outside')].map(mark => ['d', 'x', 'y'].map(name => mark.getAttribute(name)).join())]);
  await expect(plot.locator('.idsPieChart-outside')).toHaveCount(5);
  const before = await read();
  await plot.focus();
  for (const text of ['홈페이지', '전화', '이메일', '방문', '기타']) {
    await page.keyboard.press(text === '홈페이지' ? 'Home' : 'ArrowRight');
    await expect(page.locator('#outside-pie .idsChart-tooltip')).toContainText(text);
    expect(await read()).toEqual(before);
  }
  // Only the labels change. An empty text leaves its label out, and a long one that does not fit too.
  const written = page.locator('#written .idsPieChart-root');
  await expect(written.locator('.idsPieChart-label')).toHaveText(['홈페이지 51%']);
  await expect(written.locator('.idsPieChart-number')).toHaveText(['91', '50.6%', '52', '28.9%', '37', '20.6%']);
  await expect(written.locator('.idsPieChart-leader')).toHaveCount(0);
  const [slice, number] = await written.locator('g[data-item="web"]').evaluate(item => {
    const context = Object.assign(document.createElement('canvas'), {width:1, height:1}).getContext('2d');
    return ['.idsPieChart-slice', '.idsPieChart-label'].map(part => {
      context.fillStyle = getComputedStyle(item.querySelector(part)).fill;
      context.fillRect(0, 0, 1, 1);
      return `rgb(${[...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ')})`;
    });
  });
  expect(contrast(slice, number)).toBeGreaterThanOrEqual(4.5);
});

test('pointing around a pie follows the slices and moves nothing', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const donut = page.locator('#pies .idsPieChart-root').nth(2), plot = donut.locator('.idsChart-plot'), tooltip = donut.locator('.idsChart-tooltip');
  await plot.scrollIntoViewIfNeeded();
  const box = await plot.boundingBox(), at = (x, y) => page.mouse.move(box.x + box.width / 2 + x, box.y + box.height / 2 + y);
  for (const [x, y, text] of [[80, 0, '홈페이지'], [-40, 70, '전화'], [-80, -20, '이메일'], [-20, -80, '방문']]) {
    await at(x, y);
    await expect(tooltip).toContainText(text);
    expect(await tooltip.evaluate(node => node.matches(':popover-open'))).toBe(true);
    expect(await plot.boundingBox()).toEqual(box);
  }
  await at(0, 0);
  await expect(tooltip).toHaveCount(0);
  await at(80, 0);
  await page.mouse.down(); await page.mouse.up();
  await page.mouse.move(1, 1);
  await expect(tooltip).toContainText('91건 · 46%');
});

// Measure the outer arc itself, not the SVG frame, which also reserves room for selection.
const slicePaint = plot => plot.evaluate(async node => {
  const slices = [...node.querySelectorAll('.idsPieChart-slice')];
  await Promise.all(node.getAnimations({subtree:true}).map(animation => animation.finished.catch(() => {})));
  const context = document.createElement('canvas').getContext('2d');
  const rgb = el => {
    context.fillStyle = getComputedStyle(el).fill;
    context.fillRect(0, 0, 1, 1);
    return `rgb(${[...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(', ')})`;
  };
  return slices.map(slice => {
    const {width, height} = slice.ownerSVGElement.viewBox.baseVal, start = slice.getPointAtLength(0);
    const label = slice.parentElement.querySelector('.idsPieChart-label');
    return {d:slice.getAttribute('d'), startX:start.x - width/2, radius:Math.round(Math.hypot(start.x - width/2, start.y - height/2)),
      fill:rgb(slice), text:label && rgb(label)};
  });
});

function expectMixed(fill, original, surface) {
  const rgb = value => value.match(/\d+/g).map(Number);
  rgb(fill).forEach((channel, i) => {
    expect(Math.abs(channel - (rgb(original)[i] + rgb(surface)[i]) / 2)).toBeLessThanOrEqual(0.51);
  });
}

test('hover mixes the other slices with the card and leaves a different selection expanded', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  for (const index of [0, 2]) {
    const plot = page.locator('#pies .idsChart-plot').nth(index);
    await plot.scrollIntoViewIfNeeded();
    const box = await plot.boundingBox(), x = box.x + box.width/2, y = box.y + box.height/2;
    const before = await slicePaint(plot);
    const surface = await page.locator('#pies').evaluate(node => getComputedStyle(node).backgroundColor);
    const hover = async (i, baseline) => {
      const after = await slicePaint(plot);
      expect(after.map(s => s.d)).toEqual(baseline.map(s => s.d));
      expect(after[i]).toEqual(baseline[i]);
      after.forEach((slice, j) => {
        if (j !== i) expectMixed(slice.fill, baseline[j].fill, surface);
        if (slice.text) expect(contrast(slice.text, slice.fill)).toBeGreaterThanOrEqual(4.5);
      });
    };
    await page.mouse.move(x + 96, y);
    await expect(plot).toHaveAttribute('aria-valuetext', /^홈페이지/);
    await hover(0, before);
    await page.mouse.click(x + 96, y);
    const picked = await slicePaint(plot);
    expect(picked[0].radius).toBe(before[0].radius + 4);
    // On a dark surface the two touching 1px strokes must also clear one another.
    const overlap = testInfo.project.use.colorScheme === 'dark' ? 1 : 0;
    expect(picked[0].startX - before[0].startX - overlap).toBeCloseTo(2);
    expect(picked.slice(1)).toEqual(before.slice(1));
    await page.mouse.move(x - 48, y + 84);
    await expect(plot).toHaveAttribute('aria-valuetext', /^전화/);
    await hover(1, picked);
    await page.mouse.move(1, 1);
    expect(await slicePaint(plot)).toEqual(picked);
    await page.mouse.click(x + 96, y);
    await page.mouse.move(1, 1);
    expect(await slicePaint(plot)).toEqual(before);
  }
});

test('pie hover uses custom paint and obeys print, forced colors and motion settings', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const plot = page.locator('#custom-pie .idsChart-plot');
  await plot.scrollIntoViewIfNeeded();
  const before = await slicePaint(plot), box = await plot.boundingBox();
  await page.mouse.move(box.x + box.width/2 + 60, box.y + box.height/2);
  const after = await slicePaint(plot);
  expect(after[0]).toEqual(before[0]);
  expectMixed(after[1].fill, before[1].fill, 'rgb(220, 242, 238)');
  for (const slice of [...before, ...after]) expect(contrast(slice.text, slice.fill)).toBeGreaterThanOrEqual(4.5);
  await expect(plot.locator('.idsPieChart-slice').last()).toHaveCSS('transition-duration','0s');
  await page.emulateMedia({media:'print'});
  expect((await slicePaint(plot)).map(s => s.fill)).toEqual(before.map(s => s.fill));
  await page.emulateMedia({media:'screen', forcedColors:'active'});
  const highlight = await plot.evaluate(node => {
    const probe = document.createElement('i');
    probe.style.cssText = 'color:Highlight;forced-color-adjust:none';
    node.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(plot.locator('.idsPieChart-slice').first()).toHaveCSS('fill',highlight);
});

test('outside pie labels follow the pointer without moving shapes or changing the selection', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  for (const name of ['pie','donut','whole']) {
    const plot = page.locator('#outside-' + name + ' .idsChart-plot');
    await plot.scrollIntoViewIfNeeded();
    await page.mouse.move(1, 1);
    const positions = () => plot.locator('.idsPieChart-leader, .idsPieChart-outside').evaluateAll(marks =>
      marks.map(mark => ['d','x','y'].map(key => mark.getAttribute(key))));
    const still = await slicePaint(plot), labels = await positions();
    const point = async index => {
      const box = await plot.locator('.idsPieChart-outside').nth(index).boundingBox();
      await page.mouse.move(box.x + box.width/2, box.y + box.height/2);
    };
    await point(0);
    await expect(plot.locator('[data-active]')).toHaveAttribute('data-item','p0');
    const hover = await slicePaint(plot);
    expect(hover[0]).toEqual(still[0]);
    expect(hover.map(s => s.d)).toEqual(still.map(s => s.d));
    expect(await positions()).toEqual(labels);
    if (name === 'whole') continue;
    expect(hover[1].fill).not.toBe(still[1].fill);
    await expect(plot.locator('.idsPieChart-slice').nth(1)).toHaveCSS('transition-duration','0.15s');
    await page.mouse.down(); await page.mouse.up();
    const selected = await slicePaint(plot);
    await point(1);
    const next = await slicePaint(plot);
    expect(next[1].fill).toEqual(still[1].fill);
    expect(next.map(s => s.d)).toEqual(selected.map(s => s.d));
    expect(await positions()).toEqual(labels);
    await page.mouse.move(1, 1);
    expect(await slicePaint(plot)).toEqual(selected);
    await plot.press('Escape');
  }
});

test('pie and donut outlines contrast with the card and leave tiny slices visible', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const edges = page.locator('#pie-edges');
  const card = await edges.evaluate(node => getComputedStyle(node).backgroundColor);
  for (const plot of await edges.locator('.idsChart-plot').all()) {
    const slices = await plot.locator('.idsPieChart-slice').evaluateAll(nodes => nodes.map(node => {
      const {stroke, strokeWidth} = getComputedStyle(node);
      return {id:node.parentElement.dataset.item, stroke, strokeWidth, length:node.getTotalLength()};
    }));
    expect(slices).toHaveLength(5);
    for (const {id, stroke, strokeWidth, length} of slices) {
      expect(length).toBeGreaterThan(0);
      expect(strokeWidth).toBe(id === '4' ? '0px' : '1px');
      if (id !== '4') expect(contrast(stroke, card)).toBeGreaterThanOrEqual(3);
    }
  }
  await page.emulateMedia({forcedColors:'active'});
  for (const slice of await edges.locator('.idsPieChart-slice').all()) await expect(slice).toHaveCSS('stroke-width', '2px');
});

test('a tap grows only the selected outer arc without a tooltip or motion', {tag:['@mobile','@mobile-only']}, async ({page}, testInfo) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await mount(page, testInfo);
  const plot = page.locator('#pie-edges .idsChart-plot').last();
  await plot.scrollIntoViewIfNeeded();
  const box = await plot.boundingBox(), tap = () => page.touchscreen.tap(box.x + box.width/2 + 85, box.y + box.height/2);
  const before = await slicePaint(plot);
  await tap();
  expect(await plot.evaluate(node => node.getAnimations({subtree:true}).length)).toBe(0);
  await expect.poll(async () => (await slicePaint(plot))[0].radius).toBe(before[0].radius + 4);
  expect((await slicePaint(plot)).map(s => s.fill)).toEqual(before.map(s => s.fill));
  await expect(page.locator('#pie-edges .idsChart-tooltip')).toHaveCount(0);
  await tap();
  await expect.poll(() => slicePaint(plot)).toEqual(before);
});

test('the fifth part of a bar is as quiet as the fifth slice, also without a legend', {tag:'@theme'}, async ({page}, testInfo) => {
  await mount(page, testInfo);
  const muted = testInfo.project.use.colorScheme === 'dark' ? 'rgb(102, 119, 145)' : 'rgb(134, 142, 157)';
  const fills = selector => page.locator(selector).evaluateAll(nodes => nodes.map(node => getComputedStyle(node).fill));
  for (const chart of [1, 2].map(index => `#five > div > :nth-child(${index})`)) {
    const segments = await fills(`${chart} .idsProportionBar-segment`);
    expect(new Set(segments).size, chart).toBe(5);
    expect(segments[4], chart).toBe(muted);
    expect(await fills(`${chart} .idsProportionBar-plot .idsChart-marker`), chart).toEqual(segments);
    await page.locator(`${chart} .idsProportionBar-plot`).scrollIntoViewIfNeeded();
    const box = await page.locator(`${chart} .idsProportionBar-plot`).boundingBox();
    await page.mouse.move(box.x + box.width - 3, box.y + 4);
    expect(await fills(`${chart} .idsChart-tooltip .idsChart-marker`), chart).toEqual([muted]);
    await page.mouse.move(1, 1);
  }
  expect((await fills('#five > div > :nth-child(2) .idsChart-legend .idsChart-marker'))[4]).toBe(muted);
  expect((await fills('#five .idsPieChart-slice'))[4]).toBe(muted);
});

test('a list on the right drops the dot between two numbers, which a legend above or below keeps', async ({page}, testInfo) => {
  await mount(page, testInfo);
  const chart = index => page.locator('#five .idsPieChart-root').nth(index);
  const dots = index => chart(index).locator('.idsPieChart-number + .idsPieChart-number').evaluateAll(nodes => [...new Set(nodes.map(node => getComputedStyle(node, '::before').content))]);
  await expect(chart(0)).toHaveAttribute('data-legend', 'top');
  expect(await dots(0)).toEqual(['"· "']);
  await expect(chart(1)).toHaveAttribute('data-legend', 'right');
  expect(await dots(1)).toEqual(['none']);
  await page.setViewportSize({width:360, height:900});
  await expect(chart(1)).toHaveAttribute('data-legend', 'bottom');
  expect(await dots(1)).toEqual(['"· "']);
});

test('forced colors keep bars, lines, segments and trends visible', async ({page}, testInfo) => {
  await page.emulateMedia({forcedColors:'active'});
  await mount(page, testInfo);
  const canvas = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.cssText = 'forced-color-adjust:none;background-color:Canvas';
    return getComputedStyle(probe).backgroundColor;
  });
  const paint = (selector, property) => page.locator(selector).first().evaluate((node, name) => getComputedStyle(node)[name], property);
  for (const [selector, property] of [
    ['#default .idsBarChart-outline', 'stroke'], ['#channels .idsLineChart-line', 'stroke'], ['#rate .idsChart-reference', 'stroke'],
    ['#share .idsProportionBar-segment', 'fill'], ['#pies .idsPieChart-slice', 'fill'], ['#spark .idsSparkline-line', 'stroke'], ['#marker .idsChart-marker', 'fill'],
  ]) expect(await paint(selector, property), selector).not.toBe(canvas);
  expect(new Set(await page.locator('#five :is(.idsProportionBar-segment, .idsChart-marker)').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).fill))).size).toBe(1);
  await expect(page.locator('#default .idsBarChart-bar[data-series] .idsBarChart-outline:visible')).toHaveCount(8);
  await page.locator('#default .idsChart-plot').hover();
  const tooltip = page.locator('#default .idsChart-tooltip');
  const [background, text, edge] = await tooltip.evaluate(node => [getComputedStyle(node).backgroundColor, getComputedStyle(node.querySelector('b')).color, getComputedStyle(node).borderTopColor]);
  expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  expect(edge).not.toBe(background);
  await expect(tooltip.locator('.idsBarChart-outline:visible')).toHaveCount(2);
  await page.mouse.move(1, 1);
  // Slices of one color stay apart by a line, and the markers that are hidden otherwise come back.
  const pie = page.locator('#pies .idsPieChart-root').first(), edges = await pie.locator('.idsPieChart-slice').evaluateAll(nodes => nodes.map(node => [getComputedStyle(node).stroke, getComputedStyle(node).strokeWidth]));
  expect(edges).toEqual(Array(4).fill([canvas, '2px']));
  await expect(pie.locator('.idsChart-plot .idsChart-marker:visible')).toHaveCount(4);
  const [frame, ...markers] = await pie.locator('.idsPieChart-frame, .idsPieChart-frame .idsChart-marker').evaluateAll(nodes => nodes.map(node => { const {left, right, top, bottom} = node.getBoundingClientRect(); return {left, right, top, bottom}; }));
  for (const marker of markers) expect(marker.left >= frame.left && marker.right <= frame.right && marker.top >= frame.top && marker.bottom <= frame.bottom).toBe(true);
  // Lines to the labels outside leave room for those markers and have the color of text.
  const ink = await page.evaluate(() => { const probe = document.body.appendChild(document.createElement('i')); probe.style.cssText = 'forced-color-adjust:none;color:CanvasText'; return getComputedStyle(probe).color; });
  for (const width of [1240, 360]) {
    await page.setViewportSize({width, height:900});
    await expect.poll(async () => (await labelsOutside(page)).flatMap(({name, problems}) => problems.map(problem => `${name}: ${problem}`)), {message:String(width)}).toEqual([]);
    const outside = (await labelsOutside(page)).find(({name}) => name === 'pie');
    expect(outside.markers, String(width)).toBe(4);
    expect(outside.labels, String(width)).toHaveLength(5);
    expect([...new Set(outside.labels.flatMap(({color, line}) => [color, line]))], String(width)).toEqual([ink]);
  }
  await page.setViewportSize({width:1440, height:1000});
  // Four series of one color differ by a pattern, which the legend repeats.
  await expect(page.locator('#default .idsBarChart-pattern')).toHaveCount(0);
  for (const scope of ['.idsBarChart-bar[data-series]', '.idsChart-key .idsBarChart-bar']) {
    const looks = await page.locator(`#bar-channels ${scope}`).evaluateAll(nodes => nodes.slice(0, 4).map(node => {
      const pattern = node.querySelector('.idsBarChart-pattern');
      if (!pattern) return 'solid';
      const {width, height} = pattern.getBoundingClientRect(), tile = document.querySelector(getComputedStyle(pattern).fill.match(/#[\w-]+/)[0]);
      return width && height ? tile.querySelector('path').getAttribute('d') : 'hidden';
    }));
    expect(new Set(looks).size, scope).toBe(4);
    expect(looks, scope).not.toContain('hidden');
  }
  // Colors of the app give way too.
  for (const [index, mark, property] of [[1, '.idsBarChart-bar[data-tone="emphasis"] .idsBarChart-fill', 'fill'], [2, '.idsLineChart-line', 'stroke'], [3, '.idsProportionBar-segment', 'fill']]) {
    const colors = await page.locator(`#given > div > :nth-child(${index}) ${mark}`).evaluateAll((nodes, name) => nodes.map(node => getComputedStyle(node)[name]), property);
    expect([...new Set(colors)]).toEqual([text]);
  }
  expect(await paint('#themed .idsChart-area', 'fill')).toBe(canvas);
  // 52 pairs of bars are too thin for outlines on a phone, so the two series differ by fill.
  await page.setViewportSize({width:360, height:900});
  await expect(page.locator('#bar-year .idsBarChart-outline:visible')).toHaveCount(0);
  const [muted, emphasis] = await page.locator('#bar-year .idsBarChart-bar[data-series] .idsBarChart-fill').evaluateAll(nodes => nodes.slice(0, 2).map(node => getComputedStyle(node).fill));
  expect(muted).not.toBe(emphasis);
  expect(muted).not.toBe(canvas);
});
