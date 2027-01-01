import * as React from "react";
import { Segmented, Tree, type TreeNode } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const menu: TreeNode[] = [
  {
    value: "base",
    label: "기준 정보",
    children: [
      { value: "equipment", label: "설비" },
      { value: "workplace", label: "작업장" },
    ],
  },
  {
    value: "inspection",
    label: "점검 관리",
    children: [
      { value: "plan", label: "점검 계획" },
      { value: "result", label: "점검 결과" },
    ],
  },
  { value: "history", label: "이력 조회" },
];
const shortcuts = [
  { value: "workplace", label: "작업장" },
  { value: "plan", label: "점검 계획" },
  { value: "history", label: "이력 조회" },
];

/** A side menu whose current page can be changed from outside the tree. */
export function TreeExpandToCurrentDemo() {
  const [page, setPage] = React.useState("workplace");
  return (
    <Section
      id="tree-expand-to-current"
      numbered={false}
      title="현재 항목까지 펼치기"
      description="사이드 메뉴에 expandToCurrent를 지정하면 처음 표시할 때와 현재 화면이 바뀔 때 상위 그룹을 펼칩니다. 사용자가 접은 그룹은 다른 화면으로 이동할 때까지 접어 둡니다."
    >
      <ExampleFrame label="현재 항목까지 펼치기 예제 코드" language="tsx" maxHeight={480} code={code}>
        <Segmented
          label="현재 화면"
          options={shortcuts}
          value={shortcuts.some((item) => item.value === page) ? page : ""}
          onValueChange={setPage}
        />
        <div className="site-tree-sample">
          <Tree
            label="업무 메뉴"
            items={menu}
            value={page}
            onValueChange={setPage}
            expandToCurrent
          />
        </div>
      </ExampleFrame>
    </Section>
  );
}

const code = `import { useState } from 'react';
import { Box, Segmented, Tree, type TreeNode } from '@idenflu/idf-ui-react';

const menu: TreeNode[] = [
  {
    value: 'base', label: '기준 정보', children: [
      { value: 'equipment', label: '설비' },
      { value: 'workplace', label: '작업장' },
    ],
  },
  {
    value: 'inspection', label: '점검 관리', children: [
      { value: 'plan', label: '점검 계획' },
      { value: 'result', label: '점검 결과' },
    ],
  },
  { value: 'history', label: '이력 조회' },
];
const shortcuts = [
  { value: 'workplace', label: '작업장' },
  { value: 'plan', label: '점검 계획' },
  { value: 'history', label: '이력 조회' },
];

export function SideMenuExample() {
  const [page, setPage] = useState('workplace');
  return (
    <Box display="grid" gap={16} maxWidth={360}>
      <Segmented label="현재 화면" options={shortcuts}
                 value={shortcuts.some(item => item.value === page) ? page : ''}
                 onValueChange={setPage} />
      <Tree label="업무 메뉴" items={menu} value={page} onValueChange={setPage}
            expandToCurrent />
    </Box>
  );
}`;
