import { Grid, Tree, type TreeNode } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const items: TreeNode[] = [
  {
    value: "projects",
    label: "프로젝트",
    children: [
      { value: "system", label: "디자인 시스템" },
      { value: "brand", label: "브랜드 가이드" },
      { value: "archived", label: "보관된 파일", disabled: true },
    ],
  },
];

/** Compares the default selected row fill with showSelectedBackground={false}. */
export function TreeSelectedBackgroundDemo() {
  return (
    <Section
      id="tree-selected-background"
      title="선택 배경"
      description="현재 항목은 왼쪽 선, 글자색과 함께 행 배경을 표시합니다. showSelectedBackground={false}는 배경만 끄고 왼쪽 선, 글자색, 현재 위치 안내와 키보드 포커스를 유지합니다. 다른 항목에 포인터를 올리면 중립색 호버와 선택 배경을 비교할 수 있습니다."
    >
      <ExampleFrame
        language="tsx"
        code={`<Tree label="선택 배경 표시" items={items} defaultExpanded={['projects']} defaultValue="system" />
<Tree label="선택 배경 숨김" items={items} defaultExpanded={['projects']} defaultValue="system"
      showSelectedBackground={false} />`}
      >
        <Grid container columns={{ xs: 1, sm: 2 }} gap={16}>
          <div className="site-tree-sample">
            <Tree label="선택 배경 표시" items={items} defaultExpanded={["projects"]} defaultValue="system" />
          </div>
          <div className="site-tree-sample">
            <Tree
              label="선택 배경 숨김"
              items={items}
              defaultExpanded={["projects"]}
              defaultValue="system"
              showSelectedBackground={false}
            />
          </div>
        </Grid>
      </ExampleFrame>
    </Section>
  );
}
