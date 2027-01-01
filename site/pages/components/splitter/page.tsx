import * as React from "react";
import { Box, Segmented } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference } from "./api-reference";
import { CollapsiblePanels } from "./collapse.example";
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
        description="탐색 항목을 선택하고 메모를 입력한 뒤 점선 옆의 막대 손잡이를 끌어 보세요. 점선부터 오른쪽으로 24px 영역을 패널 높이 전체에서 끌 수 있습니다. 손잡이를 제외한 공간을 처음에는 36%와 64%로 나눕니다. 왼쪽 패널은 28%에서 57%까지 조절할 수 있습니다.">
        <ExampleFrame language="tsx" maxHeight={320} label="프로젝트 패널 크기 조절 코드" code={sources["splitter/project"]}>
          <Box mb="var(--ids-space-03)">
            <Segmented label="탐색 패널 배경" options={navBackgrounds}
              value={navBackground} onValueChange={setNavBackground} />
          </Box>
          <ProjectPanels navBackground={navBackground === "surface"} />
        </ExampleFrame>
        <p>Tab으로 손잡이에 이동한 뒤 ←·→로 2%p씩 조절합니다. Home과 End는 최소·최대 너비로 이동합니다. Enter, 손잡이 더블클릭 또는 기본 너비 버튼으로 처음 비율을 복원합니다. 끄는 중에 Escape를 누르면 끌기 전 너비로 돌아갑니다.</p>
        <p>점선만으로도 두 패널을 구분할 수 있습니다. 탐색 영역을 더 분명히 나눌 때는 앱에서 배경을 지정합니다. Splitter는 패널 배경을 칠하지 않습니다. 예제에서는 navBackground가 점선까지 --ids-surface 배경을 채웁니다.</p>
      </Section>
      <Section id="splitter-usage-guide" numbered={false} title="사용 기준"
        description="나란히 놓인 두 영역을 함께 보면서 사용자가 너비를 조절해야 할 때 Splitter를 사용합니다.">
        <ul>
          <li>목록과 상세, 탐색과 본문처럼 내용의 길이가 달라 알맞은 너비가 사용자마다 다른 화면에 적합합니다.</li>
          <li>너비를 조절할 필요가 없으면 <a className="foundation-token-link" href="#/components/grid">Grid</a>로 고정된 비율을 지정합니다.</li>
          <li>잠깐 확인하고 닫는 상세 정보에는 <a className="foundation-token-link" href="#/components/drawer">Drawer</a>를 사용합니다.</li>
          <li>두 패널의 최소 너비에서도 내용을 읽을 수 있게 범위를 정합니다. 좁은 화면에서는 패널을 나란히 두지 말고 한 영역씩 표시합니다.</li>
          <li>한 영역에 집중할 때가 있으면 패널 제목 옆에 <a className="foundation-token-link" href="#/components/splitter?section=splitter-collapse-title">접기와 최대화</a> 버튼을 둡니다. 접힌 패널에 필수 입력이 있으면 제출하기 전에 펼칩니다.</li>
        </ul>
      </Section>
      <Section id="splitter-collapse" numbered={false} title="패널 접기와 최대화, 배치 기억"
        description="배송 메모를 입력하고 너비를 조절한 뒤 각 패널 제목 옆의 버튼으로 접거나 최대화해 보세요. 원래 분할로 버튼을 누르면 직전 너비로 돌아옵니다. 새로고침해도 마지막 배치로 열립니다.">
        <ExampleFrame language="tsx" maxHeight={320} label="패널 접기와 최대화 코드" code={sources["splitter/collapse"]}>
          <CollapsiblePanels />
        </ExampleFrame>
        <p>한쪽을 접으면 반대쪽이 최대화됩니다. collapsed에 접을 패널을 start나 end로 지정하고, null로 되돌립니다. 접는 동안 value는 바뀌지 않으므로 직전 비율을 따로 저장하지 않아도 됩니다.</p>
        <p>손잡이는 접힌 쪽 가장자리에 남습니다. 손잡이에서 Enter나 더블클릭 또는 펼칠 방향의 방향키(목록을 접었으면 →)로 직전 너비를 복원하고, 끌어서 원하는 너비로 펼칠 수도 있습니다.</p>
        <p>접힌 패널은 화면과 Tab 이동에서 빠지지만 입력값과 선택은 유지됩니다. 누른 버튼이 접힌 패널과 함께 사라지면 포커스는 손잡이로 이동하고, 패널을 다른 버튼으로 펼치면 원래 위치로 돌아갑니다.</p>
        <p>storageKey를 지정하면 비율과 접힌 패널을 이 브라우저의 localStorage에 저장합니다. 화면과 사용자마다 다른 키를 사용하세요. 저장소를 쓸 수 없거나 저장된 값이 잘못되면 기본 배치로 열립니다. 여러 기기에서 같은 배치를 쓰려면 storageKey 대신 value와 collapsed를 서버에 저장합니다.</p>
      </Section>
      <APIReference />
    </>
  );
}
