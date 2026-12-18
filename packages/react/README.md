# @idenflu/idf-ui-react

idenflu ui 디자인 시스템의 React 컴포넌트와 스타일입니다. React와 React DOM 18.3.1 또는 19가 필요합니다.

- [문서 사이트](https://idenflu.github.io/idenflu-ui/): 컴포넌트 예제, API 표, 설치와 테마 안내
- [변경 이력](https://github.com/idenflu/idenflu-ui/blob/main/CHANGELOG.md)과 [Releases](https://github.com/idenflu/idenflu-ui/releases): 버전별 추가·수정·호환성 변경
- [이슈](https://github.com/idenflu/idenflu-ui/issues): 버그 신고와 개선 제안

## 라이선스

이 패키지의 자체 제작 소프트웨어는 [MIT 라이선스](https://github.com/idenflu/idenflu-ui/blob/main/LICENSE)에 따라 상업적 용도를 포함해 사용할 수 있습니다. 소프트웨어의 복사본이나 상당 부분을 배포할 때 저작권 표시와 라이선스 문구를 포함해야 합니다. 함께 제공되는 서드파티 자료에는 각각의 라이선스가 적용됩니다.

## 설치

GitHub Packages에서 `@idenflu` 범위를 사용하도록 프로젝트의 `.npmrc`에 설정합니다.

```ini
@idenflu:registry=https://npm.pkg.github.com
```

공개 패키지도 GitHub Packages 인증이 필요합니다. 패키지 접근 권한이 있는 계정에서 **개인 액세스 토큰(classic)**을 만들고 설치에 필요한 최소 `read:packages` 권한을 지정합니다. Fine-grained 토큰은 이 npm 레지스트리 인증에 사용할 수 없습니다. [GitHub Packages 인증 안내](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry)를 참고하세요.

```sh
npm login --scope=@idenflu --registry=https://npm.pkg.github.com --auth-type=legacy
npm install @idenflu/idf-ui-react
```

로그인할 때 Username에는 GitHub 계정명, Password에는 위 토큰을 입력합니다. 인증정보는 개인 `~/.npmrc`에서 관리하고, 프로젝트에 공유하는 `.npmrc`에는 위 레지스트리 범위 설정만 넣습니다. CI에서는 토큰을 저장소 시크릿에 보관하고 환경변수로 전달합니다.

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

앱 진입점에서 `@idenflu/idf-ui-react/styles.css`를 불러옵니다. 이 파일에는 컴포넌트 스타일, 공통 색상·간격 변수, 폰트가 들어 있습니다. 브라우저 기본 스타일을 맞추려면 선택 사항인 `normalize.css`를 그보다 먼저 불러옵니다. `base.css`, `tokens.css`, `fields.css`, `theme.css`, `reset.css`는 0.18.0에서 제거했으므로 import를 지웁니다.

```tsx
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

브라우저 기본 스타일을 정규화하려면 `normalize.css`를 먼저 선택적으로 불러옵니다. modern-normalize를 기반으로 box-sizing, 기본 글꼴, 본문 여백과 폼 요소의 브라우저 차이를 조정합니다.

```tsx
import '@idenflu/idf-ui-react/normalize.css'; // 선택 사항: 앱 전체에 적용
import '@idenflu/idf-ui-react/styles.css';
```

문서 사이트의 레이아웃과 예시 CSS, 워크스페이스 로고 등 샘플 에셋은 패키지에 포함하지 않습니다. 패키지 에셋은 `packages/react/assets/`의 폰트·아이콘과 해당 라이선스만 복사합니다.

### 스타일 조정

앱의 재정의 CSS는 패키지 스타일을 모두 불러온 뒤에 적용합니다. 다크 테마는 문서 루트나 다크로 표시할 영역에 `data-theme="dark"`를 설정하고, 스크롤바 같은 브라우저 UI도 맞추려면 앱 CSS에서 `color-scheme`을 함께 지정합니다([다크 테마 적용](https://github.com/idenflu/idenflu-ui/blob/main/docs/guides/consumer-guide.md#다크-테마-적용)). 패키지는 공개 CSS 변수를 기본값과 함께 읽기만 하므로 `:root`에 지정하면 앱 전체, 상위 요소에 지정하면 그 영역, `className`에 지정하면 해당 컴포넌트에만 적용됩니다. `!important`나 내부 클래스 선택자는 필요하지 않습니다.

```tsx
import '@idenflu/idf-ui-react/styles.css';
import './overrides.css';
```

```css
/* overrides.css */
:root {
  --control-radius: 4px; /* Button·TextField·Select 등 컨트롤 모서리 */
  --focus: #6d28d9;      /* 키보드 포커스 링 */
}

[data-theme="dark"] {
  --focus: #c4b5fd;
}

.compactFilter {
  --control-base-height: 32px; /* 이 영역의 md 높이 */
}

.brandButton {
  --button-bg: #6d28d9;
  --button-bg-hover: #5b21b6;
  --button-bg-pressed: #4c1d95;
  --button-text: #ffffff;
}
```

공통 변수 `--control-radius`, `--focus`, `--control-base-height`, `--font-size-base`, `--line-height-base`, `--space-unit`과 컴포넌트 변수 `--button-*`, 필드 변수 `--field-*`를 제공합니다. `TextField`와 `Select`·`SearchSelect`·`MultiSelect`는 내부 요소에 클래스를 추가하는 `classNames`를 지원합니다. `TextField`의 `className`은 입력, `containerClassName`은 바깥 요소, `Select`의 `className`은 선택 영역 래퍼에 그대로 적용합니다.

```tsx
// options는 { value, label } 배열입니다.
<TextField label="이름" classNames={{ root: 'custom-root', input: 'custom-input' }} />
<Select label="팀" options={options} classNames={{ trigger: 'custom-trigger', option: 'custom-option' }} />
```

변수별 기본값과 상태별 적용 범위, `classNames` 키는 [테마와 스타일 조정](https://github.com/idenflu/idenflu-ui/blob/main/docs/guides/consumer-guide.md#테마와-스타일-조정)을 확인합니다. `--radius-control`, `--focus-on-light` 등 이전 이름은 제거했습니다. [CSS 변수 전환](https://github.com/idenflu/idenflu-ui/blob/main/docs/migrations/css-variables.md)에서 새 이름을 확인하세요.

## 컴포넌트

- 버튼: `Button`, `IconButton`
- 입력: `TextField`, `TextArea`, `NumberField`, `DatePicker`, `DateRangePicker`, `TimePicker`, `DateTimePicker`, `DateTimeRangePicker`, `Slider`, `FileUpload`
- 선택: `Select`, `SearchSelect`, `MultiSelect`, `Checkbox`, `Radio`, `Switch`, `Segmented`, `Chip`
- 탐색과 정보: `Tabs`, `Tree`, `Accordion`, `List`, `Table`, `DataGrid`, `Pagination`, `Stepper`, `Card`, `Avatar`, `Icon`, `Divider`
- 레이아웃: `Grid`, `GridItem`
- 피드백과 오버레이: `Badge`, `Alert`, `Progress`, `Spinner`, `NovaSpinner`, `Skeleton`, `Dialog`, `Drawer`, `Toast`, `Tooltip`, `Popover`, `DropdownMenu`, `Slides`
- 데이터 상태: `DataState`, `useDataState` (로딩·실패·빈 목록·검색 결과 없음·정상 목록)

입력과 선택 컴포넌트는 React의 `value`/`onValueChange` 또는 `defaultValue`를 사용합니다. `TextField` 등 네이티브 입력 래퍼는 일반적인 `onChange`를 사용합니다. 날짜와 숫자의 `onValueChange`는 값을 확정하거나 증감할 때 호출하며 숫자는 정밀도를 유지하는 문자열을 전달합니다. `DateRangePicker`의 값은 `[시작일, 종료일]`이며 값은 `YYYY-MM-DD` 또는 `null`입니다.

속성·값과 이벤트 계약·키보드 동작·전체 코드 예시는 [React 컴포넌트 참조](https://github.com/idenflu/idenflu-ui/blob/main/docs/reference/react-components.md)를 확인합니다.

`Drawer`는 `side`로 네 방향, `size`로 SM·MD·LG·전체 화면 또는 픽셀 크기를 지정합니다. `DrawerContent`를 직접 자식으로 배치하면 남은 높이를 채우고, 내용이 넘칠 때 본문만 스크롤합니다. 스크롤 중에도 제목과 하단 버튼은 제자리에 유지됩니다. 기본 크기는 오른쪽 480px이며 배경 클릭으로 닫힙니다. [Drawer 사용 안내](https://github.com/idenflu/idenflu-ui/blob/main/docs/reference/react-components.md#dialogdrawer)를 참고하세요.

`Grid`와 `GridItem`은 반응형 열 수·토큰 간격·정렬·열과 행 병합을 제공합니다. `columns={{base:1, sm:2, lg:3}}`처럼 구간별 값을 지정하고 `colSpan="full"`로 전체 너비 항목을 배치합니다. 기본 `gap={6}`은 여백 토큰 `--space-6`을 사용합니다. [Grid 사용 안내](https://github.com/idenflu/idenflu-ui/blob/main/docs/reference/react-components.md#gridgriditem)를 참고하세요.

## 아이콘

`Icon`과 `IconButton`으로 아이콘을 표시합니다. 지원 이름·상태별 사용·접근성 기준과 예시는 [React 아이콘 참조](https://github.com/idenflu/idenflu-ui/blob/main/docs/reference/icons.md)에 정리했습니다.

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

- [프로젝트 적용과 HTML 구현 마이그레이션](https://github.com/idenflu/idenflu-ui/blob/main/docs/guides/consumer-guide.md)
- [문서 사이트와 실행 가능한 예제](https://github.com/idenflu/idenflu-ui/blob/main/docs/guides/site-guide.md)
- [로컬 개발과 예제 빌드](https://github.com/idenflu/idenflu-ui/blob/main/docs/development/local-development.md)
- [검사 명령과 검증 기준](https://github.com/idenflu/idenflu-ui/blob/main/docs/development/testing.md)
- [GitHub Pages 배포와 React 패키지 게시](https://github.com/idenflu/idenflu-ui/blob/main/docs/development/deployment.md)
