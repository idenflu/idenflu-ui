import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Icon } from '../dist/icons/dynamic.js';

// Compare the drawing, independently of the wrapper, size and accessible label.
export function assertIcon(svg, name) {
  assert.equal(svg?.localName, 'svg', name);
  const template = svg.ownerDocument.createElement('div');
  template.innerHTML = renderToStaticMarkup(createElement(Icon, { name }));
  assert.equal(svg.innerHTML, template.firstElementChild.innerHTML, name);
  return svg;
}
