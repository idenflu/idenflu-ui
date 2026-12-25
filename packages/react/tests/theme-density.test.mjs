import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import tokens from '@idenflu/idf-ui-react/tokens.json' with { type: 'json' };
import { createDensityCss, createThemeCss, densityPresets } from '@idenflu/idf-ui-react/theme';

const require = createRequire(import.meta.url);
const rule = (css, name) => css.match(new RegExp(`:where\\(\\[data-screen-density="${name}"\\]\\) \\{([^}]*)\\}`))[1];

test('screen density presets keep the current size as default and only own height and spacing', () => {
  assert.equal(densityPresets.default['--ids-control-base-height'], tokens.control['--ids-control-base-height'].light.css);
  assert.equal(densityPresets.default['--ids-space-unit'], tokens.space['--ids-space-unit'].light.css);
  const css = createDensityCss();
  assert.equal(css, require('@idenflu/idf-ui-react/theme').createDensityCss());
  assert.doesNotMatch(css, /:root|data-brand|data-theme|--ids-(?!space-|control-base-height)/);
  for (const [name, settings] of Object.entries(densityPresets)) {
    const body = rule(css, name);
    for (const [key, value] of Object.entries(settings)) assert.ok(body.includes(`${key}: ${value};`), `${name} ${key}`);
    // A scoped unit changes the steps only when every step is declared in the same scope.
    for (const key of Object.keys(tokens.space)) assert.ok(body.includes(`${key}:`), `${name} ${key}`);
  }
});

test('a color-only brand does not emit the values a screen density owns', () => {
  const { css } = createThemeCss({ name: 'plum', light: { '--ids-primary': '#6b2f8f' }, dark: { '--ids-primary': '#d9b3f2' } });
  assert.doesNotMatch(css, /--ids-control-base-height|--ids-space-/);
});
