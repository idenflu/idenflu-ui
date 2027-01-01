import * as React from "react";
import { ExampleSource } from "../../../components/ExampleSource";
import { PreviewWidth } from "../../../components/PreviewWidth";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference } from "./api-reference";
import { EquipmentSummaryExample } from "./basic.example";
import { ContractDetailExample } from "./columns.example";
import { CustomerDetailExample } from "./empty-value.example";
import { ProjectSettingsExample } from "./label-left.example";
import { DescriptionListPlaygroundDemos } from "./playground-demo";

export function DescriptionListPage() {
  const [message, setMessage] = React.useState("");
  return (
    <>
      <Section
        id="description-list-basic"
        numbered={false}
        title="기본 예제"
        description="항목의 이름을 값 위에 두고 한 줄에 하나씩 표시합니다. 값에는 글자뿐 아니라 Chip이나 링크도 넣을 수 있습니다."
      >
        <ExampleSource id="description-list-source" code={sources["description-list/basic"]}>
          <EquipmentSummaryExample />
        </ExampleSource>
      </Section>
      <Section
        id="description-list-usage"
        numbered={false}
        title="사용 기준"
        description="저장된 한 건의 정보를 읽는 상세 화면, 패널과 대화상자에 사용합니다."
      >
        <ul>
          <li>같은 항목을 여러 건 비교하면 Table을, 값을 고치는 화면이면 TextField 같은 필드를 사용합니다.</li>
          <li>짧은 값이 여러 개인 상세 화면은 이름을 위에 두고 columns를 늘립니다. 좁은 패널에서 이름을 따라 읽어 내려갈 때는 labelPosition="left"를 사용합니다.</li>
          <li>값이 없는 항목도 지우지 않고 빈 값으로 표시합니다. 해당하지 않는 항목만 뺍니다.</li>
          <li>항목이 많으면 뜻이 같은 것끼리 나누고, 목록마다 제목을 둡니다.</li>
        </ul>
      </Section>
      <DescriptionListPlaygroundDemos />
      <Section
        id="description-list-columns"
        numbered={false}
        title="여러 열과 긴 값"
        description="columns는 한 줄에 놓을 최대 개수입니다. 목록이 좁아지면 두 열, 한 열로 줄어듭니다. 계약명과 메모처럼 긴 값은 fullWidth로 한 줄을 모두 사용합니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="여러 열과 긴 값 코드" code={sources["description-list/columns"]}>
          <PreviewWidth label="여러 열 예제 너비">
            <ContractDetailExample />
          </PreviewWidth>
        </ExampleFrame>
      </Section>
      <Section
        id="description-list-label-left"
        numbered={false}
        title="이름을 왼쪽에 두기"
        description="이름 열은 120px이며 긴 이름과 긴 값은 각자의 열 안에서 줄을 바꿉니다. 값의 너비가 160px보다 좁아지면 모든 이름이 값 위로 올라갑니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="이름을 왼쪽에 두기 코드" code={sources["description-list/label-left"]}>
          <PreviewWidth label="왼쪽 이름 예제 너비">
            <ProjectSettingsExample />
          </PreviewWidth>
        </ExampleFrame>
      </Section>
      <Section
        id="description-list-empty-value"
        numbered={false}
        title="빈 값"
        description="값이 null이거나 빈 문자열이면 —를 표시합니다. 0은 값으로 봅니다. 다음에 할 일이 있으면 emptyValue에 안내나 버튼을 넣습니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="빈 값 코드" code={sources["description-list/empty-value"]}>
          <CustomerDetailExample onAssign={() => setMessage("담당자 지정을 선택했습니다.")} />
          <p role="status" className="component-helper">{message}</p>
        </ExampleFrame>
      </Section>
      <APIReference />
    </>
  );
}
