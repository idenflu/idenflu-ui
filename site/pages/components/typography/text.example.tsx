import { Box, Text } from "@idenflu/idf-ui-react";

export function TextStylesExample() {
  return (
    <Box display="grid" gap="var(--ids-space-02)">
      <Text as="p">공급사 28곳의 세금계산서를 확인했습니다.</Text>
      <Text as="p" weight="medium">12월 31일까지 승인해 주세요.</Text>
      <Text as="p" color="secondary">승인한 금액은 다음 영업일에 지급합니다.</Text>
      <Text as="p" color="accent" weight="semibold">3건을 새로 등록했습니다.</Text>
      <Text as="p" color="danger">계좌 정보가 없는 공급사가 2곳 있습니다.</Text>
    </Box>
  );
}
