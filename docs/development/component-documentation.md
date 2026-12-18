# 문서 사이트 컴포넌트 문서 작성 기준

`site`의 컴포넌트 문서를 추가하거나 수정할 때 Buttons 페이지를 참고합니다. 예제는 사용자가 화면에서 동작을 확인하고, 옆의 코드를 자신의 앱에 적용할 수 있도록 구성합니다. [Buttons 페이지](../../site/pages/components/buttons/page.tsx)

## 페이지 구성

- 컴포넌트의 문서는 `site/pages/components/<문서 경로>/page.tsx`에 둡니다. `page.tsx`에서 데모를 읽는 순서대로 조합하고 API 표를 뒤에 배치합니다. 여러 데모가 있는 페이지는 `full-width-demo.tsx`, `loading-demo.tsx`처럼 목적이 드러나는 이름으로 나눕니다. 짧은 페이지는 한 파일에 둘 수 있습니다.
- 새 페이지는 [문서 경로 목록](../../site/routes.json)과 [페이지 연결 목록](../../site/pages/index.ts)에 함께 등록합니다. 컴포넌트 문서는 [React 컴포넌트 참조](../reference/react-components.md#컴포넌트-문서)의 표에도 링크를 추가하며, `npm run check`가 누락과 없는 섹션 링크를 확인합니다. 제목은 공개 컴포넌트 이름과 연결하고, 검색 키워드에는 사용자가 찾을 한국어 기능명과 영어 컴포넌트 이름을 넣습니다.
- 데모와 API 표에 공용 [Section](../../site/components/Section.tsx)을 사용합니다. 제목에는 확인할 기능을, 설명에는 조작 방법이나 기대 동작을 적습니다. 공유할 섹션에는 `button-full-width` 같은 명시적 `id`를 지정합니다. 문서를 옮길 때 이미 공유된 주소에서 해당 내용으로 이동할 수 있는지 확인합니다.

## 실행 예제와 복사 코드

- 실행 예제는 `@idenflu/idf-ui-react`와 `@idenflu/idf-ui-react/icons`의 공개 경로에서 컴포넌트와 아이콘을 가져옵니다. 배치가 필요하면 `Box`나 기존 레이아웃 컴포넌트를 사용하고, 컴포넌트의 기본 동작이 예제 전용 스타일에 가려지지 않도록 합니다.
- 한 섹션에서 확인할 동작을 하나로 좁힙니다. 예를 들어 버튼 너비는 동일한 그리드에서 기본 버튼과 `fullWidth` 버튼을 비교합니다. 상태·이벤트가 핵심이면 사용자가 조작하고 결과를 확인할 수 있게 만듭니다. [버튼 너비 예제](../../site/pages/components/buttons/full-width-demo.tsx)
- 복사 코드는 관련 데모 바로 아래에 `CodeBlock`으로 표시합니다. 소스 예제는 `format="none"`의 기본 동작을 사용해 원문을 유지하고 복사할 코드에는 `copy`를 지정합니다. JSX 조각은 화면에서 보여 주는 핵심 props와 일치시킵니다. 독립 실행 예제로 제공할 때는 import, 상태, 이벤트, 예제에 필요한 배치를 포함합니다. [전체 TSX 예제 생성기](../../site/scripts/complete-examples.mjs)
- 아이콘만 표시하는 버튼에는 접근 가능한 이름을 지정합니다. 로딩·비활성·선택처럼 사용자가 확인할 상태는 패키지의 공개 props로 구현합니다.

## API 표

- 컴포넌트의 주요 공개 props를 `api-reference.tsx`에 정리하고 공용 [ReferenceTable](../../site/pages/components/field-api-table.tsx)을 사용합니다. 값, 상태, 이벤트, 접근성, 폼 연결, 하위 컴포넌트 구성에 필요한 속성을 우선합니다. 색상, 크기, CSS 변수 등 외형만 바꾸는 항목은 예제로 안내할 수 있습니다. 설명할 동작 속성이 없는 컴포넌트는 API 표를 생략할 수 있습니다. [Button API 표](../../site/pages/components/buttons/api-reference.tsx)
- [API 검사 스크립트](../../site/scripts/check-api-docs.mjs)에 표 파일과 검사할 공개 계약을 등록합니다. `Button`처럼 네이티브 속성이 많은 컴포넌트는 문서에서 설명할 속성을 `Pick<ComponentProps<typeof UI.Button>, ...>`으로 지정할 수 있습니다. 타입은 공개 선언에서 생성하고, 기본값과 동작 설명은 패키지 구현을 확인해 작성합니다.
- 검사 대상 API를 추가하거나 타입을 바꿨다면 패키지를 빌드한 뒤 `npm run docs:api`로 메타데이터를 갱신합니다. `npm run check:api`로 공개 선언과 표의 일치를 확인합니다.

## 검증

- `npm run site:build`와 `npm run site:check`로 문서 빌드와 타입을 확인합니다. 전체 TSX 예제를 수정했다면 `npm run test:site`에서 복사 예제 검사를 확인합니다.
- 변경한 페이지를 브라우저에서 열고 예제 동작, 코드 복사, 목차 링크의 포커스를 확인합니다. 배치나 크기를 보여 주는 예제는 데스크톱과 좁은 화면에서 비교합니다. [검사 안내](testing.md)
