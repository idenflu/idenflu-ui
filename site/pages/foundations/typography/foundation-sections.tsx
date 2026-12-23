import * as React from "react";
import {
  CodeBlock,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PlatformNote,
  RelatedLinks,
  TokenName,
  ValueSource,
  formatDefault,
  readLengths,
  useRootSnapshot,
} from "../foundation-parts";
import { typeRoles } from "./type-roles";

// These sections are unnumbered so the numbered section links of Typography keep their targets.

const projects = [
  { name: "디자인 시스템 개편", owner: "김하늘", progress: 72, budget: 12500000, due: "2026.12.31" },
  { name: "물류 대시보드", owner: "이준호", progress: 8, budget: 3200000, due: "2027.01.15" },
  { name: "설비 점검 앱", owner: "박서연", progress: 100, budget: 980000, due: "2026.11.02" },
] as const;
const won = new Intl.NumberFormat("ko-KR");

const tableCode = `import { Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from '@idenflu/idf-ui-react';

// 숫자 열은 오른쪽 정렬과 고정폭 숫자로 자릿수를 맞춥니다.
const numeric = { textAlign: 'end', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } as const;
const won = new Intl.NumberFormat('ko-KR');
const projects = [
  { name: '디자인 시스템 개편', owner: '김하늘', progress: 72, budget: 12500000, due: '2026.12.31' },
  { name: '물류 대시보드', owner: '이준호', progress: 8, budget: 3200000, due: '2027.01.15' },
];

export function ProjectBudgetTable() {
  return (
    <TableContainer label="프로젝트 예산">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
            <TableHeaderCell scope="col">담당자</TableHeaderCell>
            <TableHeaderCell scope="col" style={numeric}>진행률</TableHeaderCell>
            <TableHeaderCell scope="col" style={numeric}>예산(원)</TableHeaderCell>
            <TableHeaderCell scope="col" style={numeric}>마감일</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.map((project) => (
            <TableRow key={project.name}>
              <TableCell>{project.name}</TableCell>
              <TableCell>{project.owner}</TableCell>
              <TableCell style={numeric}>{project.progress}%</TableCell>
              <TableCell style={numeric}>{won.format(project.budget)}</TableCell>
              <TableCell style={numeric}>{project.due}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}`;

const related = [
  { href: "#/components/typography", title: "Typography components", text: "Heading·Text·Caption의 속성" },
  { href: "#/customization?section=customization-typography-title", title: "Customization", text: "역할별 크기와 행간 바꾸기" },
  { href: "#/components/table", title: "Table", text: "표의 정렬과 선택" },
  { href: "#/components/number-fields", title: "Number fields", text: "천 단위 구분 입력" },
  { href: "#/foundations/spacing", title: "Spacing", text: "줄과 묶음 사이의 간격" },
  { href: "#/foundations/tokens", title: "Design Tokens", text: "글자 크기·행간·굵기 토큰" },
] as const;

export function TypographyWhen() {
  return (
    <Section
      id="typography-when"
      title="언제 쓰는가"
      numbered={false}
      description="글자 크기와 행간은 역할 토큰으로 고릅니다. 화면 조정에서 기준 글자 크기를 바꾸면 모든 역할이 함께 바뀝니다."
    >
      <ul className="site-install-notes">
        <li>페이지 제목은 Page title, 섹션과 대화상자 제목은 Heading, 카드 제목은 Title을 사용합니다. 본문·표·입력값은 Body, 보조 설명과 상태 정보는 Caption입니다.</li>
        <li>한글과 숫자가 섞인 표에서는 숫자 열을 오른쪽 정렬하고 고정폭 숫자(tabular-nums)로 자릿수를 맞춥니다.</li>
        <li>강조는 크기보다 굵기로 표현합니다. 본문은 Regular, 라벨은 Medium, 제목은 Semibold입니다.</li>
      </ul>
    </Section>
  );
}

export function TypographyFoundationSections() {
  const current = useRootSnapshot(() => readLengths(typeRoles.flatMap((role) => [role.size, role.line])));
  const px = (value: number | undefined) => (value === undefined ? "—" : `${value}px`);
  return (
    <>
      <Section
        id="typography-table"
        title="한글과 숫자가 섞인 표"
        numbered={false}
        description="문자 열은 왼쪽, 숫자 열은 오른쪽에 맞추고 고정폭 숫자를 사용하면 행을 비교하기 쉽습니다."
      >
        <TableContainer label="프로젝트 예산">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
                <TableHeaderCell scope="col">담당자</TableHeaderCell>
                <TableHeaderCell scope="col" className="foundation-numeric">진행률</TableHeaderCell>
                <TableHeaderCell scope="col" className="foundation-numeric">예산(원)</TableHeaderCell>
                <TableHeaderCell scope="col" className="foundation-numeric">마감일</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project.name}>
                  <TableCell>{project.name}</TableCell>
                  <TableCell>{project.owner}</TableCell>
                  <TableCell className="foundation-numeric">{project.progress}%</TableCell>
                  <TableCell className="foundation-numeric">{won.format(project.budget)}</TableCell>
                  <TableCell className="foundation-numeric">{project.due}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Section>
      <Section
        id="typography-web"
        title="Web에서 어떻게 표현하는가"
        numbered={false}
        description="역할별 글자 크기와 행간은 --font-size-base와 --line-height-base에서 계산하는 CSS 변수입니다."
      >
        <PlatformNote platform="Web" />
        <TableContainer label="글자 역할 토큰">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">역할</TableHeaderCell>
                <TableHeaderCell scope="col">글자 크기</TableHeaderCell>
                <TableHeaderCell scope="col">행간</TableHeaderCell>
                <TableHeaderCell scope="col">기본값</TableHeaderCell>
                <TableHeaderCell scope="col">현재 값</TableHeaderCell>
                <TableHeaderCell scope="col">컴포넌트</TableHeaderCell>
                <TableHeaderCell scope="col">용도</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {typeRoles.map((role) => (
                <TableRow key={role.name} data-type-role={role.name}>
                  <TableCell>{role.name}</TableCell>
                  <TableCell>
                    <TokenName name={role.size} />
                  </TableCell>
                  <TableCell>
                    <TokenName name={role.line} />
                  </TableCell>
                  <TableCell>
                    {formatDefault(role.size)} / {formatDefault(role.line)}
                  </TableCell>
                  <TableCell data-cell="current">
                    {px(current[role.size])} / {px(current[role.line])}
                  </TableCell>
                  <TableCell>
                    <code>{role.component}</code>
                  </TableCell>
                  <TableCell>{role.use}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <ValueSource />
      </Section>
      <Section
        id="typography-react"
        title="React에서 어떻게 적용하는가"
        numbered={false}
        description="앱의 제목과 글은 Heading·Text·Caption으로, 표의 숫자 열처럼 앱이 정하는 정렬은 style이나 className으로 지정합니다. 다른 패키지 컴포넌트는 역할 토큰을 이미 사용합니다."
      >
        <PlatformNote platform="React" />
        <CodeBlock code={tableCode} language="tsx" copy maxHeight={480} aria-label="한글과 숫자 표 React 코드" />
        <RelatedLinks items={related} />
      </Section>
    </>
  );
}
