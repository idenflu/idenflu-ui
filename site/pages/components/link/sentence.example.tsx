import { Box, Caption, Heading, Link, Text } from "@idenflu/idf-ui-react";

export function SentenceLinkExample() {
  return (
    <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
      <Heading as="h3" size="sm">
        <Link href="#/patterns/project-list">물류 센터 이전</Link> 정산 안내
      </Heading>
      <Text as="p">
        이번 달 정산은 12월 31일에 마감합니다. 승인하기 전에{" "}
        <Link href="#/patterns/save-form">정산 기준</Link>을 확인하고, 금액이 다르면{" "}
        <Link href="#/patterns/files">증빙 파일</Link>을 다시 올려 주세요.
      </Text>
      <Caption as="p">
        기준이 바뀐 날짜는 <Link href="#/overview" color="inherit">변경 이력</Link>에서 볼 수 있습니다.
      </Caption>
    </Box>
  );
}
