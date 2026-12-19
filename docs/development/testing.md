# 검사와 CI

[로컬 개발 안내](local-development.md)에 따라 루트와 React 패키지 의존성을 설치합니다. 아래 명령은 저장소 루트에서 실행합니다.

## 로컬 전체 검사

```sh
npm run check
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

## 브라우저 엔진과 React 호환성

`npm run test:compat`는 Chromium·Firefox·WebKit에서 핵심 시나리오 5개씩, 총 15개를 실행합니다. 범위는 네이티브 Dialog 안의 선택·달력·시간·중첩 팝업 닫기와 포커스 복원, 스크롤 컨테이너와 모달 안의 팝업 가려짐, Select 폼 초기화, 일시 선택 확정·취소, 역전된 일시 범위 검증입니다. 전체 문서 사이트 검사는 Chromium에서 계속 실행합니다.

macOS 27에서 번들 Firefox가 `Could not find profile folder`로 시작하지 못하면 [Playwright의 Firefox 앱 데이터 경로 이슈](https://github.com/microsoft/playwright/issues/42768)를 확인합니다. 로컬 재현 환경에서는 새 임시 디렉터리를 `CFFIXED_USER_HOME`으로 지정하는 우회를 검토할 수 있습니다. 기존 사용자 프로필을 변경하지 않고 실행 OS·Playwright 버전·우회 적용 여부를 검증 기록에 함께 남깁니다.

`npm run test:react-compat -- --react=18.3.1`과 `--react=19.2.0`은 실제 tarball과 해당 React·React DOM 버전을 임시 소비 앱에 설치하고, 위 패키지 검사도 함께 실행합니다. 공개 ESM·CJS 진입점으로 서버 렌더링한 뒤 별도 프로세스에서 hydration하고, 경고·입력 ref·ARIA 연결·FormData·폼 초기화를 확인합니다. 임시 앱은 종료 시 제거하며 최초 의존성 설치에는 npm 레지스트리 접근이 필요합니다.

## 시각 회귀

`npm run test:visual`은 공개 패키지의 대표 화면과 상태를 라이트와 다크에서 비교합니다. 헤더·버튼·반전 배지·입력·선택기·DataGrid에 더해 의미별 Alert·Badge, 선택 행이 있는 DataGrid, 버튼과 입력의 키보드 포커스·오류, Card와 열린 Popover의 표면을 촬영합니다. 표본 [`components-fixture.tsx`](../../tests/visual/components-fixture.tsx)는 공개 export만 사용하며, 루트 `npm test`의 `tests/visual-fixture.test.mjs`가 패키지 타입으로 검사하므로 공개 타입에 없는 props는 품질 CI에서도 실패합니다. 화면 비교는 빌드한 `dist/index.js`와 공개 `normalize.css`·`styles.css`만 사용하므로 실행 전 패키지만 빌드합니다. 기준 이미지는 품질 CI와 같은 Playwright Linux 이미지에서 만든 `linux`와 macOS의 `darwin`을 각각 7개씩 두 테마로 관리합니다. 같은 검사에서 강제 색상 모드와 색각 이상 시뮬레이션 네 가지를 적용해 완료·주의·오류·선택이 아이콘, 문구, 체크 표시로 구분되는지도 확인합니다.

```sh
npm --prefix packages/react run build
npm run test:visual
# 의도한 스타일 변경을 검토한 뒤 기준 이미지를 갱신할 때만 실행
npm run test:visual -- --update-snapshots
```

기준 이미지 비교는 같은 OS와 저장소에 고정된 Playwright·브라우저 버전에서 실행합니다. 다른 환경에서 기준 이미지가 없으면 검사가 실패합니다. 자동으로 승인하거나 기존 기준을 덮어쓰지 않습니다. 실패하면 `test-results/visual/`의 실제·기준·차이 이미지를 라이트·다크에서 열고 차이를 만든 커밋을 찾습니다. 컴포넌트 회귀는 코드를 고치고, 표본 변경이나 의도한 스타일 변경만 기준에 반영하며 허용 오차는 넓히지 않습니다. 갱신한 이미지를 다시 확인하고 변경 사유와 검토 환경을 커밋에 남깁니다. 상세 절차와 Linux 기준을 Docker에서 갱신하는 명령은 [시각 비교 기준](../../tests/visual/README.md)을 따릅니다. 기준이 없는 이미지는 실패하므로 새 이미지는 두 기준을 함께 만듭니다.

## 품질 CI

[Design system quality](../../.github/workflows/quality.yml)는 `main` 푸시, `dev`·`main`을 대상으로 한 PR과 수동 실행에 같은 핵심 검사를 적용합니다. `dev` 푸시만으로는 실행되지 않습니다. PR을 열기 전에도 **Actions → Design system quality → Run workflow**에서 `dev`를 선택해 검사할 수 있습니다.

작업은 `verify`와 `visual` 두 개이며 같은 브랜치나 PR에 새 검사가 시작되면 이전 실행을 취소합니다. 두 작업이 모두 성공해야 검사가 성공합니다. `main` 푸시의 검사가 성공해야 [Pages가 배포](deployment.md#github-pages-배포)되고, 패키지 게시는 `main` 푸시 또는 `main` 수동 실행의 성공만 인정합니다.

- 저장소 정적 검사, React 타입, 루트·React·문서 사이트 단위 검사, 문서 사이트 빌드·타입과 API 표 검사를 실행합니다. 패키지 단위 검사는 사이트 빌드가 생성한 공개 패키지로 `test:unit`을 실행하고 표본 앱의 번들 크기 기준도 비교합니다.
- Chromium에서 배포본의 문서 검색, Select 조작, 테마 전환·복원, 320px 메뉴와 가로 넘침을 검사합니다. 공개 스타일의 Button, TextField·NumberField, Select, DropdownMenu, Dialog·Drawer, DataGrid, Popover도 확인합니다.
- [핵심 검사 설정](../../playwright.smoke.config.cjs)은 `@smoke`를 데스크톱에서, `@smokeMobile`을 320px에서 실행합니다. 실패 시 브라우저 보고서와 추적 파일을 7일간 보관합니다.
- `visual` 작업은 `mcr.microsoft.com/playwright:v1.64.1-noble` 컨테이너에서 패키지를 빌드하고 `npm run test:visual`을 `baselines/linux/`와 비교합니다. 실패하면 실제·기준·차이 이미지와 보고서를 `visual-diff` 아티팩트로 7일간 보관합니다.
- 아래 전체 브라우저 검사는 로컬 검사로 유지합니다. 별도 전체 검사 워크플로나 정기 실행은 없습니다.

저장소 루트에서 CI의 핵심 브라우저 검사를 재현할 수 있습니다. 빌드된 파일을 제공하는 정적 서버가 자동으로 실행됩니다.

```sh
npm run build
npx playwright install --only-shell chromium
npm run test:smoke
```

### CI에서 실행하지 않는 브라우저 검사

| 검사 | 명령 | 테스트 수 | 실행 위치 |
| --- | --- | --- | --- |
| 기본 브라우저 회귀 | `npm run test:browser` | 322 | 로컬 |
| 문서 사이트 회귀 | `npx playwright test --config site/playwright.config.cjs` | 684 | 로컬 |
| 브라우저 엔진 호환 | `npm run test:compat` | 15 | 로컬 |

CI 러너(`ubuntu-latest`)에서 통과를 확인한 검사만 CI에 추가합니다. 위 검사는 macOS에서만 검증했고, Linux의 글꼴·렌더링·타이밍 차이로 실패하면 관련 없는 PR과 Pages 배포까지 막으므로 확인 전에는 연결하지 않습니다. 시각 회귀는 아래 방식으로 Linux 기준을 만들고 반복 실행을 확인한 뒤 `visual` 작업으로 추가했습니다.

CI에 추가하기 전에 저장소의 Playwright와 같은 버전의 [공식 Linux 이미지](https://playwright.dev/docs/docker)에서 실행합니다. 호스트의 `node_modules`를 Linux용으로 덮어쓰지 않도록 소스를 컨테이너 안에 복사합니다.

```sh
docker run --rm --ipc=host -v "$PWD":/src:ro mcr.microsoft.com/playwright:v1.64.1-noble bash -c '
  mkdir /work && tar -C /src --exclude=node_modules --exclude=.git -cf - . | tar -C /work -xf - && cd /work &&
  npm ci && npm --prefix packages/react ci && npm run build && npm run test:browser'
```

마지막 명령을 바꿔 다른 검사도 같은 방식으로 확인합니다. 두 번 이상 연속으로 통과하고 실행 시간이 CI 제한 안에 들어오면 품질 CI에 별도 작업으로 추가합니다.

## 패키지 게시 검사

[Publish React package](../../.github/workflows/publish-react.yml)는 대상 `main` 커밋의 품질 검사 성공을 확인합니다. 버전이 반영된 패키지를 문서가 없는 임시 폴더에서 빌드하고 한 번만 포장합니다. 같은 파일을 React 18.3.1과 19.2.0 앱에 각각 설치해 두 검사 모두 통과한 파일만 게시합니다. 로컬에서는 아래 명령으로 현재 작업본의 격리 빌드와 두 버전의 설치 검사를 실행할 수 있습니다. 버전 변경과 게시는 수행하지 않습니다.

```sh
npm run test:package-isolation -- --release
```

검사 책임·변경별 확인 사항·검증 기록은 [QA 안내](../qa/overview.md), 일시 선택기 재현 명령은 [Datetime picker QA](../qa/datetime-picker.md)에서 관리합니다.
