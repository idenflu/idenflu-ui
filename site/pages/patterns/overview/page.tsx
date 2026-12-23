import { Card, CardDescription, CardTitle, Grid } from "@idenflu/idf-ui-react";
import routes from "../../../dist/routes.json";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { CompositionSection } from "./composition-section";

// Titles and descriptions come from the document routes, so a renamed page stays in sync here.
const routeInfo = new Map(routes.map((item) => [item.route, item]));

/**
 * Patterns grouped by what the reader wants to do. Every published pattern belongs to one
 * group; patterns-overview.spec.cjs fails when a pattern in routes.json is left out.
 */
const patternGroups = [
  {
    id: "patterns-overview-structure",
    title: "화면 구성",
    description: "앱의 틀과 화면 제목, 업무 현황을 한눈에 보여줄 화면을 잡을 때 먼저 봅니다.",
    items: [
      { route: "patterns/layout", when: "사이드바, 업무 홈과 여러 업무 화면을 갖춘 앱 전체 샘플을 열어 구조를 고를 때" },
      { route: "patterns/page-header", when: "화면 제목, 설명과 주요 작업 버튼의 위치를 정할 때" },
      { route: "patterns/dashboard", when: "같은 기간의 핵심 지표, 추이와 상세 수치를 함께 보여줄 때" },
    ],
  },
  {
    id: "patterns-overview-list",
    title: "조회·목록",
    description: "조건으로 항목을 찾고, 고른 항목을 이어서 처리하는 화면입니다.",
    items: [
      { route: "patterns/project-list", when: "필터를 유지하면서 정렬하거나 페이지를 옮기고, 조회 실패 시 같은 조건으로 재시도할 때" },
      { route: "patterns/bulk-actions", when: "여러 항목을 한 번에 처리하고 실패한 항목만 다시 시도할 때" },
    ],
  },
  {
    id: "patterns-overview-detail",
    title: "상세·편집",
    description: "목록에서 고른 항목을 확인하고 고치는 화면과, 역할에 따라 작업을 제한하는 기준입니다.",
    items: [
      { route: "patterns/project-detail", when: "목록에서 연 항목을 별도 화면에서 고치고 목록으로 돌아올 때" },
      { route: "patterns/master-detail", when: "목록을 보면서 항목별 상세 정보를 차례로 비교할 때" },
      { route: "patterns/permissions", when: "역할에 따라 메뉴와 작업을 나누고 접근할 수 없는 화면을 안내할 때" },
    ],
  },
  {
    id: "patterns-overview-input",
    title: "입력·저장",
    description: "값을 입력받아 검증하고 저장하는 화면입니다. 저장 흐름 예제부터 보고 필요한 폼을 고릅니다.",
    items: [
      { route: "patterns/save-form", when: "변경 여부를 표시하고 저장 실패 후 재시도, 저장 전 이탈 확인이 필요할 때" },
      { route: "patterns/files", when: "첨부 파일의 전송 진행과 실패 복구, 다운로드와 삭제를 다룰 때" },
      { route: "patterns/form/project", when: "새 항목을 등록하며 입력 오류 요약과 서버가 거절한 값을 함께 처리할 때" },
      { route: "patterns/form/basic", when: "필수와 선택 항목이 섞인 기본 정보 폼을 만들 때" },
      { route: "patterns/form/preferences", when: "체크박스, 라디오와 셀렉트로 여러 설정을 고르게 할 때" },
      { route: "patterns/form/password", when: "입력 규칙과 확인값을 함께 검증할 때" },
      { route: "patterns/form/inquiry", when: "긴 글과 첨부 파일을 함께 받을 때" },
      { route: "patterns/form/booking", when: "날짜와 시간, 참석 옵션을 함께 입력받을 때" },
      { route: "patterns/form/profile", when: "저장된 내 정보를 확인하고 고칠 때" },
      { route: "patterns/form/states", when: "수정할 수 없는 값과 지금 사용할 수 없는 입력을 구분할 때" },
    ],
  },
  {
    id: "patterns-overview-states",
    title: "데이터 상태",
    description: "조회 중, 실패, 결과 없음처럼 내용 대신 상황을 알려야 하는 순간입니다.",
    items: [
      { route: "patterns/data-states", when: "로딩, 조회 실패와 재시도, 빈 데이터와 검색 결과 없음을 구분할 때" },
      { route: "patterns/empty-state", when: "비어 있는 화면에서 상황과 다음에 할 일을 알릴 때" },
    ],
  },
];

function PatternCard({ route, when }: { route: string; when: string }) {
  const info = routeInfo.get(route);
  if (!info) return null;
  return (
    <Card style={{ padding: "var(--space-05)", minWidth: 0 }}>
      <CardTitle as="h3" style={{ overflowWrap: "anywhere" }}>
        <a href={documentHref(route)}>{info.title}</a>
      </CardTitle>
      <p style={{ margin: "var(--space-02) 0 0", overflowWrap: "anywhere" }}>{when}</p>
      <CardDescription style={{ overflowWrap: "anywhere" }}>{info.description}</CardDescription>
    </Card>
  );
}

export function PatternsOverview() {
  return (
    <>
      <CompositionSection />
      {patternGroups.map(({ id, title, description, items }) => (
        <Section key={id} id={id} title={title} description={description}>
          {/* A page that is not published yet is left out rather than linked. */}
          <Grid container columns={{ xs: 1, md: 2 }} gap="space-04" data-pattern-group={id}>
            {items.filter((item) => routeInfo.has(item.route)).map((item) => (
              <PatternCard key={item.route} route={item.route} when={item.when} />
            ))}
          </Grid>
        </Section>
      ))}
    </>
  );
}
