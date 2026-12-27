import * as React from "react";
import { Box, RichTextEditor, Text, richTextToText, type RichTextDocument } from "@idenflu/idf-ui-react";

const report: RichTextDocument = {
  blocks: [
    { type: "heading", level: 2, content: [{ text: "컨베이어 3호기 정기 점검" }] },
    {
      type: "paragraph",
      content: [
        { text: "벨트 이음부에서 " },
        { text: "마모", bold: true },
        { text: "를 확인해 다음 순서로 조치했습니다." },
      ],
    },
    { type: "listItem", list: "ordered", depth: 0, content: [{ text: "전원을 차단하고 잠금 장치를 걸었습니다." }] },
    { type: "listItem", list: "ordered", depth: 0, content: [{ text: "이음부를 교체하고 장력을 맞췄습니다." }] },
    {
      type: "table",
      headerRow: true,
      rows: [
        [[{ text: "항목" }], [{ text: "기준" }], [{ text: "측정값" }]],
        [[{ text: "장력" }], [{ text: "450N 이상" }], [{ text: "462N" }]],
      ],
    },
    { type: "paragraph", content: [] },
  ],
};

export function InspectionReport() {
  const [value, setValue] = React.useState(report);
  // 앞뒤 공백과 줄바꿈을 뺀 글자 수입니다.
  const count = richTextToText(value).replace(/\s/g, "").length;
  return (
    <Box width="100%" minWidth={0}>
      <RichTextEditor
        label="점검 내용"
        helperText="사진은 끌어다 놓거나 붙여넣어도 됩니다."
        value={value}
        onValueChange={setValue}
        maxRows={20}
      />
      <Text>공백을 뺀 {count.toLocaleString("ko-KR")}자</Text>
    </Box>
  );
}
