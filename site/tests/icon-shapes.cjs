const { expect } = require('@playwright/test');
const { createRequire } = require('node:module');
const requireReact = createRequire(require.resolve('../../packages/react/package.json'));
const React = requireReact('react');
const { renderToStaticMarkup } = requireReact('react-dom/server');
const icons = requireReact('@idenflu/idf-ui-react/icons');

// Ignore the per-instance ID while retaining the mask drawing and its reference.
function normalizeIds(markup) {
  const ids = [...markup.matchAll(/id="([^"]+)"/g)];
  return ids.reduce((result, [, id], index) => result.replaceAll(id, `mask-${index}`), markup);
}

function shape(name, fill = false) {
  const base = name.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('');
  const component = icons[base + (fill ? 'FillIcon' : 'Icon')];
  const svg = renderToStaticMarkup(React.createElement(component));
  return normalizeIds(svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''));
}

async function shapes(container) {
  const drawings = await container.locator('svg.idsIcon-root').evaluateAll(nodes => nodes.map(node => node.innerHTML));
  return drawings.map(normalizeIds);
}

async function expectIcon(container, name, fill = false) {
  const icon = container.locator('svg.idsIcon-root');
  await expect(icon).toBeVisible();
  await expect.poll(() => shapes(container), { message: name }).toEqual([shape(name, fill)]);
  return icon;
}

module.exports = { expectIcon, shape, shapes };
