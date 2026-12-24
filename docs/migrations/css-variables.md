# CSS 변수 전환

이 문서는 이전 mono 패키지의 전환 기록입니다. 아래 표의 새 이름에서 현재 이름으로 옮길 때는 [디자인 시스템 API 전환](design-system.md)을 이어서 적용합니다.

`@idenflu/mono-react`의 컨트롤 모서리와 키보드 포커스 색을 공통 변수 한 세트로 통일했습니다. 대체된 변수는 별칭·폴백·단계적 폐기 기간 없이 제거했으므로 앱 CSS에서 이전 이름을 새 이름으로 바꿉니다. 새 변수의 기본값과 상태별 적용 범위는 [테마와 스타일 조정](../guides/consumer-guide.md#테마와-스타일-조정)을 확인합니다.

이 변경은 다음 패키지 릴리스의 호환성 변경으로 기록합니다. 변경 이력은 커밋에서 생성합니다.

## 변수 이름

| 이전 변수 | 새 변수 | 이전에 읽던 컴포넌트 | 비고 |
| --- | --- | --- | --- |
| `--radius-control` | `--control-radius` | Select 계열과 팝업, Pagination | Button·TextField는 이미 `--control-radius`를 사용했습니다. |
| `--focus-on-light` | `--focus` | Select 계열, 필드의 지우기·표시 버튼, 태그형 선택의 태그, Tree, Table, List | 이전에는 이 값이 없으면 `--primary`를 사용했습니다. |
| `--field-background` | `--field-bg` | Select 계열의 입력 영역과 옵션 목록, Pagination 버튼 | `--field-bg`는 TextField 등 모든 필드의 입력 영역에 적용합니다. Select 옵션 목록과 Pagination 버튼은 `--surface-raised`를 사용합니다. |
| `--border-control` | `--field-border` | Select 계열 | 모든 필드에 함께 적용하려면 공통 `--control-border`를 사용할 수 있습니다. |
| `--border-control-hover` | `--field-border-hover` | Select 계열 | 공통 값은 `--control-border-hover`입니다. |
| `--disabled-text` | `--text-disabled` | Select 계열 | 공통 의미 색입니다. |
| `--control-px` | `size` 속성 또는 `--space-unit` | Select 계열의 좌우 여백 | 컨트롤 여백은 크기별 내부 값으로 계산합니다. |
| `--field-group-background` · `--field-group-radius` · `--field-group-focus` | `--field-bg` · `--control-radius` · `--focus` | 아이콘·버튼이 있는 입력 그룹 | 문서화하지 않은 내부 연결 변수였습니다. |

이전 이름을 선언하던 `tokens.css`는 0.18.0에서 제거했습니다. 앱 CSS에 남은 이전 이름은 아래 표대로 바꿉니다. 제거한 다른 단독 CSS는 [제거한 스타일](../development/deprecated-styles.md)을 확인합니다. 0.18.0에서 정리한 색 토큰(`--disabled`, `--divider` 등)의 대체 이름은 [공개 색 토큰](../reference/react-components.md#공개-색-토큰)에 있습니다.

```css
/* 이전 */
:root {
  --radius-control: 4px;
  --focus-on-light: #6d28d9;
}

/* 이후: Button·TextField·Select에 같은 값이 적용됩니다. */
:root {
  --control-radius: 4px;
  --focus: #6d28d9;
}
```

## Button 변수

`--button-bg`, `--button-bg-hover`, `--button-bg-pressed`, `--button-text`, `--button-text-pressed`, `--button-border`, `--button-tint-hover`, `--button-tint-pressed`는 이름을 유지하고 공개 변수로 정리했습니다. 이전에는 패키지가 버튼 요소에 이 변수를 직접 선언해 상위 요소에 지정한 값이 가려졌습니다. 이제 패키지는 기본값과 함께 읽기만 하므로 버튼에 직접 지정한 값과 상위 영역에서 상속한 값이 모두 적용됩니다.

- `--button-text`는 채움 버튼(`variant="default"`)의 레이블에도 적용합니다. 이전에 채움 버튼의 레이블을 바꾸려고 버튼에 `--text-on-color`를 지정했다면 `--button-text`로 바꿉니다. 기존 `--text-on-color` 지정도 계속 레이블에 반영됩니다.
- 채움 버튼 안의 inverse `Spinner`는 버튼 레이블 색을 따릅니다.
- 채움형 `secondary` 비활성 버튼의 레이블은 다른 비활성 버튼과 같이 `--text-disabled`로 표시합니다.

## Badge·Chip·Dialog 변수

0.18.0에서 Badge·Chip·Dialog도 Button과 같은 방식으로 바꿨습니다. 이전에는 패키지가 요소에 변수를 직접 선언해 상위 영역에 지정한 값이 가려졌습니다. 이제 아래 공개 변수는 기본값과 함께 읽기만 하므로 요소에 직접 지정한 값과 상위 영역에서 상속한 값이 모두 적용됩니다. 기본값과 적용 상태는 [Badge·Chip·Dialog 변수](../guides/consumer-guide.md#badgechipdialog-변수)에 있습니다.

| 컴포넌트 | 공개 변수 | 바뀐 점 |
| --- | --- | --- |
| Badge | `--badge-bg` · `--badge-text` · `--badge-fill-bg` | 상위 영역 값이 모든 `color`에 적용됩니다. |
| Chip | `--chip-background` · `--chip-border` · `--chip-border-hover` · `--chip-text` · `--chip-pressed-background` · `--chip-padding-inline` · `--chip-font-size` | 상위 영역 값이 모든 `color`에 적용됩니다. 비활성 칩은 변수와 관계없이 비활성 색을 유지합니다. |
| Dialog | `--dialog-size` · `--dialog-shadow` | 상위 영역의 `--dialog-size`가 `size`를 지정하지 않은 Dialog의 너비가 됩니다. 이전에는 무시했습니다. |

- Badge 크기 계산 변수(`--badge-height`, `--badge-font-size`, `--badge-line-height`, `--badge-padding-inline`, `--badge-gap`, `--badge-dot-size`, `--badge-icon-size`)와 Chip의 `--chip-min-height`는 내부 변수로 바꿨습니다. 배지 글자 크기는 `--badge-base-font-size`·`--badge-base-line-height`나 `size`로, 칩 높이는 `size`로 조정합니다.
- `--dialog-size`를 상위 영역에 지정해 두었다면 그 안의 크기 없는 Dialog도 그 너비가 됩니다. 의도하지 않았다면 지정을 지우거나 Dialog의 `size`를 지정합니다.

## 화면 조정 CSS 복사

문서 사이트의 **화면 조정 → CSS 복사**에서 이전에 복사한 CSS도 같은 방식으로 바꿉니다.

| 이전 출력 | 새 출력 |
| --- | --- |
| `--radius-control`과 `--control-radius`를 함께 출력 | `--control-radius`만 출력 |
| Primary를 바꾸면 `--focus-on-light: var(--primary)` | 해당 테마에 `--focus: var(--primary)` |
| 채움 Button 규칙의 `--text-on-color` | `--button-text` |

## 새로 추가한 공개 API

- 필드 변수: `--field-bg`, `--field-fill-bg`, `--field-border`, `--field-border-hover`, `--field-text`
- Badge·Chip·Dialog 변수: `--badge-bg`, `--badge-text`, `--badge-fill-bg`, `--chip-background`, `--chip-border`, `--chip-border-hover`, `--chip-text`, `--chip-pressed-background`, `--chip-padding-inline`, `--chip-font-size`, `--dialog-size`, `--dialog-shadow`
- `TextField`의 `classNames`: `root`, `label`, `input`, `helperText`, `error`
- `Select`·`SearchSelect`·`MultiSelect`의 `classNames`: `root`, `label`, `trigger`, `popup`, `option`, `helperText`, `error`
- 타입: `TextFieldClassNames`, `SelectClassNames`

`--_`로 시작하는 변수는 내부 구현용입니다. 앱 CSS에서 지정하거나 읽지 않습니다.
