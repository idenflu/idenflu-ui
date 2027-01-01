import { ExampleSource } from "../../../components/ExampleSource";
import completeExamples from "../../../dist/complete-examples.json";
import { Box } from '@idenflu/idf-ui-react';
import { Section } from '../../../components/Section';
import { APIReference } from "./api-reference";

function ProjectInfoBox() {
  return <Box
    as="section"
    aria-label="프로젝트 정보"
    display="flex"
    flexDirection="column"
    gap="var(--ids-space-02)"
    padding="var(--ids-space-04)"
    pt="var(--ids-space-02)"
    pb={12}
    pr="var(--ids-space-03)"
    pl={20}
    margin={4}
    mt={8}
    mb={16}
    ml={6}
    mr="var(--ids-space-02)"
    backgroundColor="var(--ids-surface-raised)"
    border="1px solid var(--ids-border)"
    borderRadius="var(--ids-control-radius)"
  >
    <strong>프로젝트 설정</strong>
    <Box color="var(--ids-text-secondary)" pt={8} style={{ paddingTop: 0 }}>프로젝트 이름과 공유 설정을 관리합니다.</Box>
  </Box>;
}

export function BoxDemos() {
  return (
    <>
      <Section title="스타일을 prop으로 지정" description="기본 태그는 div이며 as로 HTML 태그를 바꿀 수 있습니다. pt, pb, pr, pl로 방향별 안쪽 여백을, mt, mb, ml, mr로 방향별 바깥 여백을 지정합니다. 숫자는 px로 적용되며 디자인 토큰은 CSS 변수로 사용할 수 있습니다.">
        <ExampleSource id="doc-components-box-section-2" code={completeExamples["components/box"]}>
          <ProjectInfoBox />
        </ExampleSource>
      </Section>
      <Section id="box-usage" numbered={false} title="사용 기준" description="Box는 HTML 태그와 인라인 스타일을 prop으로 지정하는 범용 컨테이너입니다.">
        <ul className="site-stack">
          <li>예제나 화면의 간단한 배치와 여백에 사용합니다. 콘텐츠의 의미에 맞는 태그는 as로 지정합니다.</li>
          <li>영역 너비에 따라 열 수를 바꾸려면 Grid에 container와 columns를 지정합니다.</li>
          <li>제목, 설명, 하단 정보를 묶은 콘텐츠 단위는 Card를 사용합니다.</li>
          <li>Box에는 기본 테두리, 배경과 모서리가 없습니다. 테두리나 배경을 그릴 때는 <code>borderRadius="var(--ids-control-radius)"</code>를 함께 지정해 Card나 버튼과 모서리를 맞춥니다.</li>
          <li>스타일 prop은 인라인 스타일로 적용합니다. 호버나 미디어 쿼리처럼 상태와 화면 너비에 따른 스타일은 className으로 지정합니다.</li>
        </ul>
      </Section>
      <APIReference />
    </>
  );
}
