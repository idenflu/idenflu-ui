import * as React from "react";
import {
  Box,
  Button,
  Grid,
  TreeSelect,
  type TreeSelectNode,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { TreeSelectAPIReference } from "./api-reference";

// 본사와 지사에 같은 이름의 운영팀이 있다. value로 구분하고 경로로 확인한다.
const departments: TreeSelectNode[] = [
  {
    value: "hq",
    label: "본사",
    children: [
      { value: "hq-ops", label: "운영팀" },
      { value: "hq-dev", label: "개발팀" },
      {
        value: "hq-support",
        label: "경영지원본부",
        children: [
          { value: "hq-hr", label: "인사팀" },
          { value: "hq-finance", label: "재무팀" },
        ],
      },
    ],
  },
  {
    value: "branch",
    label: "지사",
    children: [
      { value: "branch-ops", label: "운영팀" },
      { value: "branch-sales", label: "영업팀" },
      { value: "branch-cs", label: "고객센터(운영 종료)", disabled: true },
    ],
  },
];

// 긴 이름과 다섯 단계 계층. 좁은 필드에서는 상위 경로가 먼저 줄어든다.
const deepDepartments: TreeSelectNode[] = [
  {
    value: "corp",
    label: "본사",
    children: [
      {
        value: "corp-management",
        label: "경영지원부문",
        children: [
          {
            value: "corp-dx",
            label: "디지털전환추진본부",
            children: [
              {
                value: "corp-cx",
                label: "고객경험플랫폼개발실",
                children: [
                  { value: "corp-cx-quality", label: "서비스운영자동화및품질관리팀" },
                  { value: "corp-cx-data", label: "데이터파이프라인운영팀" },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

function pathOf(
  items: readonly TreeSelectNode[],
  value: string,
  parents: readonly string[] = []
): string | null {
  for (const node of items) {
    const path = [...parents, node.label];
    if (node.value === value) return path.join(" › ");
    const found = node.children && pathOf(node.children, value, path);
    if (found) return found;
  }
  return null;
}

function SearchDemo() {
  const [department, setDepartment] = React.useState("");
  const [changes, setChanges] = React.useState(0);
  return (
    <Section
      id="tree-select-search"
      title="같은 이름의 부서를 경로로 구분"
      description="‘운영팀’을 검색하면 본사와 지사의 운영팀이 상위 경로와 함께 보입니다. 가지를 펼치거나 검색해도 값은 그대로이고, 말단 항목을 고르면 필드에 경로가, 상태에는 고유 값이 표시됩니다."
    >
      <ExampleFrame language="tsx" label="같은 이름의 부서 선택 예제 코드" code={searchUsage}>
        <Box maxWidth="360px">
          <TreeSelect
            label="소속 부서"
            items={departments}
            value={department}
            onValueChange={(value) => {
              setDepartment(value);
              setChanges((count) => count + 1);
            }}
            helperText="상위 부서를 펼치거나 부서 이름으로 검색하세요."
          />
        </Box>
        <p role="status" className="component-helper">
          선택한 값: {department || "없음"} · 경로:{" "}
          {pathOf(departments, department) ?? "없음"} · onValueChange {changes}회
        </p>
      </ExampleFrame>
    </Section>
  );
}

function FormDemo() {
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  return (
    <Section
      id="tree-select-form"
      title="폼 제출과 필수 검증"
      description="빈 값으로 제출하면 필수 오류를 표시하고 필드로 포커스를 옮깁니다. 제출값에는 선택한 항목의 고유 값만 들어가며, 초기화하면 처음 값과 펼침 상태로 돌아갑니다."
    >
      <ExampleFrame language="tsx" label="TreeSelect 폼 제출 예제 코드" code={formUsage}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted(String(new FormData(event.currentTarget).get("approver") ?? ""));
          }}
          onReset={() => setSubmitted(null)}
        >
          <Box display="grid" gap="var(--ids-space-04)" maxWidth="360px">
            <TreeSelect
              label="결재 부서"
              name="approver"
              items={departments}
              required
              clearable
              defaultExpanded={["hq"]}
              helperText="결재를 받을 부서를 선택하세요."
            />
            <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
              <Button type="submit">제출</Button>
              <Button type="reset" variant="outline">
                초기화
              </Button>
            </Box>
          </Box>
        </form>
        <p role="status" className="component-helper">
          제출한 approver 값: {submitted === null ? "아직 없음" : submitted}
        </p>
      </ExampleFrame>
    </Section>
  );
}

function SelectableParentsDemo() {
  const [scope, setScope] = React.useState("hq-support");
  return (
    <Section
      id="tree-select-selectable-parents"
      numbered={false}
      title="상위 항목 선택"
      description="공지 대상처럼 본사 전체나 팀 하나를 모두 고를 수 있어야 하면 selectableParents를 켭니다. 이름을 누르면 선택하고, 오른쪽 화살표를 누르면 펼치거나 접습니다."
    >
      <ExampleFrame language="tsx" label="상위 항목 선택 예제 코드" code={selectableParentsUsage}>
        <Box maxWidth="360px">
          <TreeSelect
            label="공지 대상"
            items={departments}
            selectableParents
            value={scope}
            onValueChange={setScope}
            helperText="부서를 고르면 하위 팀까지 공지합니다."
          />
        </Box>
        <p role="status" className="component-helper">
          선택한 값: {scope || "없음"} · 경로: {pathOf(departments, scope) ?? "없음"}
        </p>
      </ExampleFrame>
      <ul>
        <li>키보드로는 Enter나 Space로 선택하고 →와 ←로 펼치거나 접습니다.</li>
        <li>
          값은 고른 항목의 value 하나입니다. 하위 항목까지 포함하는지는 앱에서
          정하고 helperText로 알려 주세요.
        </li>
        <li>비활성 상위 항목은 선택하거나 펼칠 수 없습니다.</li>
      </ul>
    </Section>
  );
}

function LongPathDemo() {
  return (
    <Section
      id="tree-select-long-path"
      title="긴 경로와 깊은 계층"
      description="좁은 필드에서는 상위 경로를 말줄임으로 줄이고 선택한 항목 이름을 남깁니다. 열면 선택 항목의 상위 가지가 펼쳐지고, 긴 이름은 팝업 안에서 어절 단위로 줄바꿈합니다."
    >
      <ExampleFrame language="tsx" label="긴 경로 TreeSelect 예제 코드" code={longPathUsage}>
        <Grid container columns={{ xs: 1, sm: 2 }} rowGap={24} columnGap={32}>
          <Box maxWidth="220px">
            <TreeSelect
              label="좁은 필드"
              items={deepDepartments}
              defaultValue="corp-cx-quality"
            />
          </Box>
          <TreeSelect
            label="넓은 필드"
            items={deepDepartments}
            defaultValue="corp-cx-quality"
          />
        </Grid>
      </ExampleFrame>
    </Section>
  );
}

function StatesDemo() {
  return (
    <Section
      id="tree-select-states"
      title="읽기 전용·비활성·오류"
      description="읽기 전용은 경로를 보여 주고 값을 제출하지만 팝업을 열지 않습니다. 비활성 필드는 제출하지 않습니다. 외부 오류는 Select와 같은 방식으로 표시하고 연결합니다."
    >
      <ExampleFrame language="tsx" label="TreeSelect 상태 예제 코드" code={statesUsage}>
        <Grid container columns={{ xs: 1, sm: 2 }} rowGap={24} columnGap={32}>
          <TreeSelect
            label="읽기 전용"
            items={departments}
            defaultValue="branch-ops"
            readOnly
          />
          <TreeSelect
            label="비활성"
            items={departments}
            defaultValue="hq-ops"
            disabled
          />
          <TreeSelect
            label="외부 오류"
            items={departments}
            error="선택한 부서의 결재자가 지정되지 않았습니다."
            defaultValue="hq-finance"
          />
          <TreeSelect
            label="채운 입력 영역"
            items={departments}
            variant="fill"
            placeholder="부서 선택"
          />
        </Grid>
      </ExampleFrame>
    </Section>
  );
}

export function TreeSelectPage() {
  return (
    <>
      <SearchDemo />
      <Section
        id="tree-select-usage-guide"
        numbered={false}
        title="사용 기준"
        description="조직·상품 분류처럼 계층이 있는 항목 하나를 입력 필드에서 고를 때 TreeSelect를 사용합니다."
      >
        <ul>
          <li>
            이름이 같은 항목은 value로 구분하고, 사용자는 상위 경로로
            구분합니다. 같은 value를 여러 노드에 쓰지 마세요.
          </li>
          <li>
            계층을 화면에 펼쳐 두고 탐색하는 메뉴나 폴더는 Tree를 사용합니다.
          </li>
          <li>계층이 없는 선택지가 많으면 <a className="foundation-token-link" href="#/components/select">Select</a>나 SearchSelect를, 몇 개뿐이라 한눈에 비교할 수 있으면 <a className="foundation-token-link" href="#/components/segmented">Segmented</a>를 사용합니다.</li>
          <li>
            기본으로는 하위 항목이 없는 말단 항목만 선택합니다. 상위 항목도
            선택해야 하면 selectableParents를 켜세요.
          </li>
          <li>
            여러 항목 선택, 하위 항목 일괄 선택과 서버에서 하위 항목을 나눠
            불러오는 기능은 제공하지 않습니다.
          </li>
        </ul>
      </Section>
      <FormDemo />
      <SelectableParentsDemo />
      <LongPathDemo />
      <StatesDemo />
      <TreeSelectAPIReference />
    </>
  );
}

const departmentsSource = `const departments: TreeSelectNode[] = [
  {
    value: 'hq', label: '본사', children: [
      { value: 'hq-ops', label: '운영팀' },
      { value: 'hq-dev', label: '개발팀' },
      {
        value: 'hq-support', label: '경영지원본부', children: [
          { value: 'hq-hr', label: '인사팀' },
          { value: 'hq-finance', label: '재무팀' },
        ],
      },
    ],
  },
  {
    value: 'branch', label: '지사', children: [
      { value: 'branch-ops', label: '운영팀' },
      { value: 'branch-sales', label: '영업팀' },
      { value: 'branch-cs', label: '고객센터(운영 종료)', disabled: true },
    ],
  },
];`;

const searchUsage = `import { useState } from 'react';
import { Box, TreeSelect, type TreeSelectNode } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

${departmentsSource}

export function DepartmentSelect() {
  const [department, setDepartment] = useState('');
  return (
    <Box maxWidth="360px">
      <TreeSelect
        label="소속 부서"
        items={departments}
        value={department}
        onValueChange={setDepartment}
        helperText="상위 부서를 펼치거나 부서 이름으로 검색하세요."
      />
      <p role="status">선택한 값: {department || '없음'}</p>
    </Box>
  );
}`;

const formUsage = `import { useState } from 'react';
import { Box, Button, TreeSelect, type TreeSelectNode } from '@idenflu/idf-ui-react';

${departmentsSource}

export function ApproverForm() {
  const [submitted, setSubmitted] = useState<string | null>(null);
  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        // 선택한 항목의 value 하나만 들어갑니다. 예: 'branch-ops'
        setSubmitted(String(new FormData(event.currentTarget).get('approver') ?? ''));
      }}
      onReset={() => setSubmitted(null)}
    >
      <Box display="grid" gap="var(--ids-space-04)" maxWidth="360px">
        <TreeSelect
          label="결재 부서"
          name="approver"
          items={departments}
          required
          clearable
          defaultExpanded={['hq']}
          helperText="결재를 받을 부서를 선택하세요."
        />
        <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
          <Button type="submit">제출</Button>
          <Button type="reset" variant="outline">초기화</Button>
        </Box>
      </Box>
      <p role="status">제출한 approver 값: {submitted ?? '아직 없음'}</p>
    </form>
  );
}`;

const selectableParentsUsage = `import { useState } from 'react';
import { Box, TreeSelect, type TreeSelectNode } from '@idenflu/idf-ui-react';

${departmentsSource}

export function NoticeScopeSelect() {
  const [scope, setScope] = useState('hq-support');
  return (
    <Box maxWidth="360px">
      <TreeSelect
        label="공지 대상"
        items={departments}
        selectableParents
        value={scope}
        onValueChange={setScope}
        helperText="부서를 고르면 하위 팀까지 공지합니다."
      />
      <p role="status">선택한 값: {scope || '없음'}</p>
    </Box>
  );
}`;

const longPathUsage = `import { Box, Grid, TreeSelect, type TreeSelectNode } from '@idenflu/idf-ui-react';

const deepDepartments: TreeSelectNode[] = [{
  value: 'corp', label: '본사', children: [{
    value: 'corp-management', label: '경영지원부문', children: [{
      value: 'corp-dx', label: '디지털전환추진본부', children: [{
        value: 'corp-cx', label: '고객경험플랫폼개발실', children: [
          { value: 'corp-cx-quality', label: '서비스운영자동화및품질관리팀' },
          { value: 'corp-cx-data', label: '데이터파이프라인운영팀' },
        ],
      }],
    }],
  }],
}];

export function LongPathExample() {
  return (
    <Grid container columns={{ xs: 1, sm: 2 }} rowGap={24} columnGap={32}>
      <Box maxWidth="220px">
        <TreeSelect label="좁은 필드" items={deepDepartments} defaultValue="corp-cx-quality" />
      </Box>
      <TreeSelect label="넓은 필드" items={deepDepartments} defaultValue="corp-cx-quality" />
    </Grid>
  );
}`;

const statesUsage = `<TreeSelect label="읽기 전용" items={departments} defaultValue="branch-ops" readOnly />
<TreeSelect label="비활성" items={departments} defaultValue="hq-ops" disabled />
<TreeSelect
  label="외부 오류"
  items={departments}
  error="선택한 부서의 결재자가 지정되지 않았습니다."
  defaultValue="hq-finance"
/>
<TreeSelect label="채운 입력 영역" items={departments} variant="fill" placeholder="부서 선택" />`;
