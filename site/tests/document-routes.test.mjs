import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {requirePackage} from '../scripts/runtime.mjs';
const ts=requirePackage('typescript');

const source = await readFile(new URL('../document-routes.ts', import.meta.url), 'utf8');
const {outputText} = ts.transpileModule(source, {compilerOptions:{target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.ESNext}});
const {documentHref, parseDocumentHash, groupDocumentSections, uniqueSectionId} = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);

test('document links round-trip the route and encoded section without losing either', () => {
  for (const section of ['data-grid-props-title', '한글 제목 / A&B?']) {
    const href = documentHref('components/data-grid', section);
    assert.deepEqual(parseDocumentHash(href), {path:'components/data-grid', section});
    assert.ok(href.startsWith('#/components/data-grid?section='));
  }
});

test('only playground links preserve their settings while canonicalizing a section URL', () => {
  const path = 'components/text-fields';
  const playgroundProps = 'size=lg&label=A+B%20?';
  for (const section of ['text-field-playground', 'text-area-playground-title']) {
    const href = documentHref(path, section, playgroundProps);
    assert.deepEqual(parseDocumentHash(href), {path, section, playgroundProps});
    assert.equal(href, `#/${path}?section=${section}&props=${encodeURIComponent(playgroundProps)}`);
  }
  assert.deepEqual(parseDocumentHash(`#/${path}?section=usage&props=ignored`), {path, section:'usage'});
  assert.equal(documentHref(path, 'usage', playgroundProps), `#/${path}?section=usage`);
});

test('empty routes, trailing slashes and unknown addresses retain usable route data', () => {
  assert.deepEqual(parseDocumentHash(''), {path:'overview'});
  assert.deepEqual(parseDocumentHash('#/'), {path:'overview'});
  assert.deepEqual(parseDocumentHash('#components/text-fields///?section=examples'), {path:'components/text-fields', section:'examples'});
  assert.deepEqual(parseDocumentHash('#/no-such-document?section=unknown'), {path:'no-such-document', section:'unknown'});
  assert.deepEqual(parseDocumentHash('#/components/data-grid?section='), {path:'components/data-grid'});
  assert.equal(documentHref('overview'), '#/overview');
});

test('long document contents group usage, API, behavior and complete code in order', () => {
  const sections = [
    {id:'demo', title:'기본 데이터그리드'}, {id:'usage', title:'사용 기준'}, {id:'props', title:'속성 · DataGridProps<T>'},
    {id:'events', title:'이벤트·상태 연결'}, {id:'style', title:'스타일'},
    {id:'code', title:'React 사용 예시'},
  ];
  assert.deepEqual(groupDocumentSections(sections), [
    {title:'사용법', sections:sections.slice(0, 2)}, {title:'React API', sections:sections.slice(2, 4)},
    {title:'동작과 스타일', sections:[sections[4]]}, {title:'코드', sections:[sections[5]]},
  ]);
});

test('generated section IDs skip an ID that an explicit target already uses', () => {
  const example = {id:'doc-components-time-picker-section-11'};
  const heading = {};
  const elements = new Map([[example.id, example]]);
  const root = {getElementById:id => elements.get(id) ?? null};
  // The explicit example keeps its shared address and the colliding heading gets a suffix.
  assert.equal(uniqueSectionId('doc-components-time-picker-section-11', heading, root), 'doc-components-time-picker-section-11-2');
  elements.set('doc-components-time-picker-section-11-2', {});
  assert.equal(uniqueSectionId('doc-components-time-picker-section-11', heading, root), 'doc-components-time-picker-section-11-3');
  // Free numbers and the heading's own ID stay as they are, so later sections keep their numbers.
  assert.equal(uniqueSectionId('doc-components-time-picker-section-12', heading, root), 'doc-components-time-picker-section-12');
  elements.set('doc-components-time-picker-section-12', heading);
  assert.equal(uniqueSectionId('doc-components-time-picker-section-12', heading, root), 'doc-components-time-picker-section-12');
});
