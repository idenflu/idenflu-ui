# 0.24.0에서 업그레이드

0.24.0을 게시한 `main` 커밋 `5e7c9c3` 이후의 변경입니다. 게시 전 내용이며, 버전별 전체 목록은 게시할 때 [변경 이력](https://github.com/idenflu/idenflu-ui/blob/release/CHANGELOG.md)에 기록합니다.

## 코드를 확인해야 하는 변경

| 대상 | 달라진 점 | 앱에서 할 일 |
| --- | --- | --- |
| `DataGrid` | 열의 `pinned`와 `data-pinned`가 `end`도 지원합니다. | 시작 열만 고르던 선택자는 `[data-pinned="start"]`로 한정하고, 열 방향을 처리하는 코드에 `end`를 추가합니다. |
| `Checkbox`·`Radio`·`Switch`·`Slider` | `readOnly`가 클릭·키·드래그의 값 변경과 변경 콜백을 막습니다. 이전에는 값이 바뀌었습니다. | 값이 바뀌어야 하는 입력에 지정한 `readOnly`를 지웁니다. |
| `FileUpload` | 비활성 `fieldset` 안에서는 끌어다 놓기도 받지 않습니다. 파일 선택 창이 열려 있는 동안 `input.files`가 비며, 고르지 않고 닫으면 되돌립니다. | 선택 창이 열린 동안 `ref.current.files`를 읽는 코드가 있으면 `onFilesChange`의 값을 씁니다. |
| `Select`·`MultiSelect` | 검색어 없이 항목이 하나도 없으면 ‘선택할 항목이 없습니다.’를 표시합니다. | 이전 문구를 확인하는 테스트를 고칩니다. 문구는 `LocaleProvider`의 `select.noOptions`로 바꿉니다. |
| 태그형 `MultiSelect` | 글자를 키우면 태그와 입력 상자의 높이가 함께 늘어납니다. | 입력 상자의 고정 높이를 전제로 한 화면 배치를 확인합니다. |

## 색과 표시

- 다크 테마의 선택 배경과 호버, 강조색, 차트 첫 계열이 밝아졌습니다. 화면 비교 기준이 있으면 다시 확인합니다.
- 다크 테마 `DataGrid` 셀 편집기의 테두리가 선택 행에서도 3:1 이상이 되도록 밝아졌습니다.
- 강제 색상 모드에서 선택한 탭·시간과 `Select`의 현재 항목을 표시합니다.
- 비활성 상태의 선택한 `Radio`는 강조색 대신 비활성 색을 씁니다.
- 숫자 자릿수가 어긋나던 고정폭 숫자 표시를 고쳤습니다.

## 추가한 컴포넌트

`ConfirmDialog`, `ImageViewer`, `Timeline`, `TreeGrid`, `ComboChart`를 추가했습니다. `KanbanBoard`, `GanttChart`, `TransferList`, `RichTextEditor`는 속성 이름과 기본 스타일이 바뀔 수 있는 실험 컴포넌트입니다.

개발 버전으로 실험 컴포넌트를 먼저 도입했다면 다음 항목도 확인합니다.

- `GanttChart`의 `readOnly`는 편집과 순서 변경을 모두 막습니다. `onTaskListChange`와 `onDependenciesChange`의 두 번째 인자로 변경 내역을 받습니다. 첫 인자만 쓰는 함수는 그대로 사용할 수 있습니다. 두 번째 인자까지 받는다면 각각 `GanttChartTaskListChange`와 `GanttChartDependenciesChange`를 사용합니다.
- `RichTextEditor`의 `name`으로 제출하는 값은 `new FormData(form).get(name)`으로 읽습니다. 값이 있을 때 숨은 입력의 태그가 바뀌었습니다. 내용이 같은 문서 사이를 이동할 때도 업로드와 실행 취소 기록을 분리하려면 문서 ID를 편집기의 `key`로 지정합니다.

## 추가한 기능

- `TreeSelect`에서 상위 항목을 선택하려면 `selectableParents`를 켭니다.
- `TreeGrid`에서 첫 열은 `stickyFirstColumn`으로, 머리글은 `maxHeight`로 고정합니다.
- `DataGrid`: 서버 조회, 열 이동과 끝 열 고정, 사용자별 보기, 셀 편집기와 저장 재시도, 조건부 서식
- 차트: 범례로 계열 선택, 구간 확대, 모션, PNG·SVG·CSV 내보내기
- `Tabs`: 외부 패널 연결, 선택 해제, 전체 탭 메뉴의 작업과 일괄 닫기
- `FileUpload`: 서버에 저장한 첨부와 새 파일을 함께 관리
- `NumberField`: 증감 버튼을 길게 눌러 반복
- `Card`: 표면 스타일과 그림자 강도
- `Button`·`ButtonLink`: 문장과 목록 안의 짧은 동작에 쓰는 `variant="text"`. `ButtonVariant`에 값이 늘어나므로 이 타입으로 모든 값을 나열한 객체에는 `text` 항목을 추가합니다.
- `Splitter`: 패널 접기와 이전 배치 복원
- 브랜드 테마와 화면 밀도 설정

속성과 사용법은 [React 컴포넌트 참조](../reference/react-components.md)의 컴포넌트 문서를 확인합니다.
