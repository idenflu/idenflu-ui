import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Button, Icon, List, ListItem, SelectableList, SelectableListItem } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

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
        <List>
          {items.slice(0, 3).map((item) => (
            <ListItem key={item.name}>
              <span>{item.name}</span>
              <span className="react-studio-list-state">{item.state}</span>
            </ListItem>
          ))}
        </List>
        <ExampleSource id="doc-components-list-section-6" code={usage} />
      </Section>
      <Section
        title="선택 목록"
        description="항목을 선택하면 현재 선택을 표시합니다. 사용할 수 없는 항목은 비활성으로 구분합니다."
      >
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
              <span className="react-studio-list-state">{item.state}</span>
            </SelectableListItem>
          ))}
        </SelectableList>
        <p role="status" className="component-helper">
          선택: {selected}
        </p>
      </Section>
      <Section
        title="아이콘이 있는 목록"
        description="각 항목의 종류를 텍스트와 아이콘으로 함께 표시합니다."
      >
        <List>
          <ListItem>
            <span className="react-studio-icon-label">
              <Icon name="grid" />
              컴포넌트
            </span>
            <span>24개</span>
          </ListItem>
          <ListItem>
            <span className="react-studio-icon-label">
              <Icon name="calendar" />
              프로젝트 일정
            </span>
            <span>3개</span>
          </ListItem>
        </List>
      </Section>
      <Section
        id="list-max-height"
        title="최대 높이에서 스크롤"
        description="maxHeight를 128px로 지정하면 넘치는 항목은 목록 안에서 스크롤됩니다."
      >
        <List aria-label="최대 높이가 있는 프로젝트 목록" maxHeight={128}>
          {items.map((item) => (
            <ListItem key={item.name}>{item.name}</ListItem>
          ))}
        </List>
      </Section>
      <Section
        id="list-fill-height"
        title="남은 높이 채우기"
        description="fillHeight는 항목이 적어도 세로 Flex 컨테이너의 남은 높이를 채웁니다. 항목을 더 표시하면 목록 안에서 스크롤됩니다."
      >
        <div style={{ display: "flex", flexDirection: "column", height: "min(216px, 55vh)" }}>
          <div className="react-studio-row">
            <h3 id="fill-height-projects-title" className="react-studio-example-title">프로젝트 목록</h3>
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
      </Section>
      <APIReference />
    </>
  );
}

export const usage = "<List><ListItem>디자인 시스템</ListItem></List>";
