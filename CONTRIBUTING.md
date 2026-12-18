# 변경과 릴리스 기준

## 변경 전

패키지 폴더는 `packages/<framework>/` 규칙을 사용합니다. React 구현은 `packages/react/`에서 관리합니다. 다른 웹 프레임워크 구현은 별도 패키지로 추가하고, 공통 코드가 실제로 생기기 전에는 공유 패키지를 만들지 않습니다.

유사 컴포넌트와 `packages/react/src/styles/`의 `colors.css`, `space.css`, `fonts.css`, `shared.css`를 먼저 확인합니다. 색·높이·간격을 신규 파일에 중복 정의하지 않습니다. primitive 색상 → semantic 역할 → component 변수 순서를 사용하고 기존 공개 변수명을 유지합니다. `base.css`, `fields.css`, `reset.css`, `theme.css`, `tokens.css`는 0.18.0에서 제거했으며 대체 기준은 [제거한 스타일](docs/development/deprecated-styles.md)을 따릅니다.

React 컴포넌트는 `packages/react/src/`, 문서 예시는 `site/`에서 변경합니다. 문서 경로·메뉴 순서는 같은 폴더의 `routes.json`에서 관리합니다. 컴포넌트 구현·CSS는 `packages/react/src/components/`, 공통 토큰·폰트 선언·초기화는 `packages/react/src/styles/`, 패키지 폰트(PretendardVariable)·아이콘 에셋 원본은 `packages/react/assets/`, 문서 전용 CSS·샘플 에셋은 문서 사이트 폴더의 `styles/`·`assets/`에서 변경합니다. 생성된 `docs-dist/`·`assets/`는 직접 수정하지 않습니다.

문서 사이트는 컴포넌트를 공개 `@idenflu/idf-ui-react` 경로로 가져옵니다. 화면과 예제는 빌드한 공개 JS·타입·에셋을 사용하며 컴포넌트 내부 helper를 직접 가져오지 않습니다. 컴포넌트 동작은 React 상태와 콜백으로 구현합니다. 문서 id를 필수로 참조하거나 데모 데이터·서버 요청을 공통 컴포넌트에 넣지 않습니다. 이벤트·타이머·observer는 React effect의 cleanup에서 정리합니다.

## 리뷰와 검증

1. [로컬 개발 안내](docs/development/local-development.md)에 따라 의존성을 설치하고, [검사 안내](docs/development/testing.md)의 정적·단위·타입·빌드 검사를 통과시킵니다.
2. 기본·문서 사이트 브라우저 회귀를 실행합니다. 환경 태그와 분할 실행은 [브라우저 검사 기준](docs/development/testing.md#브라우저-환경-선택), 검사 책임·변경별 확인 사항은 [QA 안내](docs/qa/overview.md)를 따릅니다.
3. 기능 변경에는 사용자 영향을 드러내는 회귀 시나리오를 추가합니다. `packages/react/tests/`에서 단독 사용과 다중 인스턴스의 상태·이벤트·unmount 정리를 확인합니다. 문서·업무 예제 검사는 `site/tests/`에 두고 `npm run test:site`로 실행합니다.
4. 포커스·키보드·기본/hover/selected/disabled/readonly/error/loading/empty 중 해당 상태를 확인합니다. reduced-motion·forced-colors·긴 라벨·좁은 화면을 포함합니다.
5. 해당 컴포넌트의 적용 가이드·코드·값/이벤트 계약을 갱신합니다. 변경 이력은 커밋에서 생성하므로 사용자에게 미치는 영향을 제목에 적습니다.

브라우저 자동화는 전체 접근성 적합성을 증명하지 않습니다. 키보드 계약이 바뀌면 VoiceOver/NVDA 등 실제 보조기기로 별도 확인하고, 검증하지 못한 범위를 기록합니다. 기본 보더처럼 의미 없는 장식 선에 본문 대비 기준을 일괄 적용하지 않습니다. 구체 기준은 [텍스트 대비](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [비텍스트 대비](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [APG 패턴](https://www.w3.org/WAI/ARIA/apg/patterns/)을 참고합니다.

## 배포와 호환성

- 배포 단위는 `dist/` 전체입니다. React 문서·CSS·테마·설정 파일은 `manifest.json`에서 확인합니다. 재사용 컴포넌트는 `@idenflu/idf-ui-react` 패키지로 배포합니다.
- 동일 소스에서 동일 해시를 생성합니다. 빌드 결과 파일을 직접 수정하거나 `?v=`를 수작업으로 갱신해 릴리스하지 않습니다.
- 토큰·클래스·속성·값 타입·이벤트 이름/shape·키보드 동작은 소비 계약입니다. 삭제·의미 변경은 breaking change로 기록하고 마이그레이션 예제를 제공합니다.
- 기능 추가는 minor, 호환 가능한 오류 수정은 patch를 올립니다. 0.x 기간에도 기존 소비자를 임의로 깨지 않습니다. 게시 워크플로는 변경 이력에 들어갈 커밋으로 최소 유형을 정하고 더 낮은 선택을 거부합니다. 0.x 기간의 호환성 변경은 minor 이상입니다.
- `dev`에서 개발하고 검증 대상을 `main`에 반영합니다. `release`는 게시 워크플로 전용입니다. 직접 푸시하거나 개발 브랜치에 역병합하지 않습니다. 버전 파일과 미배포 변경 이력은 수동으로 준비할 필요가 없습니다.
- `feat`는 추가, `fix`는 수정, `docs`는 문서로 분류됩니다. 호환성이 깨지면 커밋 본문에 `BREAKING CHANGE: 변경 내용과 전환 방법`을 기록하세요. `packages/react/`의 파일을 바꾼 커밋만 들어가며 `packages/react/tests/`만 바꾼 커밋, 병합 커밋과 릴리스 준비·기록 커밋은 제외됩니다.
- 대상 `main` 커밋의 품질 검사가 성공하면 **Publish React package → Run workflow**에서 `main`을 선택하고, 버전 유형은 기본값 `auto`를 쓰거나 더 높은 유형을 선택합니다. 미완료 게시가 있으면 같은 워크플로로 복구한 뒤 새 릴리스를 시작합니다.
- [Dependabot](.github/dependabot.yml)은 매주 월요일 루트·`packages/react`의 npm 의존성과 GitHub Actions 업데이트를 `dev` 대상 PR로 엽니다. minor·patch는 개발·런타임 의존성별로 묶고 major는 따로 엽니다. 설정은 `main`에 반영된 뒤 적용됩니다. `packages/react/`를 바꾸는 PR은 변경 이력에 들어가므로 squash 병합할 때 제목을 `type(scope): 한국어 현재형`으로 고칩니다.
- 저장소 관리자는 `release`와 패키지 태그의 직접 변경을 제한하고 게시 작업에만 필요한 쓰기 권한을 부여합니다. [권한 설정과 실패 복구](docs/development/deployment.md#권한과-보호-규칙)를 확인하세요.
- `dev`·`main` 푸시와 두 브랜치를 대상으로 한 PR에서 [품질 CI](docs/development/testing.md#품질-ci)가 타입·단위·문서 검사와 Chromium 핵심 검사를 실행합니다. Pages는 `main`의 품질 CI가 성공한 뒤 문서 사이트를 빌드·배포합니다. 패키지 게시 시에는 같은 커밋의 품질 검사 결과를 재사용하고, 격리 빌드한 파일을 React 18·19 앱에서 검증합니다.

구체적인 Pages 설정·브랜치 반영·패키지 게시 절차는 [배포 안내](docs/development/deployment.md), 문서 위치와 작성 기준은 [문서 안내](docs/README.md)를 확인합니다.
