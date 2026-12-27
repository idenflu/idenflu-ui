import * as React from "react";
import { Card, CardDescription, CardTitle, Grid } from "@idenflu/idf-ui-react";
import { GridIcon, KeyboardArrowDownIcon, ListIcon } from "@idenflu/idf-ui-react/icons";
import routes from "../../../dist/routes.json";
import { Section } from "../../../components/Section";
import { documentHref } from "../../../document-routes";
import { CompositionSection } from "./composition-section";

/**
 * When to open each pattern. Groups, titles and order come from routes.json, so this list and
 * the menu cannot differ; tests/document-menu.test.mjs fails when a pattern has no entry here.
 */
const patternGuides: Partial<Record<string, string>> = {
  "patterns/layout": "메뉴와 탐색까지 갖춘 앱 전체 샘플에서 화면의 틀을 고를 때",
  "patterns/page-header": "정해진 틀 안에서 화면 제목, 설명과 주요 버튼의 위치를 정할 때",
  "patterns/dashboard": "개별 항목보다 같은 기간의 지표, 추이와 요약 수치를 함께 볼 때",
  "patterns/project-list": "조건으로 항목을 찾아 정렬하고 페이지를 옮기며, 실패하면 같은 조건으로 다시 조회할 때",
  "patterns/project-workflow": "저장 실패와 재시도까지 포함한 목록·상세 수정 흐름을 앱에 옮길 때",
  "patterns/bulk-actions": "목록에서 고른 여러 항목을 한 번에 바꾸고 실패한 항목만 다시 처리할 때",
  "patterns/data-states": "로딩, 조회 실패와 재시도, 빈 데이터와 검색 결과 없음을 구분해 안내할 때",
  "patterns/project-detail": "항목 하나를 열어 고치고 보던 목록 위치로 돌아올 때",
  "patterns/master-detail": "목록을 둔 채 여러 항목의 상세를 차례로 비교할 때",
  "patterns/form/basic": "기본 정보와 내 정보, 환경 설정을 입력하고 읽기 전용·비활성 값을 함께 보여줄 때",
  "patterns/form/project": "필수값, 확인값, 일정과 서버가 거절한 값의 오류를 알리고 바로잡게 할 때",
  "patterns/save-form": "변경 여부 표시, 저장 중 중복 방지, 실패 후 재시도와 이탈 확인이 필요할 때",
  "patterns/files": "첨부 파일의 전송·복구·다운로드·삭제나 첨부가 있는 문의를 다룰 때",
  "patterns/permissions": "역할에 따라 메뉴와 작업을 나누고 접근할 수 없는 화면을 안내할 때",
  "patterns/approvals": "문서를 순서대로 승인받고, 반려된 문서를 고쳐 다시 올려야 할 때",
  "patterns/jobs": "오래 걸리는 처리를 맡겨 두고 다른 일을 하면서 진행률과 실패를 확인할 때",
  "patterns/excel-import": "엑셀로 관리하던 여러 건을 검증하고 고친 뒤 한꺼번에 등록할 때",
  "patterns/notifications": "여러 업무에서 온 소식을 한곳에서 읽고 해당 업무로 이동할 때",
  "patterns/advanced-search": "정해진 조회 조건으로는 부족해 AND나 OR로 조건을 만들고 저장해 두어야 할 때",
  "patterns/calendar": "날짜와 시간을 기준으로 일정을 비교하고 등록하거나 옮길 때",
  "patterns/project-planning": "같은 작업의 일정과 진행 상태를 간트 차트, 칸반 보드, 표에서 함께 관리할 때",
  "patterns/support": "고객 정보와 지난 상담을 보며 응대하고, 다른 담당자에게 끊김 없이 넘겨야 할 때",
  "patterns/reservations": "여러 공간의 빈 시간을 비교해 예약하고 같은 시간의 중복을 막아야 할 때",
  "patterns/surveys": "답에 따라 질문이 달라지는 설문을 만들고 응답을 집계할 때",
  "patterns/quotes": "품목별 할인과 세금을 계산해 거래처에 보낼 문서로 인쇄할 때",
  "patterns/inspections": "정해진 항목을 검사하고 불량을 시정 조치까지 추적할 때",
  "patterns/attendance": "출퇴근 기록을 확인하고 교대근무와 휴가를 함께 집계할 때",
};

/** The usual order of work: find an item, correct it, then keep the change safely. */
const representativeFlow = ["patterns/project-list", "patterns/project-detail", "patterns/save-form"];

/** A jump to a section of this page that also works when its address is already open. */
function SectionLink({ section, icon, title, description, hint }: {
  section: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  hint: string;
}) {
  const href = documentHref("patterns/overview", section);
  return (
    <a
      href={href}
      onClick={(event) => {
        if (location.hash !== href) return;
        event.preventDefault();
        const heading = document.getElementById(`${section}-title`);
        heading?.scrollIntoView();
        heading?.focus({ preventScroll: true });
      }}
    >
      <span className="patterns-finder-icon">{icon}</span>
      <strong>{title}</strong>
      <span className="patterns-finder-text">{description}</span>
      <span className="patterns-finder-hint">{hint}<KeyboardArrowDownIcon /></span>
    </a>
  );
}

function PatternFinder() {
  const flowTitle = React.useId();
  return (
    <div className="patterns-finder">
      <nav aria-label="패턴 찾는 방법">
        <Grid container columns={{ xs: 1, md: 2 }} gap="space-04">
          <SectionLink section="patterns-overview-structure" icon={<ListIcon />} title="업무별 찾기"
            description="화면 구성부터 결재·일정 같은 업무 흐름까지, 해야 할 일에 맞는 패턴을 고릅니다." hint="업무 목록으로 이동" />
          <SectionLink section="patterns-overview-compositions" icon={<GridIcon />} title="화면 배치로 찾기"
            description="영역을 어디에 둘지 구성도로 비교하고 코드를 가져갑니다." hint="배치 비교로 이동" />
        </Grid>
      </nav>
      <div className="patterns-flow">
        <p id={flowTitle}>대표 흐름</p>
        <ol aria-labelledby={flowTitle}>
          {representativeFlow.map((route) => (
            <li key={route}>
              <a href={documentHref(route)}>{routes.find((item) => item.route === route)?.title}</a>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function PatternGroup({ group }: { group: string }) {
  const items = routes.filter((item) => item.group === group);
  // Three cards share one row; two or four pair up, and a single card takes the width.
  const columns = items.length === 1 ? 1 : items.length === 3 ? 3 : 2;
  return (
    <Grid container columns={{ xs: 1, md: columns }} gap="space-04" data-pattern-group={group}>
      {items.map(({ route, title }) => (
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
      <PatternFinder />
      <Section id="patterns-overview-structure" title="화면 구성" description="앱의 틀, 화면 제목과 업무 현황을 정합니다." className="patterns-group">
        <PatternGroup group="Patterns / 화면 구성" />
      </Section>
      <Section id="patterns-overview-list" title="조회·목록" description="항목을 찾아 처리하고 조회 상태를 안내합니다." className="patterns-group">
        <PatternGroup group="Patterns / 조회·목록" />
      </Section>
      <Section id="patterns-overview-detail" title="상세·편집" description="한 항목을 고칠지, 여러 항목을 비교할지에 따라 고릅니다." className="patterns-group">
        <PatternGroup group="Patterns / 상세·편집" />
      </Section>
      <Section id="patterns-overview-input" title="입력·저장" description="값을 입력하고 검증한 뒤 저장하거나 파일을 첨부합니다." className="patterns-group">
        <PatternGroup group="Patterns / 입력·저장" />
      </Section>
      <Section id="patterns-overview-access" title="접근 제어" description="역할에 따라 보이는 화면과 할 수 있는 작업을 나눕니다." className="patterns-group">
        <PatternGroup group="Patterns / 접근 제어" />
      </Section>
      <Section id="patterns-overview-flow" title="업무 흐름" description="등록부터 처리, 복구까지 이어지는 업무를 실행해 봅니다. 템플릿이 있는 예제는 프로젝트로 내려받을 수 있습니다." className="patterns-group">
        <PatternGroup group="Patterns / 업무 흐름" />
      </Section>
      <CompositionSection />
    </>
  );
}
