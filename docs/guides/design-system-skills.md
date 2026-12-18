# 디자인 시스템 스킬

이 저장소에서 Codex는 [공통 스킬 폴더](../../.agents/skills/)를 사용합니다. [Claude Code용 폴더](../../.claude/skills/)의 각 스킬은 같은 원본으로 연결됩니다. 원본을 한 곳에서 관리하려면 심볼릭 링크를 유지하세요.

## 사용 예시

| 작업 | Codex에서 요청하는 예 |
| --- | --- |
| [검수](../../.agents/skills/ds-audit/SKILL.md) | `$ds-audit Dialog의 닫기 버튼이 패키지와 문서 중 어디서 깨지는지 확인해줘.` |
| [개발](../../.agents/skills/ds-component/SKILL.md) | `$ds-component Table에 숫자 정렬 옵션을 추가하고 DataGrid에 미치는 영향도 검증해줘.` |
| [문서](../../.agents/skills/ds-docs/SKILL.md) | `$ds-docs Avatar 복사 코드와 실행 예제, API 표를 맞춰줘.` |
| [시안](../../.agents/skills/ds-ideate/SKILL.md) | `$ds-ideate Table 헤더와 합계 행 시안 3개를 같은 데이터로 비교해줘.` |
| [앱 적용](../../.agents/skills/ds-use/SKILL.md) | `$ds-use 이 앱에 설치된 디자인 시스템으로 멤버 검색 화면을 만들어줘.` |

Claude Code에서는 같은 이름 앞에 `/`를 붙입니다. 예를 들어 `/ds-audit Dialog의 닫기 버튼을 검수해줘`로 요청합니다.

## 작업 설정

검수·개발·문서·시안 스킬은 [설정 조회 도구](../../scripts/design-system.mjs)로 저장소 루트의 [design-system.json](../../design-system.json)을 읽습니다. 저장소 루트에서 실행합니다.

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
| `paths.entry`, `components`, `styleInputs`, `foundations` | 공개 API와 컴포넌트, 활성 스타일 입력, 디자인 원칙을 찾습니다. |
| `paths.site`, `routes`, `pages`, `apiCheck` | 예제와 페이지 등록, API 검사 위치를 찾습니다. |
| `paths.componentGuide`, `excludedStyles`, `docsGuide`, `consumerGuide`, `testing`, `commitGuide` | 각 작업에서 참조할 프로젝트 지침을 연결합니다. |
| `commands` | 빌드와 검사 명령을 기록합니다. 조회 도구가 명령을 실행하지 않습니다. |

## 외부 앱에서 사용

[ds-use 폴더](../../.agents/skills/ds-use/) 전체를 앱의 `.agents/skills/ds-use/` 또는 `.claude/skills/ds-use/`로 복사합니다. 이 스킬은 단독으로 사용할 수 있습니다.

Node 앱에서는 다음처럼 실제 설치된 패키지의 버전과 공개 경로를 확인할 수 있습니다. 마지막 인수는 기준 앱 디렉터리입니다.

```sh
node .agents/skills/ds-use/scripts/inspect-package.mjs @idenflu/idf-ui-react .
```

도구는 지정한 앱부터 상위 폴더까지 가장 가까운 `node_modules`의 설치 정보를 읽습니다. PnP 또는 번들러 별칭을 사용한다면 앱의 실제 모듈 해석 결과도 확인합니다.
