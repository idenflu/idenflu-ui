import { CodeBlock, Link } from "@idenflu/idf-ui-react";
import sources from "../../../dist/demo-sources.json";
import { Section } from "../../../components/Section";
import { TreeGridAPIReference } from "./api-reference";
import { ControlledTreeGrid } from "./controlled.example";
import { OrganizationGrid } from "./organization.example";

export function TreeGridPage() {
  return <>
    <Section
      id="tree-grid-organization"
      title="조직별 현황"
      description="첫 열의 화살표로 조직, 부서, 팀을 펼치고 접으며 인원과 처리 현황을 비교합니다. 하위 행이 없는 감사실과 팀에는 화살표가 없습니다."
    >
      <OrganizationGrid />
      <CodeBlock code={sources["tree-grid/organization"]} language="tsx" format="none" copy filename="OrganizationGrid.tsx" />
    </Section>
    <Section
      id="tree-grid-usage-guide"
      numbered={false}
      title="사용 기준"
      description="상위와 하위 항목을 펼쳐 가며 여러 열의 값을 비교할 때 TreeGrid를 사용합니다."
    >
      <ul>
        <li>계층에서 이름만 보고 이동하거나 선택할 때는 <Link href="#/components/tree">Tree</Link>를, 폼에서 값 하나를 고를 때는 <Link href="#/components/tree-select">TreeSelect</Link>를 사용합니다.</li>
        <li>계층이 없는 목록을 정렬하고 필터링하거나 셀을 편집할 때는 <Link href="#/components/data-grid">DataGrid</Link>를 사용합니다.</li>
        <li>첫 열에는 행의 이름을 두고, 금액과 수량 열에는 align="end"를 지정합니다. id, header, accessor, cell, align은 DataGrid 열과 뜻이 같습니다.</li>
        <li>getRowId에는 배열 순서나 이름 대신 바뀌지 않는 ID를 반환합니다. 펼침 상태와 포커스가 이 값을 따라갑니다.</li>
        <li>상위 행의 합계는 앱에서 계산해 값으로 전달합니다. 행 선택, 정렬, 편집, 하위 행의 지연 로딩과 가상 스크롤은 지원하지 않습니다.</li>
      </ul>
    </Section>
    <Section
      id="tree-grid-expanded"
      title="펼침 상태 제어"
      description="펼친 행의 ID를 앱에서 관리합니다. 순서를 바꿔도 같은 ID의 행이 펼쳐져 있습니다. 상태를 직접 관리하지 않으려면 defaultExpanded로 처음 펼칠 행만 지정합니다."
    >
      <ControlledTreeGrid />
      <CodeBlock code={sources["tree-grid/controlled"]} language="tsx" format="none" copy filename="ControlledTreeGrid.tsx" />
    </Section>
    <TreeGridAPIReference />
  </>;
}
