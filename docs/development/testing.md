# 검사와 CI

[로컬 개발 안내](local-development.md)에 따라 루트와 React 패키지 의존성을 설치합니다. 아래 명령은 저장소 루트에서 실행합니다.

## 컴포넌트별 검사

새 컴포넌트를 공개할 때는 먼저 `npm run check:quality`를 실행합니다. 빌드 없이 패키지의 공개 진입점에서 대문자로 시작하는 값 내보내기를 찾고 타입과 React 컨텍스트를 제외합니다. [검사 목록](../../scripts/component-quality.mjs)에 없는 이름, 사라진 검사와 필수 항목 누락을 표시합니다.

1. `requirements`에서 유형을 고릅니다. 같은 유형에 새 필수 항목을 추가하면 기존 컴포넌트도 확인합니다. 새 동작이 있으면 유형과 항목을 함께 추가합니다.
2. `existing`에 이름·유형과 단위 검사(`contract`)를, `layouts`에 화면 검사와 프로젝트를 연결합니다. 예를 들어 `Notice: display('notice', 'Notice preserves its label')`과 `['Notice', browser('notice', 'Notice wraps long text', sizes)]`는 각각 `packages/react/tests/notice.test.mjs`와 `tests/notice.spec.js`를 가리킵니다. 파일 안에서 고유한 고정 문자열 `test(...)` 제목을 그대로 씁니다. `sizes`는 라이트·다크·320px 세 프로젝트에 모두 등록한 경우에 씁니다.
3. [시범 항목](../../scripts/component-quality.mjs)의 `pilots`처럼 각 필수 동작을 실제 검사에 연결합니다. 문서 사이트의 공개 예제에서 검증하는 경우 Box처럼 `siteBrowser`로 `site/*.spec.cjs` 검사를 지정합니다. 해당 없는 선택 항목은 `exclude('근거')`로 명시합니다. 상위 조합에서만 확인하는 요소는 `parts`에 넣고 생성 아이콘은 공통 생성기의 전체 도형 비교를 사용합니다.
4. 아래 명령으로 연결과 누락 검사를 확인합니다. 실행 결과를 넣지 않으면 자동 항목은 모두 **미실행**입니다.

```sh
npm run check:quality -- --component Dialog
node --test tests/component-quality.test.mjs
```

| 대상 | 확인할 동작과 대표 근거 |
| --- | --- |
| Button | 로딩 중 중복 제출 차단, 포커스 복귀와 ref, 앱 그림자 아래 포커스 표시(`style-policy-focus.spec.js`) |
| TextField | 이름·오류 연결, 제어·비제어 값과 폼 초기화, 읽기 전용 Tab 순서, 토큰 재정의 |
| Dialog | 제목과 Tab 순환, 닫을 때 열기 버튼으로 포커스 복귀(`dialog-motion.spec.js`), 모션 감소와 hydration |
| DataGrid | 로딩·오류 → 재시도 → 빈 결과 → 행 복원(`data-grid.test.mjs`), 360px 카드 넘침(`data-grid-cards.spec.js`), 320px 표 스타일 |
| Text | 기본 요소와 속성, 긴 문구 잘림, 가장 가까운 테마와 앱 클래스. 자체 폼 값과 키보드 조작은 해당 없음 |

### 실행 결과 읽기

PR의 **Design system quality → verify**에서 누락된 이름과 항목을 확인합니다. 실행 요약의 **Artifacts → component-quality**에서 `component-quality.json`을 내려받습니다. `inventory`에서 공개 경로와 이름을 찾고 `check` 값으로 `checks`의 유형과 `rows`를 조회합니다. 하위 요소는 상위 조합의 결과를 가리킵니다. API 표·복사 예제·번들 크기의 **공통 표본**은 해당 표본이 검증한 범위만 뜻합니다.

- PR은 연결 검사와 기존 Node·Chromium 스모크 결과를 사용합니다. `--ci`는 PR 필수 항목이 빠지거나 건너뛰어도 실패합니다. 앞 단계가 실패하면 남은 검사는 미실행으로 남습니다. 재시도 전에 실패한 브라우저 항목은 자동 실패로 남습니다.
- 변경 PR에서는 영향받는 전체 브라우저 시나리오를 로컬에서 확인합니다. 릴리스 검토에서는 전체 Chromium, Firefox·WebKit 호환 검사, React 두 버전의 설치 검사와 실기기·스크린리더 검토를 진행합니다. 정기 실행은 없습니다. Linux 이미지 비교와 [버전 간 호환성 보고](release-compatibility.md)는 별도 작업입니다.
- **수동 확인 대기**는 자동 통과와 별개입니다. [접근성 검토 기록](../qa/accessibility.md)에 실제 읽기 순서·상태 안내·오류 복구 결과와 환경을 남깁니다.

일반 CI의 품질 보고서를 만들려면 `npm run build` 후 아래 명령을 실행합니다. 핵심 Node 검사 결과는 하나의 `unit.json`으로 모읍니다. 아래 예시는 수동 실행처럼 릴리스와 API 검사기 자체 테스트도 포함합니다.

```sh
out=$(mktemp -d)
reporters="--test-reporter=spec --test-reporter-destination=stdout --test-reporter=$PWD/scripts/component-quality-reporter.mjs"
NODE_OPTIONS="$reporters --test-reporter-destination=$out/unit.json" npm run test:core
PLAYWRIGHT_JSON_OUTPUT_FILE="$out/browser.json" npm run test:smoke -- --reporter=list,json
npm run check:quality -- --dir "$out" --component DataGrid --output "$out/component-quality.json" --ci
```

수동 결과를 합치려면 위 검사 전에 `export GITHUB_SHA=$(git rev-parse HEAD)`로 검토 대상 커밋을 지정하고 같은 폴더의 `manual.json`에 아래 형식으로 기록합니다. 실제 확인한 후 자리표시자를 바꿉니다. `component`와 `key`는 보고서의 검사 이름과 수동 시나리오를 가리킵니다. 같은 커밋의 기록만 읽고, 환경·버전·관찰 내용이 없거나 자동 결과를 덮어쓰면 실패합니다.

```json
{
  "sha": "<대상 커밋 전체 SHA>",
  "reviews": [{
    "component": "Dialog", "key": "reader",
    "environment": "<기기·OS·브라우저·스크린리더>", "version": "<각 버전>",
    "result": "<통과 또는 실패>", "notes": "<제목을 읽은 순서와 닫은 뒤 포커스 위치>"
  }]
}
```

## 로컬 전체 검사

로컬 검사에는 Linux 컨테이너나 Docker가 필요하지 않습니다. Linux 화면 비교는 [품질 CI](#품질-ci)의 `visual` 작업에서 확인합니다.

```sh
npm run check
npm run check:quality
npm --prefix packages/react run typecheck
npm --prefix packages/react test
npm run test:package-isolation
npm run test:package
npm test
npm run site:build
npm run site:check
npm run test:site
npm run check:api
npm run build
npx playwright install chromium
npm run test:browser
npx playwright test --config site/playwright.config.cjs
npx playwright install firefox webkit
npm run test:compat
npm run test:react-compat -- --react=18.3.1
npm run test:react-compat -- --react=19.2.0
```

패키지의 `typecheck`·`test`는 라이브러리의 값·이벤트·폼·접근성·다중 인스턴스 계약을 검사합니다. 문서 전용 Node 검사는 `npm run test:site`, 문서 타입 검사는 `npm run site:check`로 나눕니다. 문서 경로·API 표·복사 예제와 컨베이어·점검 캘린더 샘플 검사는 `site/tests/`에 있습니다. 저장소 루트의 `npm test`는 설정·개발 서버·결정적 사이트 빌드 등 저장소 전체 도구를 검사하므로 문서 소스를 사용합니다.

`npm run test:package-isolation`은 `site/`와 `docs/`가 없는 임시 폴더에 패키지 소스를 복사해 `npm test`를 실행합니다. 이미 설치한 개발 도구는 `node_modules` 심볼릭 링크로 재사용하며 새로 설치하지 않습니다. 문서 파일을 읽는 역방향 의존이 생기면 이 검사가 실패합니다. 실제 배포물 설치 검증은 아래 `test:package`에서 별도로 수행합니다.

`tests/style-overrides.spec.js`는 공개 `styles.css`와 앱 CSS만으로 전역·영역·개별·`classNames` 재정의를 라이트·다크에서 비교하고 호버·눌림·키보드 포커스·오류·비활성 표시를 검사합니다. 패키지의 `tests/style-tokens.test.mjs`는 대체된 변수 이름이 남지 않았는지, 공개 변수를 요소에 선언하지 않는지 확인합니다.

`tests/css-isolation.spec.js`와 `tests/package-style-contracts.spec.js`는 문서 CSS 없이 공개 패키지 CSS만 불러옵니다. 외부 앱의 글꼴·기본 여백이 있는 환경에서 컴포넌트별 글꼴·크기, 도움말·오류·비활성 상태, Dialog·Drawer 영역, 팝업 안의 컨트롤과 Spinner 크기를 라이트·다크·모바일에서 검사합니다. 패키지 스타일 토큰 검사는 선택 사항인 `normalize.css`의 선언에 의존할 수 없도록 분리합니다.

차트는 측정한 폭으로 좌표를 계산하므로 서버 마크업만으로는 막대와 선을 볼 수 없습니다. `tests/chart.spec.js`는 빌드한 패키지를 브라우저에서 렌더링해 카드와의 대비, 320~1240px의 라벨 겹침, 강제 색상, 툴팁의 위치와 기존 앱 스타일 보존을 검사합니다. 대시보드 연동과 조작, 영역별 변수는 `site/charts.spec.cjs`에서 확인합니다.

정적 검사, 라이브러리·문서 검사와 라이트·다크·320px 브라우저 회귀를 각각 실행합니다.

브라우저 검사는 한 번에 하나씩 실행합니다. 모든 Playwright 설정이 같은 `test-results/`를 쓰므로 동시에 실행하면 다른 실행이 결과 폴더를 지워 trace 첨부가 실패합니다. 로컬 실행은 `127.0.0.1:4173`에 이미 떠 있는 서버를 재사용합니다. 다른 브랜치나 worktree의 개발 서버가 그 주소를 쓰고 있으면 그 화면을 검사하므로 먼저 종료합니다.

`npm run test:package`는 패키지를 빌드하고 실제 `npm pack` 결과를 저장소 밖 임시 프로젝트에 설치합니다. 공개 ESM·CJS와 아이콘 import, TypeScript의 ESM·CJS 선언, CSS·폰트·SVG 번들, SSR·hydration을 검사합니다. 스타일 번들은 권장 `styles.css`만 불러온 앱과 `normalize.css`를 함께 불러온 앱으로 나눕니다. 권장 앱에는 `styles.css`만 들어가고 폰트 파일과 인라인 아이콘이 포함되어야 합니다. 0.18.0에서 제거한 `tokens.css` 등 단독 CSS는 배포 파일과 `exports`에 없어야 합니다. 이어서 Button 단독, Button, TextField, Select 폼, DataGrid, CodeBlock, 지연 경로에서만 CodeBlock을 쓰는 앱을 브라우저용 ESM, ES2022, minify 조건으로 묶고 `styles.css`의 CSS와 글꼴을 따로 묶습니다. 첫 화면 JS, 지연 로드 JS, CSS의 gzip 크기와 글꼴 수, 전송량을 [크기 기준](../../packages/react/tests/bundle-size-budget.json)과 비교해 변경 전후 크기를 출력합니다. 허용 증가량을 넘으면 늘어난 모듈과 새로 포함된 컴포넌트 클래스를 표시하고 실패합니다. Button 단독 앱에 다른 컴포넌트 클래스가 남거나 폼 앱에 피커, Dialog, Tree, DataGrid가 들어가도 실패하고, 트리 셰이킹한 Button과 아이콘을 설치한 React 버전으로 서버 렌더링합니다. 패키지 단위 검사의 `tests/tree-shaking.test.mjs`도 빌드한 `dist/`로 같은 표본과 기준을 확인하므로 품질 CI에서도 실행됩니다. 설치한 패키지의 `tokens.json`은 Node ESM의 import 속성과 `require`로 읽고, Installation 문서의 캔버스 범례 예제를 타입 검사한 뒤 묶어 라이트·다크 값으로 그리는지 실행합니다. 범례 번들에는 JSON이 포함되고 Button, Select, DataGrid와 `styles.css`만 불러온 앱의 번들에는 포함되지 않아야 합니다. 문서의 예제와 이 검사의 예제가 같은지는 `site/tests/token-json-example.test.mjs`가 확인합니다. 측정 조건, 허용 증가량의 근거와 기준 갱신 방법은 [초기 로딩 비용](../qa/initial-load.md)을 따릅니다. 패키지 빌드는 모듈 최상위의 React `forwardRef`·`memo`·`createContext`와 `cva` 호출에만 순수 호출 주석을 붙이며 소스 파일은 바꾸지 않습니다([`pure-calls.mjs`](../../packages/react/scripts/pure-calls.mjs)). 런타임 의존성은 npm으로 설치하며 워크스페이스 소스를 복사하거나 alias로 연결하지 않습니다. 임시 프로젝트는 종료 후 제거합니다. 이미 빌드했다면 `npm run test:package -- --skip-build`로 실행합니다. 최초 설치에는 npm 레지스트리 접근이 필요합니다.

패키지 배포 파일의 목록만 확인하려면 `npm pack ./packages/react --dry-run`을 사용합니다.

`npm run check`에는 패키지 CSS 입력 누락·중복, 문서 사이트 없이 사용하는 토큰·에셋 경로 검사와 생성 문서의 일치 검사가 포함됩니다. 토큰 검사는 대체값이 있는 `var(--x, …)`도 확인합니다. 패키지가 선언하지 않는 변수는 공개 재정의 변수, 컴포넌트가 실행 중에 쓰는 값, 호환용 변수로 나눠 [스타일 검사](../../packages/react/scripts/check-styles.mjs)의 `undeclaredTokens`에 이유와 함께 등록합니다. 공개 재정의 변수는 문서에 설명이 있어야 하고, 더 이상 읽지 않거나 패키지가 선언하게 된 항목은 검사에서 실패합니다. React 참조의 색상 표는 `styles.css`의 색상 입력(`packages/react/src/styles/`)에서 생성합니다. 문서 사이트 사용 안내의 문서 수와 분류별 수는 `routes.json`에서 생성합니다. 색상이나 문서 경로를 바꾼 뒤에는 `npm run docs:tokens`로 생성 구간을 갱신하고, `npm run check:tokens`로 이 항목만 확인할 수 있습니다. `tests/token-docs.spec.js`는 빌드한 `styles.css`만 불러온 화면에서 두 테마의 계산값을 표와 비교합니다. 패키지의 `tokens.json`은 같은 입력의 색상, 간격, 글자 토큰에서 생성해 `packages/react/src/tokens.json`에 커밋하고 빌드가 `dist/`로 복사합니다. `npm run docs:tokens`(패키지만 바꿀 때는 `npm --prefix packages/react run generate:tokens`)로 함께 갱신하며, 원본만 바꾸면 `npm run check`, `npm run check:tokens`와 패키지 빌드가 달라진 토큰 이름을 표시하고 실패합니다. 생성기는 별칭과 `calc()`, `min()`, `max()`, `clamp()`, sRGB `color-mix()`, `rgb()`만 계산하고 나머지 식은 값을 `null`로 남기며, 패키지의 `tests/tokens-json.test.mjs`가 생성 결과와 변경 표시를 검사합니다. `tests/token-json.spec.js`는 빌드한 `styles.css`만 불러온 화면에서 JSON의 모든 색상, 간격, 글자 값을 두 테마의 브라우저 계산값과 비교합니다. 제거한 단독 CSS는 [제거한 스타일](deprecated-styles.md)을 확인합니다.

공개 API 문서는 빌드한 `packages/react/dist/index.d.ts`에서 추출한 타입과 실제 문서 사이트 속성 표를 비교합니다. 현재 선택·숫자·날짜·시간·일시 입력과 DataGrid 관련 타입을 검사합니다. API 변경 후에는 React 패키지를 빌드하고 `npm run docs:api`로 생성 자료를 갱신한 뒤 문서 표의 설명·기본값과 변경 내용을 검토합니다. `npm run check:api`는 소스와 공개 선언의 일치, 생성 자료의 최신 여부와 문서 속성·타입·필수 여부·누락을 검사합니다. 일치하지 않는 선언이나 오래된 생성 자료는 `Button.size (description)`처럼 컴포넌트와 속성 이름으로 보고합니다. Button, TextField, TextArea는 패키지가 선언한 속성의 설명과 기본값을 TSDoc에서 생성하며, 설명과 `@defaultValue` 누락, 표에 다시 쓴 설명, 공유 행의 주석 차이, 공개하지 않은 타입 이름을 함께 검사합니다([작성 기준](component-documentation.md#소스-주석에서-가져오는-설명)). 그 밖의 표와 상속 속성의 기본값·동작 설명은 수기로 관리하며 자동 검증 대상이 아닙니다. 문서 전체 타입 검사는 루트의 `npm run site:check`로 실행합니다. 문서 검사 도구와 복사 예제 생성기는 `site/scripts/`에서 관리합니다.

## 브라우저 환경 선택

브라우저 동작 검사는 기본적으로 데스크톱 라이트에서 한 번 실행합니다. 테스트 선언의 `tag`에 `@theme`을 지정하면 다크에서도, `@mobile`을 지정하면 320px 터치 환경에서도 실행합니다. 모바일 전용 검사는 `@mobile`과 `@mobile-only`를 함께 지정해 라이트 중복을 제외합니다. 새 색상·대비 회귀에는 `@theme`을, 반응형·팝업 위치·포커스·스크롤 회귀에는 필요한 환경 태그를 추가합니다. 테스트 안에서 두 테마를 직접 순회하는 검사는 라이트에서 한 번만 실행합니다.

전체 경로·제목·넘침 검사는 기본 브라우저 검사에, 설정 저장·초기화는 `preferences.spec.js`에 모읍니다. 입력 경계값과 정렬·필터의 조합은 단위 테스트에서 자세히 검사하고, 브라우저에서는 대표 사용자 흐름과 실제 레이아웃·키보드 동작을 확인합니다.

문서 탐색은 `#/components/data-grid?section=data-grid-props-title`처럼 문서와 섹션이 함께 있는 주소를 검사합니다. `document-navigation.spec.cjs`는 모든 문서의 목차 대상이 하나뿐인지, 화면 조정을 키운 320px·태블릿에서도 이동한 제목이 고정 헤더 아래에 보이는지, 첫 Tab의 본문 바로가기와 시각적으로 숨긴 표 설명을 검사합니다. 목차 클릭·새 탭·직접 열기·새로고침·뒤로/앞으로 이동에서 제목 포커스와 문서 상태를 확인하고, 모바일에서는 기본 접힘과 키보드 탐색을 확인합니다. 없는 문서는 요청 주소에서 안내하고, 없는 섹션은 해당 문서를 계속 사용할 수 있어야 합니다.

## 접근성 자동 검사

[axe-core](https://github.com/dequelabs/axe-core)를 두 범위로 나눠 실행합니다. 결과를 분류하는 기준과 예외는 [`tests/axe.cjs`](../../tests/axe.cjs)에서 함께 관리합니다.

| 범위 | 검사 | 대상 |
| --- | --- | --- |
| 공개 패키지 | [`tests/accessibility.spec.js`](../../tests/accessibility.spec.js) | 빌드한 `dist/`와 `styles.css`만 불러온 대표 컴포넌트, 날짜·시간 선택과 Select, MultiSelect, Dialog를 연 상태 |
| 문서 사이트 | [`site/accessibility.spec.cjs`](../../site/accessibility.spec.cjs) | `routes.json`의 모든 문서를 문서 틀까지 포함해 첫 화면 상태로 검사 |

두 검사 모두 라이트·다크·320px 모바일에서 실행합니다. 실패하면 규칙별로 대상 요소를 출력하고, 문서 사이트 검사는 같은 규칙에 걸린 경로를 묶어 공통 문서 틀이나 공유 예제의 문제가 한 항목으로 보이게 합니다.

- **위반** · 예외에 해당하지 않으면 실패합니다.
- **검토한 예외** · `axeExceptions`에 규칙, 사유, 대상을 판별하는 조건과 해당 검사 범위를 적습니다. 범위 안에서 더 이상 일치하는 요소가 없는 예외는 실패로 보고하므로 마크업이 바뀌면 예외를 지웁니다.
- **수동 검토** · axe가 배경을 계산하지 못한 `color-contrast` 미완료 결과만 실패에서 제외하고 사유별 개수를 테스트 주석으로 남깁니다. 다른 규칙의 미완료 결과는 실패로 처리합니다.

현재 예외와 사유, 수동 검토 개수는 [접근성 검토 기록](../qa/accessibility.md#axe-core-자동-검사)에 있습니다. 예외를 추가할 때는 WCAG 기준이나 화면 맥락으로 결함이 아님을 설명할 수 있어야 하며, 고칠 수 있는 결과는 컴포넌트나 예제를 수정합니다.

공통 컨트롤 배치는 `tests/package-style-contracts.spec.js`의 같은 행 검사에서 Button, TextField, Select, NumberField를 한 줄에 둡니다. 기본값, 글자 크기 18px·12px, 행간 32px·18px, 컨트롤 높이 48px·32px를 하나씩 적용하고 한글, 영문, 단위가 있는 금액의 높이·위쪽 위치·글자 중심, 잘림, 키보드 포커스 표시를 라이트·다크에서 비교합니다.

```sh
npm --prefix packages/react run build
npx playwright test tests/accessibility.spec.js
npx playwright test --config site/playwright.config.cjs site/accessibility.spec.cjs
npx playwright test tests/package-style-contracts.spec.js -g "share a row"
```

axe 검사는 자동으로 찾을 수 있는 규칙만 다룹니다. 스크린리더 낭독, 음성 입력, 물리적 터치 조작과 상호작용 뒤의 상태는 [접근성 검토 기록](../qa/accessibility.md)에 확인 여부를 따로 남깁니다.

## 공개 스타일 검사

`npm run check`는 패키지 소스, 스타일 빌드 목록, 상태·모션 이름, 변수와 선택자의 우선순위를 대조합니다. 예외를 없앤 뒤에는 `node packages/react/scripts/check-styles.mjs --prune`과 `node scripts/check-style-docs.mjs --prune`을 실행해 없어진 항목만 지웁니다. 추가 위반을 자동으로 허용하지 않습니다.

`npx playwright test tests/style-policy-`는 고정 표본과 추가 표본을 따로 실행합니다. 공통 화면 356개 요소의 변수 충돌, 기본·호버·누름과 포커스의 앱 색 재정의, 선택·오류 상태 36가지와 중첩 테마를 확인합니다. 직접 배경을 지정해도 채움 입력의 포커스 배경은 유지합니다. 결과를 바꿀 때는 [스타일 기준](component-styles.md)에 따라 이전 빌드와 직접 비교합니다. 기준을 다시 만들 때는 이전 빌드에서 `STYLE_POLICY_BASELINE=write npx playwright test tests/style-policy-baseline.spec.js`를 실행합니다.

## 브라우저 엔진과 React 호환성

스타일 전환 검수에서는 macOS 27.0.1과 Playwright 1.64.1에서
Chromium·Firefox·WebKit 각 45건이 통과했습니다. Firefox에는 임시
`CFFIXED_USER_HOME`을 지정했습니다. 마우스 클릭 후 스크립트로 포커스를 주면
Firefox에서 키보드 포커스 표시가 생기지 않을 수 있어 도움말 버튼까지 직접 이동합니다.
Chromium과 Firefox는 Tab, 이 환경의 WebKit은 Option+Tab을 사용했습니다.
색상·선택·포커스 검사에 적용한 판정 기준은 세 엔진에서 같습니다.

`npm run test:compat`는 Chromium·Firefox·WebKit에서 기존 시나리오와 스타일 회귀 검사를 실행합니다. 범위는 네이티브 Dialog 안의 선택·달력·시간·중첩 팝업 닫기와 포커스 복원, Dialog·Drawer를 여는 모션과 닫은 뒤의 화면, 다른 폼 안에 둔 Dialog의 제출·초기화와 Enter, 마우스로 여닫을 때 숨기는 포커스 테두리, 스크롤 컨테이너와 모달 안의 팝업 가려짐, Select 폼 초기화, 일시 선택 확정·취소, 역전된 일시 범위 검증입니다. 전체 문서 사이트 검사는 Chromium에서 계속 실행합니다.

세 엔진에서 같은 스타일 조작, Dialog 크기와 브랜드 전환을 검사합니다. 기본 화면의 계산값 기준 파일은 Chromium에서만 대조합니다. 엔진별 시스템 색과 픽셀 표현을 동일한 숫자로 가정하지 않습니다. 검사 수는 각 명령 뒤에 `-- --list`를 붙여 확인합니다.

macOS 27에서 번들 Firefox가 `Could not find profile folder`로 시작하지 못하면 [Playwright의 Firefox 앱 데이터 경로 이슈](https://github.com/microsoft/playwright/issues/42768)를 확인합니다. 로컬 재현 환경에서는 새 임시 디렉터리를 `CFFIXED_USER_HOME`으로 지정하는 우회를 검토할 수 있습니다. 기존 사용자 프로필을 변경하지 않고 실행 OS·Playwright 버전·우회 적용 여부를 검증 기록에 함께 남깁니다.

`npm run test:react-compat -- --react=18.3.1`과 `--react=19.2.0`은 실제 tarball과 해당 React·React DOM 버전을 임시 소비 앱에 설치하고, 위 패키지 검사도 함께 실행합니다. 공개 ESM·CJS 진입점으로 서버 렌더링한 뒤 별도 프로세스에서 hydration하고, 경고·입력 ref·ARIA 연결·FormData·폼 초기화를 확인합니다. 임시 앱은 종료 시 제거하며 최초 의존성 설치에는 npm 레지스트리 접근이 필요합니다.

## 시각 회귀

macOS에서 `npm run test:visual`을 실행하면 공개 패키지의 대표 화면과 상태를 `baselines/darwin/`과 비교합니다. 라이트·다크마다 헤더·버튼·배지·입력·선택기·DataGrid, 포커스·오류, Card와 열린 Popover 등 표본 7개를 검사합니다. 강제 색상 모드와 색각 이상 시뮬레이션 네 가지에서는 문구·아이콘·체크 표시로 상태를 구분할 수 있는지 확인합니다.

```sh
npm --prefix packages/react run build
npm run test:visual
```

루트 `npm test`는 운영체제와 관계없이 [시각 표본](../../tests/visual/components-fixture.tsx)의 공개 타입을 검사합니다. Linux 화면 비교와 기준 이미지 생성은 GitHub Actions의 `visual` 작업에서만 수행합니다. 로컬 Linux와 Docker에서는 시각 검사를 건너뜁니다. macOS 기준 갱신과 CI 결과 검토는 [시각 비교 기준](../../tests/visual/README.md#기준-이미지-검토)을 따릅니다.

## 품질 CI

[Design system quality](../../.github/workflows/quality.yml)는 `main` 푸시, `dev`·`main`을 대상으로 한 PR과 수동 실행에 같은 핵심 검사를 적용합니다. `dev` 푸시만으로는 실행되지 않습니다. PR을 열기 전에도 **Actions → Design system quality → Run workflow**에서 `dev`를 선택해 검사할 수 있습니다.

같은 브랜치나 PR에 새 검사가 시작되면 이전 실행을 취소합니다. `verify`와 실행 대상으로 선정된 `visual`이 성공해야 합니다. `main`에서 성공하면 [Pages를 배포](deployment.md#github-pages-배포)합니다. 패키지를 게시할 때는 게시 원본 커밋의 품질 검사 결과를 확인합니다.

- `verify`는 정적 검사와 React 타입 검사 후 패키지와 문서 사이트를 한 번 빌드하고 사이트 타입을 검사합니다. 같은 빌드에서 핵심 Node 검사와 Chromium 스모크 검사를 병렬로 실행합니다. 한쪽이 실패해도 두 결과를 모두 수집하고 작업을 실패로 표시합니다.
- [핵심 Node 검사](../../scripts/core-tests.mjs)는 React 단위 검사 전체와 문서의 API 표·복사 예제·검색·토큰 사용처를 항상 확인합니다. API 표 검사는 `check:api`와 같은 함수를 호출합니다. 배포본을 두 번 만드는 루트 검사는 수동 전체 검사에 둡니다.
- 공개 타입 표본은 [public-types.test.mjs](../../packages/react/tests/public-types.test.mjs)에서 컴파일러 설정별로 묶습니다. `packages/react/tests/`의 새 `*.types.tsx`는 기본으로 ES2020과 DOM 환경에서 검사합니다. 다른 환경이 필요한 표본은 해당 묶음에 등록합니다.
- 릴리스 도구와 API 검사기의 자체 테스트는 관련 코드나 검사 파일이 바뀌었을 때 각각 실행합니다. 공통 의존성·검사 선택 코드·품질 워크플로 변경, 수동 실행, 기준 커밋을 읽을 수 없는 경우에는 두 묶음을 모두 실행합니다.
- PR은 대상 브랜치의 기준 커밋과 병합 결과를, `main` 푸시는 직전 푸시의 끝과 현재 커밋을 비교합니다. 로컬에서는 `npm run test:core -- --base=origin/dev`처럼 비교할 기준을 지정합니다. 커밋하지 않은 수정은 파일 선택에 반영되지 않으므로 이때는 기준을 생략합니다.
- `check:quality --ci`는 공개 컴포넌트의 필수 검사 결과가 빠지면 실패합니다. `component-quality` 아티팩트에서 `component-quality.json`을 확인합니다.
- Chromium에서 배포본의 문서 검색, Select 조작, 테마 전환·복원, 320px 메뉴와 가로 넘침을 검사합니다. 공개 스타일의 Button, TextField·NumberField, Select, DropdownMenu, Dialog·Drawer, DataGrid, Popover도 확인합니다.
- [핵심 검사 설정](../../playwright.smoke.config.cjs)은 `@smoke`를 데스크톱에서, `@smokeMobile`을 320px에서 실행합니다. 실패 시 브라우저 보고서와 추적 파일을 7일간 보관합니다.
- [컨트롤 높이 검사](../../tests/package-style-contracts.spec.js)는 두 테마, 세 밀도, 세 크기에서 Button, TextField, Select와 태그형 MultiSelect의 전체 표시·축약·읽기 전용 높이를 확인합니다. [측정 예제](../../tests/fixtures/control-heights.cjs)는 일관성 스킬과 공유합니다. 한 줄 높이는 밀도별 기본값 32·36·40px에서 작은 크기는 4px 빼고 큰 크기는 4px 더합니다.
- `visual` 작업은 `mcr.microsoft.com/playwright:v1.64.1-noble` 컨테이너에서 패키지를 빌드하고 `npm run test:visual`을 `baselines/linux/`와 비교합니다. 실패하면 실제·기준·차이 이미지와 보고서를 `visual-diff` 아티팩트로 7일간 보관합니다.
- `main` 푸시와 수동 실행은 항상 시각 비교를 합니다. PR은 패키지 소스·에셋·빌드, 사이트, 시각 표본, 의존성 또는 관련 CI 설정이 바뀌었을 때 실행합니다. 비교 기준을 읽지 못하면 시각 비교를 유지합니다.

저장소 루트에서 CI의 핵심 브라우저 검사를 재현할 수 있습니다. 빌드된 파일을 제공하는 정적 서버가 자동으로 실행됩니다.

```sh
npm run build
npx playwright install --only-shell chromium
npm run test:smoke
```

### 영향받는 브라우저 검사

변경한 기능을 더 자세히 확인할 때 로컬에서 [영향 검사](../../scripts/affected-tests.mjs)를 실행합니다. `--mode direct`는 기준 커밋과 비교해 최대 10개 검사 파일을 고릅니다. 일반 CI에서는 자동으로 실행하지 않습니다. PR 대상이 `dev`이면 기준으로 `origin/dev`를 사용합니다.

| 바뀐 파일 | 실행 범위 |
| --- | --- |
| `packages/react/src/components/<이름>/` | 파일 이름, 컴포넌트 검사 목록과 명시한 예제 연결로 찾은 검사 |
| `tests/*.spec.js`, `site/*.spec.cjs` | 추가·수정한 검사 파일 |
| `site/pages/<분류>/<이름>/` | 이름이 같거나 그 문서 주소를 여는 사이트 검사 |
| `site/templates/<이름>/` | `site/<이름>-template.spec.cjs`와 템플릿 공통 검사 두 개. `shared/`와 목록·실행·다운로드·테마 파일은 공통 코드로 봅니다. |
| 레이아웃 예제, 문서 경로·셸 | 레이아웃과 업무 화면 이동 또는 문서 탐색 검사 |
| 브라우저 검사가 읽는 문서(`react-components.md`, `design-principles.md`) | 그 문서를 읽는 검사 |
| 그 밖의 Markdown, `docs/`, 단위 검사, 시각 비교 | 추가 브라우저 검사 없음. 이유를 남기고 통과로 세지 않습니다. |
| 공통 코드·스타일·토큰·설정, 생성한 API 파일, 대응하는 검사 없음 | 핵심 검사를 유지하고 다른 파일에서 선택한 검사만 추가 실행 |

- 변경한 검사 파일을 먼저 고르고, 남는 자리에 컴포넌트와 예제별 검사를 번갈아 넣습니다. 패키지와 사이트가 모두 후보이면 두 쪽을 번갈아 고릅니다. 이동은 양쪽 경로를 확인합니다. 선택 한도를 넘은 파일은 실행 요약과 JSON의 `deferred`에 기록합니다.
- `--smoke`로 받은 핵심 검사 결과가 있으면 [핵심 검사 설정](../../playwright.smoke.config.cjs)의 파일에서 같은 프로젝트로 실행한 `@smoke`·`@smokeMobile` 검사를 빼고 실행합니다. 결과가 없으면 선택한 파일의 모든 검사를 실행합니다.
- `--dir`을 지정하지 않으면 실행마다 새 임시 폴더를 만듭니다. 같은 폴더를 다시 쓰면 이전 영향 검사 결과를 지우고 핵심 검사 결과만 남깁니다.
- 추가 검사가 있으면 패키지 빌드 결과로 루트 문서도 다시 만듭니다. 같은 정적 서버에서 루트 문서와 배포용 `dist/`를 검사합니다. 문서 빌드에 실패하면 이전 결과를 사용하지 않습니다.
- 실패, 실행 오류, 선택한 파일에서 한 건도 실행되지 않은 경우에는 작업이 실패합니다. 건너뛴 검사는 통과로 세지 않습니다.
- 실행 요약에서 범위, 선택 이유, 소요 시간, 실패·미실행 항목과 재현 명령을 확인합니다. 같은 내용은 결과 폴더의 `affected-tests.json`에 있습니다.

```sh
npm run build
npx playwright install --only-shell chromium
node scripts/affected-tests.mjs --mode direct --base origin/main --dry-run
node scripts/affected-tests.mjs --mode direct --base origin/main
node scripts/affected-tests.mjs --mode affected --base origin/main   # 사용하는 컴포넌트까지 추적
node scripts/affected-tests.mjs --mode full                        # 전체 Chromium
```

로컬에서는 커밋한 변경만 비교합니다. 모드를 생략하면 `affected`로 실행해 간접 영향까지 추적하고 공통 변경이나 알 수 없는 경로는 전체 검사로 넓힙니다. 검사 서버는 `4184` 포트를 사용합니다. 전체 검사에는 핵심 검사가 포함됩니다.

검사 파일 이름이 컴포넌트 폴더나 문서 경로로 시작하면 자동으로 연결됩니다. 다른 이름을 쓰면 모듈의 `mappings`에 폴더와 파일 이름 앞부분을, 문서 경로가 폴더 이름의 단수·복수가 아니면 `routes`에 추가하고 `node --test tests/affected-tests.test.mjs`를 실행합니다.

### 전체 브라우저 검사

**Actions → [Full checks](../../.github/workflows/full-checks.yml) → Run workflow**에서 브랜치를 선택할 때만 실행됩니다. 푸시, PR, 패키지 게시, 야간 일정과 연결하지 않습니다. 이 실행은 Pages 배포나 패키지 게시를 시작하지 않습니다.

루트 전체 검사(빌드 재현성 포함), React·사이트 전체 단위 검사와 타입 검사, [게시본 호환성 보고](release-compatibility.md), 패키지와 사이트의 전체 Chromium 검사, Firefox·WebKit 호환 검사를 실행합니다. 전체 작업은 최대 110분, Chromium 검사는 최대 70분입니다. Chromium 검사 결과는 `full-browser-results`에서 확인합니다. Linux 시각 비교는 일반 품질 CI에서 계속 실행합니다.

## 패키지 게시 검사

[Publish React package](../../.github/workflows/publish-react.yml)는 대상 `main` 커밋의 품질 검사 성공을 확인합니다. 버전이 반영된 패키지를 문서가 없는 임시 폴더에서 빌드하고 한 번만 포장합니다. 같은 파일을 React 18.3.1과 19.2.0 앱에 각각 설치해 두 검사 모두 통과한 파일만 게시합니다. 로컬에서는 아래 명령으로 현재 작업본의 격리 빌드와 두 버전의 설치 검사를 실행할 수 있습니다. 버전 변경과 게시는 수행하지 않습니다.

```sh
npm run test:package-isolation -- --release
```

검사 책임·변경별 확인 사항·검증 기록은 [QA 안내](../qa/overview.md), 일시 선택기 재현 명령은 [DateTimePicker QA](../qa/datetime-picker.md)에서 관리합니다.
