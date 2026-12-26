# 문서 사이트 사용하기

개발 서버 실행은 [로컬 개발 안내](../development/local-development.md)를 따릅니다. 문서는 사이트 루트의 `/#/overview`에서 엽니다.

## 제공 범위

문서 수와 메뉴 순서는 [routes.json](../../site/routes.json)을 기준으로 합니다. 아래 문장은 이 목록에서 생성하며 `npm run docs:tokens`로 갱신하고 `npm run check`가 일치 여부를 확인합니다.

<!-- generated:document-count:start -->
Getting started 5개, Foundations 10개, Components 49개(입력 12개, 동작 6개, 데이터 표시 13개, 피드백 6개, 팝업 4개, 이동과 배치 8개 포함), Patterns 15개(화면 구성 3개, 조회·목록 4개, 상세·편집 2개, 입력·저장 4개, 접근 제어 1개 포함)로 총 79개 문서입니다.
<!-- generated:document-count:end -->

Getting started의 Overview에서는 [디자인 철학과 여섯 가지 원칙](../reference/design-principles.md)을 업무 화면 예시로 설명합니다. 기본값을 정한 이유 옆에는 현재 브라우저에 적용한 색상과 크기를 표시합니다. 설치 방법과 변경 이력은 [Installation](https://idenflu.github.io/idenflu-ui/#/installation)에서 확인합니다.

## 업무에 맞는 패턴 찾기

[패턴 개요](https://idenflu.github.io/idenflu-ui/#/patterns/overview)에서 업무나 화면 배치로 예제를 찾습니다. 폼은 각 예제 아래의 **전체 코드**를 펼쳐 복사합니다. 조회와 목록 등은 **React 사용 예시**에서 예제 데이터와 상태 처리가 포함된 전체 코드를 복사할 수 있습니다.

| 하려는 일 | 확인할 예제 |
| --- | --- |
| 조건으로 검색한 뒤 한 건 수정하기 | [조회와 목록](https://idenflu.github.io/idenflu-ui/#/patterns/project-list)에서 검색 조건을 적용합니다. [상세 조회와 수정](https://idenflu.github.io/idenflu-ui/#/patterns/project-detail)에서는 담당자를 이름이나 팀으로 찾아 저장하고 목록으로 돌아갑니다. |
| 여러 건을 비교하거나 한 번에 바꾸기 | [목록과 상세 분할](https://idenflu.github.io/idenflu-ui/#/patterns/master-detail)에서 항목별 상세를 비교합니다. [일괄 처리](https://idenflu.github.io/idenflu-ui/#/patterns/bulk-actions)에서는 실패한 항목만 다시 처리합니다. |
| 입력값 확인하기 | [기본 입력과 수정](https://idenflu.github.io/idenflu-ui/#/patterns/form/basic)에서 프로필과 환경 설정, 읽기 전용과 비활성의 차이를 확인합니다. [입력 검증과 오류 처리](https://idenflu.github.io/idenflu-ui/#/patterns/form/project)에서 오류 요약과 예약 마감처럼 제출 시점에 발생하는 오류를 다룹니다. |
| 입력한 내용 보존하기 | [등록과 저장](https://idenflu.github.io/idenflu-ui/#/patterns/save-form)에서 중복 제출 방지, 저장 실패 후 재시도와 이탈 확인을 살펴봅니다. [파일 관리](https://idenflu.github.io/idenflu-ui/#/patterns/files)에서는 문의에 파일을 첨부하는 경우와 파일별로 전송을 관리하는 경우를 비교합니다. |

화면을 처음 구성할 때는 패턴 개요의 [배치 비교](https://idenflu.github.io/idenflu-ui/#/patterns/overview?section=patterns-overview-compositions)에서 조회·상세·입력·대시보드 등 10가지 구성도를 비교합니다. **전체 화면으로 열기**로 카드에 적힌 동작을 확인하고, **컴포넌트와 코드** 탭에서 사용한 컴포넌트와 전체 React 코드를 가져옵니다. 이전·다음 버튼으로 다른 배치를 이어서 볼 수 있고, 닫으면 마지막에 본 카드로 돌아옵니다.

[앱 레이아웃](https://idenflu.github.io/idenflu-ui/#/patterns/layout)에서는 사이드바 워크스페이스 샘플을 별도 화면으로 열 수 있습니다. 샘플에는 트리·카테고리 메뉴, 동적 탭, 프로젝트·멤버·역할 관리와 설정 화면이 있습니다. 독립 Page 예시는 제공하지 않습니다. 폼 검증·초기화·파일 선택·로딩·재시도와 워크스페이스의 데이터는 로컬 예시이며 실제 데이터 조회·서버 저장·파일 전송·예약은 앱에서 연결합니다.

## 검색과 테마

상단 바의 **문서 검색**을 누르거나 `/`, `⌘K`(Windows는 `Ctrl+K`)로 검색창을 엽니다. ↑·↓로 결과를 고르고 Enter로 이동하며, Escape로 닫습니다. 한글·영문 동의어와 `--ids-primary-pressed` 같은 전체 CSS 변수 이름도 찾을 수 있습니다. 문서 제목과 목차의 예제·사용 기준을 함께 검색합니다. 예를 들어 **셀 편집**을 입력하면 DataGrid의 **셀 편집과 값 바인딩**으로 바로 이동할 수 있습니다. 결과에서 원하는 섹션을 선택하면 제목으로 포커스가 이동하고, 주소를 복사해 같은 위치를 공유할 수 있습니다.

테마 버튼은 라이트·다크 모드를 바꾸고 이 브라우저에 저장합니다.

## 예제 속성 바꾸기

[Button](https://idenflu.github.io/idenflu-ui/#/components/buttons?section=button-playground), [Chip](https://idenflu.github.io/idenflu-ui/#/components/chips?section=chip-playground), [TextField](https://idenflu.github.io/idenflu-ui/#/components/text-fields?section=text-field-playground), [DataGrid](https://idenflu.github.io/idenflu-ui/#/components/data-grid?section=data-grid-playground), [Heading](https://idenflu.github.io/idenflu-ui/#/components/typography?section=heading-playground) 등 여러 컴포넌트에서 기본 예제와 사용 기준 다음에 **조합 편집기**가 있습니다. 속성을 바꾸면 해당 항목 옆에 기본값이 표시되고 미리보기와 React 코드가 함께 바뀝니다.

- **코드 복사**로 선택한 속성과 동작에 필요한 TSX 코드를 가져옵니다.
- **링크 복사**로 같은 속성 조합을 여는 주소를 공유합니다. 직접 입력한 내용과 클릭 횟수, 미리보기 너비는 링크에 포함되지 않습니다.
- **코드 직접 수정**은 Button과 DataGrid에서 사용할 수 있습니다. 코드를 고치면 미리보기에 바로 반영하고, 오류가 있으면 원인을 표시하면서 마지막으로 정상 실행한 화면을 유지합니다. **되돌리기**를 누르면 고친 코드를 버리고 선택했던 속성으로 돌아갑니다. 고친 코드는 저장하거나 공유 링크에 담지 않습니다.
- **기본값으로 되돌리기**는 해당 예제의 속성과 실행 상태를 초기화합니다. 조절한 너비는 **원래 너비로**를 눌러 따로 복원합니다.

[기간 입력 편집기](https://idenflu.github.io/idenflu-ui/#/components/date-picker?section=date-range-picker-playground)에서 날짜를 입력하고 오른쪽 막대를 끌어 보세요. 입력한 날짜를 유지하면서 `rangeLayout`에 따라 한 줄과 두 줄 배치가 어떻게 달라지는지 확인할 수 있습니다.

### 플레이그라운드에서 이어서 비교하기

[Playground](https://idenflu.github.io/idenflu-ui/#/playground)에서는 조합 편집기가 있는 컴포넌트를 한 화면에서 이름으로 찾아 바꿔 가며 확인합니다. 다른 컴포넌트를 골랐다가 돌아와도 바꾼 속성을 유지하며, 브라우저의 뒤로·앞으로를 누르면 그 화면에서 마지막에 보던 속성으로 돌아갑니다. **문서 보기**를 누르면 해당 컴포넌트 문서로 이동하고, 복사한 링크는 플레이그라운드에서 같은 조합을 엽니다. **미리보기 테마**에서는 테마 편집기에서 만든 테마를 미리보기에 적용합니다. 복사한 코드에는 테마가 들어가지 않으므로 앱에서 테마 CSS를 따로 불러옵니다.

## 앱에 쓸 테마 만들기

[Theme editor](https://idenflu.github.io/idenflu-ui/#/theme-editor)에서 라이트·다크 브랜드 색, 모서리, 화면 밀도를 정하고 실제 컴포넌트로 결과를 확인합니다.

1. 색을 고르거나 `#RRGGBB`로 입력합니다. 대비가 낮으면 경고와 함께 **권장 대비로 조정** 버튼이 나타납니다. 모든 상태의 색 조합을 검사하지는 않으므로 선택한 탭이나 윤곽선 버튼에 마우스를 올린 상태 등은 미리보기에서 직접 확인합니다.
2. 두 테마의 미리보기를 확인합니다. **플레이그라운드에서 보기**로 다른 컴포넌트도 볼 수 있습니다.
3. **내보내기**에서 CSS를 복사하거나 내려받아 `styles.css` 다음에 불러오고, 앱의 최상위 요소에 `data-brand`와 `data-screen-density`를 지정합니다.

설정 JSON을 내려받아 두면 **설정 불러오기**로 이어서 편집하거나 [빌드에서 CSS를 생성](brand-themes.md)할 수 있습니다. 편집한 테마는 미리보기에만 적용하며 탭을 닫을 때까지 유지합니다. 문서의 테마와 화면 조정 값은 바꾸지 않습니다.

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
