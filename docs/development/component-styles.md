# React 컴포넌트 클래스와 CSS

`packages/react/src/components/`에서 새 컴포넌트를 만들거나 기존 컴포넌트의 클래스와 CSS를 정리할 때 참고합니다. Button은 색상과 외형 조합, TextField는 내부 슬롯과 상태 선택자, Alert는 두 패턴을 적용한 예시입니다.

## 클래스 조합

- 루트나 내부 요소의 클래스는 `ids<Component>-<part>` 형식을 사용합니다. 예를 들어 Button은 `idsButton-root`와 `idsButton-loadingLabel`을, TextField는 공유 필드 클래스인 `idsField-root`와 `idsField-action`을 사용합니다.
- 속성에 따라 클래스가 달라지는 루트는 `cva`로 조합합니다. Button은 `color`와 `variant`를, Alert는 `severity`와 `variant`를 별도 축으로 정의합니다. 기본 Alert에는 `idsAlert-root idsAlert-info`가 붙고, `outline`을 선택하면 `idsAlert-outline`이 추가됩니다.
- 고정 슬롯에는 해당 슬롯 클래스를 직접 지정합니다. 호출부의 `className`을 받는 슬롯에는 값이 있을 때 템플릿 리터럴로 기본 클래스 뒤에 덧붙입니다. 별도의 클래스 조합 헬퍼는 두지 않습니다. 루트에 `cva`를 쓴다면 `className`을 그 호출에 전달하고, `AlertTitle`처럼 슬롯 자체가 컴포넌트인 경우도 `cva("idsAlert-title")({ className })`로 조합합니다. TextField처럼 루트와 실제 입력이 나뉘는 필드도 `className`은 루트에 전달하고, 실제 입력에는 `classNames.input`을 붙입니다.

[Button 구현](../../packages/react/src/components/button/Button.tsx) · [TextField 구현](../../packages/react/src/components/text-field/TextField.tsx) · [Alert 구현](../../packages/react/src/components/alert/Alert.tsx) · [Dialog 슬롯 구현](../../packages/react/src/components/dialog/Dialog.tsx)

## CSS 적용

- 컴포넌트 CSS에 루트 레이아웃, 외형, 슬롯과 상태 규칙을 둡니다. 색상 클래스는 `--alert-bg`나 `--button-border`처럼 컴포넌트가 사용하는 변수를 설정하고, 루트와 외형 클래스는 이 변수를 배경이나 테두리에 적용합니다. 테두리는 컴포넌트의 디자인과 레이아웃에 맞춥니다. Button `outline`은 inset 그림자를, Alert `outline`과 TextField 입력은 실제 테두리를 사용합니다.
- 앱이 바꿀 수 있는 공개 변수(`--button-*`, `--field-*`)는 컴포넌트 요소에 선언하지 않고 `var(--button-bg, var(--primary))`처럼 기본값과 함께 읽습니다. 패키지가 요소에 선언하면 앱이 상위 영역이나 `className`에 지정한 값이 가려집니다. 상태·색상별로 계산할 값은 `--_button-bg`처럼 `--_` 접두사의 내부 변수에 두고, 공개 변수는 그 값을 그리는 요소에서 읽습니다. Select의 모서리·포커스·배경은 `.idsSelect-root`가 아니라 트리거와 팝업에서 읽어 `classNames.trigger`의 값이 적용되게 합니다. 공통 변수 `--control-radius`, `--focus`, `--control-base-height`는 `:root`에만 선언합니다. 새 공개 변수는 [스타일 검사](../../packages/react/scripts/check-styles.mjs)의 `undeclaredTokens`에 등록하고 소비자 문서에 설명합니다. 쌓임 순서·전환 시간·그림자는 숫자 대신 `--z-*`·`--motion-*`·`--shadow-*` 단계를 읽습니다. 목록과 상태별 범위는 [테마와 스타일 조정](../guides/consumer-guide.md#테마와-스타일-조정)을 따릅니다.
- 내부 요소에 앱 클래스를 받을 때는 `classNames` 객체를 사용하고 지원 키를 타입(`FieldClassNames`, `SelectClassNames`, `SelectionClassNames`, `SliderClassNames`)으로 정의합니다. 필드의 `className`은 항상 라벨·컨트롤·문구를 감싼 바깥 요소에 붙이므로 `root` 키를 두지 않습니다. 라벨이 선택인 `Slider`는 라벨이 없으면 `input`이 바깥 요소입니다. 키 이름은 그 요소를 그리는 속성(`label`, `helperText`, `error`, `description`)이나 요소의 역할(`input`, `trigger`, `popup`, `option`)을 따르고, 새 필드도 같은 이름을 씁니다. 같은 요소에는 기본 클래스, `className`, `classNames` 항목 순서로 붙입니다.
- `variant`, `color`, `size`, `animation`처럼 prop 값에 따라 루트에 붙는 클래스의 선택자는 루트 블록 밖에 독립된 최상위 규칙으로 선언합니다. 예를 들어 `.idsSkeleton-rounded`와 `.idsSkeleton-wave`는 각각 최상위에 둡니다. 해당 클래스에 적용되는 가상 요소와 미디어 쿼리는 그 규칙 안에 중첩할 수 있습니다.
- 색상·간격·글꼴·컨트롤 설정은 현재 [공통 스타일 입력](../../packages/react/src/styles/)을 먼저 확인합니다. `idsControl`과 `data-size`는 Button·TextField처럼 공통 컨트롤 크기를 사용하는 요소에 적용합니다.
- 문구를 그리는 새 요소는 [글자 스타일](../../packages/react/src/components/typography/typography.css)의 ‘Line breaks’ 목록에 추가합니다. 한글을 띄어쓰기에서 줄바꿈하고 긴 낱말은 영역 안에서 끊는 규칙이며, 컴포넌트 CSS에 `word-break`와 `overflow-wrap`을 따로 쓰지 않습니다. 앱 화면을 통째로 넣는 영역은 추가하지 않습니다.
- 상태와 요소 관계는 클래스에 범위를 두고 CSS 중첩을 사용합니다. TextField는 그룹 안의 `.idsField-input`으로 입력기 상태를 구분하고, Alert는 제목 바로 뒤에 설명이 있을 때만 두 요소 사이에 간격을 둡니다.
- 새 컴포넌트 CSS를 추가할 때는 [스타일 빌드 입력](../../packages/react/scripts/styles.mjs)의 `componentStyles`에 등록합니다. 소비 앱은 `@idenflu/idf-ui-react/styles.css`로 불러옵니다. 작업에 참고할 공통 스타일과 제거한 단독 CSS는 [제거한 스타일](deprecated-styles.md)에서 확인합니다.

[Button CSS](../../packages/react/src/components/button/button.css) · [TextField의 공유 필드 CSS](../../packages/react/src/components/field/field.css) · [Alert CSS](../../packages/react/src/components/alert/alert.css)

## 변경 확인

기존 클래스를 바꿀 때는 문서 사이트, 테스트, 소비 앱에 안내한 셀렉터를 먼저 확인합니다. 공개 셀렉터를 변경하는 경우 릴리스 노트에 새 이름을 남깁니다. 패키지를 빌드한 뒤 공개 `styles.css`만 불러온 환경에서 스타일을 확인하고, 변경 범위에 따라 밝은·어두운 테마, 좁은 화면, 키보드 포커스와 비활성 상태를 확인합니다. [검사 안내](testing.md)
