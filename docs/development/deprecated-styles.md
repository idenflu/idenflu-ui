# Deprecated 스타일 산출물

`base.css`, `fields.css`, `reset.css`, `theme.css`, `tokens.css`는 제거 예정입니다. 패키지 빌드는 이 파일을 `styles.css`에 넣지 않고 `dist/`의 개별 파일로 복사합니다. 새 컴포넌트와 토큰 작업의 참조 대상에서는 제외합니다.

## 산출물

| 소스 | 공개 경로 | 역할 |
| --- | --- | --- |
| `packages/react/src/styles/base.css` | `@idenflu/idf-ui-react/base.css` | 기존 컴포넌트 루트의 공통 기본 스타일 |
| `packages/react/src/styles/fields.css` | `@idenflu/idf-ui-react/fields.css` | 기존 폼 필드 공통 스타일. 문서와 대화에서는 field.css로도 부릅니다. |
| `packages/react/src/styles/reset.css` | `@idenflu/idf-ui-react/reset.css` | 선택적 문서 기본값 |
| `packages/react/src/styles/theme.css` | `@idenflu/idf-ui-react/theme.css` | 운영체제 고대비 색 재정의 |
| `packages/react/src/styles/tokens.css` | `@idenflu/idf-ui-react/tokens.css` | 전환 기간의 색·크기·타이포그래피 변수 |

목록과 복사 순서는 `packages/react/scripts/styles.mjs`의 `deprecatedStyleArtifacts`가 담당합니다. `componentStyleAddons`와 `documentStyleFiles`는 기존 빌드·개발 서버가 같은 경로를 계속 읽도록 이 목록을 가리킵니다.

`src/components/field/field.css`는 현재 필드 컴포넌트 스타일이며 `styles.css`에 포함됩니다. 위 표의 `fields.css`와 다른 파일입니다.

## 개발 시 참조

컴포넌트 CSS와 공통 값은 아래만 참조합니다.

- `packages/react/src/styles/colors.css`
- `packages/react/src/styles/space.css`
- `packages/react/src/styles/fonts.css`
- `packages/react/src/styles/shared.css`
- `packages/react/src/components/` 아래 해당 컴포넌트 CSS

위 deprecated 파일에서 셀렉터나 수치를 복사하지 않습니다. 새 변수와 크기 규칙은 컴포넌트 CSS 또는 현재 `styles.css` 입력에 둡니다. 소비 앱이 이미 쓰는 공개 경로는 제거 전까지 유지하며, `styles.css`로 합치거나 경로를 바꾸지 않습니다. 이 파일은 수정·발행·호환 점검을 명시적으로 요청받았을 때만 엽니다.

설치 문서와 Studio 예제는 `@idenflu/idf-ui-react/styles.css`를 사용합니다.

- [프로젝트 적용](../guides/consumer-guide.md)
- [패키지 README](../../packages/react/README.md)

React 참조의 기본 색상 표는 `styles.css`의 색상 입력에서 생성합니다. 색상 표 동기화 도구는 별도 호환 표를 만들 때만 `tokens.css`를 읽으며, 두 표는 `npm run docs:tokens`로 갱신합니다. 컴포넌트 구현을 위해 이 파일을 열지 않습니다.
