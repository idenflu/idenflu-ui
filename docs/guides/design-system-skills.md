# 디자인 시스템 스킬

이 저장소에서 Codex는 [공통 스킬 폴더](../../.agents/skills/)를 사용합니다. [Claude Code용 폴더](../../.claude/skills/)의 각 스킬은 같은 원본으로 연결됩니다. 원본을 한 곳에서 관리하려면 심볼릭 링크를 유지하세요. 소비 앱에서 쓰는 `ds-use`의 원본은 패키지와 함께 게시되도록 [packages/react/skills/ds-use](../../packages/react/skills/ds-use/)에 두고, `.agents/skills/ds-use`는 이 폴더로 연결합니다.

## 사용 예시

| 작업 | Codex에서 요청하는 예 |
| --- | --- |
| [컴포넌트 일관성 검사](../../.agents/skills/ds-consistency/SKILL.md) | `$ds-consistency MultiSelect의 +1개가 나타날 때 다른 입력란과 높이가 달라지는지 확인해줘.` |
| [디자인 시스템 성능 분석](../../.agents/skills/ds-performance/SKILL.md) | `$ds-performance DataGrid 문서를 검색해서 열 때 어떤 단계가 느린지 측정해줘.` |
| [디자인 시스템 배포 확인](../../.agents/skills/ds-release/SKILL.md) | `$ds-release main의 최신 품질 검사와 Pages 배포가 같은 커밋으로 성공했는지 확인해줘.` |
| [화면 변경 비교](../../.agents/skills/ds-visual-regression/SKILL.md) | `$ds-visual-regression 표 음영 변경 전후를 비교하고 의도하지 않은 차이가 있는지 확인해줘.` |
| [디자인 시스템 사례 조사](../../.agents/skills/ds-research/SKILL.md) | `$ds-research 여러 간트 차트의 의존 관계 편집과 키보드 대안을 조사해줘.` |
| [업무 화면 패턴](../../.agents/skills/ds-pattern/SKILL.md) | `$ds-pattern 멤버 검색에서 상세를 보고 목록으로 돌아올 때 검색 조건과 선택을 유지하는 흐름을 설계해줘.` |
| [토큰 설계](../../.agents/skills/ds-foundation/SKILL.md) | `$ds-foundation 공통 컨트롤 높이를 조정할 때 Button, TextField, Select와 앱 재정의에 미치는 영향을 검토해줘.` |
| [구현 검수](../../.agents/skills/ds-audit/SKILL.md) | `$ds-audit Dialog의 닫기 버튼이 패키지와 문서 중 어디서 깨지는지 확인해줘.` |
| [GitHub 이슈 관리](../../.agents/skills/ds-issue/SKILL.md) | `$ds-issue 방금 검수한 문제와 중복된 이슈가 있는지 확인하고 새 버그를 등록해줘.` |
| [시각 평가](../../.agents/skills/ds-critique/SKILL.md) | `$ds-critique Table의 ‘금액과 날짜’ 예제에서 행별 금액과 합계를 쉽게 구분할 수 있는지 위계와 간격을 중심으로 평가해줘.` |
| [개발](../../.agents/skills/ds-component/SKILL.md) | `$ds-component Table에 숫자 정렬 옵션을 추가하고 DataGrid에 미치는 영향도 검증해줘.` |
| [문서](../../.agents/skills/ds-docs/SKILL.md) | `$ds-docs Avatar 복사 코드와 실행 예제, API 표를 맞춰줘.` |
| [시안](../../.agents/skills/ds-ideate/SKILL.md) | `$ds-ideate Table 헤더와 합계 행 시안 3개를 같은 데이터로 비교해줘.` |
| [앱 적용](../../packages/react/skills/ds-use/SKILL.md) | `$ds-use 이 앱에 설치된 디자인 시스템으로 멤버 검색 화면을 만들어줘.` |

Claude Code에서는 같은 이름 앞에 `/`를 붙입니다. 예를 들어 `/ds-audit Dialog의 닫기 버튼을 검수해줘`로 요청합니다.

각 스킬은 독립적으로 쓸 수 있습니다. 같은 작업을 이어갈 때는 앞서 확인한 문제와 유지할 요소, 적용 범위를 다음 요청에 활용하세요.

`ds-issue`는 [GitHub 이슈 관리 기준](../development/issue-management.md)에 따라 Labels·Type·Priority·Effort와 초기 상태를 확인합니다. 열린 이슈의 검토나 진행 순서 제안은 보고로 마칩니다. 이슈를 보완하거나 닫으려면 대상과 원하는 변경을 함께 요청하세요.

예를 들어 표의 합계가 눈에 잘 띄는지 평가할 때는 `ds-critique`를 씁니다. 숫자 정렬을 유지하면서 합계를 강조하는 시안은 `ds-ideate`로 비교합니다. 선택한 시안을 Table 기본 스타일에 적용할 때는 `ds-component`를 쓰고, 좁은 화면에서 합계가 잘리는지 확인할 때는 `ds-audit`을 씁니다.

### 비교 대상에 따라 선택하기

- 같은 화면의 서로 다른 컨트롤은 `ds-consistency`, 수정 전후의 같은 장면은 `ds-visual-regression`으로 비교합니다. 선택한 시안의 번호와 적용 조건을 남기면 구현 후 같은 장면을 재현하기 쉽습니다.
- 키보드와 터치, 접근성 검수는 `ds-audit`, 공개 API 검토는 `ds-component`, 플레이그라운드 편집기와 복사 코드 작성은 `ds-docs`에 포함됩니다.
- CI 실패는 `ds-release`에서 실패한 커밋과 기록을 확인합니다. 실제 렌더링 지연이 의심되면 `ds-performance`로 구간별 시간을 측정합니다.

저장소 루트에서 의존성과 Playwright Chromium을 준비한 뒤 컨트롤 높이를 측정할 수 있습니다.

```sh
npm --prefix packages/react run build
node .agents/skills/ds-consistency/scripts/measure.mjs
```

Button, TextField, Select와 태그형 MultiSelect 세 상태를 비교합니다. 테마 2종, 밀도 3종, 크기 3종을 조합한 18행에서 `delta`는 최고 높이와 최저 높이의 차이입니다. 단위는 CSS 픽셀입니다. `--json`을 붙이면 변경 전후 값을 비교하기 좋습니다. 측정이 완료돼도 차이가 있는 행은 별도로 검토합니다.

### 업무 화면을 다룰 때

| 결정할 일 | 사용할 스킬 |
| --- | --- |
| 결재를 반려한 뒤 어떤 화면으로 돌아가고 무엇을 유지할지 정하기 | `ds-pattern`으로 사용자 행동과 상태 전환을 설계합니다. |
| 사용 기준과 복구 절차를 문서에 추가하기 | `ds-docs`로 해당 Templates 상세 문서를 갱신합니다. 여러 업무가 공유하는 목록 복귀 방식은 Patterns에 두고 연결합니다. |
| 미리보기가 열리지 않거나 내려받은 앱이 다르게 보이는 원인 찾기 | `ds-audit`으로 문서와 미리보기 내부, 새 탭과 ZIP의 실행 결과를 비교합니다. |
| 실제 앱의 결재 API와 권한 정책 연결하기 | `ds-use`로 앱에 설치된 패키지와 기존 래퍼를 조합합니다. |
| 여러 앱이 공유할 기능이나 스타일 바꾸기 | 컴포넌트의 공개 동작은 `ds-component`, 여러 컴포넌트에 걸친 토큰은 `ds-foundation`을 씁니다. |

패턴은 [재사용할 화면 구성](site-guide.md#업무에-맞는-패턴-찾기), 템플릿은 [실행하고 내려받을 업무 화면](site-guide.md#업무-화면-템플릿으로-시작하기)에서 찾습니다. 같은 업무의 예제와 오류 복구 절차를 두 메뉴에 중복해서 만들지 않습니다.

업무 화면의 정보 밀도와 시안 비교 기준은 [Impeccable의 디자인 지침](https://github.com/pbakaus/impeccable/blob/main/.agents/skills/impeccable/SKILL.md)을 참고했습니다. 이 저장소의 스킬은 Impeccable 설치 없이 동작합니다.

## 선택 설치하는 외부 스킬

전용 스킬 14개는 독립적으로 작동합니다. [Vercel의 보조 스킬](https://github.com/vercel-labs/agent-skills)은 [설치 기록](../../skills-lock.json)에 원본 커밋과 해시를 고정하고 설치 폴더는 Git에서 제외합니다.

- `vercel-composition-patterns`로 조합 API를 검토할 때는 최소 지원 React 버전에서도 동작하는지 확인합니다.
- `vercel-react-best-practices`는 측정에서 병목이 발견된 렌더링·번들 경로에 적용합니다.
- `web-design-guidelines`로 접근성과 사용성 관련 코드를 검토하고 실제 키보드와 터치 조작은 별도로 확인합니다.

새 작업 폴더에서 외부 스킬도 사용하려면 다음 명령으로 복원합니다. 기존 Claude Code 연결은 유지합니다.

```sh
npx skills@1.5.14 experimental_install
for skill in vercel-composition-patterns vercel-react-best-practices web-design-guidelines; do
  test -f ".agents/skills/$skill/SKILL.md" || continue
  test -e ".claude/skills/$skill" || ln -s "../../.agents/skills/$skill" ".claude/skills/$skill"
done
```

## 작업 설정

저장소에서 작업할 때는 [설정 조회 도구](../../scripts/design-system.mjs)로 [design-system.json](../../design-system.json)을 읽습니다. 저장소 루트에서 실행합니다.

```sh
node scripts/design-system.mjs
```

`paths`에는 저장소 루트 기준으로 실제 존재하는 경로를 적습니다. 등록한 경로는 조회할 때 검증합니다. 설정이나 스킬을 바꾸면 위 명령으로 결과를 확인하고 `node --test tests/design-system-skills.test.mjs`를 실행합니다. 스킬과 이 안내에서 설정을 가리킬 때는 `paths.routes`, `commands.checkSite`, `devServer.url`처럼 그룹과 키를 함께 적습니다. 검사는 이 참조와 npm 스크립트의 존재를 확인합니다.

| 설정 | 용도 |
| --- | --- |
| `name`, `paths` | 필수 항목입니다. 표시 이름과 하나 이상의 참조 경로를 지정합니다. |
| `framework`, `themes` | 구현 환경과 확인할 테마를 지정합니다. |
| `devServer.command`, `devServer.url` | 실제 화면을 확인할 개발 서버 명령과 주소입니다. 주소 뒤에 `paths.routes`의 경로를 붙여 엽니다. |
| `paths.package`, `styleEntry` | 로컬 package.json에서 패키지명과 버전을 읽습니다. 스타일 공개 경로를 지정하면 exports에 등록되어 있는지 확인합니다. |
| `paths.principles` | 문서 사이트의 Overview와 스킬이 함께 쓰는 [디자인 철학과 원칙](../reference/design-principles.md)입니다. |
| `paths.issueGuide`, `paths.issueTemplates` | 이슈 관리 기준과 GitHub 작성 양식 폴더입니다. |
| `paths.entry`, `paths.components`, `paths.styleInputs`, `paths.foundations` | 공개 API와 컴포넌트, 활성 스타일 입력, 기초 스타일 문서를 찾습니다. |
| `paths.colors`, `paths.spacing`, `paths.fonts`, `paths.shared` | 색상, 간격, 타이포그래피와 공통 컨트롤 값의 원본을 찾습니다. |
| `paths.site`, `paths.routes`, `paths.pages`, `paths.documentRoutes`, `paths.apiCheck` | 예제와 페이지 등록, 기존 주소 연결, API 검사 위치를 찾습니다. |
| `paths.siteGuide`, `paths.templateCatalog`, `paths.templateProjects` | 화면 사용법, 템플릿 제목과 순서, 내려받는 프로젝트의 구성을 확인합니다. |
| `paths.componentGuide`, `paths.excludedStyles`, `paths.docsGuide`, `paths.consumerGuide` | 컴포넌트 구현, 문서 작성, 앱 적용 기준을 찾습니다. |
| `paths.testing`, `paths.commitGuide`, `paths.deployment` | 검사 범위, 커밋 규칙, 배포와 게시 절차를 확인합니다. |
| `paths.visualGuide`, `paths.bundleBudget` | 화면 비교 환경과 앱별 번들 크기 기준을 확인합니다. |
| `commands` | 빌드와 검사 명령을 기록합니다. 조회 도구는 명령을 실행하지 않습니다. |

컴포넌트 타입은 `commands.checkPackage`, 공개 컴포넌트별 검사 등록은 `commands.checkQuality`로 확인합니다. 토큰이나 문서 분류를 바꿨다면 `commands.syncTokens`로 생성 자료를 갱신한 뒤 변경 내역을 검토하고 `commands.checkTokens`로 확인합니다.

배포용 빌드는 `commands.buildProduction`입니다. 최신 패키지 빌드로 화면을 비교할 때는 `commands.testVisual`, 소비 앱 번들 크기와 트리 셰이킹을 확인할 때는 `commands.testBundles`를 사용합니다.

### 버전 확인

| 확인할 대상 | 기준 |
| --- | --- |
| 작업 중인 소스 | 조회 결과의 `package.version`은 현재 브랜치의 `paths.package` 값입니다. 게시 작업은 `dev`와 `main`의 버전을 변경하지 않습니다. |
| 게시한 패키지 | [게시 절차](../development/deployment.md#버전과-변경-이력)에 따라 레지스트리의 버전과 `release` 브랜치의 `release.json`을 대조합니다. |
| 내려받은 템플릿 | `paths.templateProjects`의 `minimumPackageVersion`과 ZIP 안의 package.json에서 허용한 범위를 확인합니다. 미리보기는 저장소 소스로 실행합니다. |
| 소비 앱 | 앱의 잠금 파일과 실제 설치된 패키지에서 버전을 확인합니다. 아래 조회 도구를 사용할 수 있습니다. |

## 외부 앱에서 사용

`ds-use`는 `@idenflu/idf-ui-react` 패키지의 `skills/ds-use/`로 함께 게시합니다. 앱에서는 설치된 패키지의 폴더를 Claude Code와 Codex의 스킬 폴더에 연결하므로 패키지를 업데이트하면 스킬도 같은 버전으로 바뀝니다. 연결 방법과 Windows·Yarn PnP의 복사 방식은 [패키지 안내의 에이전트 스킬](../../packages/react/README.md#에이전트-스킬)을 따릅니다.

```sh
mkdir -p .claude/skills .agents/skills
ln -s ../../node_modules/@idenflu/idf-ui-react/skills/ds-use .claude/skills/ds-use
ln -s ../../node_modules/@idenflu/idf-ui-react/skills/ds-use .agents/skills/ds-use
```

스킬 문구만 고친 경우에도 앱에는 다음 패키지 게시부터 반영됩니다. 이 스킬은 저장소 없이 단독으로 사용할 수 있어야 하므로 이 저장소의 경로나 명령에 의존하지 않습니다.

Node 앱에서는 다음처럼 실제 설치된 패키지의 버전과 공개 경로를 확인할 수 있습니다. 마지막 인수는 기준 앱 디렉터리입니다.

```sh
node node_modules/@idenflu/idf-ui-react/skills/ds-use/scripts/inspect-package.mjs @idenflu/idf-ui-react .
```

도구는 지정한 앱부터 상위 폴더까지 가장 가까운 `node_modules`의 설치 정보를 읽습니다. PnP 또는 번들러 별칭을 사용한다면 앱의 실제 모듈 해석 결과도 확인합니다.
