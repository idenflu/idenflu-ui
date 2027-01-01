import * as React from "react";
import {
  Avatar,
  Chip,
  Button,
  Checkbox,
  Pagination,
  Segmented,
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { ExampleSource } from "../../../components/ExampleSource";
import completeExamples from "../../../dist/complete-examples.json";
import { ProjectStatusChip } from "../../../status-definitions";
import { APIReference, KeyboardReference } from "./api-reference";
import { TableLinesDemo } from "./lines-demo";
import { TablePlaygroundDemos } from "./playground-demo";

const visuallyHidden: React.CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};

const projects = [
  {
    name: "디자인 시스템",
    team: "프로덕트 디자인",
    owner: "김민수",
    status: "진행 중",
  },
  {
    name: "브랜드 가이드",
    team: "브랜드 디자인",
    owner: "이서연",
    status: "완료",
  },
  {
    name: "웹사이트 접근성 및 사용성 개선",
    team: "프론트엔드",
    owner: "박지훈",
    status: "검토 중",
  },
  {
    name: "모바일 앱 온보딩",
    team: "프로덕트 디자인",
    owner: "정수빈",
    status: "준비 중",
  },
  {
    name: "고객 지원 워크스페이스",
    team: "서비스 기획",
    owner: "최유진",
    status: "진행 중",
  },
  {
    name: "결제·정산 관리",
    team: "플랫폼 개발",
    owner: "한도윤",
    status: "지연",
  },
  {
    name: "글로벌 서비스 다국어 지원",
    team: "콘텐츠",
    owner: "윤서현",
    status: "검토 중",
  },
  {
    name: "사용자 리서치 저장소",
    team: "UX 리서치",
    owner: null,
    status: "보류",
  },
  { name: "분석 대시보드", team: "데이터", owner: "김민수", status: "진행 중" },
  {
    name: "파트너 포털",
    team: "서비스 기획",
    owner: "최유진",
    status: "준비 중",
  },
  { name: "알림 센터", team: "프론트엔드", owner: "박지훈", status: "완료" },
  {
    name: "검색 경험 개선",
    team: "플랫폼 개발",
    owner: "한도윤",
    status: "검토 중",
  },
  {
    name: "2026 연간 브랜드 캠페인 운영 가이드",
    team: "브랜드 디자인",
    owner: "이서연",
    status: "진행 중",
  },
  { name: "문서·도움말 개편", team: "콘텐츠", owner: "윤서현", status: "완료" },
  {
    name: "관리자 권한 설정",
    team: "플랫폼 개발",
    owner: null,
    status: "준비 중",
  },
  {
    name: "프로젝트 아카이브",
    team: "프로덕트 디자인",
    owner: "정수빈",
    status: "보류",
  },
];

const members = [
  {
    name: "김민수",
    email: "minsu.kim@idenflu.com",
    team: "프로덕트 디자인",
    joined: "2026-01-12",
    status: "활성",
    color: "success",
  },
  {
    name: "Alexandra Lee",
    email: "alexandra.lee@global-partner.example.com",
    team: "글로벌 서비스",
    joined: "2026-04-08",
    status: "활성",
    color: "success",
  },
  {
    name: "이서연",
    email: "seoyeon@idenflu.com",
    team: "브랜드 디자인",
    joined: "2026-07-21",
    status: "활성",
    color: "success",
  },
  {
    name: "박지훈",
    email: "jihoon.park@idenflu.com",
    team: "프론트엔드",
    joined: "2026-10-28",
    status: "초대 중",
    color: "warning",
  },
  {
    name: "윤서현",
    email: "seohyun.yoon@idenflu.com",
    team: null,
    joined: null,
    status: "초대 중",
    color: "warning",
  },
  {
    name: "최유진",
    email: "yujin.choi@idenflu.com",
    team: "서비스 기획",
    joined: "2026-03-16",
    status: "비활성",
    color: "neutral",
  },
] as const;

const invoices = [
  {
    id: "INV-2026-1101",
    name: "워크스페이스 Pro · 11월",
    date: "2026-11-01",
    quantity: 24,
    amount: 720000,
    status: "결제 완료",
    color: "success",
  },
  {
    id: "INV-2026-1102",
    name: "스토리지 추가 사용",
    date: "2026-11-01",
    quantity: 350,
    amount: 87500,
    status: "결제 예정",
    color: "primary",
  },
  {
    id: "INV-2026-1103",
    name: "연간 플랜 전환 크레딧",
    date: "2026-11-02",
    quantity: 1,
    amount: -85000,
    status: "환불 완료",
    color: "neutral",
  },
  {
    id: "INV-2026-1104",
    name: "Enterprise · 조직 통합 이용료",
    date: "2026-11-02",
    quantity: 120,
    amount: 3600000,
    status: "미납",
    color: "danger",
  },
  {
    id: "INV-2026-1105",
    name: "무료 체험 워크스페이스",
    date: "2026-11-03",
    quantity: 5,
    amount: 0,
    status: "무료",
    color: "neutral",
  },
] as const;

const files = [
  {
    id: "brand-guide",
    name: "브랜드 가이드 v3.pdf",
    owner: "이서연",
    size: 24.8,
    updated: "2026-11-02",
  },
  {
    id: "design-tokens",
    name: "design-tokens.json",
    owner: "김민수",
    size: 0.2,
    updated: "2026-11-01",
  },
  {
    id: "onboarding",
    name: "모바일 앱 온보딩 시안.fig",
    owner: "정수빈",
    size: 132.5,
    updated: "2026-10-30",
  },
  {
    id: "interviews",
    name: "사용자 인터뷰 녹취록 모음 — 2026년 3분기 리서치 결과.docx",
    owner: "최유진",
    size: 3.4,
    updated: "2026-10-21",
  },
  {
    id: "release-note",
    name: "릴리스 노트 초안.md",
    owner: null,
    size: 0.1,
    updated: "2026-10-18",
  },
];

const formatNumber = new Intl.NumberFormat("ko-KR");
const formatSize = new Intl.NumberFormat("ko-KR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const formatDate = (date: string) => date.replace(/-/g, ".");

const dateStyle: React.CSSProperties = { whiteSpace: "nowrap" };
const numericStyle: React.CSSProperties = { ...dateStyle, textAlign: "end" };
const mutedStyle: React.CSSProperties = { color: "var(--ids-text-secondary)" };
const primaryTextStyle: React.CSSProperties = {
  display: "block",
  fontWeight: "var(--ids-font-weight-medium)",
};
const secondaryTextStyle: React.CSSProperties = {
  ...mutedStyle,
  display: "block",
  marginTop: "var(--ids-space-01)",
  fontSize: "var(--ids-font-size-caption)",
  lineHeight: "var(--ids-line-height-caption)",
};

/** The docs page frames each demo with its copy code. */
type DemoProps = { Preview?: React.ElementType<{ children?: React.ReactNode }> };

function FillHeightTableDemo({ Preview = React.Fragment }: DemoProps) {
  const [rowCount, setRowCount] = React.useState(2);

  return (
    <Section
      title="남은 높이 채우기"
      description="행을 추가해 보세요. 헤더와 푸터는 위아래에 고정되고, 넘치는 행은 본문에서 스크롤합니다."
    >
      <Preview>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            height: "min(300px, 60vh)",
            gap: "var(--ids-space-03)",
          }}
        >
          <div className="site-table-toolbar">
            <Button
              size="sm"
              variant="outline"
              disabled={rowCount >= projects.length}
              onClick={() =>
                setRowCount((count) => Math.min(count + 1, projects.length))
              }
            >
              행 추가
            </Button>
          </div>
          <Table
            fillHeight
            scrollLabel="프로젝트 표 스크롤"
            className="site-table"
          >
            <caption style={visuallyHidden}>프로젝트별 담당 팀과 상태</caption>
            <TableHeader>
              <TableRow>
                <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
                <TableHeaderCell scope="col">담당 팀</TableHeaderCell>
                <TableHeaderCell scope="col">상태</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.slice(0, rowCount).map((project) => (
                <TableRow key={project.name}>
                  <TableCell>{project.name}</TableCell>
                  <TableCell>{project.team}</TableCell>
                  <TableCell>
                    <ProjectStatusChip value={project.status} size="sm" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableHeaderCell scope="row" colSpan={2}>
                  표시된 프로젝트
                </TableHeaderCell>
                <TableCell>{rowCount}개</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </Preview>
    </Section>
  );
}

function ProjectPagesDemo({ Preview = React.Fragment }: DemoProps) {
  const [page, setPage] = React.useState(1);
  const [density, setDensity] = React.useState<"sm" | "md" | "lg">("md");
  const pageSize = 4;
  const visible = projects.slice((page - 1) * pageSize, page * pageSize);

  return (
    <Section
      title="테이블과 페이지"
      description="16개 프로젝트를 4개씩 표시합니다. 7페이지까지는 모든 번호를 표시하므로 4페이지를 바로 고를 수 있습니다. 행 밀도를 전환하거나 페이지를 바꿔 다양한 길이와 상태의 데이터를 확인하세요."
    >
      <Preview>
        <div className="site-table-toolbar">
          <Segmented
            label="프로젝트 테이블 밀도"
            size="sm"
            value={density}
            options={[
              { value: "sm", label: "SM" },
              { value: "md", label: "MD" },
              { value: "lg", label: "LG" },
            ]}
            onValueChange={(value) =>
              setDensity(value === "sm" || value === "lg" ? value : "md")
            }
          />
        </div>
        <Table
          scrollLabel="프로젝트 목록"
          size={density}
          className="site-table site-table--projects"
        >
          <caption style={visuallyHidden}>
            프로젝트별 담당 팀·담당자와 진행 상태
          </caption>
          <colgroup>
            <col className="table-col-project" />
            <col className="table-col-team" />
            <col className="table-col-owner" />
            <col className="table-col-status" />
          </colgroup>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
              <TableHeaderCell scope="col">담당 팀</TableHeaderCell>
              <TableHeaderCell scope="col">담당자</TableHeaderCell>
              <TableHeaderCell scope="col">상태</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => (
              <TableRow key={row.name}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.team}</TableCell>
                <TableCell>
                  {row.owner ?? <span style={mutedStyle}>미지정</span>}
                </TableCell>
                <TableCell>
                  <ProjectStatusChip
                    value={row.status}
                    size={density === "sm" ? "sm" : undefined}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="site-table-footer">
          <p role="status" className="component-helper">
            {(page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, projects.length)} / {projects.length}개
            프로젝트
          </p>
          <Pagination
            page={page}
            pageCount={Math.ceil(projects.length / pageSize)}
            onPageChange={setPage}
          />
        </div>
      </Preview>
    </Section>
  );
}

function JumpPagesDemo({ Preview = React.Fragment }: DemoProps) {
  const [page, setPage] = React.useState(1);
  const pageSize = 10;
  const total = 1000;

  return (
    <Section
      id="pagination-jump"
      title="많은 페이지와 바로 이동"
      description="1,000건을 10개씩 나눈 100페이지입니다. 번호가 한 줄에 들어가지 않으면 이전, 현재/전체 페이지, 다음만 남고, 현재/전체 페이지를 눌러 같은 방법으로 이동합니다. 생략 부호(…)를 눌러 페이지 번호를 입력하고 Enter나 이동 버튼으로 확정하면 그 페이지로 이동하며, Escape로 취소합니다. 8페이지부터는 페이지를 바꿔도 버튼 수가 7개로 유지돼 이전·다음 버튼의 위치가 바뀌지 않습니다."
    >
      <Preview>
        <div className="site-table-footer">
          <p role="status" className="component-helper">
            {formatNumber.format((page - 1) * pageSize + 1)}–
            {formatNumber.format(page * pageSize)} / {formatNumber.format(total)}건
          </p>
          <Pagination
            aria-label="검색 결과 페이지"
            page={page}
            pageCount={total / pageSize}
            onPageChange={setPage}
          />
        </div>
      </Preview>
    </Section>
  );
}

function ScrollTableDemo({ Preview = React.Fragment }: DemoProps) {
  return (
    <Section
      title="스크롤 테이블"
      description="최대 높이는 280px입니다. 본문을 스크롤하는 동안 헤더와 합계 행은 고정됩니다. 좁은 화면에서는 오른쪽으로 스크롤해 나머지 열을 볼 수 있습니다."
    >
      <Preview>
        <Table
          maxHeight={280}
          scrollLabel="전체 프로젝트 목록"
          size="sm"
          className="site-table"
        >
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
              <TableHeaderCell scope="col">담당 팀</TableHeaderCell>
              <TableHeaderCell scope="col">담당자</TableHeaderCell>
              <TableHeaderCell scope="col">상태</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.name}>
                <TableCell>{project.name}</TableCell>
                <TableCell>{project.team}</TableCell>
                <TableCell>
                  {project.owner ?? <span style={mutedStyle}>미지정</span>}
                </TableCell>
                <TableCell>
                  <ProjectStatusChip value={project.status} size="sm" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableHeaderCell scope="row" colSpan={3}>
                전체 프로젝트
              </TableHeaderCell>
              <TableCell>{projects.length}개</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Preview>
    </Section>
  );
}

function MemberTableDemo({ Preview = React.Fragment }: DemoProps) {
  return (
    <Section
      title="멤버와 보조 정보"
      description="아바타와 이름·이메일을 함께 표시하고, 긴 영문 주소와 미지정 항목을 처리합니다. 활성 멤버가 아니면 아바타를 Neutral로 표시하고, 빈 값에는 의미가 분명한 문구를 사용합니다."
    >
      <Preview>
        <Table
          scrollLabel="워크스페이스 멤버 목록"
          className="site-table site-table--members"
        >
          <caption style={visuallyHidden}>
            워크스페이스 멤버의 이메일·팀·가입일과 계정 상태
          </caption>
          <colgroup>
            <col className="table-col-member" />
            <col className="table-col-team" />
            <col className="table-col-date" />
            <col className="table-col-status" />
          </colgroup>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">멤버</TableHeaderCell>
              <TableHeaderCell scope="col">소속 팀</TableHeaderCell>
              <TableHeaderCell scope="col">가입일</TableHeaderCell>
              <TableHeaderCell scope="col">상태</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => (
              <TableRow key={member.email}>
                <TableCell>
                  <div className="site-table-person">
                    <Avatar
                      size="sm"
                      shape="circle"
                      color={member.status === "활성" ? "primary" : "neutral"}
                      aria-hidden="true"
                    >
                      {member.name.slice(0, 1)}
                    </Avatar>
                    <div>
                      <span style={primaryTextStyle}>{member.name}</span>
                      <span style={secondaryTextStyle}>{member.email}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {member.team ?? <span style={mutedStyle}>미지정</span>}
                </TableCell>
                <TableCell style={dateStyle}>
                  {member.joined ? (
                    <time dateTime={member.joined}>
                      {formatDate(member.joined)}
                    </time>
                  ) : (
                    <span style={mutedStyle}>가입 전</span>
                  )}
                </TableCell>
                <TableCell>
                  <Chip color={member.color}>{member.status}</Chip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="site-caption">
          전체 6명 · 활성 3명 · 초대 중 2명 · 비활성 1명
        </p>
      </Preview>
    </Section>
  );
}

function BillingTableDemo({ Preview = React.Fragment }: DemoProps) {
  const invoiceTotal = invoices.reduce(
    (sum, invoice) => sum + invoice.amount,
    0
  );

  return (
    <Section
      title="금액과 날짜 · SM"
      description="숫자는 오른쪽에 정렬하고, 날짜와 금액은 자릿수 폭을 맞춥니다. 0원·환불 금액과 합계 행을 포함한 정산 예시입니다. Table은 표 전체에 고정폭 숫자를 적용하며, 셀의 정렬·줄바꿈·보조 문구 스타일은 사용하는 곳에서 지정합니다."
    >
      <Preview>
        <Table
          scrollLabel="11월 청구 내역"
          size="sm"
          className="site-table site-table--billing"
        >
          <caption style={visuallyHidden}>
            2026년 11월 이용 요금·수량·청구 금액과 결제 상태
          </caption>
          <colgroup>
            <col className="table-col-invoice" />
            <col className="table-col-date" />
            <col className="table-col-quantity" />
            <col className="table-col-amount" />
            <col className="table-col-status" />
          </colgroup>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">청구 항목</TableHeaderCell>
              <TableHeaderCell scope="col">청구일</TableHeaderCell>
              <TableHeaderCell scope="col" style={numericStyle}>
                수량
              </TableHeaderCell>
              <TableHeaderCell scope="col" style={numericStyle}>
                금액
              </TableHeaderCell>
              <TableHeaderCell scope="col">상태</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice.id}>
                <TableCell>
                  <span style={primaryTextStyle}>{invoice.name}</span>
                  <span style={secondaryTextStyle}>{invoice.id}</span>
                </TableCell>
                <TableCell style={dateStyle}>
                  <time dateTime={invoice.date}>
                    {formatDate(invoice.date)}
                  </time>
                </TableCell>
                <TableCell style={numericStyle}>
                  {formatNumber.format(invoice.quantity)}
                </TableCell>
                <TableCell style={numericStyle}>
                  {formatNumber.format(invoice.amount)}원
                </TableCell>
                <TableCell>
                  <Chip size="sm" color={invoice.color}>
                    {invoice.status}
                  </Chip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableHeaderCell scope="row" colSpan={3}>
                합계
              </TableHeaderCell>
              <TableCell style={numericStyle}>
                {formatNumber.format(invoiceTotal)}원
              </TableCell>
              <TableCell>5건</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
        <p className="site-caption">
          통화: KRW · 음수 금액은 환불 또는 크레딧을 의미합니다. 좁은 화면에서는
          각 표를 가로로 스크롤하세요.
        </p>
      </Preview>
    </Section>
  );
}

function FileSelectionDemo({ Preview = React.Fragment }: DemoProps) {
  const [selectedFiles, setSelectedFiles] = React.useState<ReadonlySet<string>>(
    () => new Set(["design-tokens"])
  );
  const allFilesSelected = selectedFiles.size === files.length;
  const toggleFile = (id: string) =>
    setSelectedFiles((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Section
      title="행 선택"
      description='행을 클릭하거나 체크박스로 파일을 선택합니다. interactive 표에서만 행 hover를 표시하고, 선택한 행은 data-selected="true"로 배경과 시작선을 강조합니다. 표 안의 체크박스는 행 높이를 늘리지 않습니다. 행 클릭 외에 체크박스처럼 키보드로 조작할 수 있는 선택 컨트롤도 제공하세요.'
    >
      <Preview>
        <div className="site-table-toolbar">
          <p role="status" className="site-caption">
            {selectedFiles.size
              ? `${selectedFiles.size}개 파일 선택`
              : "선택한 파일 없음"}
          </p>
          <Button
            size="sm"
            variant="outline"
            disabled={!selectedFiles.size}
            onClick={() => setSelectedFiles(new Set())}
          >
            선택 해제
          </Button>
        </div>
        <Table
          scrollLabel="공유 파일 목록"
          interactive
          className="site-table site-table--files"
        >
          <caption style={visuallyHidden}>
            공유 파일의 소유자·크기·수정일과 선택 상태
          </caption>
          <colgroup>
            <col className="table-col-select" />
            <col className="table-col-file" />
            <col className="table-col-owner" />
            <col className="table-col-size" />
            <col className="table-col-date" />
          </colgroup>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">
                <Checkbox
                  label={<span style={visuallyHidden}>모든 파일 선택</span>}
                  checked={allFilesSelected}
                  indeterminate={selectedFiles.size > 0 && !allFilesSelected}
                  onChange={() =>
                    setSelectedFiles(
                      allFilesSelected
                        ? new Set()
                        : new Set(files.map((file) => file.id))
                    )
                  }
                />
              </TableHeaderCell>
              <TableHeaderCell scope="col">파일</TableHeaderCell>
              <TableHeaderCell scope="col">소유자</TableHeaderCell>
              <TableHeaderCell scope="col" style={numericStyle}>
                크기
              </TableHeaderCell>
              <TableHeaderCell scope="col">수정일</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {files.map((file) => {
              const selected = selectedFiles.has(file.id);
              return (
                <TableRow
                  key={file.id}
                  data-selected={selected || undefined}
                  onClick={(event) => {
                    if (
                      !(event.target as Element).closest(
                        "label, input, button, a"
                      )
                    )
                      toggleFile(file.id);
                  }}
                >
                  <TableCell>
                    <Checkbox
                      label={
                        <span style={visuallyHidden}>{file.name} 선택</span>
                      }
                      checked={selected}
                      onChange={() => toggleFile(file.id)}
                    />
                  </TableCell>
                  <TableCell>{file.name}</TableCell>
                  <TableCell>
                    {file.owner ?? <span style={mutedStyle}>미지정</span>}
                  </TableCell>
                  <TableCell style={numericStyle}>
                    {formatSize.format(file.size)}MB
                  </TableCell>
                  <TableCell style={dateStyle}>
                    <time dateTime={file.updated}>
                      {formatDate(file.updated)}
                    </time>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Preview>
    </Section>
  );
}

export function TableDemos() {
  return (
    <>
      <ProjectPagesDemo />
      <ScrollTableDemo />
      <FillHeightTableDemo />
      <MemberTableDemo />
      <BillingTableDemo />
      <FileSelectionDemo />
      <JumpPagesDemo />
    </>
  );
}

const projectsUsage = `import { useState } from 'react';
import {
  Chip, Pagination, Segmented, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow,
} from '@idenflu/idf-ui-react';

const [page, setPage] = useState(1);
const [density, setDensity] = useState<'sm' | 'md' | 'lg'>('md');
const pageSize = 4;
const visible = projects.slice((page - 1) * pageSize, page * pageSize);

<Segmented
  label="프로젝트 테이블 밀도" size="sm" value={density}
  options={[
    { value: 'sm', label: 'SM' },
    { value: 'md', label: 'MD' },
    { value: 'lg', label: 'LG' },
  ]}
  onValueChange={(value) => setDensity(value as 'sm' | 'md' | 'lg')}
/>
<Table scrollLabel="프로젝트 목록" size={density}>
  <TableHeader>
    <TableRow>
      <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
      <TableHeaderCell scope="col">담당 팀</TableHeaderCell>
      <TableHeaderCell scope="col">담당자</TableHeaderCell>
      <TableHeaderCell scope="col">상태</TableHeaderCell>
    </TableRow>
  </TableHeader>
  <TableBody>
    {visible.map((row) => (
      <TableRow key={row.name}>
        <TableCell>{row.name}</TableCell>
        <TableCell>{row.team}</TableCell>
        <TableCell>{row.owner ?? '미지정'}</TableCell>
        <TableCell><Chip>{row.status}</Chip></TableCell>
      </TableRow>
    ))}
  </TableBody>
</Table>
<Pagination
  page={page}
  pageCount={Math.ceil(projects.length / pageSize)}
  onPageChange={setPage}
/>`;

const jumpUsage = `import { useState } from 'react';
import { Pagination } from '@idenflu/idf-ui-react';

const total = 1000;
const pageSize = 10;
const [page, setPage] = useState(1);
// 페이지 데이터는 호출부가 page로 조회합니다.

<p role="status">
  {(page - 1) * pageSize + 1}–{page * pageSize} / {total}건
</p>
<Pagination
  aria-label="검색 결과 페이지"
  page={page}
  pageCount={Math.ceil(total / pageSize)}
  onPageChange={setPage}
/>`;

const scrollUsage = `import {
  Chip, Table, TableBody, TableCell, TableFooter, TableHeader, TableHeaderCell, TableRow,
} from '@idenflu/idf-ui-react';

<Table maxHeight={280} scrollLabel="전체 프로젝트 목록" size="sm">
  <TableHeader>
    <TableRow>
      <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
      <TableHeaderCell scope="col">담당 팀</TableHeaderCell>
      <TableHeaderCell scope="col">담당자</TableHeaderCell>
      <TableHeaderCell scope="col">상태</TableHeaderCell>
    </TableRow>
  </TableHeader>
  <TableBody>
    {projects.map((project) => (
      <TableRow key={project.name}>
        <TableCell>{project.name}</TableCell>
        <TableCell>{project.team}</TableCell>
        <TableCell>{project.owner ?? '미지정'}</TableCell>
        <TableCell><Chip size="sm">{project.status}</Chip></TableCell>
      </TableRow>
    ))}
  </TableBody>
  <TableFooter>
    <TableRow>
      <TableHeaderCell scope="row" colSpan={3}>전체 프로젝트</TableHeaderCell>
      <TableCell>{projects.length}개</TableCell>
    </TableRow>
  </TableFooter>
</Table>`;

const fillHeightUsage = `import { useState } from 'react';
import {
  Chip, Box, Button, Table, TableBody, TableCell, TableFooter, TableHeader, TableHeaderCell, TableRow,
} from '@idenflu/idf-ui-react';

const [rowCount, setRowCount] = useState(2);
const rows = projects.slice(0, rowCount);

<Box display="flex" flexDirection="column"
     height="min(300px, 60vh)" gap="var(--ids-space-03)">
  <Button size="sm" variant="outline"
          disabled={rowCount >= projects.length}
          onClick={() => setRowCount((count) => count + 1)}>
    행 추가
  </Button>
  <Table fillHeight scrollLabel="프로젝트 표 스크롤">
    <TableHeader>
      <TableRow>
        <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
        <TableHeaderCell scope="col">담당 팀</TableHeaderCell>
        <TableHeaderCell scope="col">상태</TableHeaderCell>
      </TableRow>
    </TableHeader>
    <TableBody>
      {rows.map((project) => (
        <TableRow key={project.name}>
          <TableCell>{project.name}</TableCell>
          <TableCell>{project.team}</TableCell>
          <TableCell><Chip size="sm">{project.status}</Chip></TableCell>
        </TableRow>
      ))}
    </TableBody>
    <TableFooter>
      <TableRow>
        <TableHeaderCell scope="row" colSpan={2}>표시된 프로젝트</TableHeaderCell>
        <TableCell>{rows.length}개</TableCell>
      </TableRow>
    </TableFooter>
  </Table>
</Box>`;

const membersUsage = `import {
  Avatar, Chip, Box, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow,
} from '@idenflu/idf-ui-react';

<Table scrollLabel="워크스페이스 멤버 목록">
  <TableHeader>
    <TableRow>
      <TableHeaderCell scope="col">멤버</TableHeaderCell>
      <TableHeaderCell scope="col">소속 팀</TableHeaderCell>
      <TableHeaderCell scope="col">가입일</TableHeaderCell>
      <TableHeaderCell scope="col">상태</TableHeaderCell>
    </TableRow>
  </TableHeader>
  <TableBody>
    {members.map((member) => (
      <TableRow key={member.email}>
        <TableCell>
          <Box display="flex" alignItems="center" gap="var(--ids-space-03)" minWidth={0}>
            <Avatar size="sm" shape="circle" aria-hidden="true"
                    color={member.status === '활성' ? 'primary' : 'neutral'}>
              {member.name.slice(0, 1)}
            </Avatar>
            <Box minWidth={0}>
              <div>{member.name}</div>
              <div>{member.email}</div>
            </Box>
          </Box>
        </TableCell>
        <TableCell>{member.team ?? '미지정'}</TableCell>
        <TableCell>{member.joined ?? '가입 전'}</TableCell>
        <TableCell><Chip color={member.color}>{member.status}</Chip></TableCell>
      </TableRow>
    ))}
  </TableBody>
</Table>`;

const billingUsage = `import {
  Chip, Table, TableBody, TableCell, TableFooter, TableHeader, TableHeaderCell, TableRow,
} from '@idenflu/idf-ui-react';

const numeric = { textAlign: 'end', whiteSpace: 'nowrap' } as const;
const total = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);

<Table scrollLabel="11월 청구 내역" size="sm">
  <TableHeader>
    <TableRow>
      <TableHeaderCell scope="col">청구 항목</TableHeaderCell>
      <TableHeaderCell scope="col">청구일</TableHeaderCell>
      <TableHeaderCell scope="col" style={numeric}>수량</TableHeaderCell>
      <TableHeaderCell scope="col" style={numeric}>금액</TableHeaderCell>
      <TableHeaderCell scope="col">상태</TableHeaderCell>
    </TableRow>
  </TableHeader>
  <TableBody>
    {invoices.map((invoice) => (
      <TableRow key={invoice.id}>
        <TableCell>{invoice.name}</TableCell>
        <TableCell><time dateTime={invoice.date}>{invoice.date}</time></TableCell>
        <TableCell style={numeric}>{invoice.quantity.toLocaleString('ko-KR')}</TableCell>
        <TableCell style={numeric}>{invoice.amount.toLocaleString('ko-KR')}원</TableCell>
        <TableCell>
          <Chip size="sm" color={invoice.color}>{invoice.status}</Chip>
        </TableCell>
      </TableRow>
    ))}
  </TableBody>
  <TableFooter>
    <TableRow>
      <TableHeaderCell scope="row" colSpan={3}>합계</TableHeaderCell>
      <TableCell style={numeric}>{total.toLocaleString('ko-KR')}원</TableCell>
      <TableCell>{invoices.length}건</TableCell>
    </TableRow>
  </TableFooter>
</Table>`;

const filesUsage = `import { useState } from 'react';
import {
  Button, Checkbox, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow,
} from '@idenflu/idf-ui-react';

const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set());
const allSelected = selected.size === files.length;
const toggle = (id: string) =>
  setSelected((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

<p role="status">
  {selected.size ? selected.size + '개 파일 선택' : '선택한 파일 없음'}
</p>
<Button size="sm" variant="outline" disabled={!selected.size}
        onClick={() => setSelected(new Set())}>
  선택 해제
</Button>
<Table scrollLabel="공유 파일 목록" interactive>
  <TableHeader>
    <TableRow>
      <TableHeaderCell scope="col">
        <Checkbox
          label="모든 파일 선택" hideLabel
          checked={allSelected}
          indeterminate={selected.size > 0 && !allSelected}
          onChange={() =>
            setSelected(allSelected ? new Set() : new Set(files.map((file) => file.id)))
          }
        />
      </TableHeaderCell>
      <TableHeaderCell scope="col">파일</TableHeaderCell>
      <TableHeaderCell scope="col">소유자</TableHeaderCell>
    </TableRow>
  </TableHeader>
  <TableBody>
    {files.map((file) => (
      <TableRow
        key={file.id}
        data-selected={selected.has(file.id) || undefined}
        onClick={(event) => {
          const target = event.target as Element;
          if (!target.closest('label, input, button, a')) toggle(file.id);
        }}
      >
        <TableCell>
          <Checkbox label={file.name + ' 선택'} hideLabel
                    checked={selected.has(file.id)}
                    onChange={() => toggle(file.id)} />
        </TableCell>
        <TableCell>{file.name}</TableCell>
        <TableCell>{file.owner ?? '미지정'}</TableCell>
      </TableRow>
    ))}
  </TableBody>
</Table>`;

/** A frame for one demo. Made once, so the demo inside keeps its state. */
const framed = (label: string, code: string) => function Preview({ children }: { children?: React.ReactNode }) {
  return <ExampleFrame language="tsx" label={label} code={code}>{children}</ExampleFrame>;
};
const ProjectPagesPreview = framed("테이블과 페이지 예제 코드", projectsUsage);
const ScrollTablePreview = framed("스크롤 테이블 예제 코드", scrollUsage);
const FillHeightTablePreview = framed("남은 높이 채우기 예제 코드", fillHeightUsage);
const MemberTablePreview = framed("멤버와 보조 정보 예제 코드", membersUsage);
const BillingTablePreview = framed("금액과 날짜 예제 코드", billingUsage);
const FileSelectionPreview = framed("행 선택 예제 코드", filesUsage);
const JumpPagesPreview = framed("많은 페이지와 바로 이동 예제 코드", jumpUsage);

export function TablePage() {
  return <>
    <ProjectPagesDemo Preview={ProjectPagesPreview} />
    <Section
      id="table-usage-guide"
      numbered={false}
      title="사용 기준"
      description="읽기 위주의 행과 열 데이터를 비교할 때 Table을 사용합니다."
    >
      <ul>
        <li>
          검색, 정렬, 필터, 열 크기 조절, 셀 편집, 많은 행의 가상 스크롤이 필요하면
          <a className="foundation-token-link" href="#/components/data-grid">DataGrid</a>를 사용합니다.
        </li>
        <li>차트와 같은 수치를 표로 제공하는 화면은 <a className="foundation-token-link" href="#/patterns/dashboard">대시보드</a>에서 확인합니다.</li>
        <li>
          열 비교 없이 항목을 나열하거나 하나를 고를 때는 List를 사용합니다.
        </li>
        <li>
          행 전체가 동작할 때만 interactive를 지정합니다. 선택한 행은
          data-selected로 표시하고 체크박스를 함께 둡니다.
        </li>
        <li>
          숫자를 열끼리 대조하거나 셀 단위로 정산하면 showColumnDividers를
          지정하고, 카드 밖에 단독으로 두는 표의 양옆을 닫으려면
          showSideBorders를 지정합니다.
        </li>
        <li>
          열은 가장 긴 낱말보다 좁아지지 않으며, 열이 다 들어가지 않으면 표 안에서 가로로
          스크롤합니다. 긴 주소나 파일 이름을 여러 줄로 표시하려면 그 셀에
          <code>overflow-wrap: anywhere</code>를 지정합니다.
        </li>
        <li>
          머리글 셀에는 scope를 지정하고, 스크롤 영역에는 scrollLabel로
          이름을 붙입니다.
        </li>
      </ul>
    </Section>
    <TablePlaygroundDemos />
    <TableLinesDemo />
    <ScrollTableDemo Preview={ScrollTablePreview} />
    <FillHeightTableDemo Preview={FillHeightTablePreview} />
    <MemberTableDemo Preview={MemberTablePreview} />
    <BillingTableDemo Preview={BillingTablePreview} />
    <FileSelectionDemo Preview={FileSelectionPreview} />
    {/* Added after the earlier demos so their generated section addresses stay the same. */}
    <JumpPagesDemo Preview={JumpPagesPreview} />
    <ExampleSource id="doc-components-table-section-7" code={completeExamples["components/table"]} />
    <APIReference />
    <KeyboardReference />
  </>;
}
