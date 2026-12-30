# 문서 안내

프로젝트 시작은 [저장소 README](../README.md), 패키지 설치·스타일·테마 설정은 [문서 사이트의 Installation](https://idenflu.github.io/idenflu-ui/#/installation)을 확인합니다. 이 폴더는 상세 문서를 용도별로 모읍니다.

## 사용 가이드 · `guides/`

| 문서 | 용도 |
| --- | --- |
| [프로젝트 적용](guides/consumer-guide.md) | CSS 변수·`classNames` 스타일 조정, 폼 연결, 이전 HTML API에서 전환 |
| [브랜드 테마](guides/brand-themes.md) | 테마 편집기의 상태별 대비·저장·비교, 영역별 테마 CSS 생성 |
| [토큰 변경 영향 확인](guides/design-tokens-explorer.md) | 토큰과 컴포넌트의 참조 관계, 바꿀 때 영향받는 범위 |
| [문서 사이트](guides/site-guide.md) | 문서 탐색·검색, 테마와 화면 조정 사용 |
| [디자인 시스템 스킬](guides/design-system-skills.md) | 업무 화면 패턴·토큰 설계, 시각 평가·시안, 구현·검수·문서·앱 적용, GitHub 이슈 관리 |

## API 참조 · `reference/`

| 문서 | 용도 |
| --- | --- |
| [React 컴포넌트](reference/react-components.md) | 컴포넌트별 사이트 문서 위치, 공통 API 규칙, 색·단계 토큰 기본값 |
| [공개 상태 속성](reference/public-states.md) | 요소별 상태 이름, 값과 생략 조건 |
| [차트 설계 결정](reference/charts.md) | 개발 중인 차트 14종의 분류, 시안 비교, 표시 기준과 후속 작업 |
| [아이콘](reference/icons.md) | 공개 이름·분류·표현·접근성·사용 예제 |
| [디자인 철학과 원칙](reference/design-principles.md) | 업무 화면의 여섯 가지 설계 원칙과 기본값을 정한 이유 |
| [아이콘 디자인 원칙](reference/icon-design-principles.md) | Outline 아이콘의 형태·그리드·공간 기준 |

## 개발과 운영 · `development/`

| 문서 | 용도 |
| --- | --- |
| [로컬 개발](development/local-development.md) | 의존성·개발 서버·로컬 예제·소스 파일 구성 |
| [문서 사이트 컴포넌트 문서](development/component-documentation.md) | 페이지 구성·예제·조합 편집기·API 표의 작성 기준 |
| [컴포넌트 클래스와 CSS](development/component-styles.md) | 클래스 이름·속성 조합·상태 선택자와 CSS 작성 기준 |
| [GitHub 이슈 관리](development/issue-management.md) | 이슈 양식, 유형·라벨·우선순위·작업 규모, 검토와 상태 전환 |
| [제거한 스타일](development/deprecated-styles.md) | 0.18.0에서 제거한 단독 CSS와 대체 참조 |
| [검사와 CI](development/testing.md) | 로컬 전체 검사·브라우저 환경 태그·main 핵심 검사와 배포 검증 |
| [배포와 패키지 게시](development/deployment.md) | 정적 빌드·GitHub Pages·React 패키지 게시 |
| [게시본 호환성 보고서](development/release-compatibility.md) | 게시 전 공개 경로·타입·토큰·CSS 변수 비교와 호환성 변경 대조 |
| [커밋 메시지](development/commit-messages.md) | 커밋 제목·본문 형식과 작성 언어 |

## QA · `qa/`

| 문서 | 용도 |
| --- | --- |
| [전체 검증](qa/overview.md) | 검사 책임·변경별 확인 사항·공개 검증 기록 |
| [디자인 시스템 검토](qa/design-system-review.md) | 2026-12-19 화면 검토, 재현한 문제와 개선 우선순위 |
| [DateTimePicker](qa/datetime-picker.md) | 일시 선택기의 검사 범위·재현 명령·검증 한계 |
| [접근성 검토](qa/accessibility.md) | 접근성 결함의 수정 근거, 측정값과 미확인 항목 |
| [상호작용 디자인 검토](qa/interaction-review.md) | 상호작용 대안을 비교해 정한 기준과 이유, 후속 구현 범위 |
| [문서 렌더링과 탐색 성능](qa/document-performance.md) | 문서 사이트의 첫 화면·이동 시간과 긴 문서 지연 렌더링의 보류 근거 |
| [표와 선택 목록의 가상화](qa/virtualization.md) | DataGrid와 SearchSelect의 표시 시간, 렌더링한 요소 수, 가로 이동 시간과 재현 방법 |
| [초기 로딩 비용](qa/initial-load.md) | 표본 앱의 JS, CSS, 글꼴 전송량과 크기 기준, 글꼴 서브셋과 CodeBlock 지연 로드의 보류 근거 |

## 조사와 전환 기록

| 문서 | 용도 |
| --- | --- |
| [아이콘 확장 근거](research/icon-research.md) | 공식 자료·선정 판단·도형 변경의 근거 |
| [DataGrid 기능 범위](research/data-grid.md) | 기능 범위와 접근성 결정에 참고한 공식 문서 |
| [0.24.0에서 업그레이드](migrations/upgrade-from-0.24.md) | 0.24.0 이후 바뀐 동작, 추가한 컴포넌트와 앱에서 확인할 항목 |
| [디자인 시스템 API 전환](migrations/design-system.md) | 변수와 SVG 아이콘 이전, 변환 결과 확인과 복구 |
| [Grid 전환](migrations/grid.md) | `GridItem`을 단일 `Grid`로 바꾸는 방법과 달라진 기본값 |
| [CSS 변수 전환](migrations/css-variables.md) | 대체한 CSS 변수의 새 이름·화면 조정 CSS 복사 변경·새 스타일 API |
| [변경 이력](https://github.com/idenflu/idenflu-ui/blob/release/CHANGELOG.md) | 버전별 사용자 영향과 호환성 변경. `release` 브랜치에서 누적하며, `main`의 [CHANGELOG.md](../CHANGELOG.md)는 0.16.1에서 끝납니다. |

## 문서를 추가하거나 수정할 때

- 루트 `README.md`는 프로젝트 소개·바로가기, 앱 적용과 로컬 개발의 진입점, 검사·배포 요약, 문서 진입점으로 유지합니다. 패키지 게시의 권한·보호 규칙과 실패 복구는 [배포와 패키지 게시](development/deployment.md#react-패키지-게시)에만 둡니다.
- `CONTRIBUTING.md`에는 변경·리뷰·호환성·릴리스 기준을, 상세 명령과 절차는 `development/`에 기록합니다.
- 소비 앱의 설치·인증·스타일 불러오기·테마·Provider 설정은 문서 사이트의 Installation에만 둡니다. 다른 문서는 해당 섹션으로 링크합니다.
- 패키지 `README.md`는 설치 명령·스타일 불러오기의 빠른 시작과 이전 패키지에서의 전환 안내로 유지합니다. 패키지는 `dist/`와 `skills/`만 배포하므로 상세 문서 링크는 GitHub 또는 문서 사이트의 절대 주소를 사용합니다.
- 가이드는 작업 방법, 참조는 공개 API 계약, QA는 검사 범위와 근거, 리서치는 선정 이유, 전환 기록은 이전 구현과 호환 관계를 다룹니다.
- 컴포넌트별 속성·기본값·동작 설명은 문서 사이트의 API 표에만 둡니다. [React 컴포넌트](reference/react-components.md)에는 여러 컴포넌트에 공통인 규칙, 생성한 토큰 표와 사이트 문서 링크만 둡니다.
- 같은 절차를 여러 문서에 복사하지 않고 담당 문서를 링크합니다. 파일을 옮기면 상대 링크·목차 앵커와 GitHub 절대 링크를 함께 갱신합니다.
- 에셋 출처·라이선스는 에셋 폴더에 유지합니다. [아이콘 SOURCE.md](../packages/react/assets/icons/idenflu/SOURCE.md)는 에셋과 함께 배포됩니다.
- 문서 사이트의 실제 페이지·제목·메뉴 순서는 [routes.json](../site/routes.json)을 기준으로 합니다.
