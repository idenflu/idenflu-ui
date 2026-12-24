import { Box, Caption, Text } from "@idenflu/idf-ui-react";

export function CaptionExample() {
  return (
    <Box display="grid" gap="var(--ids-space-01)">
      <Text as="p" weight="medium">정산 내역.xlsx</Text>
      <Caption as="p">2.4MB · 12월 23일 09:30 업로드</Caption>
      <Caption as="p" color="danger">필수 열 ‘사업자번호’가 없습니다.</Caption>
    </Box>
  );
}
