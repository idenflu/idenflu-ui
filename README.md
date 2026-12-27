# Idenflu UI

[![Deploy GitHub Pages](https://github.com/idenflu/idenflu-ui/actions/workflows/pages.yml/badge.svg)](https://github.com/idenflu/idenflu-ui/actions/workflows/pages.yml)
[![Design system quality](https://github.com/idenflu/idenflu-ui/actions/workflows/quality.yml/badge.svg)](https://github.com/idenflu/idenflu-ui/actions/workflows/quality.yml)
[![Publish React package](https://github.com/idenflu/idenflu-ui/actions/workflows/publish-react.yml/badge.svg)](https://github.com/idenflu/idenflu-ui/actions/workflows/publish-react.yml)

idenflu의 디자인 시스템 **Idenflu UI**와 문서 사이트를 관리하는 저장소입니다. React 구현은 [`@idenflu/idf-ui-react`](packages/react/README.md) 패키지로 제공합니다.

[문서](https://idenflu.github.io/idenflu-ui/#/overview) · [설치](https://idenflu.github.io/idenflu-ui/#/installation) · [최신 릴리스](https://github.com/idenflu/idenflu-ui/releases/latest)

## 앱에 적용하기

`@idenflu/idf-ui-react`는 GitHub Packages에 게시합니다. 공개 패키지도 `read:packages` 권한이 있는 토큰으로 인증해야 설치할 수 있습니다. 레지스트리·인증·설치 명령, 스타일 불러오기, 테마와 Provider 설정은 [문서 사이트의 Installation](https://idenflu.github.io/idenflu-ui/#/installation)을 따릅니다.

CSS 변수와 `classNames`로 스타일을 조정하는 방법과 이전 HTML API 전환은 [프로젝트 적용 가이드](docs/guides/consumer-guide.md)를 확인합니다.

## 로컬 개발

이 저장소에서 컴포넌트나 문서를 개발할 때의 절차입니다. Node.js 22.22.2 이상인 22.x, 24.15 이상인 24.x 또는 26 이상에서 저장소 루트의 명령을 실행합니다. CI와 같은 버전은 `.nvmrc`에 있습니다.

```sh
npm ci
npm --prefix packages/react ci
npm run dev
```

| 화면 | 로컬 주소 |
| --- | --- |
| 문서 | `http://127.0.0.1:4173/#/overview` |

Vite 개발 서버는 컴포넌트·문서·CSS 변경을 브라우저에 자동으로 반영하고, 패키지와 문서의 타입 오류를 터미널에 표시합니다. 독립 React 예제는 [로컬 개발 안내](docs/development/local-development.md)에서 확인합니다.

## 검사와 빌드

| 명령 | 용도 |
| --- | --- |
| `npm run check` | 패키지 CSS 입력, 토큰·에셋 경로, 생성 문서의 일치 여부를 정적으로 검사합니다. |
| `npm test` | 저장소 도구, 화면 조정, 시각 예제 타입을 Node로 검사합니다. |
| `npm run test:site` | 문서 경로, API 표, 복사 예제를 Node로 검사합니다. |
| `npm run test:package` | 실제 `npm pack` 결과를 임시 앱에 설치해 ESM·CJS, CSS·폰트, SSR·hydration, 번들 크기를 검사합니다. |
| `npm run test:browser` | Playwright로 라이트·다크·320px 브라우저 회귀를 검사합니다. |
| `npm run build` | `dist/`에 React 문서 사이트를 생성합니다. |

전체 검사 순서, 브라우저 환경과 `dev`·`main`의 품질 CI 범위는 [검사 안내](docs/development/testing.md)를 따릅니다. 검사 책임과 검증 기록은 [QA 안내](docs/qa/overview.md)에 정리합니다.

## 배포

| 대상 | 실행 방식 | 워크플로 |
| --- | --- | --- |
| 문서 사이트 | `main` 품질 검사 성공 시 자동 | [Deploy GitHub Pages](https://github.com/idenflu/idenflu-ui/actions/workflows/pages.yml) |
| React 패키지 | 필요할 때 수동 실행 | [Publish React package](https://github.com/idenflu/idenflu-ui/actions/workflows/publish-react.yml) |

### 문서 사이트

`dev`의 변경을 `main`에 반영하고 품질 검사가 성공하면 [Deploy GitHub Pages](https://github.com/idenflu/idenflu-ui/actions/workflows/pages.yml)가 자동으로 실행됩니다. Pages 설정과 수동 실행은 [GitHub Pages 배포 안내](docs/development/deployment.md#github-pages-배포)를 따릅니다.

### React 패키지

전체 검사가 필요하면 **Actions → [Full checks](.github/workflows/full-checks.yml) → Run workflow**에서 먼저 실행합니다. 패키지 게시와 별개로 동작합니다.

다음 순서로 게시합니다.

1. 게시할 `main` 커밋의 [Design system quality](https://github.com/idenflu/idenflu-ui/actions/workflows/quality.yml) 성공을 확인합니다.
2. [Publish React package](https://github.com/idenflu/idenflu-ui/actions/workflows/publish-react.yml) → **Run workflow**에서 `main`과 버전 유형을 선택해 실행합니다. 기본값 `auto`는 커밋으로 정한 최소 유형을 사용하고, 그보다 낮은 유형은 게시 전에 거부합니다.
3. 실행 요약에서 패키지·태그·GitHub Release를 확인하고, 후속 Pages 배포가 끝나면 문서 사이트 하단 버전을 확인합니다.

| 버전 유형 | 선택 기준 | 직전 버전이 0.16.1인 경우 |
| --- | --- | --- |
| `auto` | `packages/react/`를 바꾼 커밋으로 정한 최소 유형 | 아래 중 하나 |
| `patch` | 하위 호환 버그 수정·스타일 보정 | 0.16.2 |
| `minor` | 하위 호환 기능·컴포넌트 추가 | 0.17.0 |
| `major` | 기존 사용 방식과 호환되지 않는 API 변경. 0.x 기간에는 `minor`도 허용 | 1.0.0 |

CI가 버전과 CHANGELOG를 갱신하고, 동일한 배포 파일을 React 18·19 앱에서 검증한 뒤 GitHub Packages에 게시합니다. 버전과 게시 기록은 `release` 브랜치에서 관리합니다. 개발자가 버전 파일을 직접 고치거나 `release`를 `main`·`dev`에 역병합할 필요가 없습니다.

권한·보호 규칙과 실패 복구는 [React 패키지 게시 안내](docs/development/deployment.md#react-패키지-게시)에서 관리합니다.

## 저장소 구조와 관련 문서

| 경로 | 역할 |
| --- | --- |
| `packages/` | 프레임워크별 구현 패키지입니다. 프레임워크 이름을 폴더 이름으로 쓰며, 현재 `react/`가 `@idenflu/idf-ui-react`를 제공합니다. |
| `site/` | 문서 사이트 소스입니다. 사이트 진입점은 루트 `index.html`이며, 문서 소스는 패키지 안에 두지 않습니다. |
| `docs/` | 사용 가이드, API 참조, 개발·배포, QA, 조사·전환 기록입니다. |
| `scripts/` | 개발 서버, 검사, 배포 빌드 도구입니다. |
| `tests/` | 저장소 도구, 공개 스타일, 설치와 시각 회귀 검사입니다. |

상세 경로와 생성물 규칙은 [파일 구성](docs/development/local-development.md#파일-구성)을 확인합니다.

| 목적 | 문서 |
| --- | --- |
| 전체 문서 목록과 작성 기준 | [문서 안내](docs/README.md) |
| 문서 탐색·검색·테마와 화면 조정 | [문서 사이트 가이드](docs/guides/site-guide.md) |
| 컴포넌트별 실행 예제 | [Idenflu UI 문서 개요](https://idenflu.github.io/idenflu-ui/#/overview) · [DateTimePicker](https://idenflu.github.io/idenflu-ui/#/components/datetime-picker) |
| 컴포넌트 속성·값·이벤트 | 문서 사이트의 컴포넌트별 API 표 · [공통 규칙과 문서 위치](docs/reference/react-components.md) |
| 변경·리뷰·호환성 기준 | [기여 안내](CONTRIBUTING.md) |
| 변경 이력 | [전체 변경 이력](https://github.com/idenflu/idenflu-ui/blob/release/CHANGELOG.md) · [패키지 릴리스](https://github.com/idenflu/idenflu-ui/releases) |

## 라이선스

이 프로젝트의 자체 제작 소프트웨어는 [MIT 라이선스](LICENSE)에 따라 상업적 용도를 포함해 사용할 수 있습니다. 소프트웨어의 복사본이나 상당 부분을 배포할 때 저작권 표시와 라이선스 문구를 포함해야 합니다. 폰트, 아이콘 등 서드파티 자료에는 각각의 라이선스가 적용됩니다.

번들에 포함된 라이브러리의 고지는 React 패키지의 `dist/THIRD_PARTY_NOTICES.txt`와 문서 사이트 배포물의 `docs-dist/THIRD_PARTY_NOTICES.txt`에 제공합니다. 폰트·아이콘의 라이선스와 출처 문서는 해당 에셋 폴더에 함께 배포합니다.
