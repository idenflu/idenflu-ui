import { Box, Caption, Heading, Text } from "@idenflu/idf-ui-react";

export function TextSemanticsExample() {
  return (
    <Box display="grid" gap="var(--ids-space-03)">
      {/* 제목 단계는 다르지만 화면에서는 같은 크기입니다. */}
      <Heading as="h3" size="sm">지급 안내</Heading>
      <Text as="p">
        승인 기한은 <Text as="strong">12월 31일</Text>입니다. 기한이 지나면{" "}
        <Text as="em">다음 달 정산</Text>으로 넘어갑니다.
      </Text>
      <Heading as="h4" size="sm">지급 계좌</Heading>
      <Text as="p">등록된 대표 계좌로 지급합니다.</Text>
      <Caption as="small">은행 점검 시간에는 지급이 늦어질 수 있습니다.</Caption>
    </Box>
  );
}
