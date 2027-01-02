# 문서 사이트 컴포넌트 문서 작성 기준

`site`의 컴포넌트 문서를 추가하거나 수정할 때 Button 페이지를 참고합니다. 예제는 사용자가 화면에서 동작을 확인하고, 옆의 코드를 자신의 앱에 적용할 수 있도록 구성합니다. [Button 페이지](../../site/pages/components/buttons/page.tsx)

## 페이지 구성

- 컴포넌트의 문서는 `site/pages/components/<문서 경로>/page.tsx`에 둡니다. `page.tsx`에서 데모를 읽는 순서대로 조합하고 API 표를 뒤에 배치합니다. 여러 데모가 있는 페이지는 `full-width-demo.tsx`, `loading-demo.tsx`처럼 목적이 드러나는 이름으로 나눕니다. 짧은 페이지는 한 파일에 둘 수 있습니다.
- 섹션은 기본 예제 → 사용 기준 → 조합 편집기 → 기능별 예제 → API → 키보드 순서로 둡니다. 없는 섹션은 건너뜁니다. ‘사용 기준’에는 언제 이 컴포넌트를 쓰고 언제 다른 컴포넌트를 쓰는지 적으며, 제목을 바꾸지 않고 첫 섹션 바로 다음에 하나만 둡니다. `id`와 `numbered={false}`를 지정합니다. `npm run test:site`가 위치를 확인하므로 순서를 어기면 실패합니다.
- 새 페이지는 [문서 경로 목록](../../site/routes.json)에 등록합니다. 템플릿 상세 문서는 [템플릿 목록](../../site/templates/catalog.ts)에서 자동으로 연결하며, 나머지 페이지는 [페이지 연결 목록](../../site/pages/index.ts)에 직접 연결합니다. 컴포넌트 문서는 [React 컴포넌트 참조](../reference/react-components.md#컴포넌트-문서)의 표에도 링크를 추가하며, `npm run check`가 누락과 없는 섹션 링크를 확인합니다. 제목은 [문서 제목](#문서-제목), 메뉴 위치는 [메뉴 분류](#메뉴-분류)를 따르고, 검색 키워드에는 사용자가 찾을 한국어 기능명과 영어 컴포넌트 이름을 넣습니다.
- 데모와 API 표에 공용 [Section](../../site/components/Section.tsx)을 사용합니다. 제목에는 확인할 기능을, 설명에는 조작 방법이나 기대 동작을 적습니다. 공유할 섹션에는 `button-full-width` 같은 명시적 `id`를 지정합니다. 문서를 옮길 때 이미 공유된 주소에서 해당 내용으로 이동할 수 있는지 확인합니다.
- 목차에 나오는 제목은 문서 검색의 섹션 결과에도 같은 주소로 포함됩니다. 목차는 본문의 모든 `h2`(`Section` 제목 포함)와 `data-document-section`과 `id`가 있는 예제 제목(`ExampleSource`의 `h3`)을 읽습니다. `id`가 없는 `h2`는 `doc-<문서 경로>-section-<번호>`를 받고, `numbered={false}`가 아닌 `h2`만 번호를 셉니다. 이미 쓰인 주소와 겹치면 `-2`, `-3`을 붙입니다. 빌드할 때 [섹션 검색 색인](../../site/scripts/search-index.mjs)이 같은 순서로 번호를 계산하고, 페이지 소스에서 섹션 제목, `ReferenceTable` 행의 항목 이름(속성·이벤트·키), 예제 제목(`h3`·`h4`, `ExampleSource`의 `title`)과 `label`·`aria-label`·`title` 속성, 복사 코드 안의 같은 속성을 읽습니다. 검색어로 찾게 할 단어는 이 위치에 보이는 이름으로 적습니다. 아이콘 목록 같은 데이터 상수와 긴 설명문은 읽지 않습니다.
- 다음 제목은 목차에는 남고 검색에서는 제외합니다. 기준은 색인의 `searchExclusions`가 정합니다.
  - 여러 문서에 반복되는 공통 코드 제목 ‘React 사용 예시’(`ExampleSource` 기본 제목과 같은 이름의 섹션). `ExampleSource` 예제의 레이블은 감싼 섹션의 검색어로 남습니다. 제목을 따로 지정한 예제는 그 제목과 복사 코드의 레이블로 따로 검색됩니다.
  - 제목 전체나 `id`가 실행 중에만 정해지는 제목. 제목 끝의 개수처럼 일부만 실행 중에 정해지면 앞부분으로 검색합니다.
  - 같은 문서에서 앞의 제목과 주소가 겹치는 제목. 대화상자 안의 제목은 목차와 검색에 모두 나오지 않습니다.
- 번호 주소는 앞에 놓인 `h2`의 수가 바뀌면 함께 바뀝니다. 공유할 섹션에는 명시적 `id`를 지정하고, 이미 공유된 번호 섹션 앞에 새 섹션을 넣을 때는 `id`와 `numbered={false}`를 함께 지정해 뒤 섹션의 번호를 유지합니다. 섹션을 지우거나 `id`를 바꾸면 색인에서도 빠집니다.
- 예제 안에서 `Heading`처럼 `h2`를 렌더링하는 코드를 보여 줄 때는 미리보기 영역에 `data-document-example`을 붙입니다. 예제 안의 제목은 문서 목차와 검색 결과의 섹션 번호에 영향을 주지 않습니다. 공용 조합 편집기에는 이미 적용되어 있습니다.

## 문서 제목

`routes.json`의 `title`을 메뉴, 문서 제목, 현재 위치와 검색 결과에 함께 표시합니다. 다른 문서에서 링크할 때도 같은 제목을 쓰되, 여러 이름을 이은 문서는 설명하는 컴포넌트 이름만 적을 수 있습니다.

| 문서 | 제목 | 예 |
| --- | --- | --- |
| 컴포넌트 하나와 그 변형·하위 요소 | 대표 컴포넌트의 공개 이름을 import 그대로 적습니다. 띄어 쓰거나 복수형으로 바꾸지 않습니다. | `DataGrid`, `Button`(`ButtonLink` 포함), `Select`(`SearchSelect`·`MultiSelect` 포함) |
| 대표를 정할 수 없는 컴포넌트 두세 개 | 공개 이름을 ` · `로 잇습니다. 각 이름을 검색해 Enter를 눌러도 이 문서가 열립니다. | `TextField · TextArea`, `Checkbox · Radio · Switch`, `Table · Pagination` |
| 대표를 정할 수 없는 컴포넌트 네 개 이상 | 함께 부르는 영문 이름을 적고, 공개 이름은 `searchTerms`에 넣습니다. | `Charts` |
| Patterns | 화면에서 하려는 일을 한글로 적습니다. | `조회와 목록`, `앱 레이아웃`, `등록과 저장` |
| Templates | 개요는 `템플릿 개요`, 각 문서는 [템플릿 목록](../../site/templates/catalog.ts)의 `title`을 그대로 씁니다. | `전자결재`, `주문·재고 관리` |

제목을 바꿀 때 `route`는 그대로 둡니다. 이전 제목은 `aliases`에 넣어 같은 이름으로 검색하고 Enter로 열 수 있게 합니다. 대소문자, 띄어쓰기, `-`와 `_`만 다르면 이미 같은 검색어로 처리하므로 넣지 않습니다.

## 메뉴 분류

`routes.json`의 `group`에 `상위 메뉴 / 분류`를 적습니다. 사이드 메뉴에서 Components나 Patterns를 열면 바로 문서 목록이 보입니다. 분류 이름은 검색 결과와 현재 위치에 표시합니다. 메뉴, 이전·다음 이동과 검색 결과는 `routes.json`의 순서를 따르므로 같은 분류의 문서를 이어서 둡니다.

| Components 분류 | 넣을 컴포넌트 |
| --- | --- |
| 입력 | 값을 받거나 선택지를 고릅니다. |
| 동작 | 실행할 명령이나 이동을 고릅니다. |
| 데이터 표시 | 데이터와 글을 읽고 비교하게 합니다. |
| 피드백 | 처리 상태와 결과, 비어 있는 이유를 알립니다. |
| 팝업 | 현재 화면 위에 내용을 겹쳐 엽니다. |
| 이동과 배치 | 화면의 영역을 나누거나 영역 사이를 오갑니다. |

- 컴포넌트는 한 분류에만 넣고, 여러 용도가 있으면 사용자가 그 컴포넌트를 찾는 가장 흔한 이유로 정합니다. 예를 들어 Segmented는 보기 방식을 고르므로 입력, DropdownMenu는 명령을 실행하므로 동작에 둡니다.
- Components의 분류 안에서는 제목을 알파벳순으로 둡니다. Patterns에서는 먼저 볼 문서를 앞에 둡니다.
- Components와 Patterns의 분류는 문서 순서와 검색에만 사용합니다. 사이드 메뉴에는 중분류나 분류 사이의 간격을 추가하지 않습니다. 메뉴를 한 번만 펼쳐 모든 문서를 같은 단계에서 탐색할 수 있게 합니다.
- Patterns 분류는 [패턴 개요](../../site/pages/patterns/overview/page.tsx)의 섹션과 같습니다. 패턴을 추가하면 이 페이지의 `patternGuides`에 언제 보는 예제인지 적습니다.
- 상위 메뉴는 Getting started, Foundations, Components, Patterns, Templates 순서입니다. Templates는 분류 없이 `group`에 `Templates`만 적고, 템플릿 개요(`templates`) 다음에 [템플릿 목록](../../site/templates/catalog.ts)의 순서대로 `templates/<id>` 문서를 둡니다.
- 템플릿 ID는 화면 폴더와 문서 폴더에 함께 씁니다. 예를 들어 `excel-import`는 `site/templates/excel-import/App.tsx`에서 `App`을, `site/pages/templates/excel-import/page.tsx`에서 `ExcelImportTemplate`을 내보냅니다. 개발 서버와 빌드가 [템플릿 생성기](../../site/scripts/template-projects.mjs)로 화면·스타일·다운로드·문서를 연결합니다. `site/dist/`의 생성 파일은 직접 편집하지 않습니다.
- 템플릿을 추가하거나 화면 구성을 바꾸면 Playwright Chromium을 설치한 환경에서 저장소 루트의 `npm run docs:thumbnails`로 라이트·다크 이미지를 다시 만듭니다. [촬영 스크립트](../../site/scripts/template-thumbnails.mjs)의 상세 화면 선택을 확인하고 `site/assets/template-previews/`의 WebP를 검토해 함께 커밋합니다. 개요는 기본 테마 이미지만 제공하며 편집한 테마는 상세에서 확인합니다.
- 템플릿이 있는 업무의 사용 기준, 오류와 복구, 테스트 절차는 해당 템플릿 문서에 적고 같은 업무의 패턴 문서를 따로 만들지 않습니다. 실행 예제 섹션의 ID는 `<id>-example`이며, 미리보기와 내려받기는 템플릿 개요가 아닌 각 문서에 둡니다.
- 목적이 같은 짧은 예제는 한 문서의 섹션으로 모읍니다. 대표 예제와 사용 기준을 앞에 두고, 예제마다 `id`를 지정하고 [ExampleCode](../../site/components/ExampleCode.tsx)로 미리보기와 전체 코드를 묶습니다.
- 문서를 합치면 이전 주소를 [이동한 주소 목록](../../site/document-routes.ts)의 `movedDocuments`와 `movedSections`에 추가합니다. 문서의 주소만 바뀌고 섹션 ID가 그대로라면 `renamedDocuments`에 추가합니다. 요청한 섹션을 유지해 새 주소를 열고, 섹션이 없으면 문서 처음을 엽니다. 이전 제목으로 검색해 해당 예제로 이동하려면 `routes.json`의 `examples`에 섹션 ID와 제목을 적습니다. 같은 제목을 문서의 `aliases`에 중복해서 적을 필요는 없습니다.

`npm run test:site`가 분류의 순서와 누락, 패턴 개요 및 템플릿 목록과의 일치를 확인합니다.

## 실행 예제와 복사 코드

설명, 실행 예제, 복사 코드와 사이트 CSS는 [공개 범위](component-styles.md#공개-범위)를 따릅니다. `.ids*` 내부 클래스나 내부 변수는 안내하거나 사용하지 않습니다. `classNames` 키마다 적용 요소와 개수, 그 요소에서 읽을 수 있는 상태 속성의 값과 생략 조건을 표에 적습니다.

- 실행 예제는 `@idenflu/idf-ui-react`와 `@idenflu/idf-ui-react/icons`의 공개 경로에서 컴포넌트와 아이콘을 가져옵니다. 배치가 필요하면 `Box`나 기존 레이아웃 컴포넌트를 사용하고, 컴포넌트의 기본 동작이 예제 전용 스타일에 가려지지 않도록 합니다.
- 한 섹션에서 확인할 동작을 하나로 좁힙니다. 예를 들어 버튼 너비는 동일한 그리드에서 기본 버튼과 `fullWidth` 버튼을 비교합니다. 상태·이벤트가 핵심이면 사용자가 조작하고 결과를 확인할 수 있게 만듭니다. [버튼 너비 예제](../../site/pages/components/buttons/full-width-demo.tsx)
- 미리보기와 복사 코드는 [ExampleFrame](../../site/components/ExampleFrame.tsx) 하나로 묶습니다. 구성과 접는 기준은 [예제 프레임](#예제-프레임)을 따릅니다. 복사 코드는 원문 그대로 표시합니다. JSX 조각은 화면에서 보여 주는 핵심 props와 일치시킵니다. 독립 실행 예제로 제공할 때는 import, 상태, 이벤트, 예제에 필요한 배치를 포함합니다. [전체 TSX 예제 생성기](../../site/scripts/complete-examples.mjs)
- 미리보기와 복사 코드가 같은 복합 예제는 `*.example.tsx` 파일 하나로 작성합니다. 미리보기는 그 파일의 컴포넌트를 렌더링하고, 복사 코드는 [예제 수집기](../../site/scripts/inline-examples.mjs)가 스타일 가져오기 구문을 더한 원문을 사용합니다. [프로젝트 그리드](../../site/pages/components/data-grid/projects.example.tsx)는 데이터와 정렬·선택 상태까지 포함합니다.
- 여러 속성을 조합해 보여 줄 때는 공용 [PropsPlayground](../../site/components/PropsPlayground.tsx)를 사용합니다. 조작값의 기본값은 공개 API의 기본값과 같게 두고, 미리보기와 `code()`가 같은 속성 객체를 쓰도록 합니다. 기본값과 같은 속성은 코드에서 생략합니다. `code()`는 import, 상태, 이벤트를 포함한 독립 모듈을 반환하며 조작 UI는 넣지 않습니다. 생성기의 import 줄과 `export` 줄은 서로 다른 문자열로 두어 페이지의 인라인 복사 예제로 수집되지 않게 하고, 대표 조합의 타입 검사와 미리보기 일치를 테스트에 추가합니다. [Button 조합 편집기](../../site/pages/components/buttons/playground-demo.tsx) 배치와 공유 기준은 [조합 편집기](#조합-편집기)를 따릅니다.
- 아이콘만 표시하는 버튼에는 접근 가능한 이름을 지정합니다. 로딩·비활성·선택처럼 사용자가 확인할 상태는 패키지의 공개 props로 구현합니다.

### 예제 프레임

```tsx
<ExampleFrame language="tsx" label="버튼 크기 코드" code={sizeCode}>
  <ButtonSizes />
</ExampleFrame>
```

- **구성** — 미리보기를 children으로 넣고, 조작 결과를 알리는 문구도 그 안에 둡니다. 설명 문단과 목록은 프레임 밖에 둡니다. `label`은 코드 영역의 이름이며 한 문서에서 겹치지 않게 적습니다.
- **코드 표시** — 모든 코드를 처음부터 펼쳐 둡니다. 12줄을 넘으면 줄 수와 ‘코드 접기’를 표시하며, 접은 상태에서도 전체 코드를 복사할 수 있습니다. 12줄 이하는 접기 없이 바로 읽고 복사합니다. 코드가 가로로 넘칠 때는 ‘줄바꿈’ 버튼을 표시합니다. 줄바꿈은 같은 문서의 모든 예제에 적용하며 복사할 원문은 유지합니다.
- **배치** — 기본값 `fill`은 필드와 표가 폭을 채웁니다. 버튼처럼 작은 컴포넌트는 `layout="center"`로 가운데에 둡니다. Grid `container`처럼 부모 폭이 필요한 예제에는 `center`를 쓰지 않습니다. 두 속성의 조합을 비교하면 `layout="table"`과 [ExampleMatrix](../../site/components/ExampleMatrix.tsx)를 사용하고, 390px에서 모든 열이 보이도록 긴 설명은 표 밖에 적습니다.
- **주소가 있는 코드** — 목차에 제목을 표시하려면 [ExampleSource](../../site/components/ExampleSource.tsx), 제목 없이 주소만 필요하면 [ExampleCode](../../site/components/ExampleCode.tsx)를 사용합니다. 그 주소로 들어오면 접힌 코드가 열립니다.
- **나중에 표시하는 예제** — `DeferredExample`은 프레임 안에 둡니다. 코드와 프레임은 바로 표시되고 미리보기 높이만 예약됩니다.
- **예외** — 설치 명령이나 스타일 지정 방법처럼 미리보기가 없는 코드는 `CodeBlock`을 그대로 씁니다. 컴포넌트 문서의 예외와 이유는 [예제 프레임 검사](../../site/tests/example-frames.test.mjs)에 적습니다. 조합 편집기는 속성과 코드 수정 기능이 있는 자체 프레임을 유지합니다.

### 조합 편집기

- **위치와 주소** — 사용 기준 다음, 기능별 예제 앞에 둡니다. 편집기마다 `Section`을 따로 만들고 `id="<컴포넌트명>-playground"`와 `numbered={false}`를 지정합니다. 컴포넌트명은 `text-field-playground`처럼 kebab-case로 적습니다. `id`가 `-playground`로 끝나야 셸이 주소의 설정을 유지합니다. 공유한 링크가 이 `id`를 쓰므로 바꾸지 않습니다. 한 문서에 편집기가 여러 개면 섹션 제목에 컴포넌트명을 넣어 목차와 검색에서 구별합니다.
- **이름** — `label`에는 공개 컴포넌트명을 그대로 적습니다. 편집기, 미리보기, 너비 조절 막대, 코드 영역의 접근 가능한 이름이 됩니다.
- **플레이그라운드 등록** — 새 편집기는 [플레이그라운드 목록](../../site/pages/getting-started/playground/editors.ts)에 문서 경로와 컴포넌트명으로 추가합니다. 플레이그라운드는 문서의 섹션을 그대로 렌더링하므로 속성이나 미리보기를 따로 만들지 않습니다. 한 편집기만 렌더링하는 컴포넌트를 내보내고, 문서에서는 이를 조합합니다. 방문마다 마지막 속성을 `history.state`에 기록해 뒤로·앞으로 이동에서 복원하며, 주소와 공유 링크에는 넣지 않습니다. 빠진 편집기와 `id` 불일치는 [목록 검사](../../site/tests/playground-editors.test.mjs)에서 확인합니다.
- **조작 항목** — 정해진 선택지는 `options`로, 켜고 끄는 값은 `options` 없이 만듭니다. 선택지가 네 개 이하면 Segmented, 다섯 개부터 Select로 표시합니다. `defaults`의 값은 `options`에 있어야 합니다. 특정 선택지에서만 쓰는 항목에는 `belongsTo`로 기준 항목과 값을 지정합니다. 다른 값에서는 항목을 숨기고, 기준 항목을 바꾸면 기본값으로 되돌립니다. 숨은 항목은 공유 링크에도 적지 않습니다. 기본값과 다른 항목에는 ‘변경됨 · 기본값 md’가 표시되고 같은 문구가 컨트롤의 설명으로 연결됩니다.
- **초기화** — ‘기본값으로 되돌리기’는 모든 속성을 `defaults`로 바꾸고 미리보기를 다시 마운트해 클릭 횟수나 입력값도 지웁니다. 조절한 미리보기 너비는 유지합니다. 너비는 ‘원래 너비로’로 되돌리며, 이때 속성과 미리보기 상태는 바뀌지 않습니다. 초기화할 상태는 미리보기 컴포넌트 안에 둡니다.
- **코드 생성** — `code(values)`는 받은 값만으로 같은 결과를 반환합니다. 미리보기에 입력한 내용, 너비, 공유 주소는 코드에 넣지 않습니다.
- **공유 링크** — ‘링크 복사’는 `#/<문서 경로>?section=<섹션 id>-title&props=<설정>` 주소를 만듭니다. `props`에는 화면에 표시된 `controls` 항목의 값을 기본값까지 모두 `URLSearchParams` 형식으로 적습니다. 열 때는 `controls`에 있는 이름과 선택지만 적용하고, 나머지는 무시하거나 기본값을 씁니다. `belongsTo`로 숨은 항목의 값도 기본값으로 엽니다. 자유 입력, 예제 데이터, 실행 상태는 `controls`에 넣지 않아 링크에 포함되지 않게 합니다. 항목의 `name`이나 선택지의 `value`를 바꾸면 이전 링크에서 그 값이 기본값으로 열립니다.
- **코드 직접 수정** — 독자가 `code(values)`를 고치고 결과를 바로 확인합니다. 컴포넌트 문서와 플레이그라운드의 모든 편집기에 기본으로 제공하며 따로 켜는 속성은 없습니다. 그래서 모든 편집기의 코드가 그대로 실행되어야 합니다. 코드는 [실행기](../../site/components/playground-code.tsx)가 실행하므로 `react`, `@idenflu/idf-ui-react`, `@idenflu/idf-ui-react/icons`(`/dynamic`, `/names` 포함)와 패키지 스타일만 가져오고, 표시할 컴포넌트를 `export`합니다.
  - 편집기와 변환 도구는 버튼을 누를 때만 내려받습니다. `playground-code.tsx`를 다른 파일에서 정적으로 가져오지 않습니다. 필요한 의존성은 패키지가 아닌 루트 `package.json`에 추가합니다.
  - 고친 코드는 메모리에만 둡니다. 저장소, 주소, `history.state`, 공유 링크에 넣지 않으며 주소에서 받은 코드를 실행하지 않습니다. 컴포넌트 문서에서는 편집기마다 따로 고치며, 문서를 떠나면 사라집니다. 플레이그라운드에서는 다른 컴포넌트를 보고 돌아왔을 때도 자동으로 실행하지 않고 ‘이어서 수정’을 눌러야 다시 엽니다.
  - 문법·가져오기·실행 오류와 1초 넘게 끝나지 않는 반복은 원인을 알리고, 마지막으로 정상 실행한 화면을 유지합니다.
- **상태 비교** — 플레이그라운드의 ‘상태 비교’ 탭은 고른 속성으로 기본·호버·누름·키보드 포커스·오류 등을 나란히 표시합니다. 컴포넌트별 설정은 [표본](../../site/pages/getting-started/playground/states/samples.tsx)에 있습니다.
  - 새 편집기는 설정 없이도 속성의 선택지를 비교합니다. 상태가 있는 컴포넌트는 `componentStates`에 열로 나눌 속성(`axes`), 행이 정하는 속성(`own`), 지원하는 상태(`states`), 상태가 나타나는 부분(`target`)과 `render`를 추가합니다.
  - `render`에서는 공개 props와 접근성 속성만 사용합니다. 호버·누름·포커스는 색을 따로 적지 않습니다. [규칙 적용](../../site/pages/getting-started/playground/states/forced-states.ts)이 패키지 CSS의 같은 규칙을 표본에 적용합니다. 해당 규칙이 없는 상태는 `states`에서 빼면 ‘따로 비교할 모양이 없는 상태’에 표시됩니다.
  - 화면을 가려 나란히 둘 수 없는 컴포넌트는 `separateComponents`에 이유를 적습니다.
  - 대비는 화면에 칠해진 색을 읽어 [공용 판정](../../site/pages/foundations/states/contrast.ts)으로 확인합니다. 보이는 글자, 포커스 표시, 입력 오류 테두리만 판정합니다.
  - 보기 설정은 공유 링크의 `props`에 `_view`, `_by`, `_themes`로 적으므로 `controls`의 `name`을 `_`로 시작하지 않습니다.
- **미리보기 너비** — 편집기에 [PreviewWidth](../../site/components/PreviewWidth.tsx)가 들어 있으므로 다시 감싸지 않습니다. 버튼처럼 작은 컴포넌트는 가운데에 원래 크기로 놓입니다. 필드나 표가 너비를 채워야 하면 미리보기와 복사 코드의 바깥 `Box`에 `width="100%"`를 지정합니다. 고정 너비 요소가 있는 예제에는 `minPreviewWidth`로 드래그할 수 있는 최소 너비를 지정합니다. 폭이 좁으면 배치가 달라져 기본 폭에서 비교하기 어려운 컴포넌트는 `widePreview`로 속성을 미리보기 아래에 둡니다. Grid 구간은 예제에 `container`를 지정한 Grid가 있을 때만 표시됩니다.
- **검사** — 대표 조합을 [조합 편집기 검사](../../site/tests/props-playground.test.mjs)에 추가합니다. 변경 표시, 너비 조절, 링크 복원은 [공통 회귀 검사](../../site/playground-sharing.spec.cjs)가 확인합니다. 새 편집기 이름은 [공용 목록](../../site/tests/playground.cjs)의 `documentEditors`에 추가합니다. [플레이그라운드 검사](../../site/playground-live-code.spec.cjs)와 [문서 검사](../../site/playground-code-editing.spec.cjs)가 이 목록의 코드를 모두 실행합니다. 상태 표본을 추가하면 [상태 비교 검사](../../site/playground-states.spec.cjs)의 `interactive`에도 실제로 조작할 부분을 적습니다. 이 검사는 표본의 색과 테두리를 실제 마우스·키보드 조작 결과와 대조합니다. 표본 설정은 [단위 검사](../../site/tests/playground-states.test.mjs)가 확인합니다.

## API 표

1440px 화면에서 긴 참조 표가 이어지는 DataGrid, Charts, Select, GanttChart, DatePicker 문서는 본문에도 목차의 구획을 표시합니다. API 표가 시작하는 `Section`에는 `part="React API"`, 그 뒤 키보드나 스타일 설명이 시작하는 곳에는 `part="동작과 스타일"`을 지정합니다. Charts는 API로 끝납니다. 구획 표시는 별도 목차 항목이나 주소를 만들지 않습니다.

- 컴포넌트의 주요 공개 props를 `api-reference.tsx`에 정리하고 공용 [ReferenceTable](../../site/pages/components/field-api-table.tsx)을 사용합니다. 값, 상태, 이벤트, 접근성, 폼 연결, 하위 컴포넌트 구성에 필요한 속성을 우선합니다. 색상, 크기, CSS 변수 등 외형만 바꾸는 항목은 예제로 안내할 수 있습니다. 설명할 동작 속성이 없는 컴포넌트는 API 표를 생략할 수 있습니다. [Button API 표](../../site/pages/components/buttons/api-reference.tsx)
- [API 검사 스크립트](../../site/scripts/check-api-docs.mjs)에 표 파일과 검사할 공개 계약을 등록합니다. `Button`처럼 네이티브 속성이 많은 컴포넌트는 문서에서 설명할 속성을 `Pick<ComponentProps<typeof UI.Button>, ...>`으로 지정할 수 있습니다. 타입은 공개 선언에서 생성하고, 기본값과 동작 설명은 패키지 구현을 확인해 작성합니다.
- 검사 대상 API를 추가하거나 타입을 바꿨다면 패키지를 빌드한 뒤 `npm run docs:api`로 메타데이터를 갱신합니다. `npm run check:api`로 공개 선언과 표의 일치를 확인합니다.

- 공개 CSS 변수는 그 컴포넌트 문서의 ‘스타일’ 섹션 표에 변수마다 한 행으로 적고, 기본값 칸에 토큰이나 값을 씁니다. 여러 필드가 함께 쓰는 변수는 [공통 필드 변수](../../site/pages/components/field-styles.ts)를 사용합니다. [CSS 변수 검사](../../site/tests/css-variables.test.mjs)가 패키지 CSS의 기본값과 비교합니다.

### 소스 주석에서 가져오는 설명

Button, TextField와 TextField 표를 함께 쓰는 TextArea는 패키지가 선언한 속성의 설명과 기본값을 소스의 TSDoc에서 가져옵니다. 같은 주석이 빌드한 공개 선언에 남아 IDE 도움말이 되고, 문서 표도 같은 문장을 표시합니다. 대상 계약은 [API 검사 스크립트](../../site/scripts/check-api-docs.mjs)의 `sourceDocumentedContracts`에 등록하며, 다른 표는 위 방식대로 문서에서 작성합니다.

- 패키지가 선언한 속성은 주석의 첫 문단에 짧은 동작 설명을, `@defaultValue`에 기본값을 적습니다. 표에는 `["size"]`처럼 이름만 적습니다. 같은 설명을 표에 다시 쓰거나 이름 하나에 여러 속성을 묶으면 검사가 실패합니다.
- React에서 상속한 HTML 속성(`onClick`, `name`, `value`, `ref` 등)은 패키지 주석이 없으므로 표에 `[이름, 기본값, 설명]`을 작성합니다. React 타입의 영어 주석은 표에 가져오지 않습니다. 네이티브 기본값이나 동작을 바꾸는 속성은 같은 타입으로 다시 선언하고 주석을 답니다. Button `type`의 기본값 button과 TextField `type`의 search, password 동작이 예입니다.
- 여러 계약을 묶은 표의 행은 각 선언의 주석과 기본값이 같아야 합니다. 다르면 문장을 맞추거나 컴포넌트별 표로 나눕니다.
- 패키지 속성의 설명을 표에 남겨야 하면 `descriptionExceptions`에 이유와 함께 등록합니다. 주석도 예외 등록도 없으면 설명 누락으로, 더 이상 맞지 않는 예외는 사용하지 않는 항목으로 실패합니다.

주석은 다음 기준으로 작성합니다.

- 설명은 문서 사이트와 같은 한국어로 한두 문장만 적고, 사용자가 알아야 할 접근성 영향(`aria-busy` 설정, 접근 가능한 이름 필요 등)을 포함합니다. 별도 번역본은 두지 않습니다.
- 선택 속성에는 모두 `@defaultValue`를 적습니다. 적용하는 기본값이 없으면 `undefined`를 적습니다. 상위 컴포넌트나 다른 속성에 따라 달라지면 `상위 컨트롤 크기, 없으면 'md'`처럼 조건을 적습니다. 구현의 구조 분해 기본값이나 타입에서 기본값을 추정하지 않습니다. 필수 속성은 `@defaultValue` 없이 표에 `필수`로 표시합니다.
- `Size`, `Alignment`처럼 공개하지 않은 타입 이름을 쓰지 않습니다. 사용자가 가져올 수 없는 이름이 들어가면 검사가 실패합니다.
- 다른 컴포넌트와 함께 쓰는 짧은 조합 예시는 `@example`에 둡니다. 예시는 IDE 도움말과 생성 자료에만 남고 표에는 표시하지 않습니다. 긴 사용 예시, 상태와 이벤트를 연결한 예시, 키보드 안내는 문서 페이지의 실행 예제와 키보드 표에서 관리합니다.

주석을 고친 뒤 패키지를 빌드하고 `npm run docs:api`로 생성 자료를 갱신합니다. 빌드를 빠뜨리면 `Public declarations do not match the source exports: Button.size (description)`, 생성을 빠뜨리면 `Public API table metadata is stale: Button.size (description)`처럼 검사가 컴포넌트와 속성 이름을 알려 줍니다.

#### 시범 적용 결과

Button 7개, TextField 17개, TextArea 8개 속성의 설명과 기본값을 주석으로 옮겼습니다. 세 계약의 상속 속성 23개는 표에서 작성합니다. 설치한 패키지의 IDE 도움말과 문서 표에서 한국어 설명, Button `size`와 TextField `clearable`의 조건부 기본값, 두 `@example` 조합 예시가 같게 보이는 것을 확인했습니다. 다른 표로 확대하기 전에 다음 수동 편집 사례를 정리해야 합니다.

- 상속 속성의 IDE 도움말은 React 타입의 영어 설명으로 남습니다. Button `disabled`처럼 문서 설명이 긴 속성은 다시 선언하지 않고 표에서 관리합니다.
- 공유 타입으로 모으지 않은 공통 속성은 선언마다 같은 주석을 복사합니다. TextField와 TextArea의 `label`, `helperText`, `error`, `variant`, `alignment`, `hideLabel`, `className`, `classNames`는 두 파일을 함께 고치고, 검사가 차이를 알려 줍니다.
- 다른 필드 표가 쓰는 `fieldClassProps`(`hideLabel`, `className`, `classNames`)는 여전히 표에서 작성하므로 TextField 주석과 문장이 다를 수 있습니다. 확대할 때 `BaseField` 같은 공유 선언의 주석으로 옮길지 정합니다.
- `prefix / suffix`처럼 한 행에 묶었던 속성은 속성마다 행을 나눠 표가 길어집니다.
- 기본값 칸은 전체를 코드 글꼴로 표시하므로 조건 문장도 코드 글꼴로 보입니다. 주석의 기본값에는 백틱을 쓰지 않습니다.

## 검증

- `npm run site:build`와 `npm run site:check`로 문서 빌드와 타입을 확인합니다. 전체 TSX 예제를 수정했다면 `npm run test:site`에서 복사 예제 검사를 확인합니다.
- 변경한 페이지를 브라우저에서 열고 예제 동작, 코드 복사, 목차 링크의 포커스를 확인합니다. 배치나 크기를 보여 주는 예제는 데스크톱과 좁은 화면에서 비교합니다. [검사 안내](testing.md)
