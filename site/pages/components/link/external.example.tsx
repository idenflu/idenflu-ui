import { Box, Link, Text } from "@idenflu/idf-ui-react";

export function ExternalLinkExample() {
  return (
    <Box display="grid" gap="var(--ids-space-02)" minWidth={0}>
      <Text as="p">
        <Link href="#/foundations/icons" target="_blank">아이콘 목록</Link>을 보면서 작성합니다.
      </Text>
      <Text as="p">
        <Link href="https://github.com/idenflu/idenflu-ui" showExternalIcon>패키지 저장소</Link>에서 변경 내용을 확인합니다.
      </Text>
      <Text as="p">
        <Link href="#/overview" target="_blank" showExternalIcon={false}>문서 처음 화면</Link>을 새 탭에서 엽니다.
      </Text>
    </Box>
  );
}
