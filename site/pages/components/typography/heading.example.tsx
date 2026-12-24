import { Box, Heading } from "@idenflu/idf-ui-react";

export function HeadingSizesExample() {
  return (
    <Box display="grid" gap="var(--ids-space-04)">
      <Heading as="h3" size="lg">12월 운영 보고서</Heading>
      <Heading as="h3">공급사별 정산 현황</Heading>
      <Heading as="h4" size="sm">승인 대기 금액</Heading>
    </Box>
  );
}
