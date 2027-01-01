import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Tree } from "@idenflu/idf-ui-react";
import { GridIcon, ListIcon, CalendarIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";
import { TreeExpandToCurrentDemo } from "./expand-to-current-demo";
import { TreeSelectedBackgroundDemo } from "./selected-background-demo";

const treeLabels: Record<string, string> = {
  system: "디자인 시스템",
  brand: "브랜드 가이드",
  components: "컴포넌트",
  docs: "문서",
  about: "프로젝트 소개",
};

export function TreeDemos() {
  const [value, setValue] = React.useState("디자인 시스템");
  return (
    <>
      <Section
        title="계층 탐색"
        description="그룹은 접고 펼치며, 하위 항목을 선택해 현재 위치를 표시합니다."
      >
        <ExampleSource id="doc-components-tree-section-4" code={usage}>
          <div className="site-tree-sample">
            <Tree
              label="프로젝트 파일"
              defaultExpanded={["project", "design"]}
              defaultValue="system"
              onValueChange={(value) => setValue(treeLabels[value] || value)}
              items={[
                {
                  value: "project",
                  label: "프로젝트",
                  children: [
                    {
                      value: "design",
                      label: "디자인",
                      children: [
                        { value: "system", label: "디자인 시스템" },
                        { value: "brand", label: "브랜드 가이드" },
                      ],
                    },
                    {
                      value: "development",
                      label: "개발",
                      children: [
                        { value: "components", label: "컴포넌트" },
                        { value: "docs", label: "문서" },
                      ],
                    },
                    { value: "about", label: "프로젝트 소개" },
                    { value: "archived", label: "보관된 파일", disabled: true },
                  ],
                },
              ]}
            />
          </div>
          <p role="status" className="component-helper">
            선택: {value}
          </p>
        </ExampleSource>
      </Section>
      <Section
        id="tree-usage-guide"
        numbered={false}
        title="사용 기준"
        description="계층이 있는 항목을 펼쳐 보며 하나를 고를 때 Tree를 사용합니다."
      >
        <ul>
          <li>
            같은 수준의 내용을 한 화면에서 나눠 볼 때는 Tabs를 사용합니다.
          </li>
          <li>
            계층이 없는 짧은 목록에서 하나를 고를 때는 Select나 라디오를
            사용합니다. 항목에 대한 작업 목록은 DropdownMenu로 표시합니다.
          </li>
          <li>
            그룹 제목을 접지 않고 고정할 때는 variant="category"를
            지정합니다.
          </li>
          <li>
            사이드 메뉴처럼 현재 위치를 알려야 하면 expandToCurrent를 지정해
            접힌 그룹 안의 현재 항목도 보이게 합니다.
          </li>
          <li>
            항목에 href를 지정하면 링크로 이동합니다. 사용할 수 없는 항목은
            disabled로 표시하고 위치를 유지합니다.
          </li>
        </ul>
      </Section>
      <Section
        title="루트 카테고리"
        description={
          'variant="category"는 자식이 있는 루트를 고정 제목으로 표시하고, 자식이 없는 루트는 선택 가능한 항목으로 표시합니다. 기본값은 "tree"입니다.'
        }
      >
        <ExampleFrame language="tsx" label="루트 카테고리 트리 예제 코드" code={categoryUsage}>
          <div className="site-tree-sample">
            <Tree
              label="카테고리 메뉴"
              variant="category"
              defaultExpanded={["category-design"]}
              defaultValue="category-system"
              items={[
                {
                  value: "category-work",
                  label: "업무 공간",
                  children: [
                    {
                      value: "category-design",
                      label: "디자인",
                      children: [
                        { value: "category-system", label: "디자인 시스템" },
                        { value: "category-brand", label: "브랜드 가이드" },
                      ],
                    },
                  ],
                },
                {
                  value: "category-settings",
                  label: "환경 설정",
                  children: [
                    { value: "category-profile", label: "프로필" },
                    { value: "category-notifications", label: "알림 설정" },
                  ],
                },
                { value: "category-help", label: "도움말" },
              ]}
            />
          </div>
        </ExampleFrame>
      </Section>
      <Section
        title="아이콘이 있는 트리"
        description="각 항목의 종류를 아이콘으로 보조합니다."
      >
        <ExampleFrame language="tsx" label="아이콘이 있는 트리 예제 코드" code={iconUsage}>
          <div className="site-tree-sample">
            <Tree
              label="아이콘 프로젝트 메뉴"
              defaultExpanded={["workspace"]}
              defaultValue="list"
              items={[
                {
                  value: "workspace",
                  label: (
                    <span className="site-icon-label">
                      <GridIcon />
                      워크스페이스
                    </span>
                  ),
                  children: [
                    {
                      value: "list",
                      label: (
                        <span className="site-icon-label">
                          <ListIcon />
                          프로젝트 목록
                        </span>
                      ),
                    },
                    {
                      value: "schedule",
                      label: (
                        <span className="site-icon-label">
                          <CalendarIcon />
                          프로젝트 일정
                        </span>
                      ),
                    },
                  ],
                },
              ]}
            />
          </div>
        </ExampleFrame>
      </Section>
      <TreeExpandToCurrentDemo />
      <TreeSelectedBackgroundDemo />
      <APIReference />
    </>
  );
}

export const usage = `import { useState } from 'react';
import { Tree, type TreeNode } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const items: TreeNode[] = [{
  value: 'project', label: '프로젝트', children: [
    {
      value: 'design', label: '디자인', children: [
        { value: 'system', label: '디자인 시스템' },
        { value: 'brand', label: '브랜드 가이드' },
      ],
    },
    {
      value: 'development', label: '개발', children: [
        { value: 'components', label: '컴포넌트' },
        { value: 'docs', label: '문서' },
      ],
    },
    { value: 'about', label: '프로젝트 소개' },
    { value: 'archived', label: '보관된 파일', disabled: true },
  ],
}];

export function TreeExample() {
  const [selected, setSelected] = useState('system');
  return <div style={{ maxWidth: 360 }}>
    <Tree label="프로젝트 파일" items={items}
          defaultExpanded={['project', 'design']}
          value={selected} onValueChange={setSelected} />
    <p role="status">선택한 값: {selected}</p>
  </div>;
}`;

const categoryUsage = `import { Tree, type TreeNode } from '@idenflu/idf-ui-react';

const items: TreeNode[] = [
  {
    value: 'work', label: '업무 공간', children: [
      {
        value: 'design', label: '디자인', children: [
          { value: 'system', label: '디자인 시스템' },
          { value: 'brand', label: '브랜드 가이드' },
        ],
      },
    ],
  },
  {
    value: 'settings', label: '환경 설정', children: [
      { value: 'profile', label: '프로필' },
      { value: 'notifications', label: '알림 설정' },
    ],
  },
  { value: 'help', label: '도움말' },
];

export function CategoryTreeExample() {
  return (
    <Tree label="카테고리 메뉴" variant="category" items={items}
          defaultExpanded={['design']} defaultValue="system" />
  );
}`;

const iconUsage = `import { Box, Tree, type TreeNode } from '@idenflu/idf-ui-react';
import { GridIcon, ListIcon, CalendarIcon } from '@idenflu/idf-ui-react/icons';
import type { ReactNode } from 'react';

function IconLabel({ icon, children }: { icon: ReactNode; children: string }) {
  return (
    <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
      {icon}
      {children}
    </Box>
  );
}

const items: TreeNode[] = [{
  value: 'workspace',
  label: <IconLabel icon={<GridIcon size={16} />}>워크스페이스</IconLabel>,
  children: [
    { value: 'list', label: <IconLabel icon={<ListIcon size={16} />}>프로젝트 목록</IconLabel> },
    { value: 'schedule', label: <IconLabel icon={<CalendarIcon size={16} />}>프로젝트 일정</IconLabel> },
  ],
}];

export function IconTreeExample() {
  return (
    <Tree label="아이콘 프로젝트 메뉴" items={items}
          defaultExpanded={['workspace']} defaultValue="list" />
  );
}`;
