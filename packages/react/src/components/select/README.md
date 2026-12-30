# Select 계열 내부 구조

`Select`, `SearchSelect`, `MultiSelect`의 책임을 나눈 기록입니다(#281). 이 폴더의 모듈은 모두 내부용이며 패키지에서 export하지 않습니다.

## 세 변형의 공개 동작

| | Select | SearchSelect | MultiSelect |
| --- | --- | --- | --- |
| 값 | 문자열, 빈 값은 `''` | 문자열, 빈 값은 `''` | 문자열 배열 |
| ref 대상 | 트리거 버튼 | 검색 입력 | 트리거 버튼 |
| 검색 | 없음, 입력한 글자로 이동 | 필드 안 입력, local·server | `searchable`이면 팝업 안 입력, 없으면 글자로 이동 |
| 선택 뒤 | 닫고 트리거로 포커스 | 닫고 입력으로 포커스 | 열린 채 유지 |
| 지우기 | `clearable` | `clearable` | `clearable`, 태그는 하나씩 제거 |
| 전용 기능 | `emptyOptionLabel` | `emptyOptionLabel`, `allowCustomValue` | 일괄 선택, 태그, 라벨 수 축약, `allowCustomValue` |

공통으로 비활성 옵션은 키보드 이동과 제출에서 제외하고, Escape는 값을 바꾸지 않고 닫은 뒤 포커스를 돌려줍니다. 한글 조합 중 낱자모 단계에서는 직전 검색어의 결과를 유지합니다. 서버 검색의 대기·실패 중에는 이전 결과를 고를 수 없고, 선택한 라벨은 결과에서 사라져도 유지합니다.

## 책임

분리 전에는 아래가 모두 `Select.tsx` 하나에 있었습니다.

| 파일 | 책임 | React | DOM |
| --- | --- | --- | --- |
| `select-model.ts` | 옵션 매칭, 선택 표시 항목, 서버 선택 기억, 키보드 위치, 일괄·토글 계산 | 없음 | 없음 |
| `use-select-query.ts` | 검색어, 조합 입력, `onQueryChange` 중복 제거 | 상태 | 없음 |
| `use-selected-options.ts` | 서버 선택의 라벨과 사용 가능 여부 보존 | 상태 | 없음 |
| `use-select-dom.ts` | 지우기 뒤 포커스, 입력 문구 선택, 팝업 위치, 활성 옵션 스크롤, 다음 페이지 요청 시점, 전체 값 팝업 닫기 | 효과 | 있음 |
| `SelectVirtualOptions.tsx` | `virtualized` 목록의 보이는 범위, 옵션 높이, 스크롤 위치 | 상태, 효과 | 있음 |
| `InlineSelectTags.tsx` | 태그와 `+N개` 표시. 좁으면 제거 버튼과 개수 테두리를 먼저 빼고, 그래도 모자랄 때만 이름을 줄임 | 상태, 효과 | 있음 |
| `Select.tsx` | 공개 타입과 컴포넌트, 상태 조합, 키보드 조작, 화면 구성 | 전부 | 있음 |

의존 방향은 `Select.tsx` → 훅 → `select-model.ts`입니다. 모델과 훅은 `Select.tsx`에서 타입만 가져옵니다.

목록 팝업의 JSX는 `Select.tsx`에 남겼습니다. 별도 컴포넌트로 만들면 속성 전달 코드만으로 `form` 번들 샘플이 gzip 약 380 B 늘었습니다.

`virtualized` 목록은 자체 구현입니다. 옵션마다 높이가 다르고 활성 옵션이 항상 문서에 있어야 하며, 스크롤이 `SelectCore`를 다시 렌더링하지 않아야 해서 스크롤 상태를 이 컴포넌트 안에 둡니다. 높이는 렌더링한 옵션에서 읽어 값별로 기억합니다.

## 검사

- `packages/react/tests/select-model.test.mjs`: 컴포넌트를 마운트하지 않는 계산 검사
- `packages/react/tests/select-*.test.mjs`, `inline-select.test.mjs`, `typeahead.test.mjs`: 패키지 동작
- `tests/select-long-list.spec.js`: 3,000개 옵션의 렌더링 수, 키보드·스크롤 위치, 다음 결과 요청
- `tests/select-refactor.spec.js`: 문서 페이지의 키보드, Escape 포커스, 좁은 화면, 커스텀 렌더링, 서버 검색
- `node scripts/measure-virtualization.mjs`: 패키지를 빌드한 뒤 저장소 루트에서 실행하면 3,000개 옵션을 여는 시간과 렌더링 수를 `virtualized` 사용 전후로 비교
