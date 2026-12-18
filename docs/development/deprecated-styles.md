# 제거한 스타일 산출물

`base.css`, `fields.css`, `reset.css`, `theme.css`, `tokens.css`는 0.18.0에서 소스와 공개 경로(`@idenflu/idf-ui-react/<파일>`)를 모두 제거했습니다. 패키지가 공개하는 CSS는 `styles.css`와 선택 사항인 `normalize.css`뿐입니다. 공개 CSS 목록은 [스타일 빌드 입력](../../packages/react/scripts/styles.mjs)의 `componentStyles`(`styles.css`)와 `documentStyleFiles`가 정합니다.

| 제거한 경로 | 대체 |
| --- | --- |
| `base.css` | `styles.css`. 컴포넌트 루트의 글꼴과 상자 모델은 `shared.css`에 있습니다. |
| `fields.css` | `styles.css`의 필드 스타일(`src/components/field/field.css`) |
| `reset.css` | 필요하면 `normalize.css`를 `styles.css`보다 먼저 불러오고, 문서 글꼴·여백·링크 기본값은 앱 CSS에 둡니다. |
| `theme.css` | `styles.css`. 강제 색상 모드 대응은 각 컴포넌트 CSS에 있습니다. |
| `tokens.css` | `styles.css`의 공개 토큰. 이전 변수 이름은 [CSS 변수 전환](../migrations/css-variables.md)을 따릅니다. |

## 개발 시 참조

컴포넌트 CSS와 공통 값은 아래만 참조합니다.

- `packages/react/src/styles/colors.css`
- `packages/react/src/styles/space.css`
- `packages/react/src/styles/fonts.css`
- `packages/react/src/styles/shared.css`
- `packages/react/src/components/` 아래 해당 컴포넌트 CSS

제거한 파일을 다시 만들거나 이전 셀렉터·수치를 되살리지 않습니다. 새 변수와 크기 규칙은 컴포넌트 CSS 또는 `styles.css` 입력에 둡니다. 공개 CSS 진입점을 새로 추가할 때는 `documentStyleFiles`와 패키지 `exports`에 함께 등록합니다.

설치 문서와 문서 사이트 예제는 `@idenflu/idf-ui-react/styles.css`를 사용합니다.

- [프로젝트 적용](../guides/consumer-guide.md)
- [패키지 README](../../packages/react/README.md)
