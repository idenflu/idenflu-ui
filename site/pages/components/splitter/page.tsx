import * as React from "react";
import { Box, CodeBlock, Segmented } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference } from "./api-reference";
import { ProjectPanels } from "./project.example";

const navBackgrounds = [
  { value: "none", label: "배경 없음" },
  { value: "surface", label: "옅은 중립색" },
];

export function SplitterPage() {
  const [navBackground, setNavBackground] = React.useState("none");
  return (
    <>
      <Section id="splitter-project" title="좌우 패널 너비 조절"
        description="탐색 항목을 선택하고 메모를 입력한 뒤 가운데 세로선이나 도트 손잡이를 끌어 보세요. 선 양옆을 포함한 24px 영역을 패널 높이 전체에서 끌 수 있습니다. 손잡이를 제외한 공간을 처음에는 36%와 64%로 나눕니다. 왼쪽 패널은 28%에서 57%까지 조절할 수 있습니다.">
        <Box mb="var(--space-03)">
          <Segmented label="탐색 패널 배경" options={navBackgrounds}
            value={navBackground} onValueChange={setNavBackground} />
        </Box>
        <ProjectPanels navBackground={navBackground === "surface"} />
        <p>Tab으로 손잡이에 이동한 뒤 ←·→로 2%p씩 조절합니다. Home과 End는 최소·최대 너비로 이동합니다. Enter, 손잡이 더블클릭 또는 기본 너비 버튼으로 처음 비율을 복원합니다.</p>
        <p>세로선만으로도 두 패널을 구분할 수 있습니다. 탐색 영역을 더 분명히 나눌 때는 앱에서 배경을 지정합니다. Splitter는 패널 배경을 칠하지 않습니다. 예제에서는 navBackground가 세로선까지 --surface 배경을 채웁니다.</p>
        <CodeBlock language="tsx" maxHeight={320} copy aria-label="프로젝트 패널 크기 조절 코드"
          code={sources["splitter/project"]} />
      </Section>
      <APIReference />
    </>
  );
}
