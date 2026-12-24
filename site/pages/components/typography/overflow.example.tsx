import { Box, Caption, Heading, Text } from "@idenflu/idf-ui-react";

const note =
  "계약 단가가 바뀐 품목은 변경일 이전 입고분과 이후 입고분을 나눠 계산했습니다. 반품한 수량은 이번 달 금액에서 뺐고, 확인하지 못한 운송비는 다음 달 정산에 포함합니다. 금액이 다르면 담당자에게 알려 주세요.";

export function TextOverflowExample() {
  return (
    <Box display="grid" gap="var(--ids-space-05)" maxWidth="20rem">
      <Box minWidth={0}>
        <Caption as="p">한 줄 · truncate</Caption>
        <Heading as="h3" size="sm" truncate>2026년 12월 수도권 물류센터 공급사 정산 검토 보고서</Heading>
      </Box>
      <Box minWidth={0}>
        <Caption as="p">두 줄 · lineClamp</Caption>
        <Text as="p" lineClamp={2}>{note}</Text>
      </Box>
      <Box minWidth={0}>
        <Caption as="p">세 줄 · 함께 지정하면 lineClamp 우선</Caption>
        <Text as="p" truncate lineClamp={3}>{note}</Text>
      </Box>
    </Box>
  );
}
