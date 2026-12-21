import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { act, createElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { CodeBlock, LocaleProvider } from '../dist/index.js';

test('filename labels the header and region independently of highlighting and formatting', () => {
  const code = '{"name":"김민수"}';
  for (const [filename, label, ariaLabel] of [
    [undefined, 'JSON'],
    ['   ', 'JSON'],
    ['  config.txt  ', 'config.txt'],
    ['<img>.json', '<img>.json', '설정 예시'],
  ]) {
    const dom = new JSDOM(renderToString(createElement(CodeBlock, {
      language: 'json', code, format: 'pretty', filename, 'aria-label': ariaLabel,
    })));
    const { document } = dom.window;
    assert.equal(document.querySelector('.idsCodeBlock-language').textContent, label);
    assert.equal(document.querySelector('[role="region"]').getAttribute('aria-label'), ariaLabel ?? label + ' 코드');
    assert.equal(document.querySelector('img'), null);
    assert.equal(document.querySelector('code').textContent, '{\n  "name": "김민수"\n}');
    assert.equal(document.querySelector('.idsCodeBlock-property').textContent, '"name"');
    dom.window.close();
  }
});

test('built-in copy buttons show short text and retain their localized accessible names', () => {
  for (const [locale, copy, text, name] of [
    ['ko', undefined, '복사', '코드 복사'],
    ['en', undefined, 'Copy', 'Copy code'],
    ['en', 'Copy snippet', 'Copy snippet', 'Copy snippet'],
  ]) {
    const dom = new JSDOM(renderToString(createElement(LocaleProvider,
      { locale, messages: { codeBlock: { copy } } },
      createElement(CodeBlock, { language: 'ts', code: 'const a = 1;', copy: true }))));
    const button = dom.window.document.querySelector('button');
    assert.equal(button.textContent, text);
    assert.equal(button.getAttribute('aria-label'), name);
    dom.window.close();
  }
});

test('JSON formatting preserves tokens and supports 0, 2, and 4 space indents', () => {
  const code = String.raw`{"id":9007199254740993,"id":1e+20,"text":"\"{[","empty":[{},[]]}`;
  for (const indentSize of [0, undefined, 4, -1, 1.5, Infinity]) {
    const spaces = [0, 4].includes(indentSize) ? indentSize : 2;
    const indent = ' '.repeat(spaces);
    const expected = [
      '{',
      `${indent}"id": 9007199254740993,`,
      `${indent}"id": 1e+20,`,
      indent + String.raw`"text": "\"{[",`,
      `${indent}"empty": [`,
      `${indent}${indent}{},`,
      `${indent}${indent}[]`,
      `${indent}]`,
      '}',
    ].join('\n');
    const html = renderToString(createElement(CodeBlock, { code, language: 'JSON', format: 'pretty', indentSize }));
    const dom = new JSDOM(html);
    assert.equal(dom.window.document.querySelector('code').textContent, expected);
    dom.window.close();
  }
});

test('defaults, unsupported languages, and invalid JSON display literal source', () => {
  for (const props of [
    { language: 'json', code: '\n{"value":"<button>"}' },
    { language: 'json', code: '{"value":', format: 'pretty' },
    { language: 'YAML', code: 'name: <button>', format: 'pretty' },
  ]) {
    const dom = new JSDOM(renderToString(createElement(CodeBlock, props)));
    assert.equal(dom.window.document.querySelector('code').textContent, props.code);
    assert.equal(dom.window.document.querySelector('button'), null);
    dom.window.close();
  }
});

test('XML hydrates without mismatch and preserves mixed content and xml:space', async () => {
  const code = '<?xml version="1.0"?><root><group><leaf/></group><p>Hi <b>there</b> !</p><keep xml:space="preserve"><inner>  <leaf/>  </inner></keep></root>';
  const props = { code, language: 'xml', format: 'pretty' };
  const dom = new JSDOM(renderToString(createElement(CodeBlock, props)));
  const { window } = dom;
  const { document } = window;
  Object.assign(globalThis, { window, document, DOMParser: window.DOMParser, XMLSerializer: window.XMLSerializer, IS_REACT_ACT_ENVIRONMENT: true });
  const text = () => document.querySelector('code').textContent;
  const errors = [];
  let root;
  try {
    assert.equal(text(), code);
    await act(async () => {
      root = hydrateRoot(document.body, createElement(CodeBlock, props), { onRecoverableError: error => errors.push(error) });
    });
    assert.deepEqual(errors, []);

    for (const indentSize of [2, 0, 4]) {
      await act(async () => root.render(createElement(CodeBlock, { ...props, indentSize })));
      const indent = ' '.repeat(indentSize);
      assert.equal(text(), [
        '<?xml version="1.0"?>', '<root>', `${indent}<group>`, `${indent}${indent}<leaf/>`,
        `${indent}</group>`, `${indent}<p>Hi <b>there</b> !</p>`,
        `${indent}<keep xml:space="preserve"><inner>  <leaf/>  </inner></keep>`, '</root>',
      ].join('\n'));
    }

    for (const source of ['<root><broken></root>', '<!DOCTYPE root><root><leaf/></root>']) {
      await act(async () => root.render(createElement(CodeBlock, { ...props, code: source })));
      assert.equal(text(), source);
    }
  } finally {
    if (root) await act(async () => root.unmount());
    dom.window.close();
    for (const key of ['window', 'document', 'DOMParser', 'XMLSerializer', 'IS_REACT_ACT_ENVIRONMENT']) delete globalThis[key];
  }
});

test('syntax colors respect the package default, explicit styles, disabled and unknown languages', () => {
  const code = 'const html = "<img onerror=alert(1)>"; // 예시\n  const id = 9007199254740993;';
  for (const highlight of [undefined, 'default', 'subtle', 'vivid', false]) {
    const dom = new JSDOM(renderToString(createElement(CodeBlock, { code, language: ' JS ', highlight })));
    const { document } = dom.window;
    assert.equal(document.querySelector('code').textContent, code);
    assert.equal(document.querySelector('img'), null);
    if (highlight === false) {
      assert.equal(document.querySelector('code').childElementCount, 0);
    } else {
      assert.ok(document.querySelector('.idsCodeBlock-' + (highlight ?? 'default')));
      assert.equal(document.querySelector('.idsCodeBlock-keyword').textContent, 'const');
      assert.equal(document.querySelector('.idsCodeBlock-number').textContent, '9007199254740993');
      assert.equal(document.querySelector('.idsCodeBlock-comment').textContent, '// 예시');
    }
    dom.window.close();
  }
  for (const language of ['unknown', '__proto__', 'toString', 'constructor', '']) {
    const dom = new JSDOM(renderToString(createElement(CodeBlock, { language, code })));
    const block = dom.window.document.querySelector('code');
    assert.equal(block.textContent, code);
    assert.equal(block.childElementCount, 0);
    dom.window.close();
  }
});

test('27 languages and common aliases preserve source and produce syntax tokens', () => {
  const { CodeBlock: CommonJSCodeBlock } = createRequire(import.meta.url)('../dist/index.cjs');
  const snippets = [
    ['tsx', 'const el = <Button color="primary" />;'], ['jsx', '<span>{n}</span>'],
    ['typescript ts', 'const count: number = 1;'], ['javascript js', 'const item = true;'],
    ['html', '<div title="&amp;">가</div>'], ['css', '.test { color: red; }'],
    ['scss', '$width: 10px;'], ['json', '{"name": "A"}'], ['xml', '<item id="0"/>'],
    ['yaml yml', 'name: test'], ['markdown md', '# Heading'], ['sql', "SELECT 'hi';"],
    ['graphql gql', 'query Get { id }'], ['bash sh shell', 'echo "hi"'], ['dockerfile docker', 'FROM alpine'],
    ['python py', 'def hello(): pass'], ['java', 'public class Test {}'], ['c', 'int main() {}'],
    ['cpp c++', 'int main() {}'], ['csharp c# cs', 'string name = "A";'], ['go', 'package main'],
    ['rust', 'fn main() {}'], ['php', '<?php echo 42;'], ['ruby rb', 'def hello; end'],
    ['swift', 'let id = 42'], ['kotlin kt', 'val id = 42'], ['dart', 'var id = 42;'],
  ];
  const renderings = snippets.flatMap(([names, code]) => names.split(' ').map(language => {
    const markup = renderToString(createElement(CodeBlock, { language, code }));
    assert.equal(renderToString(createElement(CommonJSCodeBlock, { language, code })), markup, language);
    return { language, code, markup };
  }));
  const dom = new JSDOM(renderings.map(item => item.markup).join(''));
  const blocks = dom.window.document.querySelectorAll('code');
  renderings.forEach(({ language, code }, index) => {
    assert.equal(blocks[index].textContent, code, language);
    assert.ok(blocks[index].querySelector('span'), language);
  });
  dom.window.close();
});
