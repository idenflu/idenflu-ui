import { Box, Heading, Text } from "@idenflu/idf-ui-react";

export function TextAlignExample() {
  return (
    <Box display="grid" gap="var(--ids-space-04)" maxWidth="24rem" padding="var(--ids-space-04)"
      border="1px solid var(--ids-border)" borderRadius="var(--ids-control-radius)">
      <Text as="p" align="start">시작 정렬</Text>
      <Text as="p" align="center">가운데 정렬</Text>
      <Text as="p" align="end">끝 정렬</Text>
      {/* align을 생략하면 바깥 요소의 정렬을 이어받습니다. */}
      <Box style={{ textAlign: "center" }}>
        <Heading as="h3" size="sm">등록한 공급사가 없습니다</Heading>
        <Text as="p" color="secondary">공급사를 등록하면 정산 현황이 표시됩니다.</Text>
      </Box>
    </Box>
  );
}
