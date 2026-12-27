import * as React from "react";
import { Box, Button, RichTextEditor, Text, TextField, isRichTextEmpty, type RichTextDocument } from "@idenflu/idf-ui-react";

export function NoticeForm() {
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const body = React.useRef<HTMLDivElement>(null);
  return (
    <Box width="100%" minWidth={0}>
      <form
        style={{ display: "grid", gap: "var(--ids-space-04)" }}
        onReset={() => {
          setError("");
          setNotice("");
        }}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const saved = JSON.parse(String(data.get("body"))) as RichTextDocument;
          // 서버의 검사 결과를 흉내 냅니다. 공지에는 표나 목록이 하나 이상 있어야 합니다.
          const structured = saved.blocks.some((block) => block.type === "table" || block.type === "listItem");
          if (isRichTextEmpty(saved) || !structured) {
            setError("작업 일정을 목록이나 표로 정리하세요.");
            setNotice("");
            body.current?.focus();
            return;
          }
          setError("");
          setNotice(`‘${data.get("title")}’ 공지를 등록했습니다.`);
        }}
      >
        <TextField label="제목" name="title" required defaultValue="정기 점검 안내" />
        <RichTextEditor
          ref={body}
          label="공지 내용"
          name="body"
          required
          rows={5}
          allowImages={false}
          placeholder="점검 대상과 일정을 입력하세요."
          error={error}
        />
        <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
          <Button type="submit">등록</Button>
          <Button type="reset" variant="outline" color="secondary">
            초기화
          </Button>
          <Text role="status">{notice}</Text>
        </Box>
      </form>
    </Box>
  );
}
