import { Card, CardDescription, CardTitle, Grid } from "@idenflu/idf-ui-react";
import routes from "../../../dist/routes.json";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { CompositionSection } from "./composition-section";

/**
 * When to open each pattern. Groups, titles and order come from routes.json, so this list and
 * the menu cannot differ; tests/document-menu.test.mjs fails when a pattern has no entry here.
 */
const patternGuides: Partial<Record<string, string>> = {
  "patterns/layout": "사이드바, 업무 홈과 여러 업무 화면을 갖춘 앱 전체 샘플을 열어 구조를 고를 때",
  "patterns/page-header": "화면 제목, 설명과 주요 작업 버튼의 위치를 정할 때",
  "patterns/dashboard": "같은 기간의 핵심 지표, 추이와 상세 수치를 함께 보여줄 때",
  "patterns/permissions": "역할에 따라 메뉴와 작업을 나누고 접근할 수 없는 화면을 안내할 때",
  "patterns/project-list": "필터를 유지하면서 정렬하거나 페이지를 옮기고, 조회 실패 시 같은 조건으로 재시도할 때",
  "patterns/bulk-actions": "여러 항목을 한 번에 처리하고 실패한 항목만 다시 시도할 때",
  "patterns/data-states": "로딩, 조회 실패와 재시도, 빈 데이터와 검색 결과 없음을 구분할 때",
  "patterns/project-detail": "목록에서 연 항목을 별도 화면에서 고치고 목록으로 돌아올 때",
  "patterns/master-detail": "목록을 보면서 항목별 상세 정보를 차례로 비교할 때",
  "patterns/save-form": "변경 여부를 표시하고 저장 실패 후 재시도, 저장 전 이탈 확인이 필요할 때",
  "patterns/files": "첨부 파일의 전송 진행과 실패 복구, 다운로드와 삭제를 다룰 때",
  "patterns/form/project": "새 항목을 등록하며 입력 오류 요약과 서버가 거절한 값을 함께 처리할 때",
  "patterns/form/basic": "필수와 선택 항목이 섞인 기본 정보 폼을 만들 때",
  "patterns/form/preferences": "체크박스, 라디오와 셀렉트로 여러 설정을 고르게 할 때",
  "patterns/form/password": "입력 규칙과 확인값을 함께 검증할 때",
  "patterns/form/inquiry": "긴 글과 첨부 파일을 함께 받을 때",
  "patterns/form/booking": "날짜와 시간, 참석 옵션을 함께 입력받을 때",
  "patterns/form/profile": "저장된 내 정보를 확인하고 고칠 때",
  "patterns/form/states": "수정할 수 없는 값과 지금 사용할 수 없는 입력을 구분할 때",
};

function PatternGroup({ group }: { group: string }) {
  return (
    <Grid container columns={{ xs: 1, md: 2 }} gap="space-04" data-pattern-group={group}>
      {routes.filter((item) => item.group === group).map(({ route, title }) => (
        <Card key={route} className="pattern-card">
          <CardTitle as="h3">
            <a href={documentHref(route)}>{title}</a>
          </CardTitle>
          <CardDescription>{patternGuides[route]}</CardDescription>
        </Card>
      ))}
    </Grid>
  );
}

export function PatternsOverview() {
  return (
    <>
      <Section id="patterns-overview-structure" title="화면 구성" description="앱의 틀과 화면 제목, 업무 현황과 역할별 접근을 정할 때 먼저 봅니다.">
        <PatternGroup group="Patterns / 화면 구성" />
      </Section>
      <Section id="patterns-overview-list" title="조회·목록" description="조건으로 항목을 찾아 처리하고, 조회 중이거나 결과가 없을 때를 안내하는 화면입니다.">
        <PatternGroup group="Patterns / 조회·목록" />
      </Section>
      <Section id="patterns-overview-detail" title="상세·편집" description="목록에서 고른 항목을 확인하고 고치는 화면입니다.">
        <PatternGroup group="Patterns / 상세·편집" />
      </Section>
      <Section id="patterns-overview-input" title="입력·저장" description="값을 입력받아 검증하고 저장하는 화면입니다. 저장 흐름 예제부터 보고 필요한 폼을 고릅니다.">
        <PatternGroup group="Patterns / 입력·저장" />
      </Section>
      <CompositionSection />
    </>
  );
}
