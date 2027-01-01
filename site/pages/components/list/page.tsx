import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Button, List, ListItem, SelectableList, SelectableListItem } from "@idenflu/idf-ui-react";
import { GridIcon, CalendarIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";

export function ListDemos() {
  const [selected, setSelected] = React.useState("디자인 시스템");
  const [fillHeightSelection, setFillHeightSelection] = React.useState("디자인 시스템");
  const [showAllProjects, setShowAllProjects] = React.useState(false);
  const items = [
    {
      name: "디자인 시스템",
      description: "공통 컴포넌트와 사용 기준",
      state: "진행 중",
    },
    {
      name: "브랜드 가이드",
      description: "시각 언어와 브랜드 원칙",
      state: "검토 중",
    },
    {
      name: "웹사이트 개선",
      description: "웹사이트 사용 경험 개선",
      state: "대기",
    },
    {
      name: "보관된 프로젝트",
      description: "현재 선택할 수 없는 프로젝트",
      state: "보관",
      disabled: true,
    },
  ];
  return (
    <>
      <Section
        title="기본 목록"
        description="정보의 제목과 보조 상태를 함께 읽을 수 있도록 배치합니다."
      >
        <ExampleSource id="doc-components-list-section-6" code={usage}>
          <List>
            {items.slice(0, 3).map((item) => (
              <ListItem key={item.name}>
                <span>{item.name}</span>
                <span className="site-list-state">{item.state}</span>
              </ListItem>
            ))}
          </List>
        </ExampleSource>
      </Section>
      <Section
        id="list-usage"
        numbered={false}
        title="사용 기준"
        description="List는 읽기 위주의 짧은 항목 목록, SelectableList는 항목 하나를 고르는 버튼 목록입니다."
      >
        <ul className="site-stack">
          <li>항목을 눌러 현재 선택을 바꿀 때는 SelectableList를 사용하고, 현재 항목에 aria-current를 지정합니다. 여러 항목을 켜고 끌 때는 항목마다 aria-pressed를 지정합니다. 선택 상태는 호출부에서 관리합니다.</li>
          <li>여러 열의 값을 비교하거나 정렬해야 하면 Table이나 DataGrid를 사용합니다.</li>
          <li>항목에 하위 항목이 있는 계층 구조는 Tree를 사용합니다.</li>
          <li>항목 끝에 상태를 표시할 때는 Chip을 항목의 바로 아래에 둡니다. 짧은 문구는 좁은 폭에서도 한 줄을 유지하고, 긴 문구는 항목 너비의 절반까지 넓어진 뒤 줄을 바꿉니다.</li>
          <li>항목이 많아질 수 있으면 maxHeight나 fillHeight로 목록 안에서 스크롤합니다.</li>
          <li>목록에서 고른 항목의 상세를 옆에 표시하는 화면은 <a className="foundation-token-link" href="#/patterns/master-detail">목록과 상세 분할</a>에서 확인합니다.</li>
        </ul>
      </Section>
      <Section
        title="선택 목록"
        description="항목을 선택하면 현재 선택을 표시합니다. 사용할 수 없는 항목은 비활성으로 구분합니다."
      >
        <ExampleFrame language="tsx" label="선택 목록 코드" code={selectableCode}>
          <SelectableList aria-label="프로젝트 선택">
            {items.map((item) => (
              <SelectableListItem
                key={item.name}
                disabled={item.disabled}
                aria-current={selected === item.name ? true : undefined}
                onClick={() => setSelected(item.name)}
              >
                <span>
                  <strong>{item.name}</strong>
                  <small>{item.description}</small>
                </span>
                <span className="site-list-state">{item.state}</span>
              </SelectableListItem>
            ))}
          </SelectableList>
          <p role="status" className="component-helper">
            선택: {selected}
          </p>
        </ExampleFrame>
      </Section>
      <Section
        title="아이콘이 있는 목록"
        description="각 항목의 종류를 텍스트와 아이콘으로 함께 표시합니다."
      >
        <ExampleFrame language="tsx" label="아이콘이 있는 목록 코드" code={iconCode}>
          <List>
            <ListItem>
              <span className="site-icon-label">
                <GridIcon />
                컴포넌트
              </span>
              <span>24개</span>
            </ListItem>
            <ListItem>
              <span className="site-icon-label">
                <CalendarIcon />
                프로젝트 일정
              </span>
              <span>3개</span>
            </ListItem>
          </List>
        </ExampleFrame>
      </Section>
      <Section
        id="list-max-height"
        title="최대 높이에서 스크롤"
        description="maxHeight를 128px로 지정하면 넘치는 항목은 목록 안에서 스크롤됩니다."
      >
        <ExampleFrame language="tsx" label="최대 높이 목록 코드" code={maxHeightCode}>
          <List aria-label="최대 높이가 있는 프로젝트 목록" maxHeight={128}>
            {items.map((item) => (
              <ListItem key={item.name}>{item.name}</ListItem>
            ))}
          </List>
        </ExampleFrame>
      </Section>
      <Section
        id="list-fill-height"
        title="남은 높이 채우기"
        description="fillHeight는 항목이 적어도 세로 Flex 컨테이너의 남은 높이를 채웁니다. 항목을 더 표시하면 목록 안에서 스크롤됩니다."
      >
        <ExampleFrame language="tsx" label="남은 높이 채우기 코드" code={fillHeightCode}>
          <div style={{ display: "flex", flexDirection: "column", height: "min(216px, 55vh)" }}>
            <div className="site-row">
              <h3 id="fill-height-projects-title" className="site-example-title">프로젝트 목록</h3>
              <Button size="sm" variant="outline" disabled={showAllProjects} onClick={() => setShowAllProjects(true)}>
                항목 더 보기
              </Button>
            </div>
            <SelectableList fillHeight aria-labelledby="fill-height-projects-title">
              {(showAllProjects ? items : items.slice(0, 2)).map((item) => (
                <SelectableListItem
                  key={item.name}
                  disabled={item.disabled}
                  aria-current={fillHeightSelection === item.name ? true : undefined}
                  onClick={() => setFillHeightSelection(item.name)}
                >
                  {item.name}
                </SelectableListItem>
              ))}
            </SelectableList>
            <p role="status" className="component-helper" style={{ margin: 0 }}>
              선택: {fillHeightSelection}
            </p>
          </div>
        </ExampleFrame>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}

export const usage = `import { List, ListItem } from "@idenflu/idf-ui-react";

<List>
  <ListItem>
    <span>디자인 시스템</span>
    <span>진행 중</span>
  </ListItem>
  <ListItem>
    <span>브랜드 가이드</span>
    <span>검토 중</span>
  </ListItem>
  <ListItem>
    <span>웹사이트 개선</span>
    <span>대기</span>
  </ListItem>
</List>`;

const selectableCode = `import { useState } from 'react';
import { SelectableList, SelectableListItem } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const projects = [
  { name: '디자인 시스템', description: '공통 컴포넌트와 사용 기준', state: '진행 중' },
  { name: '브랜드 가이드', description: '시각 언어와 브랜드 원칙', state: '검토 중' },
  { name: '웹사이트 개선', description: '웹사이트 사용 경험 개선', state: '대기' },
  { name: '보관된 프로젝트', description: '현재 선택할 수 없는 프로젝트', state: '보관', disabled: true },
];

export function SelectableListExample() {
  const [selected, setSelected] = useState('디자인 시스템');
  return <>
    <SelectableList aria-label="프로젝트 선택">
      {projects.map(project => (
        <SelectableListItem
          key={project.name}
          disabled={project.disabled}
          aria-current={selected === project.name ? true : undefined}
          onClick={() => setSelected(project.name)}
        >
          <span>
            <strong>{project.name}</strong>
            <small>{project.description}</small>
          </span>
          <span>{project.state}</span>
        </SelectableListItem>
      ))}
    </SelectableList>
    <p role="status">선택: {selected}</p>
  </>;
}`;

const iconCode = `import { Box, List, ListItem } from "@idenflu/idf-ui-react";
import { GridIcon, CalendarIcon } from "@idenflu/idf-ui-react/icons";

<List>
  <ListItem>
    <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
      <GridIcon />
      컴포넌트
    </Box>
    <span>24개</span>
  </ListItem>
  <ListItem>
    <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
      <CalendarIcon />
      프로젝트 일정
    </Box>
    <span>3개</span>
  </ListItem>
</List>`;

const maxHeightCode = `import { List, ListItem } from "@idenflu/idf-ui-react";

<List aria-label="최대 높이가 있는 프로젝트 목록" maxHeight={128}>
  <ListItem>디자인 시스템</ListItem>
  <ListItem>브랜드 가이드</ListItem>
  <ListItem>웹사이트 개선</ListItem>
  <ListItem>보관된 프로젝트</ListItem>
</List>`;

const fillHeightCode = `import { useId, useState } from 'react';
import { Box, Button, SelectableList, SelectableListItem } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const projects = ['디자인 시스템', '브랜드 가이드', '웹사이트 개선', '보관된 프로젝트'];

export function FillHeightListExample() {
  const [selected, setSelected] = useState('디자인 시스템');
  const [showAll, setShowAll] = useState(false);
  const titleId = useId();
  return <Box display="flex" flexDirection="column" height={216}>
    <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-02)">
      <h3 id={titleId}>프로젝트 목록</h3>
      <Button size="sm" variant="outline" disabled={showAll} onClick={() => setShowAll(true)}>
        항목 더 보기
      </Button>
    </Box>
    <SelectableList fillHeight aria-labelledby={titleId}>
      {(showAll ? projects : projects.slice(0, 2)).map(name => (
        <SelectableListItem
          key={name}
          disabled={name === '보관된 프로젝트'}
          aria-current={selected === name ? true : undefined}
          onClick={() => setSelected(name)}
        >
          {name}
        </SelectableListItem>
      ))}
    </SelectableList>
    <p role="status">선택: {selected}</p>
  </Box>;
}`;
