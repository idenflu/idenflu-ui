# 디자인 시스템 스킬

이 저장소에서 Codex는 [공통 스킬 폴더](../../.agents/skills/)를 사용합니다. [Claude Code용 폴더](../../.claude/skills/)의 각 스킬은 같은 원본으로 연결됩니다. 원본을 한 곳에서 관리하려면 심볼릭 링크를 유지하세요. 소비 앱에서 쓰는 `ds-use`의 원본은 패키지와 함께 게시되도록 [packages/react/skills/ds-use](../../packages/react/skills/ds-use/)에 두고, `.agents/skills/ds-use`는 이 폴더로 연결합니다.

## 사용 예시

| 작업 | Codex에서 요청하는 예 |
| --- | --- |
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

여러 화면에 걸친 검색·선택·복귀 방식은 `ds-pattern`으로 설계하고, 실제 앱에 연결할 때는 `ds-use`를 씁니다. 여러 컴포넌트에서 글자 크기와 행간이 함께 달라져야 한다면 `ds-foundation`으로 공통 규칙과 영향 범위부터 검토합니다.

업무 화면의 정보 밀도와 시안 비교 기준은 [Impeccable의 디자인 지침](https://github.com/pbakaus/impeccable/blob/main/.agents/skills/impeccable/SKILL.md)을 참고했습니다. 이 저장소의 스킬은 Impeccable 설치 없이 동작합니다.

## 작업 설정

저장소에서 작업할 때는 [설정 조회 도구](../../scripts/design-system.mjs)로 [design-system.json](../../design-system.json)을 읽습니다. 저장소 루트에서 실행합니다.

```sh
node scripts/design-system.mjs
```

`paths`에는 저장소 루트 기준으로 실제 존재하는 경로를 적습니다. 등록한 경로는 조회할 때 검증합니다. 설정을 바꾸면 위 명령으로 결과를 확인하고 `node --test tests/design-system-skills.test.mjs`를 실행합니다. 이 검사는 스킬 본문이 언급한 `paths`·`commands`·`devServer` 항목이 설정에 있는지도 확인하므로, 설정 이름을 바꾸면 스킬 본문도 함께 고칩니다.

| 설정 | 용도 |
| --- | --- |
| `name`, `paths` | 필수 항목입니다. 표시 이름과 하나 이상의 참조 경로를 지정합니다. |
| `framework`, `themes` | 구현 환경과 확인할 테마를 지정합니다. |
| `devServer.command`, `devServer.url` | 실제 화면을 확인할 개발 서버 명령과 주소입니다. 주소 뒤에 `paths.routes`의 경로를 붙여 엽니다. |
| `paths.package`, `styleEntry` | package.json에서 패키지명과 버전을 읽습니다. 스타일 공개 경로를 지정하면 exports에 등록되어 있는지 확인합니다. |
| `paths.principles` | 문서 사이트의 Overview와 스킬이 함께 쓰는 [디자인 철학과 원칙](../reference/design-principles.md)입니다. |
| `paths.issueGuide`, `paths.issueTemplates` | 이슈 관리 기준과 GitHub 작성 양식 폴더입니다. |
| `paths.entry`, `components`, `styleInputs`, `foundations` | 공개 API와 컴포넌트, 활성 스타일 입력, 기초 스타일 문서를 찾습니다. |
| `paths.colors`, `spacing`, `fonts`, `shared` | 색상, 간격, 타이포그래피와 공통 컨트롤 값의 원본을 찾습니다. |
| `paths.site`, `routes`, `pages`, `apiCheck` | 예제와 페이지 등록, API 검사 위치를 찾습니다. |
| `paths.componentGuide`, `excludedStyles`, `docsGuide`, `consumerGuide`, `testing`, `commitGuide` | 각 작업에서 참조할 프로젝트 지침을 연결합니다. |
| `commands` | 빌드와 검사 명령을 기록합니다. 조회 도구가 명령을 실행하지 않습니다. |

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
