import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Button, Icon, Tabs, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { DetailRows } from "../detail-rows";
import { APIReference } from "./api-reference";

export function TabsDemos() {
  const [opened, setOpened] = React.useState(["home", "projects", "draft"]);
  return (
    <>
      <Section
        title="기본 탭"
        description="같은 맥락의 정보를 나눠 보고, 선택한 탭의 내용만 표시합니다."
      >
        <Tabs
          label="설정 분류"
          items={[
            {
              value: "general",
              label: "기본 정보",
              content: (
                <>
                  <h3 className="react-studio-example-title">
                    워크스페이스 정보
                  </h3>
                  <p>함께 작업하는 공간의 기본 정보입니다.</p>
                  <DetailRows
                    items={[
                      ["이름", "idenflu"],
                      ["역할", "편집자"],
                    ]}
                  />
                </>
              ),
            },
            {
              value: "notifications",
              label: "알림",
              content: (
                <>
                  <h3 className="react-studio-example-title">알림 설정</h3>
                  <p>중요한 소식만 필요한 곳에서 받아보세요.</p>
                  <DetailRows
                    items={[
                      ["이메일 알림", "수신 중"],
                      ["활동 요약", "매주 월요일"],
                    ]}
                  />
                </>
              ),
            },
            {
              value: "security",
              label: "보안",
              content: (
                <>
                  <h3 className="react-studio-example-title">계정 보안</h3>
                  <p>계정의 로그인 방식을 확인할 수 있습니다.</p>
                  <DetailRows
                    items={[
                      ["로그인 방식", "이메일"],
                      ["2단계 인증", "사용 중"],
                    ]}
                  />
                </>
              ),
            },
          ]}
        />
        <ExampleSource id="doc-components-tabs-section-7" code={usage} />
      </Section>
      <Section
        title="가로 스크롤 탭"
        description="탭 목록의 너비를 초과하면 가로로 스크롤할 수 있습니다. 트랙패드나 터치로 이동하거나 방향키 및 Home·End 키로 탭을 선택해 보세요. 스크롤바는 표시하지 않으며 선택된 탭은 자동으로 보이는 위치로 이동합니다."
      >
        <Tabs
          className="react-studio-tabs-overflow"
          label="가로 스크롤 탭 예제"
          items={[
            "전체 프로젝트",
            "진행 중 프로젝트",
            "검토 요청",
            "완료된 프로젝트",
            "멤버 관리",
            "워크스페이스 설정",
            "알림 설정",
            "프로젝트 검색",
            "사용자 관리",
            "역할 및 권한",
            "설비 모니터링",
            "시스템 환경 설정",
            "작업 이력 조회",
            "활동 기록",
          ].map((label, index) => ({
            value: String(index),
            label,
            content: <p>{label} 화면입니다.</p>,
          }))}
        />
      </Section>
      <Section
        title="세로 탭"
        description="탭 목록을 왼쪽에, 선택한 내용을 오른쪽에 배치합니다. 위·아래 방향키로 이동하며 Home·End 키를 지원합니다. 비활성 탭은 건너뛰고 입력값은 탭을 전환해도 유지합니다."
      >
        <Tabs
          label="워크스페이스 세로 설정"
          orientation="vertical"
          items={[
            {
              value: "general",
              label: (
                <span className="react-studio-icon-label">
                  <Icon name="settings" />
                  기본 정보
                </span>
              ),
              content: (
                <>
                  <h3 className="react-studio-example-title">
                    워크스페이스 설정
                  </h3>
                  <p>프로젝트에 표시할 이름과 기본 정보를 관리합니다.</p>
                  <TextField label="워크스페이스 이름" defaultValue="idenflu" />
                </>
              ),
            },
            {
              value: "notifications",
              label: (
                <span className="react-studio-icon-label">
                  <Icon name="mail" />
                  알림
                </span>
              ),
              content: (
                <>
                  <h3 className="react-studio-example-title">알림 설정</h3>
                  <p>중요한 알림을 받을 이메일을 지정합니다.</p>
                  <TextField
                    label="알림 받을 이메일"
                    type="email"
                    defaultValue="team@idenflu.com"
                  />
                </>
              ),
            },
            {
              value: "security",
              label: (
                <span className="react-studio-icon-label">
                  <Icon name="shield-check" />
                  보안
                </span>
              ),
              disabled: true,
              content: <p>보안 설정은 관리자만 변경할 수 있습니다.</p>,
            },
            {
              value: "members",
              label: (
                <span className="react-studio-icon-label">
                  <Icon name="users" />
                  멤버
                </span>
              ),
              content: (
                <>
                  <h3 className="react-studio-example-title">멤버 관리</h3>
                  <p>총 12명의 멤버가 함께 작업하고 있습니다.</p>
                  <p>관리자 2명 · 편집자 8명 · 뷰어 2명</p>
                </>
              ),
            },
          ]}
        />
      </Section>
      <Section
        title="비활성 탭"
        description="사용할 수 없는 탭은 선택과 방향키 탐색에서 제외합니다. Home·End 키로 처음과 마지막 탭으로 이동할 수 있습니다."
      >
        <Tabs
          label="프로젝트 분류"
          items={[
            {
              value: "active",
              label: "진행 중 · 3",
              content: (
                <>
                  <h3 className="react-studio-example-title">
                    진행 중인 프로젝트
                  </h3>
                  <p>
                    디자인 시스템, 브랜드 가이드, 웹사이트 개선을 작업하고
                    있습니다.
                  </p>
                </>
              ),
            },
            {
              value: "archived",
              label: "보관됨",
              disabled: true,
              content: "보관된 프로젝트는 관리자만 확인할 수 있습니다.",
            },
            {
              value: "completed",
              label: "완료 · 2",
              content: (
                <>
                  <h3 className="react-studio-example-title">
                    완료한 프로젝트
                  </h3>
                  <p>계정 설정과 알림 개선 작업을 완료했습니다.</p>
                </>
              ),
            },
          ]}
        />
      </Section>
      <Section
        title="아이콘이 있는 탭"
        description="아이콘은 탭 이름을 보조하며 텍스트 라벨과 함께 사용합니다."
      >
        <Tabs
          label="보기 탭"
          items={[
            {
              value: "list",
              label: (
                <span className="react-studio-icon-label">
                  <Icon name="list" />
                  목록
                </span>
              ),
              content: <p>목록으로 프로젝트를 확인합니다.</p>,
            },
            {
              value: "grid",
              label: (
                <span className="react-studio-icon-label">
                  <Icon name="grid" />
                  격자
                </span>
              ),
              content: <p>격자로 프로젝트를 확인합니다.</p>,
            },
            {
              value: "calendar",
              label: (
                <span className="react-studio-icon-label">
                  <Icon name="calendar" />
                  일정
                </span>
              ),
              content: <p>일정별로 프로젝트를 확인합니다.</p>,
            },
          ]}
        />
      </Section>
      <Section
        title="닫을 수 있는 탭"
        description="items의 closable과 onTabClose를 함께 지정합니다. 닫기 버튼 또는 Delete 키로 닫으면 인접한 탭으로 이동합니다. 탭 전환 중 입력값은 유지됩니다."
      >
        <Tabs
          label="열린 작업"
          defaultValue="projects"
          onTabClose={(value) =>
            setOpened((items) => items.filter((item) => item !== value))
          }
          items={opened.map((value) => ({
            value,
            label:
              value === "home"
                ? "홈 (고정)"
                : value === "projects"
                ? "프로젝트"
                : "작성 중",
            closable: value !== "home",
            content:
              value === "home" ? (
                <p>항상 유지하는 기본 화면입니다.</p>
              ) : (
                <TextField
                  label={value === "projects" ? "프로젝트 검색" : "메모"}
                  placeholder="탭을 전환해 입력값 유지를 확인하세요."
                />
              ),
          }))}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => setOpened(["home", "projects", "draft"])}
        >
          예시 탭 다시 열기
        </Button>
        <p className="react-studio-caption">
          React 라벨에는 closeLabel로 닫기 버튼의 이름을 지정하세요.
          value·onValueChange로 활성 탭을 제어하고, onTabClose에서 items를
          갱신합니다.
        </p>
      </Section>
      <APIReference />
    </>
  );
}

export const usage = `import { useState } from 'react';
import { Tabs, type TabOption } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const items: TabOption[] = [
  { value: 'general', label: '기본 정보', content: <p>워크스페이스의 기본 정보입니다.</p> },
  { value: 'notifications', label: '알림', content: <p>이메일과 활동 알림을 설정합니다.</p> },
  { value: 'security', label: '보안', disabled: true, content: <p>관리자에게 문의하세요.</p> },
];

export function TabsExample() {
  const [tab, setTab] = useState('general');
  return <Tabs label="설정 분류" items={items}
               value={tab} onValueChange={setTab} />;
}

export function VerticalTabsExample() {
  return <Tabs label="세로 설정 분류" orientation="vertical" items={items} />;
}

export function ScrollableTabsExample() {
  const scrollItems: TabOption[] = [
    '전체 프로젝트', '진행 중 프로젝트', '검토 요청', '완료된 프로젝트',
    '멤버 관리', '워크스페이스 설정', '알림 설정', '프로젝트 검색',
    '사용자 관리', '역할 및 권한', '설비 모니터링', '시스템 환경 설정',
    '작업 이력 조회', '활동 기록',
  ].map((label, index) => ({
    value: String(index), label, content: <p>{label} 화면입니다.</p>,
  }));
  return <div style={{ width: '100%', minWidth: 0 }}>
    <Tabs label="가로 스크롤 탭 예제" items={scrollItems} />
  </div>;
}`;
