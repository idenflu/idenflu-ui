import { Box, Button, CodeBlock } from "@idenflu/idf-ui-react";

/** Compares the default and fullWidth widths in one grid inside the size section. */
export function ButtonFullWidthDemo() {
  return (
    <Box display="grid" gap={16} minWidth={0}>
      <h3 className="site-example-title">버튼 너비</h3>
      <Box display="grid" gap={12} width="100%" maxWidth={360}>
        <Button>기본 버튼</Button>
        <Button fullWidth>전체 너비 버튼</Button>
      </Box>
      <CodeBlock aria-label="버튼 너비 코드"
        code={`<Box display="grid" gap={12} width="100%" maxWidth={360}>
  <Button>기본 버튼</Button>
  <Button fullWidth>전체 너비 버튼</Button>
</Box>`}
        language="jsx"
        copy
      />
    </Box>
  );
}
