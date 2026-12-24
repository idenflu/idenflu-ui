const { test, expect } = require('@playwright/test');
const { addPackageStyles } = require('./package-styles.cjs');
const { React, C, h, renderToStaticMarkup } = require('./fixtures/package-style-cases.cjs');

// #140: the shape components with styles.css alone, as an app without the docs CSS uses them.
const shapes = { ring:'RingSpinner', dual:'DualRingSpinner', dots:'DotsSpinner', bars:'BarsSpinner' };
const heights = { sm:16, md:24, lg:32, xl:48 };
// Values far above every limit, so each size is measured at its largest supported look.
const largest = {
  RingSpinner:{thickness:1000, arcLength:1000},
  DualRingSpinner:{thickness:1000, gap:1000, track:true},
  DotsSpinner:{count:1000, dotSize:1000, gap:1000, animation:'bounce'},
  BarsSpinner:{count:1000, barWidth:1000, gap:1000, radius:1000},
};

async function mount(page, testInfo, content) {
  await page.goto('/tests/fixtures/blank.html');
  await page.setContent(`<!doctype html><html lang="ko"><head><style>body{margin:16px;font:18px/1.6 Georgia,serif}</style></head><body>${renderToStaticMarkup(content)}</body></html>`);
  await addPackageStyles(page);
  await page.locator('html').evaluate((element, theme) => { element.dataset.theme = theme; }, testInfo.project.use.colorScheme);
}
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const box = locator => locator.evaluate(node => { const {width, height} = node.getBoundingClientRect(); return {width, height}; });

test('shape components match Spinner in size, position and paint', {tag:['@theme','@mobile']}, async ({page}, testInfo) => {
  await mount(page, testInfo, h(React.Fragment, null, ...Object.entries(shapes).flatMap(([variant, name]) => Object.keys(heights).map(size =>
    h('p', {key:`${variant}-${size}`, 'data-case':`${variant}-${size}`}, '가', h(C.Spinner, {variant, size}), h(C[name], {size}), '나')))));
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const [variant, name] of Object.entries(shapes)) for (const [size, height] of Object.entries(heights)) {
    const measured = await page.locator(`[data-case="${variant}-${size}"] > .idsSpinner-root`).evaluateAll(nodes => nodes.map(node => {
      const {top, width, height} = node.getBoundingClientRect();
      const part = node.querySelector('.idsSpinner-arc, .idsSpinner-mark');
      const {stroke, strokeDasharray, strokeDashoffset, backgroundColor, borderRadius} = getComputedStyle(part);
      return {top, width, height, partWidth:part.getBoundingClientRect().width, stroke, strokeDasharray, strokeDashoffset, backgroundColor, borderRadius};
    }));
    expect(measured[1], `${name} ${size}`).toEqual(measured[0]);
    expect(measured[1]).toMatchObject({height, width:height + (variant === 'dots' || variant === 'bars' ? 8 : 0)});
  }
});

test('the largest options stay inside the spinner and a 320px screen', {tag:['@theme','@mobile']}, async ({page}, testInfo) => {
  await page.setViewportSize({width:320, height:740});
  await mount(page, testInfo, h(React.Fragment, null, ...Object.entries(largest).flatMap(([name, props]) => Object.keys(heights).map(size =>
    h('div', {key:`${name}-${size}`, 'data-case':`${name}-${size}`}, h(C[name], {...props, size}))))));
  for (const name of Object.keys(largest)) for (const [size, height] of Object.entries(heights)) {
    const root = page.locator(`[data-case="${name}-${size}"] > .idsSpinner-root`);
    const marks = name === 'DotsSpinner' || name === 'BarsSpinner';
    const measured = await box(root);
    expect(measured.height, `${name} ${size}`).toBe(height);
    if (marks) {
      await expect(root.locator('.idsSpinner-mark')).toHaveCount(8);
      expect(measured.width).toBeCloseTo(height * 5, 0);
    } else expect(measured.width).toBe(height);
    // Sample the whole cycle: neither the row nor a bouncing dot leaves the reserved box.
    const outside = await root.evaluate(node => {
      const animations = node.getAnimations({subtree:true});
      animations.forEach(animation => animation.pause());
      const bounds = node.getBoundingClientRect();
      let furthest = 0;
      for (let time = 0; time < 1000; time += 50) {
        animations.forEach(animation => { animation.currentTime = time; });
        for (const mark of node.querySelectorAll('.idsSpinner-mark')) {
          const part = mark.getBoundingClientRect();
          furthest = Math.max(furthest, bounds.top - part.top, part.bottom - bounds.bottom, bounds.left - part.left, part.right - bounds.right);
        }
      }
      return furthest;
    });
    expect(outside, `${name} ${size}`).toBeLessThan(0.1);
  }
  expect(await noOverflow(page)).toBe(true);
});

test('shape options change the drawing, and reduced motion keeps every mark visible', async ({page}, testInfo) => {
  await mount(page, testInfo, h(React.Fragment, null,
    h(C.RingSpinner, {size:'lg', arcLength:34, thickness:2, track:false}),
    h(C.DualRingSpinner, {size:'lg', gap:4, track:true}),
    h(C.DotsSpinner, {size:'lg', count:5, dotSize:4, gap:6, animation:'bounce', speed:900}),
    h(C.BarsSpinner, {size:'lg', count:5, barWidth:3, gap:2, radius:0}),
  ));
  const arcs = page.locator('.idsSpinner-ring .idsSpinner-arc');
  const lengths = await arcs.evaluate(node => {
    const motion = node.getAnimations()[0];
    motion.pause();
    return [0, 500].map(time => { motion.currentTime = time; return parseFloat(getComputedStyle(node).strokeDasharray); });
  });
  expect(lengths[0]).toBeCloseTo(9, 1);
  expect(lengths[1]).toBeCloseTo(34, 1);
  await expect(page.locator('.idsSpinner-ring .idsSpinner-track')).toHaveCount(0);
  await expect(page.locator('.idsSpinner-dual .idsSpinner-track')).toHaveCount(1);

  const dots = page.locator('.idsSpinner-dots .idsSpinner-mark');
  await expect(dots).toHaveCount(5);
  await expect(dots.first()).toHaveCSS('animation-name', 'ids-motion-spinner-bounce');
  expect(await dots.evaluateAll(nodes => nodes.every(node => parseFloat(getComputedStyle(node).animationDelay) < 0))).toBe(true);
  const bars = page.locator('.idsSpinner-bars .idsSpinner-mark');
  await expect(bars.first()).toHaveCSS('width', '3px');
  await expect(bars.first()).toHaveCSS('border-top-left-radius', '0px');
  expect((await box(page.locator('.idsSpinner-dots'))).width).toBe(44);
  // A narrower row keeps the default footprint.
  expect((await box(page.locator('.idsSpinner-bars'))).width).toBe(40);

  await page.emulateMedia({reducedMotion:'reduce'});
  for (const node of await page.locator('.idsSpinner-wheel, .idsSpinner-arc, .idsSpinner-mark').all()) await expect(node).toHaveCSS('animation-name', 'none');
  for (const mark of await page.locator('.idsSpinner-mark').all()) {
    await expect(mark).toHaveCSS('opacity', '1');
    await expect(mark).toHaveCSS('transform', 'none');
  }

  await page.emulateMedia({reducedMotion:'reduce', forcedColors:'active'});
  const colors = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.forcedColorAdjust = 'none';
    const read = color => { probe.style.color = color; return getComputedStyle(probe).color; };
    const system = {text:read('CanvasText'), track:read('GrayText')};
    probe.remove();
    return system;
  });
  for (const mark of await page.locator('.idsSpinner-mark').all()) await expect(mark).toHaveCSS('background-color', colors.text);
  for (const arc of await page.locator('.idsSpinner-arc').all()) await expect(arc).toHaveCSS('stroke', colors.text);
  await expect(page.locator('.idsSpinner-dual .idsSpinner-track')).toHaveCSS('stroke', colors.track);
});

test('a delayed shape reserves its customized size and is announced once shown', async ({page}, testInfo) => {
  await mount(page, testInfo, h(React.Fragment, null, ...Object.values(shapes).map(name =>
    h('div', {key:name, 'data-case':name}, h(C[name], {count:name === 'DotsSpinner' || name === 'BarsSpinner' ? 8 : undefined, delay:60000, label:`${name} 조회 중`})))));
  for (const name of Object.values(shapes)) {
    const root = page.locator(`[data-case="${name}"] > .idsSpinner-root`);
    await expect(root).toHaveCSS('visibility', 'hidden');
    await expect(page.getByRole('status', {name:`${name} 조회 중`, exact:true})).toHaveCount(0);
    const reserved = await box(root);
    await root.evaluate(node => node.getAnimations().forEach(animation => animation.finish()));
    await expect(page.getByRole('status', {name:`${name} 조회 중`, exact:true})).toBeVisible();
    expect(await box(root), name).toEqual(reserved);
  }
});

test('app keyframes stay independent from spinner and progress motion', async ({page}, testInfo) => {
  await mount(page, testInfo, h(React.Fragment, null,
    h('div', { className: 'app-mark' }),
    h(C.RingSpinner, { className: 'ring', speed: 900 }),
    h(C.DualRingSpinner, { className: 'dual' }),
    h(C.DotsSpinner, { className: 'dots' }),
    h(C.DotsSpinner, { className: 'bounce', animation: 'bounce' }),
    h(C.BarsSpinner, { className: 'bars' }),
    h(C.Progress, { className: 'pending', 'aria-label': '업로드' }),
  ));
  await page.addStyleTag({ content: '@keyframes spinner-turn { to { opacity: 0 } } .app-mark { animation: spinner-turn 2s infinite }' });
  const names = selector => page.locator(selector).evaluate(element =>
    [...new Set(element.getAnimations({ subtree: true }).map(animation => animation.animationName))].sort());
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const expected = {
    ring: ['spinner-sweep', 'spinner-turn'], dual: ['spinner-trail', 'spinner-turn'],
    dots: ['spinner-dot'], bounce: ['spinner-bounce'], bars: ['spinner-bar'], pending: ['progress-travel'],
  };
  for (const [name, motions] of Object.entries(expected)) {
    expect(await names('.' + name)).toEqual(motions.map(motion => 'ids-motion-' + motion));
  }
  await expect(page.locator('.app-mark')).toHaveCSS('animation-name', 'spinner-turn');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const name of Object.keys(expected)) expect(await names('.' + name)).toEqual([]);
});
