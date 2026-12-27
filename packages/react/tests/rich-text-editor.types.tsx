import * as React from 'react';
import {
  RichTextEditor, isRichTextEmpty, richTextFromHtml, richTextToHtml, richTextToText,
  type RichTextDocument, type RichTextEditorClassNames, type RichTextEditorProps, type RichTextImageUpload,
} from '../dist/index.js';

const document = {
  blocks: [
    { type: 'heading', level: 2, content: [{ text: '점검 결과', bold: true }] },
    { type: 'listItem', list: 'ordered', depth: 0, content: [{ text: '문서', link: 'https://example.com' }] },
    { type: 'image', src: '/a.png', alt: '현장' },
    { type: 'table', headerRow: true, rows: [[[{ text: '항목' }], []]] },
  ],
} as const satisfies RichTextDocument;
const upload: RichTextImageUpload = async (file, { signal }) => {
  signal.throwIfAborted();
  return { src: `/files/${file.name}`, alt: '설명' };
};
const classNames: RichTextEditorClassNames = { label: 'a', toolbar: 'b', input: 'c', helperText: 'd', error: 'e' };
const controlled: RichTextEditorProps = { label: '본문', value: document, onValueChange: next => next.blocks.length.toFixed() };

<RichTextEditor ref={React.createRef<HTMLDivElement>()} label="본문" defaultValue={document} name="body" required rows={4} maxRows={12} classNames={classNames} data-testid="body" />;
<RichTextEditor {...controlled} onImageUpload={upload} onUploadingChange={busy => busy.valueOf()} readOnly labelPosition="left" />;
richTextToHtml(richTextFromHtml('<p>본문</p>')).trim();
richTextToText(document).length.toFixed();
isRichTextEmpty(document).valueOf();

// @ts-expect-error a label is required.
<RichTextEditor />;
// @ts-expect-error the value is a document, not HTML.
<RichTextEditor label="본문" value="<p>본문</p>" />;
// @ts-expect-error heading levels start at 2.
<RichTextEditor label="본문" value={{ blocks: [{ type: 'heading', level: 1, content: [] }] }} />;
// @ts-expect-error the upload returns an address in an object.
<RichTextEditor label="본문" onImageUpload={async () => '/a.png'} />;
// @ts-expect-error only documented keys are accepted.
<RichTextEditor label="본문" classNames={{ frame: 'x' }} />;
