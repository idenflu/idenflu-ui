import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Button, DescriptionList, DescriptionListItem, Tabs, TextField } from "@idenflu/idf-ui-react";
import { SettingsIcon, MailIcon, ShieldCheckIcon, UsersIcon, ListIcon, GridIcon, CalendarIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference, KeyboardReference } from "./api-reference";
import { CloseManyTabsExample } from "./close-many.example";
import { ConfirmCloseTabsExample } from "./confirm-close.example";
import { TabMenuActionsExample } from "./menu-actions.example";
import { TabsPlaygroundDemos } from "./playground-demo";

export function TabsDemos() {
  const [opened, setOpened] = React.useState(["home", "projects", "draft"]);
  const [selectedWork, setSelectedWork] = React.useState("projects");

  const closeWork = (value: string) => {
    const index = opened.indexOf(value);
    if (value === selectedWork) {
      setSelectedWork(opened[index - 1] ?? opened[index + 1] ?? "home");
    }
    setOpened((items) => items.filter((item) => item !== value));
  };
  return (
    <>
      <Section
        title="기본 탭"
        description="같은 맥락의 정보를 나눠 보고, 선택한 탭의 내용만 표시합니다."
      >
        <ExampleSource id="doc-components-tabs-section-7" code={usage}>
          <Tabs
            className="site-tabs"
            label="설정 분류"
            items={[
              {
                value: "general",
                label: "기본 정보",
                content: (
                  <>
                    <h3 className="site-example-title">
                      워크스페이스 정보
                    </h3>
                    <p>함께 작업하는 공간의 기본 정보입니다.</p>
                    <DescriptionList labelPosition="left" style={{ marginTop: "var(--ids-space-02)" }}>
                      <DescriptionListItem label="이름">idenflu</DescriptionListItem>
                      <DescriptionListItem label="역할">편집자</DescriptionListItem>
                    </DescriptionList>
                  </>
                ),
              },
              {
                value: "notifications",
                label: "알림",
                content: (
                  <>
                    <h3 className="site-example-title">알림 설정</h3>
                    <p>중요한 소식만 필요한 곳에서 받아보세요.</p>
                    <DescriptionList labelPosition="left" style={{ marginTop: "var(--ids-space-02)" }}>
                      <DescriptionListItem label="이메일 알림">수신 중</DescriptionListItem>
                      <DescriptionListItem label="활동 요약">매주 월요일</DescriptionListItem>
                    </DescriptionList>
                  </>
                ),
              },
              {
                value: "security",
                label: "보안",
                content: (
                  <>
                    <h3 className="site-example-title">계정 보안</h3>
                    <p>계정의 로그인 방식을 확인할 수 있습니다.</p>
                    <DescriptionList labelPosition="left" style={{ marginTop: "var(--ids-space-02)" }}>
                      <DescriptionListItem label="로그인 방식">이메일</DescriptionListItem>
                      <DescriptionListItem label="2단계 인증">사용 중</DescriptionListItem>
                    </DescriptionList>
                  </>
                ),
              },
            ]}
          />
        </ExampleSource>
      </Section>
      <Section
        id="tabs-usage-guide"
        numbered={false}
        title="사용 기준"
        description="같은 화면 안에서 관련 내용을 나눠 볼 때 Tabs를 사용합니다."
      >
        <ul>
          <li>
            탭마다 다른 패널을 표시합니다. 같은 목록의 보기 방식이나 필터만
            바꿀 때는 <a className="foundation-token-link" href="#/components/segmented">Segmented</a>를 사용합니다.
          </li>
          <li>
            선택지가 많거나 화면 공간이 좁으면 Select로 고릅니다. 계층이
            있는 분류는 Tree로 탐색합니다.
          </li>
          <li>
            다른 페이지로 이동하는 메뉴에는 Tabs 대신 링크를 사용합니다.
          </li>
          <li>
            사용할 수 없는 탭은 disabled로 남겨 위치를 유지합니다. 사용자가
            열고 닫는 작업 탭만 closable과 onClose를 지정합니다.
          </li>
          <li>
            다른 탭을 선택하면 선택 표시선이 새 탭으로 이동합니다. 전환
            시간은 --ids-motion-fast를 따르고, 동작 줄이기 설정에서는 바로
            바뀝니다.
          </li>
          <li>
            가로 탭이 넘치면 이동 버튼과 전체 탭 버튼을 기본으로 제공합니다.
            앱에서 같은 기능을 이미 만들었다면 showScrollButtons와
            showAllTabsButton을 각각 false로 지정합니다. 숨긴 버튼의 여백도
            함께 사라지고, 방향키와 밀어서 이동하는 동작은 유지됩니다.
          </li>
          <li>
            탭에 관련된 작업은 menuItems로, 여러 탭을 한 번에 닫는 요청은
            onCloseMany로 전체 탭 메뉴에 추가합니다. 탭 목록을 다시 만들
            필요가 없습니다.
          </li>
        </ul>
      </Section>
      <TabsPlaygroundDemos />
      <Section
        title="가로 스크롤 탭"
        description="탭이 목록의 너비를 넘으면 양 끝에 이동 버튼이 나타납니다. 왼쪽 버튼은 이전 탭을, 오른쪽 버튼은 다음 탭을 보여 주며 선택한 탭은 바꾸지 않습니다. 더 볼 탭이 없는 쪽은 비활성으로 표시합니다. 맨 끝의 전체 탭 버튼을 누르면 화면 밖의 ‘활동 기록’ 같은 탭을 목록에서 바로 선택할 수 있습니다. 방향키나 Home·End 키로 선택한 탭은 자동으로 보이는 위치로 이동합니다. 터치 화면에서는 목록을 직접 밀 수 있어 이동 버튼 대신 탭이 가려진 쪽에 음영을 표시합니다. 모든 탭이 보이면 버튼과 음영은 사라집니다."
      >
        <ExampleFrame language="tsx" label="가로 스크롤 탭 예제 코드" code={scrollUsage}>
          <Tabs
            className="site-tabs-overflow"
            classNames={{ scrollButton: "example-tab-step" }}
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
        </ExampleFrame>
      </Section>
      <Section
        title="세로 탭"
        description="탭 목록을 왼쪽에, 선택한 내용을 오른쪽에 배치합니다. 위·아래 방향키로 이동하며 Home·End 키를 지원합니다. 비활성 탭은 건너뛰고 입력값은 탭을 전환해도 유지합니다."
      >
        <ExampleFrame language="tsx" label="세로 탭 예제 코드" code={verticalUsage}>
          <Tabs
            className="site-tabs"
            label="워크스페이스 세로 설정"
            orientation="vertical"
            items={[
              {
                value: "general",
                label: (
                  <span className="site-icon-label">
                    <SettingsIcon />
                    기본 정보
                  </span>
                ),
                content: (
                  <>
                    <h3 className="site-example-title">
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
                  <span className="site-icon-label">
                    <MailIcon />
                    알림
                  </span>
                ),
                content: (
                  <>
                    <h3 className="site-example-title">알림 설정</h3>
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
                  <span className="site-icon-label">
                    <ShieldCheckIcon />
                    보안
                  </span>
                ),
                disabled: true,
                content: <p>보안 설정은 관리자만 변경할 수 있습니다.</p>,
              },
              {
                value: "members",
                label: (
                  <span className="site-icon-label">
                    <UsersIcon />
                    멤버
                  </span>
                ),
                content: (
                  <>
                    <h3 className="site-example-title">멤버 관리</h3>
                    <p>총 12명의 멤버가 함께 작업하고 있습니다.</p>
                    <p>관리자 2명 · 편집자 8명 · 뷰어 2명</p>
                  </>
                ),
              },
            ]}
          />
        </ExampleFrame>
      </Section>
      <Section
        title="비활성 탭"
        description="사용할 수 없는 탭은 선택과 방향키 탐색에서 제외합니다. Home·End 키로 처음과 마지막 탭으로 이동할 수 있습니다."
      >
        <ExampleFrame language="tsx" label="비활성 탭 예제 코드" code={disabledUsage}>
          <Tabs
            className="site-tabs"
            label="프로젝트 분류"
            items={[
              {
                value: "active",
                label: "진행 중 · 3",
                content: (
                  <>
                    <h3 className="site-example-title">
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
                    <h3 className="site-example-title">
                      완료한 프로젝트
                    </h3>
                    <p>계정 설정과 알림 개선 작업을 완료했습니다.</p>
                  </>
                ),
              },
            ]}
          />
        </ExampleFrame>
      </Section>
      <Section
        title="아이콘이 있는 탭"
        description="아이콘은 탭 이름을 보조하며 텍스트 라벨과 함께 사용합니다."
      >
        <ExampleFrame language="tsx" label="아이콘이 있는 탭 예제 코드" code={iconUsage}>
          <Tabs
            className="site-tabs"
            label="보기 탭"
            items={[
              {
                value: "list",
                label: (
                  <span className="site-icon-label">
                    <ListIcon />
                    목록
                  </span>
                ),
                content: <p>목록으로 프로젝트를 확인합니다.</p>,
              },
              {
                value: "grid",
                label: (
                  <span className="site-icon-label">
                    <GridIcon />
                    격자
                  </span>
                ),
                content: <p>격자로 프로젝트를 확인합니다.</p>,
              },
              {
                value: "calendar",
                label: (
                  <span className="site-icon-label">
                    <CalendarIcon />
                    일정
                  </span>
                ),
                content: <p>일정별로 프로젝트를 확인합니다.</p>,
              },
            ]}
          />
        </ExampleFrame>
      </Section>
      <Section
        title="닫을 수 있는 탭"
        description="닫기 버튼이나 Delete 키로 onClose에 닫기를 요청합니다. 이 예제는 탭을 제거할 때 선택된 탭이 닫히면 이웃 탭을 선택합니다. 탭 전환 중 입력값은 유지됩니다."
      >
        <ExampleFrame language="tsx" label="닫을 수 있는 탭 예제 코드" code={closableUsage}>
          <Tabs
            className="site-tabs"
            label="열린 작업"
            value={selectedWork}
            onValueChange={setSelectedWork}
            onClose={closeWork}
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
            onClick={() => {
              setOpened(["home", "projects", "draft"]);
              setSelectedWork("projects");
            }}
          >
            예시 탭 다시 열기
          </Button>
        </ExampleFrame>
        <p className="site-caption">
          React 라벨에는 closeLabel로 닫기 버튼의 이름을 지정하세요.
          닫기 요청은 선택을 바꾸지 않습니다. 확인이 필요하면 onClose에서
          확인 창을 열고, 사용자가 확인한 다음 items와 value를 갱신하세요.
        </p>
      </Section>
      <Section
        id="tabs-confirm-close"
        numbered={false}
        title="닫기 전에 저장하지 않은 내용 확인"
        description="메모를 입력한 뒤 × 버튼을 누르거나 탭에 포커스를 두고 Delete 키를 누르세요. ‘계속 작성’을 선택하거나 Escape 키를 누르면 메모와 선택이 유지됩니다. 빈 메모는 바로 닫힙니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="탭 닫기 확인 예제 코드" code={sources["tabs/confirm-close"]}>
          <ConfirmCloseTabsExample />
        </ExampleFrame>
        <p className="site-caption">
          onClose에서 확인창을 열고 사용자가 닫기를 확정하면 items에서 탭을
          제거합니다. 이 예제에서는 선택한 메모를 닫을 때 value도 앞 탭으로
          바꿉니다. 다른 메모를 닫을 때는 현재 선택을 유지합니다.
        </p>
      </Section>
      <Section
        id="tabs-menu-items"
        numbered={false}
        title="전체 탭 메뉴에 작업 추가"
        description="오른쪽 끝의 전체 탭 버튼을 누르면 열린 탭 아래에 ‘탭 주소 복사’가 나옵니다. 주소를 복사하면 선택한 탭은 그대로 두고 메뉴만 닫습니다. 복사한 주소를 열면 해당 탭이 선택됩니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="전체 탭 메뉴 작업 예제 코드" code={sources["tabs/menu-actions"]}>
          <TabMenuActionsExample />
        </ExampleFrame>
        <p className="site-caption">
          menuItems에 작업이 있으면 탭이 모두 보여도 전체 탭 버튼을
          표시합니다. 빈 배열이면 탭이 넘칠 때만 표시합니다. 비활성 작업은
          방향키로 이동할 때 건너뜁니다.
        </p>
      </Section>
      <Section
        id="tabs-close-many"
        numbered={false}
        title="여러 탭 한 번에 닫기"
        description="회의 메모와 배포 메모에 내용을 입력한 뒤 전체 탭 메뉴에서 ‘다른 탭 닫기’나 ‘모두 닫기’를 실행하세요. 확인창은 한 번만 열립니다. ‘계속 작성’을 선택하면 탭과 메모가 그대로 남고, ‘저장하지 않고 닫기’를 선택하면 요청한 탭만 닫습니다. 고정한 홈과 비활성인 보관 메모는 닫지 않습니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="여러 탭 닫기 예제 코드" code={sources["tabs/close-many"]}>
          <CloseManyTabsExample />
        </ExampleFrame>
        <p className="site-caption">
          onCloseMany는 닫을 탭의 값 목록과 종류(others 또는 all)를 한 번
          전달합니다. 앱이 items와 value를 바꾸기 전에는 탭이 닫히지
          않습니다. 탭을 제거하면 전체 탭 버튼에 있던 포커스가 선택한 탭으로
          이동합니다. 고정 탭 없이 모든 탭을 닫는 화면에서는 빈 화면의
          제목이나 버튼으로 포커스를 옮기세요.
        </p>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}

export const usage = `import { useState } from 'react';
import { Tabs, type TabOption } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const items: TabOption[] = [
  {
    value: 'general',
    label: '기본 정보',
    content: <p>함께 작업하는 공간의 기본 정보입니다.</p>,
  },
  {
    value: 'notifications',
    label: '알림',
    content: <p>중요한 소식만 필요한 곳에서 받아보세요.</p>,
  },
  {
    value: 'security',
    label: '보안',
    content: <p>계정의 로그인 방식을 확인할 수 있습니다.</p>,
  },
];

export function TabsExample() {
  const [tab, setTab] = useState('general');
  return (
    <Tabs label="설정 분류" items={items}
          value={tab} onValueChange={setTab} />
  );
}`;

const scrollUsage = `import { Box, Tabs, type TabOption } from '@idenflu/idf-ui-react';

const labels = [
  '전체 프로젝트', '진행 중 프로젝트', '검토 요청', '완료된 프로젝트',
  '멤버 관리', '워크스페이스 설정', '알림 설정', '프로젝트 검색',
  '사용자 관리', '역할 및 권한', '설비 모니터링', '시스템 환경 설정',
  '작업 이력 조회', '활동 기록',
];

const items: TabOption[] = labels.map((label, index) => ({
  value: String(index),
  label,
  content: <p>{label} 화면입니다.</p>,
}));

export function ScrollableTabsExample() {
  // 탭이 넘칠 때만 이동 버튼과 '전체 탭' 버튼이 나타납니다.
  // 필요 없는 버튼은 showScrollButtons={false}, showAllTabsButton={false}로 숨깁니다.
  return (
    <Box width="100%" minWidth={0}>
      <Tabs label="가로 스크롤 탭 예제" items={items}
            classNames={{ scrollButton: "example-tab-step" }} />
    </Box>
  );
}`;

const verticalUsage = `import {
  Box, Tabs, TextField, type TabOption,
} from '@idenflu/idf-ui-react';
import { SettingsIcon, MailIcon, ShieldCheckIcon, UsersIcon } from '@idenflu/idf-ui-react/icons';
import type { ReactNode } from 'react';

function IconLabel({ icon, children }: { icon: ReactNode; children: string }) {
  return (
    <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
      {icon}
      {children}
    </Box>
  );
}

const items: TabOption[] = [
  {
    value: 'general',
    label: <IconLabel icon={<SettingsIcon size={16} />}>기본 정보</IconLabel>,
    content: <TextField label="워크스페이스 이름" defaultValue="idenflu" />,
  },
  {
    value: 'notifications',
    label: <IconLabel icon={<MailIcon size={16} />}>알림</IconLabel>,
    content: (
      <TextField label="알림 받을 이메일" type="email"
                 defaultValue="team@idenflu.com" />
    ),
  },
  {
    value: 'security',
    label: <IconLabel icon={<ShieldCheckIcon size={16} />}>보안</IconLabel>,
    disabled: true,
    content: <p>보안 설정은 관리자만 변경할 수 있습니다.</p>,
  },
  {
    value: 'members',
    label: <IconLabel icon={<UsersIcon size={16} />}>멤버</IconLabel>,
    content: <p>총 12명의 멤버가 함께 작업하고 있습니다.</p>,
  },
];

export function VerticalTabsExample() {
  return (
    <Tabs label="워크스페이스 세로 설정"
          orientation="vertical" items={items} />
  );
}`;

const disabledUsage = `import { Tabs, type TabOption } from '@idenflu/idf-ui-react';

const items: TabOption[] = [
  {
    value: 'active',
    label: '진행 중 · 3',
    content: <p>디자인 시스템, 브랜드 가이드, 웹사이트 개선을 작업하고 있습니다.</p>,
  },
  {
    value: 'archived',
    label: '보관됨',
    disabled: true,
    content: <p>보관된 프로젝트는 관리자만 확인할 수 있습니다.</p>,
  },
  {
    value: 'completed',
    label: '완료 · 2',
    content: <p>계정 설정과 알림 개선 작업을 완료했습니다.</p>,
  },
];

export function DisabledTabsExample() {
  return <Tabs label="프로젝트 분류" items={items} />;
}`;

const iconUsage = `import { Box, Tabs, type TabOption } from '@idenflu/idf-ui-react';
import { ListIcon, GridIcon, CalendarIcon } from '@idenflu/idf-ui-react/icons';
import type { ReactNode } from 'react';

function IconLabel({ icon, children }: { icon: ReactNode; children: string }) {
  return (
    <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
      {icon}
      {children}
    </Box>
  );
}

const items: TabOption[] = [
  {
    value: 'list',
    label: <IconLabel icon={<ListIcon size={16} />}>목록</IconLabel>,
    content: <p>목록으로 프로젝트를 확인합니다.</p>,
  },
  {
    value: 'grid',
    label: <IconLabel icon={<GridIcon size={16} />}>격자</IconLabel>,
    content: <p>격자로 프로젝트를 확인합니다.</p>,
  },
  {
    value: 'calendar',
    label: <IconLabel icon={<CalendarIcon size={16} />}>일정</IconLabel>,
    content: <p>일정별로 프로젝트를 확인합니다.</p>,
  },
];

export function IconTabsExample() {
  return <Tabs label="보기 탭" items={items} />;
}`;

const closableUsage = `import { useState } from 'react';
import { Button, Tabs, TextField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const labels: Record<string, string> = {
  home: '홈 (고정)',
  projects: '프로젝트',
  draft: '작성 중',
};

export function ClosableTabsExample() {
  const [opened, setOpened] = useState(['home', 'projects', 'draft']);
  const [selectedWork, setSelectedWork] = useState('projects');

  const closeWork = (value: string) => {
    const index = opened.indexOf(value);
    if (value === selectedWork) {
      setSelectedWork(opened[index - 1] ?? opened[index + 1] ?? 'home');
    }
    setOpened((items) => items.filter((item) => item !== value));
  };

  return (
    <>
      <Tabs
        label="열린 작업"
        value={selectedWork}
        onValueChange={setSelectedWork}
        onClose={closeWork}
        items={opened.map((value) => ({
          value,
          label: labels[value],
          closable: value !== 'home',
          content: value === 'home'
            ? <p>항상 유지하는 기본 화면입니다.</p>
            : <TextField label={value === 'projects' ? '프로젝트 검색' : '메모'} />,
        }))}
      />
      <Button variant="outline" size="sm"
              onClick={() => {
                setOpened(['home', 'projects', 'draft']);
                setSelectedWork('projects');
              }}>
        예시 탭 다시 열기
      </Button>
    </>
  );
}`;
