import * as React from "react";
import {
  Box,
  Button,
  CodeBlock,
  RichTextEditor,
  richTextFromHtml,
  richTextToHtml,
  type RichTextDocument,
} from "@idenflu/idf-ui-react";

// 이전 게시판에 저장된 HTML입니다. 스크립트와 이벤트 속성이 섞여 있습니다.
const stored = `<h1>창고 이전 안내</h1>
<p onclick="alert('실행됨')">1월 15일부터 <b>제2창고</b>를 사용합니다.
<a href="javascript:alert('실행됨')">약도</a>와 <a href="https://example.com/map">지도</a>를 확인하세요.</p>
<ul><li>입고는 북문</li><li>출고는 남문</li></ul>
<script>alert('실행됨')</script>`;

export function StoredHtml() {
  const [value, setValue] = React.useState<RichTextDocument>({ blocks: [] });
  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <div>
        <Button variant="outline" color="secondary" onClick={() => setValue(richTextFromHtml(stored))}>
          저장된 HTML 불러오기
        </Button>
      </div>
      <RichTextEditor label="이전 게시글" readOnly value={value} />
      <CodeBlock language="html" aria-label="다시 저장할 HTML" code={richTextToHtml(value)} />
    </Box>
  );
}
