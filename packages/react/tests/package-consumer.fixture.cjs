// Executed from a temporary project's directory after npm installs the tarball.
const assert = require('node:assert/strict');
const { readFileSync, realpathSync } = require('node:fs');
const { createRequire } = require('node:module');
const { dirname, isAbsolute, relative, resolve } = require('node:path');
const format = process.argv.find(value => value.startsWith('--format='))?.slice('--format='.length);

async function main() {
  const React = require('react');
  const { renderToString } = require('react-dom/server');
  const components = format === 'esm' ? await import('@idenflu/idf-ui-react') : require('@idenflu/idf-ui-react');
  const icons = format === 'esm' ? await import('@idenflu/idf-ui-react/icons') : require('@idenflu/idf-ui-react/icons');
  const { Button, Select, Grid, Dialog, DataGrid } = components;
  assert.ok([Button, Select, Grid, Dialog, DataGrid, icons.SearchIcon].every(Boolean));
  assert.equal(components.GridItem, undefined, 'only Grid is exported');
  assert.equal(components.NovaSpinner, undefined, 'NovaSpinner was removed in 0.18.0');
  const installedRoot = dirname(require.resolve('@idenflu/idf-ui-react/package.json'));
  const fromInstalled = createRequire(require.resolve('@idenflu/idf-ui-react'));
  assert.equal(fromInstalled('react'), React, 'the package shares the consumer React instance');
  assert.equal(require('react-dom/package.json').version, React.version);
  const markup = renderToString(React.createElement(Grid, { container: true, columns: { xs: 1, sm: 2 } },
    React.createElement(Grid, { size: 'full' }, React.createElement(Button, null, React.createElement(icons.SearchIcon, { label: '검색' }), '검색')),
    React.createElement(Select, { label: '담당 팀', options: [{ value: 'design', label: '디자인' }], defaultValue: 'design', name: 'team' }),
    React.createElement(Dialog, { open: false, modal: false, onOpenChange() {}, 'aria-label': '설정' }, '설정')));
  assert.match(markup, /class="idsGrid-root/);
  assert.match(markup, /role="combobox"/);
  assert.match(markup, /aria-label="검색"/);
  assert.match(markup, /value="design"/);
  assert.match(markup, /aria-modal="false"/);
  let assetCount = 0;
  assert.match(markup, /<svg [^>]*aria-label="검색"/);
  const dynamic = format === 'esm' ? await import('@idenflu/idf-ui-react/icons/dynamic') : require('@idenflu/idf-ui-react/icons/dynamic');
  const names = format === 'esm' ? await import('@idenflu/idf-ui-react/icons/names') : require('@idenflu/idf-ui-react/icons/names');
  assert.equal(components.Icon, undefined);
  assert.ok(names.iconNames.includes('search'));
  assert.equal(renderToString(React.createElement(dynamic.Icon, { name: 'search' })), renderToString(React.createElement(icons.SearchIcon)));
  const styleEntries = ['styles.css', 'normalize.css'];
  const componentCss = readFileSync(require.resolve('@idenflu/idf-ui-react/styles.css'), 'utf8');
  assert.ok(!componentCss.includes('/* src/styles/normalize.css */'), 'normalize.css stays out of styles.css');
  // Removed in 0.18.0. Apps that still import them fail at build time instead of loading stale CSS.
  for (const entry of ['base.css', 'tokens.css', 'fields.css', 'theme.css', 'reset.css']) {
    assert.throws(() => require.resolve(`@idenflu/idf-ui-react/${entry}`), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }, `${entry} is not exported`);
  }
  for (const entry of styleEntries) {
    const filename = require.resolve(`@idenflu/idf-ui-react/${entry}`);
    const css = readFileSync(filename, 'utf8');
    assert.ok(css.length > 0, `${entry} is published`);
    assert.doesNotMatch(css, /\.icon-[a-z]|--icon\s*:/);
    for (const match of css.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) {
      const url = match[1];
      if (/^(?:data:|https?:|#)/.test(url)) continue;
      const asset = realpathSync(resolve(dirname(filename), decodeURIComponent(url.split(/[?#]/)[0])));
      const path = relative(installedRoot, asset);
      assert.ok(!path.startsWith('..') && !isAbsolute(path), `CSS asset is inside the installed package: ${url}`);
      assert.ok(readFileSync(asset).length > 0, `CSS asset is not empty: ${url}`);
      assetCount++;
    }
  }
  assert.ok(assetCount > 0, 'checks the actual CSS font assets');
  assert.ok(readFileSync(require.resolve('@idenflu/idf-ui-react/assets/icons/icons.svg')).length > 0, 'wildcard asset export resolves');
  const pkg = require('@idenflu/idf-ui-react/package.json');
  assert.deepEqual(pkg.sideEffects, ['**/*.css'], 'CSS stays visible to consumer tree shaking');
  // tokens.json is data for code outside CSS; scripts/package-consumer.mjs checks how apps read it.
  assert.deepEqual(Object.keys(pkg.exports).sort(), ['.', './icons', './icons/names', './icons/dynamic', './theme', ...styleEntries.map(name => `./${name}`), './tokens.json', './assets/*', './package.json'].sort());
  console.log(`${React.version} ${format}: 공개 import, SSR, CSS 자산 ${assetCount}개 통과`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
