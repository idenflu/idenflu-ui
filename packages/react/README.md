# @idenflu/idf-ui-react

Idenflu UI 디자인 시스템의 React 컴포넌트와 스타일입니다. React와 React DOM 18.3.1 이상 또는 19가 필요합니다.

- [문서 사이트](https://idenflu.github.io/idenflu-ui/#/overview): 컴포넌트 예제, API 표, [설치와 테마 안내](https://idenflu.github.io/idenflu-ui/#/installation)
- [변경 이력](https://github.com/idenflu/idenflu-ui/blob/release/CHANGELOG.md)과 [Releases](https://github.com/idenflu/idenflu-ui/releases): 버전별 추가·수정·호환성 변경
- [이슈](https://github.com/idenflu/idenflu-ui/issues): 버그 신고와 개선 제안

## 라이선스

이 패키지의 자체 제작 소프트웨어는 [MIT 라이선스](https://github.com/idenflu/idenflu-ui/blob/main/LICENSE)에 따라 상업적 용도를 포함해 사용할 수 있습니다. 소프트웨어의 복사본이나 상당 부분을 배포할 때 저작권 표시와 라이선스 문구를 포함해야 합니다. 함께 제공되는 서드파티 자료에는 각각의 라이선스가 적용됩니다.

## 설치

패키지는 GitHub Packages에 게시합니다. 프로젝트의 `.npmrc`에 `@idenflu` 범위의 레지스트리를 지정하고, `read:packages` 권한이 있는 **개인 액세스 토큰(classic)**으로 로그인한 뒤 설치합니다. 공개 패키지도 인증이 필요합니다.

```ini
@idenflu:registry=https://npm.pkg.github.com
```

```sh
npm login --scope=@idenflu --registry=https://npm.pkg.github.com --auth-type=legacy
npm install @idenflu/idf-ui-react
```

토큰 발급과 인증 정보 관리, CI·Docker 인증, 요구 사항은 [Installation](https://idenflu.github.io/idenflu-ui/#/installation?section=installation-auth-title)을 확인합니다.

### `@idenflu/mono-react`에서 전환

0.16.1까지 `@idenflu/mono-react`로 게시한 패키지는 0.17.0부터 `@idenflu/idf-ui-react`로 게시합니다. 패키지 이름 외의 호환성 변경은 없으며 컴포넌트, CSS 클래스와 변수, `/icons`·`/styles.css` 같은 하위 경로는 그대로 사용합니다. `.npmrc`의 `@idenflu` 범위 설정과 인증도 바꾸지 않습니다.

```sh
npm uninstall @idenflu/mono-react
npm install @idenflu/idf-ui-react
```

소스의 import와 CSS 경로에서 패키지 이름만 바꿉니다.

```diff
-import { Button } from "@idenflu/mono-react";
-import "@idenflu/mono-react/styles.css";
+import { Button } from "@idenflu/idf-ui-react";
+import "@idenflu/idf-ui-react/styles.css";
```

번들러 별칭, 의존성 사전 번들링, 테스트의 모듈 매핑처럼 설정 파일에 적힌 이전 이름도 함께 바꿉니다. 바꾼 뒤 저장소에서 `@idenflu/mono-react`를 검색해 남은 곳이 없는지 확인합니다. 버전별 추가·수정 내용은 [GitHub Releases](https://github.com/idenflu/idenflu-ui/releases)에서 확인합니다.

## 사용

앱 진입점에서 `@idenflu/idf-ui-react/styles.css`를 한 번 불러옵니다. 이 파일에는 컴포넌트 스타일, 공통 색상·간격 변수, 폰트가 들어 있습니다. 브라우저 기본 스타일을 정규화하려면 선택 사항인 `normalize.css`를 그보다 먼저 불러옵니다. `SearchIcon` 같은 개별 아이콘 컴포넌트는 `@idenflu/idf-ui-react/icons`에서 가져옵니다.

```tsx
import '@idenflu/idf-ui-react/normalize.css'; // 선택 사항
import '@idenflu/idf-ui-react/styles.css';
import { Button, TextField } from '@idenflu/idf-ui-react';

export function Example() {
  return (
    <div>
      <TextField label="프로젝트 이름" defaultValue="idenflu" />
      <Button>저장</Button>
    </div>
  );
}
```

`base.css`, `tokens.css`, `fields.css`, `theme.css`, `reset.css`는 0.18.0에서 제거했으므로 import를 지웁니다. `--radius-control`, `--focus-on-light` 등 이전 CSS 변수 이름은 [CSS 변수 전환](https://github.com/idenflu/idenflu-ui/blob/main/docs/migrations/css-variables.md)에서 확인합니다. 디자인 시스템 구조 개편에 따른 변수와 아이콘 전환은 [디자인 시스템 전환](https://github.com/idenflu/idenflu-ui/blob/main/docs/migrations/design-system.md)을 참고합니다. 문서 사이트의 레이아웃과 예시 CSS, 워크스페이스 로고 등 샘플 에셋은 패키지에 포함하지 않습니다.

- 다크 테마, `color-scheme`, Next.js 서버 렌더링, `LocaleProvider`·`ToastProvider` 설정: [Installation](https://idenflu.github.io/idenflu-ui/#/installation?section=installation-theme-title)
- 공개 CSS 변수와 `classNames`로 스타일 조정: [테마와 스타일 조정](https://github.com/idenflu/idenflu-ui/blob/main/docs/guides/consumer-guide.md#테마와-스타일-조정)
- 캔버스·차트처럼 CSS 변수를 읽기 어려운 코드에서 `@idenflu/idf-ui-react/tokens.json`으로 라이트·다크 색상과 간격·글자 기본값 읽기: [캔버스와 차트에서 토큰 읽기](https://github.com/idenflu/idenflu-ui/blob/main/docs/guides/consumer-guide.md#캔버스와-차트에서-토큰-읽기)

## 컴포넌트

- 버튼: `Button`, `ButtonLink`, `IconButton`, `ButtonGroup`, `SplitButton`, `Link`
- 입력: `TextField`, `TextArea`, `NumberField`, `ColorPicker`, `DatePicker`, `DateRangePicker`, `TimePicker`, `DateTimePicker`, `DateTimeRangePicker`, `Slider`, `FileUpload`
- 선택: `Select`, `SearchSelect`, `MultiSelect`, `TreeSelect`, `Checkbox`, `Radio`, `Switch`, `CheckboxGroup`, `RadioGroup`, `Segmented`, `Chip`, `FilterBar`
- 타이포그래피: `Heading`, `Text`, `Caption`
- 탐색과 정보: `CommandPalette`, `Tabs`, `Tree`, `TreeGrid`, `Timeline`, `Accordion`, `List`, `SelectableList`, `DescriptionList`, `Table`, `DataGrid`, `Pagination`, `Stepper`, `Card`, `Avatar`, `Divider`, `CodeBlock`
- 레이아웃: `Box`, `Splitter`, `Grid` · [이전 버전에서 옮기기](https://github.com/idenflu/idenflu-ui/blob/main/docs/migrations/grid.md)
- 피드백과 오버레이: `Badge`, `Alert`, `Progress`, `Spinner`(`RingSpinner`, `DualRingSpinner`, `DotsSpinner`, `BarsSpinner`), `Skeleton`, `EmptyState`, `Dialog`, `ConfirmDialog`, `Drawer`, `ImageViewer`, `Toast`, `Tooltip`, `Popover`, `DropdownMenu`, `Slides`
- 데이터 시각화(개발 중): `BarChart`, `LineChart`, `ComboChart`, `Sparkline`, `ProportionBar`, `PieChart`, `WaterfallChart`, `GaugeChart`, `ChartMarker` · 속성 이름과 기본 스타일이 바뀔 수 있습니다.
- 업무 도구(실험): `KanbanBoard`, `GanttChart`, `TransferList`, `RichTextEditor` · 속성 이름과 기본 스타일이 바뀔 수 있습니다.
- 데이터 상태: `DataState`, `useDataState` (로딩·실패·빈 목록·검색 결과 없음·정상 목록)
- 설정: `LocaleProvider`

컴포넌트별 속성·값·이벤트·키보드 동작과 실행 예제는 [문서 사이트](https://idenflu.github.io/idenflu-ui/#/overview)의 각 컴포넌트 문서에 있습니다. API 표는 공개 타입 선언과 대조해 검사합니다. 여러 컴포넌트에 공통인 API 규칙과 컴포넌트별 문서 위치는 [React 컴포넌트 참조](https://github.com/idenflu/idenflu-ui/blob/main/docs/reference/react-components.md)를 확인합니다.

## 아이콘

정해진 아이콘은 개별 SVG 컴포넌트로 가져옵니다.

```tsx
import { PlusIcon } from '@idenflu/idf-ui-react/icons';

<PlusIcon />
```

이름 목록과 타입은 `@idenflu/idf-ui-react/icons/names`, 실행 중 이름을 선택하는 `Icon`은 `@idenflu/idf-ui-react/icons/dynamic`에서 가져옵니다. 아이콘의 ref는 `SVGSVGElement`를 가리킵니다. 의미를 전달하는 아이콘에는 `label`을 지정하고, 장식용은 생략합니다. 아이콘만 있는 버튼에는 `IconButton`의 `label`로 동작 이름을 지정합니다. 자세한 내용은 [React 아이콘 참조](https://github.com/idenflu/idenflu-ui/blob/main/docs/reference/icons.md)를 확인합니다.

## 에이전트 스킬

패키지에는 앱에서 이 디자인 시스템으로 화면을 만들 때 쓰는 `ds-use` 스킬이 `skills/ds-use/`에 들어 있습니다. 앱 저장소 루트에서 설치된 패키지의 스킬 폴더를 Claude Code(`.claude/skills/`)와 Codex(`.agents/skills/`)에 연결합니다.

```sh
mkdir -p .claude/skills .agents/skills
ln -s ../../node_modules/@idenflu/idf-ui-react/skills/ds-use .claude/skills/ds-use
ln -s ../../node_modules/@idenflu/idf-ui-react/skills/ds-use .agents/skills/ds-use
```

두 링크를 앱 저장소에 커밋하면 패키지를 설치하거나 업데이트할 때 스킬도 설치한 버전으로 바뀝니다. 설치 전에는 링크 대상이 없어 스킬이 보이지 않습니다. `node_modules`가 앱 폴더보다 위에 있는 워크스페이스에서는 링크 경로의 `../` 수를 맞춥니다. 심볼릭 링크를 쓸 수 없는 Windows 환경이나 `node_modules`가 없는 Yarn PnP에서는 폴더를 복사하고, 패키지를 업데이트할 때 다시 복사합니다.

## 문서와 개발

컴포넌트 구현과 CSS는 `src/components/<component>/`, 공통 토큰·폰트·기본 스타일·선택적 초기화는 `src/styles/`, 내부 공통 훅·타입은 `src/shared/`에서 관리합니다. 결합 순서는 `scripts/styles.mjs`에 명시하며 빌드 시 누락된 CSS·토큰·에셋을 검사합니다. 문서용 도구·검사·예제는 저장소의 `site/`에서 관리합니다. 이 폴더의 `npm run build`·`npm run typecheck`·`npm test`는 라이브러리만 대상으로 하며 문서 사이트 소스를 읽지 않습니다. 문서 명령은 저장소 루트에서 `npm run site:build`·`npm run site:check`·`npm run test:site`·`npm run example:build`로 실행합니다.

- [스타일 조정과 HTML 구현 마이그레이션](https://github.com/idenflu/idenflu-ui/blob/main/docs/guides/consumer-guide.md)
- [문서 사이트와 실행 가능한 예제](https://github.com/idenflu/idenflu-ui/blob/main/docs/guides/site-guide.md)
- [로컬 개발과 예제 빌드](https://github.com/idenflu/idenflu-ui/blob/main/docs/development/local-development.md)
- [검사 명령과 검증 기준](https://github.com/idenflu/idenflu-ui/blob/main/docs/development/testing.md)
- [GitHub Pages 배포와 React 패키지 게시](https://github.com/idenflu/idenflu-ui/blob/main/docs/development/deployment.md)
