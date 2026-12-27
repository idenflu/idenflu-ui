import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { readDesignPrinciples } from '../site/scripts/design-principles.mjs';
import { componentStyles } from '../packages/react/scripts/styles.mjs';

const source = await readFile(new URL('../site/preferences.js', import.meta.url), 'utf8');
const storageKey = 'idenflu-ui-preferences-v1';
const defaults = { fontSize: 14, lineHeight: 22, spacing: 100, controlHeight: 36, radius: 0, fontFamily: 'pretendard', codeHighlight: 'default' };
const custom = { fontSize: 16, lineHeight: 26, spacing: 125, controlHeight: 44, radius: 6, fontFamily: 'pretendard', codeHighlight: 'default' };
const plain = (value) => JSON.parse(JSON.stringify(value));

function engine({ stored, values = new Map(), blocked = {}, forced = false } = {}) {
  const storage = new Map(values);
  if (stored !== undefined) storage.set(storageKey, stored);
  const styles = new Map([['--unrelated-property', 'keep']]);
  const events = [];
  const listeners = new Map();
  const calls = [];
  // Detect any new style element injected by the engine.
  const head = [];
  const localStorage = {
    getItem(key) {
      calls.push(['getItem', key]);
      if (blocked.getItem) throw new Error('Storage read blocked');
      return storage.get(key) ?? null;
    },
    setItem(key, value) {
      calls.push(['setItem', key]);
      if (blocked.setItem) throw new Error('Storage write blocked');
      storage.set(key, String(value));
    },
    removeItem(key) {
      calls.push(['removeItem', key]);
      if (blocked.removeItem) throw new Error('Storage removal blocked');
      storage.delete(key);
    },
  };
  const document = {
    documentElement: { dataset: {theme:"light"}, style: {
      setProperty(name, value) { styles.set(name, value); },
      removeProperty(name) { styles.delete(name); },
    } },
    head: { append(node) { head.push(node); } },
    createElement(tagName) { return { tagName: tagName.toUpperCase(), id: '', textContent: '' }; },
    dispatchEvent(event) { events.push({ type: event.type, detail: plain(event.detail) }); return true; },
  };
  const forcedColors = { matches: forced, addEventListener() {} };
  const window = {
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    matchMedia(query) { return query === '(forced-colors: active)' ? forcedColors : { matches: false, addEventListener() {} }; },
  };
  class CustomEvent {
    constructor(type, options) { this.type = type; this.detail = options.detail; }
  }
  let themeObserver;
  class MutationObserver {
    constructor(callback) { themeObserver = callback; }
    observe() {}
  }
  const context = vm.createContext({ window, document, localStorage, CustomEvent, MutationObserver });
  const run = () => vm.runInContext(source, context, { filename: 'preferences.js' });
  run();
  return {
    get api() { return window.IdenfluPreferences; },
    head, styles, storage, events, calls, run, dataset: document.documentElement.dataset,
    theme(theme) { document.documentElement.dataset.theme = theme; themeObserver(); },
    storageEvent(event) { (listeners.get('storage') || []).forEach((listener) => listener(event)); },
  };
}

test('Overview explains the same sizes as the preference defaults', async () => {
  const { fontSize, lineHeight, controlHeight, radius } = engine().api.defaults;
  const { foundations } = await readDesignPrinciples();
  const dimensions = Object.fromEntries(foundations.items.map(({ term, body }) =>
    [term, Array.from(body.matchAll(/\b(\d+)px/g), match => Number(match[1]))]));
  assert.deepEqual(dimensions, {
    Primary: [],
    Typography: [fontSize, lineHeight],
    'Control height': [controlHeight],
    'Corner radius': [radius],
  });
});

test('preference engine starts with defaults, returns copies and initializes once', () => {
  const app = engine();
  assert.deepEqual(plain(app.api.get()), defaults);
  const copy = app.api.get();
  copy.fontSize = -100;
  assert.deepEqual(plain(app.api.get()), defaults);
  assert.deepEqual([...app.styles], [['--unrelated-property', 'keep']]);
  assert.equal(app.head.length, 0, 'default preferences do not inject component rules');
  assert.deepEqual(app.events, [{ type: 'preferenceschange', detail: { values: defaults, saved: false, reason: 'load' } }]);
  const original = app.api;
  app.run();
  assert.equal(app.api, original);
  assert.equal(app.events.length, 1);
  assert.equal(app.storage.has(storageKey), false);
});

test('previous default snapshots adopt 36px without losing colors or custom sizes', () => {
  const colors = {light:{'--ids-primary':'#2255aa'}};
  const previous = engine({stored:JSON.stringify({...defaults,controlHeight:38,colors})});
  assert.deepEqual(plain(previous.api.get()), {...defaults,colors});
  assert.equal(previous.styles.get('--ids-control-base-height'), '36px');
  const customized = {...custom,controlHeight:38,colors};
  assert.deepEqual(plain(engine({stored:JSON.stringify(customized)}).api.get()), customized);
  previous.api.set({controlHeight:38});
  const record = previous.storage.get(storageKey);
  assert.equal(JSON.parse(record).defaultsVersion, 3);
  assert.equal(engine({stored:record}).api.get().controlHeight, 38);
});

test('records saved before version 3 move from the Subtle default to Default', () => {
  const colors = {light:{'--ids-primary':'#2255aa'}};
  for (const defaultsVersion of [undefined, 2]) {
    const stored = JSON.stringify({...custom, codeHighlight:'subtle', colors, defaultsVersion});
    assert.deepEqual(plain(engine({stored}).api.get()), {...custom, codeHighlight:'default', colors});
  }
  assert.equal(engine({stored:JSON.stringify({...custom, codeHighlight:'vivid', defaultsVersion:2})}).api.get().codeHighlight, 'vivid');
  const app = engine();
  app.api.set({codeHighlight:'subtle'});
  assert.equal(engine({stored:app.storage.get(storageKey)}).api.get().codeHighlight, 'subtle');
});

test('strict partial updates ignore invalid types, unknown keys and inherited values', () => {
  const app = engine();
  for (const value of [null, [], '18', 18, { fontSize: '18', lineHeight: null, spacing: Infinity, controlHeight: NaN, radius: {} }, { unknown: 18 }]) {
    assert.deepEqual(plain(app.api.set(value)), defaults);
  }
  assert.equal(app.events.length, 1, 'ignored updates must not announce a successful change');
  assert.equal(app.storage.has(storageKey), false, 'ignored updates must not create a preference record');
  const inherited = Object.assign(Object.create({ fontSize: 18 }), { radius: 4 });
  assert.deepEqual(plain(app.api.set(inherited)), { ...defaults, radius: 4 });
  assert.deepEqual(Object.keys(JSON.parse(app.storage.get(storageKey))), [...Object.keys(defaults), 'defaultsVersion']);
});

test('font choices persist, export and synchronize while preserving sizes, colors and reset ownership', () => {
  const app = engine({values:new Map([['consumer-draft','keep']])});
  app.api.set({...custom, colors:{light:{'--ids-primary':'#2255aa'}}});
  const next = app.api.set({fontFamily:'wanted-sans'});
  assert.equal(next.fontFamily, 'wanted-sans');
  assert.equal(next.fontSize, custom.fontSize);
  assert.equal(next.colors.light['--ids-primary'], '#2255aa');
  assert.match(app.styles.get('--ids-font-family-body'), /^"Wanted Sans Variable", "Pretendard Variable",/);
  assert.match(app.api.cssText(), /--ids-font-family-body: "Wanted Sans Variable", "Pretendard Variable",/);
  const restored = engine({stored:app.storage.get(storageKey)});
  assert.deepEqual(plain(restored.api.get()), plain(next));
  restored.storageEvent({key:storageKey,newValue:JSON.stringify({fontFamily:'pretendard',fontSize:16})});
  assert.equal(restored.api.get().fontFamily, 'pretendard');
  assert.match(restored.styles.get('--ids-font-family-body'), /^"Pretendard Variable",/);
  app.api.reset();
  assert.equal(app.api.get().fontFamily, 'pretendard');
  assert.equal(app.styles.has('--ids-font-family-body'), false);
  assert.equal(app.storage.get('consumer-draft'), 'keep');
});

test('font preferences accept only registered own values and hydrate legacy size records with Pretendard', () => {
  const app = engine();
  for (const fontFamily of ['Arial','toString','__proto__','url(evil)',null,12,{}]) {
    assert.deepEqual(plain(app.api.set({fontFamily})), defaults);
  }
  assert.deepEqual(plain(app.api.set(Object.create({fontFamily:'wanted-sans'}))), defaults);
  assert.equal(app.events.length, 1);
  assert.equal(app.storage.has(storageKey), false);
  const legacy = engine({stored:JSON.stringify({fontSize:16,lineHeight:26,spacing:125,controlHeight:44,radius:6})});
  assert.deepEqual(plain(legacy.api.get()), custom);
  const fontOnly = engine({stored:JSON.stringify({fontFamily:'wanted-sans'})});
  assert.deepEqual(plain(fontOnly.api.get()), {...defaults,fontFamily:'wanted-sans'});
  assert.match(fontOnly.styles.get('--ids-font-family-body'), /Wanted Sans Variable/);
  const invalidStored = engine({stored:JSON.stringify({fontFamily:'Arial'})});
  assert.deepEqual(plain(invalidStored.api.get()), defaults);
  assert.equal(invalidStored.events[0].detail.saved, false);
  assert.deepEqual(plain(app.api.fonts).map(({value}) => value), ['pretendard','wanted-sans']);
});

test('ranges snap to permitted steps and enforce font-linked line and control minimums', () => {
  const app = engine();
  assert.deepEqual(plain(app.api.set({ fontSize: 99, lineHeight: 1, spacing: 149, controlHeight: 31, radius: 99 })), {
    ...defaults, fontSize: 18, lineHeight: 22, spacing: 150, controlHeight: 36, radius: 12,
  });
  assert.deepEqual(plain(app.api.set({ fontSize: -1, lineHeight: 100, spacing: -10, controlHeight: 99, radius: -9 })), {
    ...defaults, fontSize: 12, lineHeight: 32, spacing: 75, controlHeight: 48, radius: 0,
  });
  assert.deepEqual(plain(app.api.set({ fontSize: 15.4, lineHeight: 18.2, spacing: 111, controlHeight: 33, radius: 2.6 })), {
    ...defaults, fontSize: 15, lineHeight: 19, spacing: 110, controlHeight: 34, radius: 3,
  });
});

test('densities match the package presets and leave type, color and storage format alone', async () => {
  const source = await readFile(new URL('../packages/react/src/theme.ts', import.meta.url), 'utf8');
  const presets = source.slice(source.indexOf('export const densityPresets'), source.indexOf('};', source.indexOf('export const densityPresets')));
  const published = Object.fromEntries([...presets.matchAll(/(\w+): \{ "--ids-control-base-height": "(\d+)px", "--ids-space-unit": "([\d.]+)rem" \}/g)]
    .map(([, name, height, unit]) => [name, { controlHeight: Number(height), spacing: Number(unit) * 400 }]));
  assert.equal(Object.keys(published).length, 3);
  assert.deepEqual(plain(engine().api.densities), published);

  const colors = {light:{'--ids-primary':'#2255aa'}};
  const app = engine();
  assert.equal(app.api.density(), 'default');
  app.api.set({radius:4, colors});
  assert.deepEqual(plain(app.api.setDensity('compact')), {...defaults, radius:4, controlHeight:32, spacing:75, colors});
  assert.equal(app.styles.get('--ids-space-unit'), '3px');
  assert.equal(engine({stored:app.storage.get(storageKey)}).api.density(), 'compact');
  for (const name of ['dense', '__proto__', 'toString', null]) assert.equal(app.api.setDensity(name).controlHeight, 32);
  app.api.set({controlHeight:44});
  assert.equal(app.api.density(), null);
  app.api.reset();
  assert.equal(app.api.density(), 'default');
});

test('a density stays chosen while larger type raises its control height', () => {
  const app = engine();
  app.api.setDensity('compact');
  assert.equal(app.api.set({fontSize:18, lineHeight:28}).controlHeight, 36);
  assert.equal(app.api.density(), 'compact');
  assert.equal(engine({stored:app.storage.get(storageKey)}).api.density(), 'compact');
  assert.equal(app.api.set({fontSize:14}).controlHeight, 32);
  assert.equal(app.api.density(), 'compact');
});

test('successful updates apply CSS, persist exact state and return exportable current CSS', () => {
  const app = engine();
  assert.deepEqual(plain(app.api.set(custom)), custom);
  const expectedProperties = {
    '--ids-font-size-base': '16px',
    '--ids-line-height-base': '26px',
    '--ids-badge-base-font-size': '16px',
    '--ids-badge-base-line-height': '26px',
    '--ids-space-unit': '5px',
    '--ids-control-base-height': '44px',
    // #44: every package control, including Select and Pagination, reads only --ids-control-radius.
    '--ids-control-radius': '6px',
  };
  for (const [property, value] of Object.entries(expectedProperties)) {
    assert.equal(app.styles.get(property), value);
    assert(app.api.cssText().includes(`${property}: ${value};`));
  }
  assert.equal(app.styles.has('--radius-control'), false, 'the replaced radius name is not applied');
  assert.doesNotMatch(app.api.cssText(), /--radius-control/, 'the copied CSS has no replaced radius alias');
  assert.deepEqual(JSON.parse(app.storage.get(storageKey)), { ...custom, defaultsVersion: 3 });
  assert.deepEqual(app.events.at(-1), { type: 'preferenceschange', detail: { values: custom, saved: true, reason: 'set' } });
  assert.equal(app.styles.get('--unrelated-property'), 'keep');
});

test('stored records hydrate before UI and corrupt or incorrectly typed records fall back', () => {
  const stored = engine({ stored: JSON.stringify({ fontSize: 18, lineHeight: 18, spacing: 101, controlHeight: 32, radius: 2, unknown: 99 }) });
  assert.deepEqual(plain(stored.api.get()), { ...defaults, fontSize: 18, lineHeight: 22, spacing: 100, controlHeight: 36, radius: 2 });
  assert.equal(stored.styles.get('--ids-font-size-base'), '18px');
  assert.equal(stored.events[0].detail.reason, 'load');
  assert.equal(stored.events[0].detail.saved, true);
  assert.equal(stored.calls.filter(([method]) => method === 'setItem').length, 0, 'reading a record must not rewrite storage');
  for (const raw of ['{broken', 'null', '[]', '42', '"18"', '{"unknown":20}', '{"fontSize":"18","spacing":null}']) {
    const app = engine({ stored: raw });
    assert.deepEqual(plain(app.api.get()), defaults, raw);
    assert.deepEqual([...app.styles], [['--unrelated-property', 'keep']], raw);
    assert.equal(app.events[0].detail.saved, false, raw);
  }
});

test('storage exceptions preserve in-memory controls and accurately report unsaved changes', () => {
  const app = engine({ blocked: { getItem: true, setItem: true, removeItem: true } });
  assert.deepEqual(plain(app.api.get()), defaults);
  assert.deepEqual(plain(app.api.set(custom)), custom);
  assert.equal(app.styles.get('--ids-font-size-base'), '16px');
  assert.deepEqual(app.events.at(-1).detail, { values: custom, saved: false, reason: 'set' });
  assert.deepEqual(plain(app.api.reset()), defaults);
  assert.deepEqual(app.events.at(-1).detail, { values: defaults, saved: false, reason: 'reset' });
  assert.deepEqual([...app.styles], [['--unrelated-property', 'keep']]);
});

test('reset removes only preference storage and owned CSS overrides', () => {
  const otherValues = new Map([['idenflu-ui-theme', 'dark'], ['consumer-draft', 'unsaved text']]);
  const app = engine({ values: otherValues });
  app.api.set(custom);
  assert.deepEqual(plain(app.api.reset()), defaults);
  assert.equal(app.storage.has(storageKey), false);
  assert.deepEqual(app.storage, otherValues);
  assert.deepEqual([...app.styles], [['--unrelated-property', 'keep']]);
  assert.deepEqual(app.events.at(-1).detail, { values: defaults, saved: true, reason: 'reset' });
  assert(app.calls.every(([, key]) => key === storageKey), 'engine accessed an unrelated storage key');
  assert.deepEqual(plain(engine({ values: app.storage }).api.get()), defaults);
});

test('storage synchronization reacts only to its key and clears invalid remote preferences', () => {
  const app = engine();
  app.storageEvent({ key: storageKey, newValue: JSON.stringify(custom) });
  assert.deepEqual(plain(app.api.get()), custom);
  assert.equal(app.styles.get('--ids-space-unit'), '5px');
  assert.deepEqual(app.events.at(-1).detail, { values: custom, saved: true, reason: 'storage' });
  const eventCount = app.events.length;
  app.storageEvent({ key: 'idenflu-ui-theme', newValue: 'dark' });
  assert.equal(app.events.length, eventCount);
  assert.deepEqual(plain(app.api.get()), custom);
  app.storageEvent({ key: storageKey, newValue: '{broken' });
  assert.deepEqual(plain(app.api.get()), defaults);
  assert.deepEqual([...app.styles], [['--unrelated-property', 'keep']]);
  app.storageEvent({ key: storageKey, newValue: JSON.stringify(custom) });
  app.storageEvent({ key: null, newValue: null });
  assert.deepEqual(plain(app.api.get()), defaults);
  assert.deepEqual(app.events.at(-1).detail, { values: defaults, saved: false, reason: 'storage' });
  assert.equal(app.calls.filter(([method]) => method !== 'getItem').length, 0, 'remote updates must not write back to storage');
});


test('color preferences validate tokens, keep theme overrides separate and export derived states', () => {
  const app = engine();
  const invalid = { colors: { light: { '--ids-primary': 'red', '--ids-text': 'url(evil)', '--unknown': '#123456', '--ids-canvas': 123 } } };
  assert.deepEqual(plain(app.api.set(invalid)), defaults);
  assert.equal(app.events.length, 1);
  app.api.set({ colors: { light: { '--ids-primary': '#AbC', '--ids-success': '#287544' }, dark: { '--ids-primary': '#aabbff', '--ids-canvas': '#101010' } } });
  assert.equal(app.styles.get('--ids-primary'), '#aabbcc');
  assert.equal(app.styles.get('--ids-success'), '#287544');
  assert.match(app.styles.get('--ids-primary-hover'), /var\(--ids-primary\)/);
  assert(measuredContrast(app.styles.get('--ids-success-fill-text'), '#287544') >= 4.5);
  assert.match(app.api.cssText(), /:root\[data-theme="light"\]/);
  assert.match(app.api.cssText(), /:root\[data-theme="dark"\]/);
  assert.match(app.api.cssText(), /--ids-primary: #aabbff;/);
  const copy = app.api.get();
  copy.colors.light['--ids-primary'] = '#000000';
  assert.equal(app.api.get().colors.light['--ids-primary'], '#aabbcc');
  app.theme('dark');
  assert.equal(app.styles.get('--ids-primary'), '#aabbff');
  assert.equal(app.styles.get('--ids-canvas'), '#101010');
  assert.equal(app.styles.has('--ids-success'), false);
  assert.equal(app.styles.has('--ids-success-fill-text'), false);
  app.api.set({ colors: { dark: { '--ids-primary': null } } });
  assert.equal(app.styles.has('--ids-primary'), false);
  assert.equal(app.styles.has('--ids-primary-hover'), false);
  assert.equal(app.styles.get('--ids-canvas'), '#101010');
  app.theme('light');
  assert.equal(app.styles.get('--ids-primary'), '#aabbcc');
  const restored = engine({ stored: app.storage.get(storageKey) });
  assert.deepEqual(plain(restored.api.get()), plain(app.api.get()));
  assert.equal(restored.styles.get('--ids-primary'), '#aabbcc');
  app.api.reset();
  assert.deepEqual(plain(app.api.get()), defaults);
  assert.deepEqual([...app.styles], [['--unrelated-property', 'keep']]);
  assert.doesNotMatch(app.api.cssText(), /--ids-primary/);
});

test('color-only storage updates hydrate and synchronize without losing numeric preferences', () => {
  const record = { colors: { dark: { '--ids-danger': '#ff8888' } } };
  const app = engine({ stored: JSON.stringify(record) });
  assert.equal(app.events[0].detail.saved, true);
  app.theme('dark');
  assert.equal(app.styles.get('--ids-danger-tint-text'), '#ff8888');
  app.api.set({fontSize:16});
  assert.equal(app.api.get().colors.dark['--ids-danger'], '#ff8888');
  app.storageEvent({key:storageKey,newValue:JSON.stringify({colors:{dark:{'--ids-info':'#aabbcc'}}})});
  assert.equal(app.styles.has('--ids-danger'), false);
  assert.equal(app.styles.get('--ids-info'), '#aabbcc');
  app.storageEvent({key:storageKey,newValue:null});
  assert.deepEqual([...app.styles], [['--unrelated-property', 'keep']]);
});


// Measure the resulting colors independently of the preference API under test.
const measuredContrast = (first, second) => {
  const luminance = hex => {
    const encoded = hex.replace('#', '');
    const normalized = encoded.length === 3 ? [...encoded].map(char => char + char).join('') : encoded;
    const linear = normalized.match(/../g).map(part => parseInt(part, 16) / 255).map(value => value < 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4));
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  };
  const values = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (values[1] + 0.05) / (values[0] + 0.05);
};
const buttonProperties = ['--ids-primary-control', '--ids-primary-control-hover', '--ids-primary-control-pressed'];
const dangerProperties = ['--ids-danger-control', '--ids-danger-control-hover', '--ids-danger-control-pressed'];
function assertReadableButtons(styles, properties, foreground) {
  for (const property of properties) {
    const ratio = measuredContrast(styles.get(property), styles.get(foreground));
    assert(ratio >= 4.5, `${property}: ${ratio.toFixed(4)}:1`);
  }
}

test('contrast API recognizes shorthand colors and rejects non-HEX values', () => {
  const { api } = engine();
  assert.equal(api.contrastRatio('#000', '#fff'), 21);
  assert.equal(api.contrastRatio('#aBc', '#aabbcc'), 1);
  assert(Math.abs(api.contrastRatio('#ffeb3b', '#ffffff') - 1.221037733598236) < 0.000001);
  for (const invalid of ['red', 'CanvasText', '#ffffff00', '#12345', null, 123]) {
    assert.equal(api.contrastRatio(invalid, '#fff'), null);
    assert.equal(api.contrastRatio('#fff', invalid), null);
  }
});

test('primary controls retain readable text through every interaction state for bright and dark colors', () => {
  const app = engine();
  const colors = ['#ffeb3b', '#ffffff', '#000000', '#777777', '#747474', '#4263cc', '#f2a3a7'];
  for (const theme of ['light', 'dark']) {
    app.theme(theme);
    for (const background of colors) {
      app.api.set({colors:{[theme]:{'--ids-primary-control':background}}});
      assert.equal(app.styles.get('--ids-primary-control'), background, 'the chosen background remains exact');
      assertReadableButtons(app.styles, buttonProperties, '--ids-text-on-primary');
      const foreground = app.styles.get('--ids-text-on-primary');
      assert(['#000000', '#ffffff'].includes(foreground));
    }
  }
});

test('saving the default dark Danger color separates status text from accessible filled-button colors', () => {
  const app = engine();
  app.theme('dark');
  app.api.set({colors:{dark:{'--ids-danger':'#f2a3a7'}}});
  assert.equal(app.styles.get('--ids-danger'), '#f2a3a7', 'the selected status color remains exact');
  assert.notEqual(app.styles.get('--ids-danger-control'), '#f2a3a7');
  assertReadableButtons(app.styles, dangerProperties, '--ids-text-on-danger');
  assert(measuredContrast(app.styles.get('--ids-danger-tint-text'), '#151719') >= 4.5);
  assert(measuredContrast(app.styles.get('--ids-danger-tint-text'), '#30282a') >= 4.5);
});

test('danger foregrounds remain readable against custom light and dark canvas and status surfaces', () => {
  const app = engine();
  for (const [theme, canvas] of [['light', '#ffffff'], ['light', '#fffdf5'], ['dark', '#151719'], ['dark', '#101010']]) {
    app.theme(theme);
    for (const danger of ['#ffffff', '#000000', '#ffeb3b', '#777777', '#f2a3a7']) {
      app.api.set({colors:{[theme]:{'--ids-danger':danger,'--ids-canvas':canvas}}});
      const canvasChannels = canvas.slice(1).match(/../g).map(part => parseInt(part, 16));
      const dangerChannels = danger.slice(1).match(/../g).map(part => parseInt(part, 16));
      const surface = '#' + canvasChannels.map((channel, index) => Math.round(channel * 0.88 + dangerChannels[index] * 0.12).toString(16).padStart(2, '0')).join('');
      assert(measuredContrast(app.styles.get('--ids-danger-tint-text'), canvas) >= 4.5, `${theme} status on canvas`);
      assert(measuredContrast(app.styles.get('--ids-danger-tint-text'), surface) >= 4.5, `${theme} status on surface`);
      assertReadableButtons(app.styles, dangerProperties, '--ids-text-on-danger');
    }
  }
});

test('status edits use the layered theme canvas when no canvas override is saved', () => {
  // The package canvas: #ffffff in light and neutral-900 (#1d1d1d) in dark.
  for (const [theme, canvas] of [['light', '#ffffff'], ['dark', '#1d1d1d']]) {
    const app = engine();
    app.theme(theme);
    for (const danger of ['#737373', '#777777', '#888888', '#f2a3a7']) {
      app.api.set({colors:{[theme]:{'--ids-danger':danger}}});
      assert(measuredContrast(app.styles.get('--ids-danger-tint-text'), canvas) >= 4.5, `${theme} edited danger on default canvas`);
      assert.equal(app.styles.has('--ids-canvas'), false, 'derived contrast does not create a canvas preference');
    }
  }
});

test('contrast-derived tokens hydrate, export by theme and clear with individual or full resets', () => {
  const app = engine();
  app.api.set({colors:{light:{'--ids-primary-control':'#ffeb3b','--ids-danger':'#eeeeee'},dark:{'--ids-primary-control':'#000000','--ids-danger':'#f2a3a7'}}});
  const snapshot = [...app.styles].filter(([key]) => key.startsWith('--ids-primary-control') || key.startsWith('--ids-danger') || key.startsWith('--ids-text-on-'));
  const hydrated = engine({stored:app.storage.get(storageKey)});
  for (const [key, value] of snapshot) assert.equal(hydrated.styles.get(key), value, key);
  const exported = app.api.cssText();
  assert.match(exported, /:root\[data-theme="light"\]/);
  assert.match(exported, /:root\[data-theme="dark"\]/);
  assert.match(exported, /--ids-text-on-primary: #000000;/);
  assert.match(exported, /--ids-text-on-primary: #ffffff;/);
  assert.match(exported, /--ids-text-on-danger: #[0-9a-f]{6};/);
  app.theme('dark');
  assertReadableButtons(app.styles, buttonProperties, '--ids-text-on-primary');
  assertReadableButtons(app.styles, dangerProperties, '--ids-text-on-danger');
  app.api.set({colors:{dark:{'--ids-primary-control':null,'--ids-danger':null}}});
  for (const property of [...buttonProperties,...dangerProperties,'--ids-text-on-primary','--ids-text-on-danger','--ids-danger-tint-text']) assert.equal(app.styles.has(property), false, property);
  app.theme('light');
  assertReadableButtons(app.styles, buttonProperties, '--ids-text-on-primary');
  app.api.reset();
  assert.deepEqual([...app.styles], [['--unrelated-property', 'keep']]);
  assert.doesNotMatch(app.api.cssText(), /--ids-text-on-(?:primary|danger)/);
});


test('solid toast foregrounds remain readable after status color overrides and reset with them', () => {
  const app = engine();
  for (const theme of ['light','dark']) {
    app.theme(theme);
    for (const background of ['#ffffff','#000000','#ffeb3b','#777777','#4263cc']) {
      app.api.set({colors:{[theme]:Object.fromEntries(['info','success','warning','danger'].map(role => [`--ids-${role}`,background]))}});
      for (const role of ['info','success','warning','danger']) {
        const foreground = app.styles.get(`--ids-toast-on-${role}`);
        assert(app.api.contrastRatio(foreground,background) >= 4.5, `${theme} ${role} ${foreground} on ${background}`);
      }
    }
  }
  app.api.reset();
  for (const role of ['info','success','warning','danger']) assert.equal(app.styles.has(`--ids-toast-on-${role}`), false);
});
test('custom structural border settings leave independent control boundaries intact and reset derived rules', () => {
  for (const theme of ['light','dark']) {
    const app = engine(); app.theme(theme);
    const border = theme === 'dark' ? '#606060' : '#cccccc';
    app.api.set({colors:{[theme]:{'--ids-border':border}}});
    assert.equal(app.styles.get('--ids-border'),border);
    assert.equal(app.styles.get('--ids-border-hover'),'color-mix(in srgb, var(--ids-border) 75%, var(--ids-text))');
    assert(!app.styles.has('--ids-border-control'),'structural border edits do not override the core control boundary');
    assert(app.api.cssText().includes(`--ids-border: ${border};`));
    const restored=engine({stored:app.storage.get(storageKey)}); restored.theme(theme);
    assert.equal(restored.styles.get('--ids-border'),border);
    app.api.reset(); assert(!app.styles.has('--ids-border')); assert(!app.styles.has('--ids-border-hover'));
  }
});
const fillRoles = ['primary','success','warning','danger','info'];
const fillText = role => `--ids-${role}-fill-text`;
const rolePalette = color => Object.fromEntries(fillRoles.map(role => [`--ids-${role}`, color]));

test('text on solid role fills stays readable for bright, dark and midtone accents in both themes', () => {
  const app = engine();
  for (const theme of ['light','dark']) {
    app.theme(theme);
    for (const accent of ['#ffeb3b','#ffffff','#000000','#777777','#4263cc']) {
      app.api.set({colors:{[theme]:rolePalette(accent)}});
      for (const role of fillRoles) {
        const foreground = app.styles.get(fillText(role));
        assert.match(foreground, /^#[0-9a-f]{6}$/i, `${theme} ${role} has a concrete exportable foreground`);
        const ratio = measuredContrast(foreground, accent);
        assert(ratio >= 4.5, `${theme} ${role}: ${foreground} on ${accent} = ${ratio.toFixed(4)}:1`);
      }
    }
  }
});

test('role fill text follows only customized roles and hydrates, synchronizes and resets with them', () => {
  const canvasOnly = engine();
  canvasOnly.api.set({colors:{light:{'--ids-canvas':'#000000'}}});
  for (const role of fillRoles) assert.equal(canvasOnly.styles.has(fillText(role)), false, `${role} keeps the package on-color`);
  const app = engine();
  app.api.set({colors:{light:rolePalette('#ffeb3b'),dark:{'--ids-primary':'#000000'}}});
  const record = app.storage.get(storageKey);
  const hydrated = engine({stored:record});
  for (const role of fillRoles) assert.equal(hydrated.styles.get(fillText(role)), app.styles.get(fillText(role)));
  app.theme('dark');
  assert(app.styles.has(fillText('primary')));
  assert.equal(app.styles.has(fillText('success')), false);
  app.api.set({colors:{dark:{'--ids-primary':null}}});
  assert.equal(app.styles.has(fillText('primary')), false);
  app.storageEvent({key:storageKey,newValue:record});
  assert(app.styles.has(fillText('primary')));
  app.api.reset();
  for (const role of fillRoles) assert.equal(app.styles.has(fillText(role)), false);
  assert.doesNotMatch(app.api.cssText(), /-fill-text/);
});

// Theme blocks of the copied CSS, keyed by their selectors.
function ruleBlocks(css) {
  return [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selector, body]) => ({
    selectors: selector.trim().split(/,\s*/),
    values: Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()])),
  }));
}
const themeBlock = (css, theme) => ruleBlocks(css).find(({selectors}) => selectors.includes(`:root[data-theme="${theme}"]`))?.values;

test('Primary and Control Primary edits give filled Buttons readable role tokens in every state', () => {
  for (const theme of ['light', 'dark']) {
    const other = theme === 'light' ? 'dark' : 'light';
    for (const color of ['#c00098', '#ffeb3b', '#ffffff', '#000000', '#777777', '#747474', '#4263cc', '#f2a3a7']) {
      const app = engine();
      app.theme(theme);
      app.api.set({colors:{[theme]:{'--ids-primary':color}}});
      assert.equal(app.styles.get('--ids-primary-control'), color, 'Buttons follow Primary while Control Primary is not customized');
      assertReadableButtons(app.styles, buttonProperties, '--ids-text-on-primary');
      assert.equal(themeBlock(app.api.cssText(), other), undefined, 'the other theme keeps package colors');
      app.api.set({colors:{[theme]:{'--ids-primary-control':'#c00098'}}});
      assert.equal(app.styles.get('--ids-primary-control'), '#c00098', 'Control Primary takes precedence for filled Buttons');
      assert.equal(app.styles.get('--ids-primary'), color, 'links and selection keep Primary');
      assertReadableButtons(app.styles, buttonProperties, '--ids-text-on-primary');
      app.api.set({colors:{[theme]:{'--ids-primary-control':null}}});
      assert.equal(app.styles.get('--ids-primary-control'), color);
      assert.equal(app.styles.has('--ids-danger-control'), false, 'danger Buttons keep package colors');
      assert.equal([...app.styles.keys()].some(name => name.startsWith('--ids-button-')), false, 'the public Button hooks stay with the app');
    }
  }
});

// Status roles move their own Badge, Chip and field error tokens, never the shared --ids-text-danger.
test('a customized Danger gives readable tint and field error text on every canvas', () => {
  for (const [theme, canvas] of [['light', null], ['light', '#fffdf5'], ['dark', null], ['dark', '#101010']]) {
    for (const danger of ['#f2a3a7', '#ffffff', '#000000', '#ffeb3b', '#777777']) {
      const app = engine();
      app.theme(theme);
      app.api.set({colors:{[theme]:{'--ids-danger':danger, ...(canvas ? {'--ids-canvas':canvas} : {})}}});
      const page = canvas || (theme === 'dark' ? '#1d1d1d' : '#ffffff');
      const label = `${theme} ${danger} on ${page}`;
      const text = app.styles.get('--ids-danger-tint-text');
      assert(measuredContrast(text, app.styles.get('--ids-danger-tint')) >= 4.5, `${label} tint`);
      assert.equal(app.styles.get('--ids-field-error-text'), text, label);
      assert.equal(app.styles.get('--ids-focus-on-danger'), text, label);
      assert(measuredContrast(app.styles.get('--ids-danger-fill-text'), danger) >= 4.5, `${label} fill`);
      assert.equal(app.styles.has('--ids-text-danger'), false, `${label} other danger text keeps the package color`);
      assert.equal(app.styles.get('--ids-danger'), danger, 'the chosen status color stays exact');
    }
  }
  const untouched = engine();
  untouched.api.set({colors:{light:{'--ids-primary':'#2255aa'}}});
  assert.doesNotMatch(untouched.api.cssText(), /--ids-(?:danger|info|success|warning|field-error)/);
});

test('Primary and Info edits move their own tint and fill tokens', () => {
  const blend = (from, to, amount) => '#' + from.slice(1).match(/../g).map((part, index) => {
    const channel = parseInt(part, 16), target = parseInt(to.slice(1).match(/../g)[index], 16);
    return Math.round(channel + (target - channel) * amount).toString(16).padStart(2, '0');
  }).join('');
  for (const [theme, canvas] of [['light', null], ['light', '#f5f5f5'], ['dark', null], ['dark', '#101010']]) {
    const page = canvas || (theme === 'dark' ? '#1d1d1d' : '#ffffff');
    for (const color of ['#6d28d9', '#b79cf2', '#ffeb3b', '#000000', '#777777', '#137d8d']) {
      const label = `${theme} ${color} on ${page}`;
      const brand = engine();
      brand.theme(theme);
      brand.api.set({colors:{[theme]:{'--ids-primary':color, ...(canvas ? {'--ids-canvas':canvas} : {})}}});
      assert.equal(brand.styles.get('--ids-primary-tint'), blend(page, color, 0.14), `${label} primary tint is the selected surface`);
      assert.equal(brand.styles.get('--ids-primary-tint-text'), 'var(--ids-text-accent)');
      assert(measuredContrast(brand.styles.get('--ids-text-accent'), brand.styles.get('--ids-primary-tint')) >= 4.5, `${label} primary tint text`);
      assert.equal(brand.styles.has('--ids-info-tint'), false, `${label} info keeps the package Info`);

      const info = engine();
      info.theme(theme);
      info.api.set({colors:{[theme]:{'--ids-info':color, ...(canvas ? {'--ids-canvas':canvas} : {})}}});
      assert.equal(info.styles.get('--ids-info-tint'), blend(page, color, 0.12), `${label} info tint`);
      assert(measuredContrast(info.styles.get('--ids-info-tint-text'), info.styles.get('--ids-info-tint')) >= 4.5, `${label} info tint text`);
      assert(measuredContrast(info.styles.get('--ids-info-tint-text'), page) >= 4.5, `${label} info text on the page`);
      assert(measuredContrast(info.styles.get('--ids-info-fill-text'), color) >= 4.5, `${label} info fill`);
      assert.equal(info.styles.has('--ids-primary-tint'), false, `${label} primary keeps the brand`);
    }
  }
});

const everyColor = {'--ids-primary':'#6d28d9','--ids-text':'#222222','--ids-text-secondary':'#555555','--ids-surface':'#f0f0f0','--ids-border':'#cccccc','--ids-primary-control':'#ffeb3b','--ids-canvas':'#f5f5f5','--ids-danger':'#f2a3a7','--ids-success':'#137d40','--ids-warning':'#955e02','--ids-info':'#137d8d'};
function exportEverything() {
  const app = engine();
  app.api.set({...custom, fontFamily:'wanted-sans', colors:{light:everyColor, dark:{...everyColor, '--ids-canvas':'#3a3a3a', '--ids-text':'#eeeeee'}}});
  return app;
}

test('the copied CSS holds only public variables in root theme scopes and matches the screen', () => {
  const app = exportEverything();
  const css = app.api.cssText();
  const scopes = new Set([':root', ':root:not([data-theme])', ':root[data-theme="light"]', ':root[data-theme="dark"]']);
  for (const {selectors} of ruleBlocks(css)) for (const selector of selectors) assert(scopes.has(selector), selector);
  assert.doesNotMatch(css, /\.ids|--_/);
  for (const [name] of css.matchAll(/--[\w-]+/g)) assert.match(name, /^--ids-/);
  assert.equal(app.head.length, 0, 'no component rules are injected');
  const common = ruleBlocks(css).find(block => block.selectors.includes(':root')).values;
  for (const theme of ['light', 'dark', 'light']) {
    app.theme(theme);
    const applied = Object.fromEntries([...app.styles].filter(([name]) => name !== '--unrelated-property'));
    assert.deepEqual(applied, {...common, ...themeBlock(css, theme)}, theme);
  }
});

// Fails when the preferences write a variable that no package style declares or reads.
test('package styles declare or read every variable of the copied CSS', async () => {
  const sheets = await Promise.all(componentStyles.map(file => readFile(new URL(`../packages/react/${file}`, import.meta.url), 'utf8')));
  const packageCss = sheets.join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const known = new Set([...packageCss.matchAll(/(--ids-[\w-]+)\s*:|var\(\s*(--ids-[\w-]+)/g)].map(match => match[1] ?? match[2]));
  const written = new Set([...exportEverything().api.cssText().matchAll(/--ids-[\w-]+/g)].map(match => match[0]));
  assert.deepEqual([...written].filter(name => !known.has(name)).sort(), []);
});

// Records saved before the ids prefix key their colors as --primary and so on.
const legacyColors = {light:{'--primary':'#2255aa','--primary-control':'#FE0','--canvas':'#f5f5f5'}, dark:{'--danger':'#f2a3a7'}};
const migratedColors = {light:{'--ids-primary':'#2255aa','--ids-primary-control':'#ffee00','--ids-canvas':'#f5f5f5'}, dark:{'--ids-danger':'#f2a3a7'}};

test('legacy color keys hydrate without rewriting storage, then save under the new keys', () => {
  const stored = JSON.stringify({...custom, colors:legacyColors, defaultsVersion:3});
  const app = engine({stored});
  assert.deepEqual(plain(app.api.get()), {...custom, colors:migratedColors});
  assert.equal(app.styles.get('--ids-primary'), '#2255aa');
  assert.equal(app.styles.has('--primary'), false, 'no alias is written');
  assert.equal(app.storage.get(storageKey), stored, 'reading does not rewrite the record');
  assert.deepEqual(plain(engine({values:app.storage}).api.get()), plain(app.api.get()), 'a second read is the same');
  app.api.set({fontSize:15});
  assert.deepEqual(JSON.parse(app.storage.get(storageKey)).colors, migratedColors);
  assert.deepEqual(plain(engine({values:app.storage}).api.get()), plain(app.api.get()));
  app.api.set({colors:{light:{'--ids-primary':null}}});
  assert.equal(engine({values:app.storage}).api.get().colors.light['--ids-primary'], undefined, 'a removed color does not come back');
  app.api.reset();
  assert.equal(app.storage.has(storageKey), false);
  assert.deepEqual(plain(engine({values:app.storage}).api.get()), defaults);
});

test('a valid new color key wins over the legacy key and damaged entries alone use defaults', () => {
  const app = engine({stored:JSON.stringify({colors:{light:{
    '--ids-primary':'#111111', '--primary':'#222222',
    '--ids-text':'red', '--text':'#333333',
    '--ids-surface':'#444444', '--surface':'broken',
    '--border':'broken', '--canvas':'#fafafa',
  }, dark:'broken'}})});
  assert.deepEqual(plain(app.api.get()).colors, {light:{'--ids-primary':'#111111','--ids-text':'#333333','--ids-surface':'#444444','--ids-canvas':'#fafafa'}});
});

test('legacy records from another tab synchronize, and blocked storage keeps them usable', () => {
  const app = engine();
  app.storageEvent({key:storageKey,newValue:JSON.stringify({colors:legacyColors})});
  assert.deepEqual(plain(app.api.get()).colors, migratedColors);
  assert.equal(app.events.at(-1).detail.reason, 'storage');
  assert.equal(app.events.at(-1).detail.saved, true);
  app.storageEvent({key:storageKey,newValue:null});
  assert.deepEqual([...app.styles], [['--unrelated-property', 'keep']]);
  const blocked = engine({stored:JSON.stringify({colors:legacyColors}), blocked:{setItem:true,removeItem:true}});
  blocked.api.set({radius:4});
  assert.deepEqual(plain(blocked.api.get()).colors, migratedColors);
  assert.equal(blocked.events.at(-1).detail.saved, false);
  blocked.api.reset();
  assert.equal(blocked.styles.has('--ids-primary'), false);
});

// #37: fields fill with the Canvas and draw their boundary with Neutral steps. A custom Canvas moves
// the boundary along those steps only when the default step falls under 3:1 (before rounding), through
// the package's default field boundaries so --ids-field-border(-hover), the filter row and the cell editor keep theirs.
const colorCss = await readFile(new URL('../packages/react/src/styles/colors.css', import.meta.url), 'utf8');
const neutral = Object.fromEntries([...colorCss.matchAll(/--ids-color-neutral-(\d+): (#[0-9a-f]{6});/g)].map(([, step, color]) => [step, color]));
test('the pre-render Canvas calculation uses the current package Neutral steps', () => {
  const palette = source.match(/const neutralSteps = Object.freeze\((\[[^;]+\])\);/)[1];
  assert.deepEqual(Object.fromEntries(JSON.parse(palette.replace(/,\s*\]$/, ']'))), neutral);
});
const neutralHex = value => neutral[value?.match(/^var\(--ids-color-neutral-(\d+)\)$/)?.[1]];
test('a custom Canvas moves the field boundary along the Neutral steps only below 3:1', () => {
  const packageSteps = {light:{border:'#939393', hover:'#6b6b6b'}, dark:{border:'#797979', hover:'#9f9f9f'}};
  // The default canvas and canvases that already keep 3:1 leave the package steps.
  for (const [theme, colors] of [['light', {'--ids-primary':'#6d28d9'}], ['light', {'--ids-canvas':'#fffdf5'}], ['light', {'--ids-canvas':'#000000'}], ['dark', {'--ids-canvas':'#101010'}], ['dark', {'--ids-canvas':'#ffffff'}]]) {
    const app = engine();
    app.theme(theme);
    app.api.set({colors:{[theme]:colors}});
    assert.equal(app.styles.has('--ids-border-field'), false, `${theme} ${JSON.stringify(colors)} keeps the package boundary`);
    if (theme === 'dark' && colors['--ids-canvas'] === '#ffffff') {
      // The normal step passes on white, but Neutral 400 on hover only reaches 2.65:1.
      assert.equal(app.styles.get('--ids-border-field-hover'), 'var(--ids-color-neutral-700)');
      assert.doesNotMatch(app.api.cssText(), /--ids-border-field:/);
    } else {
      assert.equal(app.styles.has('--ids-border-field-hover'), false);
      assert.doesNotMatch(app.api.cssText(), /--ids-border-field/);
    }
  }
  // The #F5F5F5 canvas from the issue moves the light boundary from Neutral 450 (2.82:1) to 500.
  const issue = engine();
  issue.api.set({colors:{light:{'--ids-canvas':'#f5f5f5'}}});
  assert(measuredContrast('#939393', '#f5f5f5') < 3);
  assert.equal(issue.styles.get('--ids-border-field'), 'var(--ids-color-neutral-500)');
  assert.equal(issue.styles.get('--ids-border-field-hover'), 'var(--ids-color-neutral-650)');
  for (const theme of ['light', 'dark']) {
    for (const canvas of ['#f5f5f5', '#eeeeee', '#dddddd', '#cccccc', '#bbbbbb', '#999999', '#777777', '#555555', '#3a3a3a', '#2a2a2a', '#101010', '#fff4e5', '#e8eefc']) {
      const app = engine();
      app.theme(theme);
      app.api.set({colors:{[theme]:{'--ids-canvas':canvas}}});
      const border = neutralHex(app.styles.get('--ids-border-field')) || packageSteps[theme].border;
      const hover = neutralHex(app.styles.get('--ids-border-field-hover')) || packageSteps[theme].hover;
      const label = `${theme} canvas ${canvas}: border ${border}`;
      const ratio = measuredContrast(border, canvas);
      assert(ratio >= 3, `${label} = ${ratio.toFixed(2)}:1`);
      assert(measuredContrast(hover, canvas) >= 3 && hover !== border, `${label} hover ${hover}`);
      assert.equal(app.styles.has('--ids-border-field'), measuredContrast(packageSteps[theme].border, canvas) < 3, `${label} moves only when the package step fails`);
      if (app.styles.has('--ids-border-field')) {
        assert(measuredContrast(hover, canvas) >= ratio, `${label} hover ${hover} stays further from the canvas`);
        // The first step that reaches 3:1, not the strongest one.
        const steps = Object.values(neutral);
        const previous = steps[steps.indexOf(border) - Math.sign(steps.indexOf(border) - steps.indexOf(packageSteps[theme].border))];
        if (previous !== packageSteps[theme].border) assert(measuredContrast(previous, canvas) < 3, `${label} is the nearest passing step`);
      }
      // Public field tokens stay with the app, and the filter row's on-surface step is untouched.
      for (const property of ['--ids-field-border', '--ids-field-border-hover', '--_ids-field-border-on-surface']) assert.equal(app.styles.has(property), false, `${label} ${property}`);
    }
  }
});

test('the field boundary correction is theme-scoped, exports with the colors and clears with resets', () => {
  const app = engine();
  app.api.set({colors:{light:{'--ids-canvas':'#f5f5f5'}, dark:{'--ids-canvas':'#3a3a3a'}}});
  const blocks = ruleBlocks(app.api.cssText());
  const light = blocks.find(({selectors}) => selectors.includes(':root[data-theme="light"]') && selectors.length === 2)?.values;
  const dark = blocks.find(({selectors}) => selectors.length === 1 && selectors[0] === ':root[data-theme="dark"]')?.values;
  assert.equal(light['--ids-border-field'], 'var(--ids-color-neutral-500)');
  assert.equal(dark['--ids-border-field'], 'var(--ids-color-neutral-500)', 'dark #3a3a3a moves Neutral 550 one step lighter');
  assert.equal(dark['--ids-border-field-hover'], 'var(--ids-color-neutral-350)');
  assert.equal(app.styles.get('--ids-border-field-hover'), 'var(--ids-color-neutral-650)', 'the light page applies its own steps');
  app.theme('dark');
  assert.equal(app.styles.get('--ids-border-field-hover'), 'var(--ids-color-neutral-350)');
  const hydrated = engine({stored:app.storage.get(storageKey)});
  assert.equal(hydrated.styles.get('--ids-border-field'), 'var(--ids-color-neutral-500)', 'stored canvases restore the boundary');
  app.api.set({colors:{dark:{'--ids-canvas':null}}});
  assert.equal(app.styles.has('--ids-border-field'), false, 'resetting the Canvas restores the package boundary');
  app.theme('light');
  assert.equal(app.styles.get('--ids-border-field'), 'var(--ids-color-neutral-500)', 'the other theme keeps its correction');
  app.api.reset();
  assert.equal(app.styles.has('--ids-border-field'), false);
  assert.doesNotMatch(app.api.cssText(), /--ids-border-field/);
});

test('role tokens match the copied CSS, hydrate, synchronize, reset and pause in forced colors', () => {
  const app = engine();
  app.api.set({radius:12, colors:{light:{'--ids-primary-control':'#ffeb3b'}, dark:{'--ids-danger':'#f2a3a7', '--ids-primary':'#000000'}}});
  const css = app.api.cssText();
  assert.match(css, /--ids-control-radius: 12px;/);
  assert.equal(themeBlock(css, 'light')['--ids-primary-control'], '#ffeb3b');
  assert.equal(themeBlock(css, 'dark')['--ids-primary-control'], '#000000');
  assert.match(themeBlock(css, 'dark')['--ids-danger-control'], /^#[0-9a-f]{6}$/);
  app.theme('dark');
  assert.equal(app.api.cssText(), css, 'the export does not depend on the active theme');
  const record = app.storage.get(storageKey);
  const hydrated = engine({stored:record});
  assert.equal(hydrated.api.cssText(), css);
  hydrated.storageEvent({key:storageKey, newValue:null});
  assert.equal(themeBlock(hydrated.api.cssText(), 'light'), undefined);
  hydrated.storageEvent({key:storageKey, newValue:record});
  assert.equal(hydrated.api.cssText(), css);
  const forced = engine({stored:record, forced:true});
  assert.deepEqual([...forced.styles].filter(([name]) => !/^--ids-(?:font|line|badge|space|control)/.test(name)), [['--unrelated-property', 'keep']], 'system colors win in forced-colors mode');
  assert.equal(forced.api.cssText(), css, 'export keeps the saved colors');
  app.api.reset();
  assert.doesNotMatch(app.api.cssText(), /-control:|--ids-control-radius: 12px/);
});

// #44: Button, TextField and Select all draw keyboard focus with --ids-focus. A custom Primary
// moves it in the edited theme only; reset and forced colors leave the package value.
test('a custom Primary moves the shared --ids-focus in each theme, resets and pauses in forced colors', () => {
  const block = (css, selector) => ruleBlocks(css).find(({selectors}) => selectors.includes(selector))?.values;
  for (const theme of ['light', 'dark']) {
    const other = theme === 'light' ? 'dark' : 'light';
    const scope = theme === 'light' ? ':root:not([data-theme])' : ':root[data-theme="dark"]';
    const otherScope = other === 'light' ? ':root:not([data-theme])' : ':root[data-theme="dark"]';
    const app = engine();
    app.theme(theme);
    app.api.set({colors:{[theme]:{'--ids-primary':'#6d28d9'}}});
    assert.equal(app.styles.get('--ids-focus'), 'var(--ids-primary)', `${theme} focus follows Primary on screen`);
    assert.equal(app.styles.has('--focus-on-light'), false, `${theme} does not apply the replaced focus name`);
    const css = app.api.cssText();
    assert.doesNotMatch(css, /--focus-on-light/, 'the copied CSS has no replaced focus alias');
    assert.equal(block(css, scope)['--ids-focus'], 'var(--ids-primary)', `${theme} copied CSS moves --ids-focus`);
    assert.equal(block(css, scope)['--ids-primary'], '#6d28d9');
    assert.equal(block(css, otherScope), undefined, `${other} keeps the package focus`);
    app.theme(other);
    assert.equal(app.styles.has('--ids-focus'), false, `switching to ${other} restores the package focus`);
    app.theme(theme);
    assert.equal(app.styles.get('--ids-focus'), 'var(--ids-primary)');
    app.api.reset();
    assert.equal(app.styles.has('--ids-focus'), false, 'reset removes the focus override');
    assert.doesNotMatch(app.api.cssText(), /--ids-focus:/);
    const record = JSON.stringify({ ...defaults, colors:{[theme]:{'--ids-primary':'#6d28d9'}}, defaultsVersion:3 });
    const forced = engine({stored:record, forced:true});
    forced.theme(theme);
    assert.equal(forced.styles.has('--ids-focus'), false, 'system colors keep Highlight in forced-colors mode');
    assert.match(forced.api.cssText(), /--ids-focus: var\(--ids-primary\);/, 'export keeps the saved focus');
  }
});

test('code highlighting validates values, persists off and restores the docs site palette', () => {
  const app = engine();
  for (const codeHighlight of [true, 'off', 'inherit', '', null, {}, 1]) {
    assert.deepEqual(plain(app.api.set({codeHighlight})), defaults);
  }
  assert.equal(app.storage.has(storageKey), false);
  for (const codeHighlight of ['default', 'subtle', 'vivid', false]) {
    assert.equal(app.api.set({codeHighlight}).codeHighlight, codeHighlight);
    assert.equal(engine({values:app.storage}).api.get().codeHighlight, codeHighlight);
  }
  app.storageEvent({key:storageKey, newValue:JSON.stringify({codeHighlight:'vivid'})});
  assert.equal(app.api.get().codeHighlight, 'vivid');
  assert.equal(app.api.reset().codeHighlight, 'default');
});

test('surface preferences restore before rendering, ignore unknown choices and reset separately from density', () => {
  const view = engine({ stored: JSON.stringify({ surfaceStyle: 'shadow', shadowStrength: 'strong' }) });
  assert.deepEqual(view.dataset, { theme: 'light', surfaceStyle: 'shadow', shadowStrength: 'strong' });
  view.api.set({ shadowStrength: 'unknown', surfaceStyle: 'constructor' });
  assert.equal(view.dataset.shadowStrength, 'strong');
  view.api.setDensity('compact');
  assert.equal(view.dataset.surfaceStyle, 'shadow');
  view.api.set({ surfaceStyle: 'flat' });
  assert.equal(view.api.density(), 'compact');
  assert.match(view.api.cssText(), /data-surface-style="flat"/);
  const restored = engine({ stored: view.storage.get(storageKey) });
  assert.equal(restored.dataset.surfaceStyle, 'flat');
  restored.api.set({ surfaceStyle: 'shadow' });
  assert.equal(restored.dataset.shadowStrength, 'strong');
  restored.api.reset();
  assert.deepEqual(restored.dataset, { theme: 'light' });
  assert.doesNotMatch(restored.api.cssText(), /data-surface-style/);
});

test('motion is optional, persistent and independent of density and surfaces', () => {
  const view = engine({stored: JSON.stringify({motion:'quick', surfaceStyle:'flat'})});
  assert.equal(view.dataset.motion, 'quick');
  view.api.setDensity('compact');
  view.api.set({motion:'constructor'});
  assert.equal(view.api.get().motion, 'quick');
  view.api.set({motion:'none'});
  const other = engine({stored:view.storage.get(storageKey)});
  assert.deepEqual(other.dataset, {theme:'light', surfaceStyle:'flat', motion:'none'});
  assert.match(other.api.cssText(), /data-motion="none"/);
  other.storageEvent({key:storageKey, newValue:JSON.stringify({motion:'smooth'})});
  assert.equal(other.dataset.motion, 'smooth');
  other.api.reset();
  assert.equal(other.dataset.motion, undefined);
  assert.doesNotMatch(other.api.cssText(), /data-motion/);
});
