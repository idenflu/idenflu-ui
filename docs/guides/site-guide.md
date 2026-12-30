# 문서 사이트 사용하기

개발 서버 실행은 [로컬 개발 안내](../development/local-development.md)를 따릅니다. 문서는 사이트 루트의 `/#/overview`에서 엽니다.

## 제공 범위

문서 수와 메뉴 순서는 [routes.json](../../site/routes.json)을 기준으로 합니다. 아래 문장은 이 목록에서 생성하며 `npm run docs:tokens`로 갱신하고 `npm run check`가 일치 여부를 확인합니다.

<!-- generated:document-count:start -->
Getting started 5개, Foundations 10개, Components 54개(입력 14개, 동작 6개, 데이터 표시 15개, 피드백 6개, 팝업 5개, 이동과 배치 8개 포함), Patterns 16개(화면 구성 3개, 조회·목록 4개, 상세·편집 2개, 입력·저장 4개, 접근 제어 1개, 업무 흐름 1개 포함), Templates 26개로 총 111개 문서입니다.
<!-- generated:document-count:end -->

Getting started의 Overview에서는 [디자인 철학과 여섯 가지 원칙](../reference/design-principles.md)을 업무 화면 예시로 설명합니다. 기본값을 정한 이유 옆에는 현재 브라우저에 적용한 색상과 크기를 표시합니다. 설치 방법과 변경 이력은 [Installation](https://idenflu.github.io/idenflu-ui/#/installation)에서 확인합니다.

## 업무 화면 템플릿으로 시작하기

[템플릿 개요](https://idenflu.github.io/idenflu-ui/#/templates)에서 업무 화면 25종을 살펴볼 수 있습니다. 업무 분류를 고르거나 ‘입고’처럼 하려는 일을 검색해 화면 구성과 대표 컴포넌트를 비교합니다. 템플릿을 열었다가 브라우저의 뒤로 가기를 누르면 보던 목록으로 돌아옵니다. 한 부분의 구성만 필요하면 [패턴](#업무에-맞는-패턴-찾기)을 먼저 확인하세요.

| 업무 | 템플릿 |
| --- | --- |
| 현황과 관리 | [관리자 대시보드](https://idenflu.github.io/idenflu-ui/#/templates/dashboard), [회원·조직 관리](https://idenflu.github.io/idenflu-ui/#/templates/members), [주문·재고 관리](https://idenflu.github.io/idenflu-ui/#/templates/orders), [역할과 권한 설정](https://idenflu.github.io/idenflu-ui/#/templates/permissions), [근태 관리](https://idenflu.github.io/idenflu-ui/#/templates/attendance), [자산 관리](https://idenflu.github.io/idenflu-ui/#/templates/assets), [시스템 환경설정](https://idenflu.github.io/idenflu-ui/#/templates/settings) |
| 등록과 결재 | [복합 등록과 수정](https://idenflu.github.io/idenflu-ui/#/templates/contracts), [전자결재](https://idenflu.github.io/idenflu-ui/#/templates/approvals), [엑셀 일괄 등록](https://idenflu.github.io/idenflu-ui/#/templates/excel-import), [견적서 작성](https://idenflu.github.io/idenflu-ui/#/templates/quotes), [콘텐츠 관리](https://idenflu.github.io/idenflu-ui/#/templates/cms) |
| 처리와 알림 | [대량 작업 관리](https://idenflu.github.io/idenflu-ui/#/templates/jobs), [알림 센터](https://idenflu.github.io/idenflu-ui/#/templates/notifications), [고객 상담 관리](https://idenflu.github.io/idenflu-ui/#/templates/support), [품질 검사 관리](https://idenflu.github.io/idenflu-ui/#/templates/inspections), [매출 정산·대사](https://idenflu.github.io/idenflu-ui/#/templates/settlement), [영업 파이프라인](https://idenflu.github.io/idenflu-ui/#/templates/sales) |
| 찾기와 분석 | [고급 검색](https://idenflu.github.io/idenflu-ui/#/templates/advanced-search), [설문 제작 및 결과 분석](https://idenflu.github.io/idenflu-ui/#/templates/surveys), [예산 편성·집행](https://idenflu.github.io/idenflu-ui/#/templates/budget), [감사 로그](https://idenflu.github.io/idenflu-ui/#/templates/audit) |
| 일정과 예약 | [일정 관리](https://idenflu.github.io/idenflu-ui/#/templates/calendar), [시설 예약 관리](https://idenflu.github.io/idenflu-ui/#/templates/reservations), [프로젝트 관리](https://idenflu.github.io/idenflu-ui/#/templates/projects) |

각 문서에는 실행할 수 있는 예제와 사용 기준, 오류 복구 방법, 테스트 절차가 있습니다. **작업별 컴포넌트와 구현 파일**에서 컴포넌트를 누르면 사용법이 열리고, 파일을 누르면 해당 작업을 구현한 소스가 열립니다.

- 템플릿 문서를 열면 그 화면의 미리보기가 바로 나타납니다. **미리보기 닫기**로 접고 **미리보기**로 다시 엽니다. **소스 보기**로 코드를 확인하고 **미리보기**로 돌아오면 입력과 화면 너비가 유지됩니다. 두 테마를 비교 중이면 양쪽 입력이 따로 남습니다. 미리보기 너비를 768px와 320px로 바꿔 좁은 화면을 확인하고, 1280px를 고르면 데스크톱 화면을 자리에 맞게 줄여 보여줍니다. **새 탭에서 열기**는 `?template=dashboard`처럼 화면마다 정해진 주소를 엽니다.
- 관리자 대시보드와 매출 정산·대사는 미리보기 위의 **표면 스타일**에서 세 가지 모습을 비교할 수 있습니다. **테두리형**은 선으로, **평면형**은 바탕색과 여백으로, **그림자형**은 카드와 그림자로 영역을 나눕니다. 바꿔도 입력한 내용은 남으며, 고른 스타일은 새 탭과 소스, 내려받는 프로젝트에도 적용됩니다. 내려받은 뒤에는 `index.html`의 `data-surface-style` 값만 바꾸면 다른 스타일로 전환됩니다.
- 화면 오른쪽 위의 **예제 상황**에서 조회 실패, 다음 저장 실패, 데이터 없는 상태를 만들 수 있습니다. 입력한 데이터는 브라우저 메모리에만 있어 새로고침하면 처음으로 돌아갑니다. 고급 검색에서 저장한 조건은 이 브라우저에 사용자별로 남습니다. **처음 데이터로 되돌리기**를 누르면 예제 데이터가 초기화되고 예약한 저장 실패도 해제됩니다.
- **소스 내려받기**는 `package.json`과 실행 설정까지 들어 있는 ZIP을 만듭니다. 미리보기와 같은 소스이며, 실행 방법과 실제 API를 연결할 파일은 함께 들어 있는 `README.md`에 있습니다. `@idenflu/idf-ui-react` 0.26.0 이상 0.27.0 미만을 설치합니다.

### 편집한 테마를 적용해 내려받기

좁은 화면에서는 템플릿 목록 위에 현재 적용 중인 테마가 표시됩니다. **테마 설정**을 눌러 바꿀 수 있습니다.

[적용할 테마](https://idenflu.github.io/idenflu-ui/#/templates?section=templates-theme)에서 **편집한 테마**를 고르면 [Theme editor](#앱에-쓸-테마-만들기)에서 정한 색, 모서리, 밀도, 카드 표면과 차트 색을 템플릿에 적용합니다. 고른 테마는 모든 템플릿 문서에 함께 적용되며, 각 문서의 **적용할 테마** 링크로 다시 고릅니다. **기본 테마**로 돌리면 원래 화면과 ZIP을 그대로 사용합니다.

- 미리보기에서 테마를 바꿔도 입력한 내용은 남습니다. **두 테마 나란히 비교**를 켜면 같은 너비로 두 화면을 놓고 메뉴와 예제 상황을 함께 바꿉니다. 저장하지 않은 입력이 있는 화면은 그대로 두며, 입력하거나 처리한 결과는 화면마다 따로 남습니다. **넓게 보기**를 누르면 두 화면을 더 크게 비교할 수 있습니다.
- **새 탭에서 열기**의 주소에는 테마 설정이 들어 있어 새로 고치거나 공유해도 같은 모습입니다. 연 탭은 원래 탭의 Theme editor에서 고친 값도 바로 따라갑니다. 탭 사이의 연결을 막은 브라우저에서는 열 때의 테마를 유지합니다.
- **테마 넣어 내려받기**는 만들어 둔 CSS(`src/theme/theme.css`)와 설정 JSON(`src/theme/theme.json`)을 ZIP에 넣고 `src/main.tsx`와 `index.html`에 연결합니다. 설치하고 실행하면 바로 적용되며 문서 사이트나 Theme editor는 필요하지 않습니다.
- 템플릿은 화면 조정 값을 따르지 않습니다. 내려받은 프로젝트와 같은 모습으로 비교하기 위해서입니다. 라이트·다크는 문서와 함께 바뀝니다.

## 업무에 맞는 패턴 찾기

[패턴 개요](https://idenflu.github.io/idenflu-ui/#/patterns/overview)에서 업무나 화면 배치로 예제를 찾습니다. 폼은 각 예제 아래의 **전체 코드**를 펼쳐 복사합니다. 조회와 목록 등은 **React 사용 예시**에서 예제 데이터와 상태 처리가 포함된 전체 코드를 복사할 수 있습니다.

| 하려는 일 | 확인할 예제 |
| --- | --- |
| 일정과 작업 상태를 함께 관리하기 | [프로젝트 일정 관리](https://idenflu.github.io/idenflu-ui/#/patterns/project-planning)에서 같은 작업을 간트 차트, 칸반 보드, 표로 전환합니다. 한 보기에서 일정을 바꾼 뒤 다른 보기에서 변경 내용을 확인하세요. |
| 조건으로 검색한 뒤 한 건 수정하기 | [조회와 목록](https://idenflu.github.io/idenflu-ui/#/patterns/project-list)에서 검색 조건을 적용합니다. [상세 조회와 수정](https://idenflu.github.io/idenflu-ui/#/patterns/project-detail)에서는 담당자를 이름이나 팀으로 찾아 저장하고 목록으로 돌아갑니다. |
| 여러 건을 비교하거나 한 번에 바꾸기 | [목록과 상세 분할](https://idenflu.github.io/idenflu-ui/#/patterns/master-detail)에서 항목별 상세를 비교합니다. [일괄 처리](https://idenflu.github.io/idenflu-ui/#/patterns/bulk-actions)에서는 실패한 항목만 다시 처리합니다. |
| 입력값 확인하기 | [기본 입력과 수정](https://idenflu.github.io/idenflu-ui/#/patterns/form/basic)에서 프로필과 환경 설정, 읽기 전용과 비활성의 차이를 확인합니다. [입력 검증과 오류 처리](https://idenflu.github.io/idenflu-ui/#/patterns/form/project)에서 오류 요약과 예약 마감처럼 제출 시점에 발생하는 오류를 다룹니다. |
| 입력한 내용 보존하기 | [등록과 저장](https://idenflu.github.io/idenflu-ui/#/patterns/save-form)에서 중복 제출 방지, 저장 실패 후 재시도와 이탈 확인을 살펴봅니다. [파일 관리](https://idenflu.github.io/idenflu-ui/#/patterns/files)에서는 문의에 파일을 첨부하는 경우와 파일별로 전송을 관리하는 경우를 비교합니다. |
| 등록부터 처리까지 한 업무를 끝까지 구현하기 | [업무 화면 템플릿](#업무-화면-템플릿으로-시작하기)에서 업무를 골라 실행해 보고 사용 기준, 복구 방법과 테스트 절차를 확인합니다. |

화면을 처음 구성할 때는 패턴 개요의 [배치 비교](https://idenflu.github.io/idenflu-ui/#/patterns/overview?section=patterns-overview-compositions)에서 조회·상세·입력·대시보드 등 10가지 구성도를 비교합니다. **전체 화면으로 열기**로 카드에 적힌 동작을 확인하고, **컴포넌트와 코드** 탭에서 사용한 컴포넌트와 전체 React 코드를 가져옵니다. 이전·다음 버튼으로 다른 배치를 이어서 볼 수 있고, 닫으면 마지막에 본 카드로 돌아옵니다.

[앱 레이아웃](https://idenflu.github.io/idenflu-ui/#/patterns/layout)에서는 사이드바 워크스페이스 샘플을 별도 화면으로 열 수 있습니다. 샘플에는 트리·카테고리 메뉴, 동적 탭, 프로젝트·멤버·역할 관리와 설정 화면이 있습니다. 독립 Page 예시는 제공하지 않습니다. 폼 검증·초기화·파일 선택·로딩·재시도와 워크스페이스의 데이터는 로컬 예시이며 실제 데이터 조회·서버 저장·파일 전송·예약은 앱에서 연결합니다.

## 검색과 테마

문서 메뉴 위의 **메뉴 필터**에 이름이나 관련어를 입력하면 일치하는 분류가 펼쳐집니다. 예를 들어 **일정**을 입력하면 컴포넌트, 패턴, 템플릿에서 관련 문서를 원래 순서대로 볼 수 있습니다. ↓로 첫 결과에 들어가 방향키로 고르고 Enter로 엽니다. 문서를 열기 전에 Escape로 필터를 지우면 이전에 펼친 분류와 스크롤 위치가 복원됩니다. 결과가 없으면 **문서 검색에서 찾기**로 같은 검색어를 이어서 찾을 수 있습니다.

상단 바의 **문서 검색**을 누르거나 `/`, `⌘K`(Windows는 `Ctrl+K`)로 검색창을 엽니다. ↑·↓로 결과를 고르고 Enter로 이동하며, Escape로 닫습니다. 한글·영문 동의어와 `--ids-primary-pressed` 같은 전체 CSS 변수 이름도 찾을 수 있습니다. 문서 제목과 목차의 예제·사용 기준을 함께 검색합니다. 예를 들어 **셀 편집**을 입력하면 DataGrid의 **셀 편집과 값 바인딩**으로 바로 이동할 수 있습니다. 결과에서 원하는 섹션을 선택하면 제목으로 포커스가 이동하고, 주소를 복사해 같은 위치를 공유할 수 있습니다.

테마 버튼은 라이트·다크 모드를 바꾸고 이 브라우저에 저장합니다.

## 카드 표면 바꾸기

**화면 조정 → 표면 스타일**에서 카드 모양을 고릅니다. 기본값은 **테두리형**입니다. **평면형**은 배경색으로 영역을 나누고, **그림자형**은 그림자 강도를 **약하게·기본·강하게** 중에서 고를 수 있습니다. Tab으로 선택 영역에 들어가 방향키로 바꿀 수도 있습니다.

선택하면 문서의 기본 카드가 바로 바뀌며 새로고침해도 유지됩니다. [Card 예제](https://idenflu.github.io/idenflu-ui/#/components/card)에서 첫 카드와 평면형으로 고정한 두 번째 카드를 비교해 보세요. 화면 밀도와 모서리는 그대로입니다.

앱에 적용하려면 [Theme editor](#앱에-쓸-테마-만들기)에서 표면을 따로 고릅니다. **업무 화면**에서 관리자 대시보드나 매출 정산·대사를 열면 화면 전체가 어떻게 달라지는지 확인할 수 있습니다.

## 모션 설정

**화면 조정 → 모션 설정**에서 문서와 예제의 움직임을 선택합니다. [Motion 예제](https://idenflu.github.io/idenflu-ui/#/foundations/motion)에서 재생 버튼으로 차이를 확인할 수 있습니다. 두 곳의 선택은 함께 바뀌고 새로고침해도 유지됩니다.

- **없음**은 전환과 반복 애니메이션을 끕니다. 진행 중인 작업의 표시와 완료 결과는 남습니다.
- **간결하게**는 전환 시간을 절반으로 줄입니다. 로딩 표시의 반복 속도는 그대로입니다.
- **부드럽게**는 기본 전환 시간을 사용합니다.

운영체제에서 움직임 줄이기를 켜면 선택한 모션을 잠시 끕니다. [Theme editor](https://idenflu.github.io/idenflu-ui/#/theme-editor)에서 고른 모션은 문서 설정과 별도로 미리보기, 저장한 테마, 공유 주소와 내려받은 템플릿에 적용됩니다.

## 화면 밀도 바꾸기

상단 바의 **화면 밀도**에서 문서와 예제의 컨트롤 높이와 여백을 한 번에 바꿉니다. 표의 행, 메뉴와 입력 필드에 바로 적용되며 글자 크기, 색과 모서리는 그대로입니다. 버튼을 누르면 현재 선택에 포커스가 놓이고, Tab으로 이동해 Enter로 고른 뒤 Escape로 닫습니다.

| 밀도 | 컨트롤 높이 | 여백 | 알맞은 화면 |
| --- | --- | --- | --- |
| 조밀 | 32px | 75% | 표와 목록을 한 번에 많이 볼 때 |
| 기본 | 36px | 100% | 일반 업무 화면 |
| 여유 | 40px | 125% | 항목을 넓게 떼어 놓고 볼 때 |

- 선택은 이 브라우저에 저장되어 다른 문서로 이동하거나 새로고침해도 유지됩니다. 저장이 막힌 브라우저에서는 현재 화면에만 적용하고 그 사실을 알립니다.
- [화면 조정](#화면-조정)의 **크기·간격**에서도 같은 값을 고릅니다. 상단 바에 밀도 버튼이 없는 워크스페이스 샘플에서는 여기서 바꿉니다. 컨트롤 높이나 여백을 직접 조절하면 선택이 해제되고, **초기화**를 누르면 기본으로 돌아갑니다.
- 글자 크기를 15px 이상으로 키우면 글자가 잘리지 않도록 조밀의 컨트롤 높이가 32px보다 커집니다. 글자를 줄이면 32px로 돌아옵니다.
- 업무 화면 템플릿, Theme editor의 테마 미리보기, [`data-screen-density`를 지정한 영역](https://idenflu.github.io/idenflu-ui/#/foundations/sizes?section=sizes-density)은 각자 정한 밀도를 유지합니다. DataGrid의 `density`와 Table의 `size`로 정한 행 크기 구분도 그대로이며, 행 여백은 화면 밀도에 맞춰 바뀝니다.

앱에서 같은 세 단계를 제공하려면 [화면 밀도와 따로 조합하기](brand-themes.md#화면-밀도와-따로-조합하기)의 `createDensityCss()`를 사용합니다.

## 예제 속성 바꾸기

[Button](https://idenflu.github.io/idenflu-ui/#/components/buttons?section=button-playground), [Chip](https://idenflu.github.io/idenflu-ui/#/components/chips?section=chip-playground), [TextField](https://idenflu.github.io/idenflu-ui/#/components/text-fields?section=text-field-playground), [DataGrid](https://idenflu.github.io/idenflu-ui/#/components/data-grid?section=data-grid-playground), [Heading](https://idenflu.github.io/idenflu-ui/#/components/typography?section=heading-playground) 등 여러 컴포넌트에서 기본 예제와 사용 기준 다음에 **조합 편집기**가 있습니다. 속성을 바꾸면 해당 항목 옆에 기본값이 표시되고 미리보기와 React 코드가 함께 바뀝니다.

- **코드 복사**로 선택한 속성과 동작에 필요한 TSX 코드를 가져옵니다.
- **링크 복사**로 같은 속성 조합을 여는 주소를 공유합니다. 직접 입력한 내용과 클릭 횟수, 미리보기 너비는 링크에 포함되지 않습니다.
- **코드 직접 수정**을 누르면 고른 속성의 코드에서 시작해 TSX를 직접 고칠 수 있습니다. 컴포넌트 문서와 [Playground](#플레이그라운드에서-이어서-비교하기)의 모든 조합 편집기에서 사용할 수 있으며, 고치는 동안에는 해당 편집기의 속성을 바꿀 수 없습니다. 코드를 고치면 미리보기에 바로 반영하고, 오류가 있으면 원인을 표시하면서 마지막으로 정상 실행한 화면을 유지합니다. **되돌리기**를 누르면 고친 코드를 버리고 선택했던 속성으로 돌아갑니다. 고친 코드는 저장하거나 공유 링크에 담지 않으므로 컴포넌트 문서에서 다른 문서로 이동하면 사라집니다. 입력한 코드는 이 탭에서 그대로 실행되므로 직접 작성했거나 신뢰하는 코드만 붙여넣으세요.
- **기본값으로 되돌리기**는 해당 예제의 속성과 실행 상태를 초기화합니다. 조절한 너비는 **원래 너비로**를 눌러 따로 복원합니다.

[기간 입력 편집기](https://idenflu.github.io/idenflu-ui/#/components/date-picker?section=date-range-picker-playground)에서 날짜를 입력하고 오른쪽 막대를 끌어 보세요. 입력한 날짜를 유지하면서 `rangeLayout`에 따라 한 줄과 두 줄 배치가 어떻게 달라지는지 확인할 수 있습니다.

### 플레이그라운드에서 이어서 비교하기

좁은 화면에서 컴포넌트를 고르면 설명이 접혀 있어 미리보기를 먼저 확인할 수 있습니다. 사용법이 필요하면 **설명 보기**를 누르세요.

[간트 차트](https://idenflu.github.io/idenflu-ui/#/components/gantt-chart?section=gantt-chart-playground-title)와 [칸반 보드](https://idenflu.github.io/idenflu-ui/#/components/kanban-board?section=kanban-board-playground-title)는 문서와 Playground 어디서나 속성을 바꾸고 코드를 직접 고칠 수 있습니다.

[Playground](https://idenflu.github.io/idenflu-ui/#/playground)에서는 조합 편집기가 있는 컴포넌트를 한 화면에서 이름으로 찾아 바꿔 가며 확인합니다. 편집기가 없는 컴포넌트는 검색 결과의 **문서로 이동 · 조합 편집기 없음** 아래에 표시되며, 고르면 해당 문서나 예제 섹션이 열립니다. 검색창에서 Enter를 누르면 첫 번째 결과로 이동합니다. 다른 컴포넌트를 골랐다가 돌아와도 바꾼 속성을 유지하며, 브라우저의 뒤로·앞으로를 누르면 그 화면에서 마지막에 보던 속성으로 돌아갑니다. **문서 보기**를 누르면 해당 컴포넌트 문서로 이동하고, 복사한 링크는 플레이그라운드에서 같은 조합을 엽니다. **코드 직접 수정**을 누르면 고른 컴포넌트의 TSX를 고치면서 결과를 실시간으로 확인할 수 있습니다. **미리보기 테마**에서는 테마 편집기에서 만든 테마를 미리보기에 적용합니다. 복사한 코드에는 테마가 들어가지 않으므로 앱에서 테마 CSS를 따로 불러옵니다.

고치던 코드는 다른 컴포넌트를 보고 와도 남아 있으며, **이어서 수정**을 누르면 다시 열어 실행합니다. 페이지를 새로 고치면 사라지므로 필요한 코드는 미리 복사해 두세요.

**상태 비교** 탭에서는 고른 속성으로 기본·호버·누름·키보드 포커스·오류·비활성 등 컴포넌트가 지원하는 상태를 표로 비교합니다.

- **나눠 볼 속성**에서 크기나 외형을 고르면 선택지별로 나란히 표시합니다. **라이트·다크 나란히**를 켜면 두 테마를 함께 볼 수 있습니다.
- 대비가 낮은 칸에는 비율이 표시됩니다. 표 아래에서 위치와 색, 기준을 확인하세요. 글자, 포커스 표시, 입력 오류 테두리만 판정하므로 아이콘과 그 밖의 테두리는 직접 확인해야 합니다.
- **비교 링크 복사**로 같은 비교 화면을 공유합니다. 직접 고친 코드는 비교와 링크에 포함되지 않습니다.
- 차트와 Badge처럼 상태별 표본이 없는 컴포넌트는 속성의 선택지만 비교합니다. Dialog와 Drawer는 나란히 볼 수 없어 **속성과 코드** 탭에서 확인합니다.

## 앱에 쓸 테마 만들기

[Theme editor](https://idenflu.github.io/idenflu-ui/#/theme-editor)에서 라이트·다크 브랜드 색과 차트 팔레트, 모서리, 화면 밀도와 카드 표면을 정하고 실제 컴포넌트로 결과를 확인합니다.

1. **테마 열기**에서 프리셋을 고르거나 브랜드 색을 `#RRGGBB`로 입력합니다.
2. **상태별 대비**에서 미달한 상태와 이유를 확인합니다. 색은 자동으로 바뀌지 않으며, **권장 대비로 조정**을 눌러야 바뀝니다.
3. **차트 색상 편집**을 눌러 [테마별로 네 가지 계열 색을 고릅니다](brand-themes.md#차트-팔레트-정하기). 카드와 페이지 배경에 대한 대비가 3:1 이상인지, 겹치는 색이 있는지 확인합니다. 범례를 가리키거나 Tab으로 이동하면 해당 차트에서 그 계열이 강조됩니다.
4. **비교할 테마**를 고르면 저장한 테마나 프리셋과 나란히 볼 수 있고, **플레이그라운드에서 보기**로 다른 컴포넌트도 확인할 수 있습니다.
5. **업무 화면**에서 대시보드나 주문 관리 같은 화면을 골라 확인합니다. 연 화면은 설정을 바꿔도 입력한 내용을 유지합니다. **업무 템플릿에 적용하기**를 누르면 [모든 템플릿에 적용하고 테마가 들어간 프로젝트를 내려받을 수 있습니다](#편집한-테마를-적용해-내려받기).
6. **내보내기**에서 CSS를 복사하거나 내려받아 `styles.css` 다음에 불러오고, 앱의 최상위 요소에 적용 코드의 `data-*` 속성을 지정합니다. 표면을 선택했다면 `data-surface-style`과 설정한 `data-shadow-strength`도 함께 복사합니다.

상태별 대비는 브랜드 색을 쓰는 컴포넌트의 기본·호버·누름·포커스·선택 상태를 테마마다 29개씩 계산합니다. 글자는 4.5:1, 포커스와 선택을 알리는 경계는 3:1이 기준입니다. 비활성 상태, 성공·경고·오류 색, 고대비 모드와 앱에서 추가한 CSS는 계산하지 않으므로 실제 화면에서 확인합니다.

| 보관 방법 | 유지되는 범위 |
| --- | --- |
| 편집 중인 테마 | 현재 탭을 닫을 때까지 |
| **테마 저장**으로 이름을 붙인 테마 | 이 브라우저에서 직접 지울 때까지. 저장한 뒤 고친 값은 다시 저장해야 남습니다. |
| 내려받은 설정 JSON | 파일로 보관하고 공유합니다. **설정 불러오기**로 이어서 편집하거나 [빌드에서 CSS를 생성](brand-themes.md)합니다. |

편집한 테마는 미리보기에만 적용하며 문서의 테마와 화면 조정 값은 바꾸지 않습니다. 대비 판정, 덮어쓰기와 저장 실패 처리는 [테마 편집기에서 정하고 비교하기](brand-themes.md#테마-편집기에서-정하고-비교하기)에서 확인합니다.

## 토큰을 바꿀 때 영향 확인하기

[Design Tokens](https://idenflu.github.io/idenflu-ui/#/foundations/tokens)에서 토큰을 열면 **연결 관계와 영향 범위**에 값을 정하는 토큰과 함께 바뀌는 토큰·컴포넌트가 표시됩니다. 같은 문서의 **컴포넌트로 찾기**에서는 컴포넌트가 읽는 토큰을 확인하고 같은 토큰을 쓰는 다른 컴포넌트로 이동할 수 있습니다. 참조 방식의 뜻과 결과에 포함되지 않는 값은 [토큰 변경 영향 확인하기](design-tokens-explorer.md)를 참고합니다.

## 이 페이지 목차

섹션이 두 개 이상인 문서에서는 **이 페이지 목차**로 원하는 섹션에 이동할 수 있습니다. 화면 너비가 1280px 이상이면 목차가 오른쪽에 고정되고, 스크롤하면 현재 읽는 섹션이 강조됩니다. 좁은 화면에서는 제목 아래의 목차를 펼쳐 사용합니다.

목차 링크를 선택하면 주소에 해당 섹션이 표시됩니다. 이 주소를 공유하면 같은 섹션으로 바로 이동합니다. 스크롤만 할 때는 주소와 방문 기록이 유지됩니다. 이동한 제목은 화면 조정으로 높아진 상단 헤더 아래에 표시됩니다.

문서를 연 뒤 처음 Tab을 누르면 왼쪽 위에 **본문 바로가기**가 나타나며 Enter로 본문에 이동합니다.

## 예제 너비와 분기점 확인하기

[Grid의 열 배치](https://idenflu.github.io/idenflu-ui/#/components/grid?section=grid-container-columns)와 [FilterBar의 필드가 많은 조회](https://idenflu.github.io/idenflu-ui/#/components/filter-bar?section=filter-bar-many)에서 오른쪽 막대를 끌면 영역 너비가 바뀝니다. 막대에 포커스를 두고 방향키를 누르면 1px씩, Shift와 함께 누르면 10px씩 조절합니다. **원래 너비로**를 누르면 입력값을 유지한 채 가용 너비로 돌아갑니다.

**Grid 콘텐츠**는 첫 Grid의 안쪽 여백과 테두리를 뺀 실제 너비입니다. 최대 너비를 640px로 골라도 가용 공간이 360px이면 360px를 기준으로 배치합니다. **적용 중** 표시는 루트 글꼴 크기와 [분기점 설정](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-grid)을 반영합니다.

## 넓게 보기

DataGrid 문서의 넓은 예제는 **넓게 보기**로 목차를 그대로 둔 채 예제만 화면 너비로 펼칠 수 있습니다. 닫기 또는 Esc를 누르면 검색어·정렬·선택과 가로 스크롤 위치를 유지한 채 원래 위치로 돌아옵니다. 패턴 개요의 배치 비교도 같은 방식으로 문서를 덮어 전체 화면을 엽니다. 배치 비교의 버튼은 좁은 화면에서도 표시됩니다. DataGrid 문서에서는 사이드바가 없는 900px 이하에서 예제가 이미 본문 너비를 채우므로 버튼을 표시하지 않습니다.

## 화면 조정

패널은 오른쪽 가장자리에서 들어오고 닫을 때 같은 쪽으로 나갑니다. 1200px 이상에서는 본문이 패널 너비만큼 함께 좁아지고, 그보다 좁으면 본문 너비와 스크롤 위치를 유지한 채 패널이 본문 위로 열립니다. 속도는 [모션 설정](#모션-설정)을 따릅니다.

상단 **화면 조정**에서 글꼴·글자 크기·행간·여백·컨트롤 높이·모서리와 기본·의미 색상을 바꿀 수 있습니다. 글꼴은 **Pretendard가 기본**이며 **Wanted Sans**도 선택할 수 있습니다. 설정은 경로 이동과 새로고침 후에도 유지하며, **초기화**는 작성 중인 폼과 테마를 유지하고 글꼴을 Pretendard로 되돌립니다. **CSS 복사**로 선택한 글꼴의 `--ids-font-family-body`를 포함한 현재 설정을 가져옵니다. 두 글꼴은 프로젝트에 함께 제공되며 외부 CDN을 호출하지 않습니다. Pretendard는 패키지의 가변 글꼴 하나를 사용하고, Wanted Sans는 문서 사이트의 `site/assets/fonts/wanted-sans/`에만 있어 패키지에는 포함하지 않습니다.

| 항목 | 기본값 | 범위 |
| --- | --- | --- |
| 글자 크기 | 14px | 12–18px |
| 행간 | 22px | 18–32px |
| 여백 배율 | 100% | 75–150% |
| 컨트롤 높이 | 36px | 32–48px |
| 모서리 | 0px | 0–12px |
| 구문 강조 스타일 | Default | Default, Subtle, Vivid, 끄기 |

**구문 강조 스타일**은 문서 전체의 코드 예제에 적용됩니다. CodeBlock 문서에서는 언어와 스타일을 골라 해당 예제만 바꿔 볼 수 있습니다. **문서 설정 따르기**를 누르면 화면 조정에서 선택한 스타일로 돌아갑니다. 이 설정은 React 속성이므로 **CSS 복사**에는 포함되지 않습니다. 앱에 적용하는 방법은 [CodeBlock API](https://idenflu.github.io/idenflu-ui/#/components/code-block?section=code-block-api-title)를 참고하세요.

색상은 선택기 또는 HEX 코드(`#RRGGBB`, `#RGB`)로 조정합니다. 기본 색상은 Primary, Text Primary, Text Secondary, Surface, Border, Control Primary, Canvas이고 의미 색상은 Danger, Success, Warning, Info입니다. 라이트·다크 테마별로 별도 저장하며, 색상 옆 초기화는 해당 항목만 복원합니다. 전체 **초기화**는 두 테마의 색상과 크기 설정을 복원합니다. **CSS 복사**에는 테마별 색상과 연결된 hover·pressed·상태 배경도 포함합니다.

버튼은 선택한 배경색에 맞춰 글자색과 hover·pressed 색상을 자동 보정합니다. Primary를 바꾸면 같은 방식으로 Checkbox 체크·부분 선택 기호, 켠 Switch 손잡이, 선택한 날짜의 숫자와 그 hover 채움을 Primary 채움 위에서 4.5:1 이상으로 맞춥니다. 선택·선택 hover 배경(`--ids-surface-selected`, `--ids-surface-selected-hover`)은 두 테마 모두 Primary를 캔버스에 섞은 같은 계열로 바꾸고, Segmented·Tree 선택 항목과 기간 미리보기 끝의 강조 글자(`--ids-text-accent`)는 캔버스와 두 배경 위에서 4.5:1 이상이 되도록 보정합니다. 위험 상태의 텍스트와 버튼 색상은 별도로 파생하며, 본문·배경 등 직접 선택한 색상의 대비가 4.5:1보다 낮으면 화면 조정에서 안내합니다.

큰 글자가 잘리지 않도록 최소 행간과 컨트롤 높이를 함께 보정합니다. 기본 Primary는 `#1062D3`이고 글꼴은 Pretendard입니다. 크기 토큰과 컴포넌트의 상태·키보드 예시는 문서에서 확인합니다.
