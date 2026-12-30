# 공개 상태 속성

`className`은 컴포넌트의 바깥 요소에, 그 외 영역 이름은 `classNames`에 전달한 앱 클래스에 대응합니다. Tooltip의 `wrapper`는 `id`를 받는 요소입니다. 날짜·시간 팝업에서 날짜는 `[role="gridcell"] button`, 시간은 `[role="option"]`으로 구분합니다.

예를 들어 DataGrid에 `classNames={{ row: "task-row", cell: "task-cell" }}`을 주고 다음처럼 선택한 행의 고정 셀에 표시를 더할 수 있습니다.

```css
.task-row[data-selected="true"] .task-cell[data-pinned="start"] {
  border-inline-start: 2px solid var(--ids-primary);
}
```

패키지가 설정하는 참·거짓 `data-*` 속성은 참일 때만 `"true"`로 표시합니다. 앱이 직접 전달한 `"false"`는 속성 유무로 구별할 수 없으므로 값까지 지정하세요. 선택을 해제한 토글의 `aria-pressed="false"`와 일반 버튼의 속성 생략은 의미가 다릅니다. 크기 측정과 가상 스크롤 구현에 쓰는 내부 표시 등은 포함하지 않습니다.

## 영역별 값과 표시 조건

[검사에 쓰는 상태 목록](../../packages/react/scripts/public-states.json)과 같은 순서로 정리했습니다. 기본 HTML 속성인 `disabled`와 `hidden`은 각 컴포넌트 문서를 참조하세요.

| 컴포넌트 | 영역 | 적용 대상 | 속성 | 값 | 표시·생략 조건 |
| --- | --- | --- | --- | --- | --- |
| Button | `className` | 토글 버튼 | `aria-pressed` | `true`, `false`, `mixed` | 앱이 지정한 토글 상태를 유지합니다. 일반 버튼에는 생략합니다. |
| Chip | `className` | 토글 버튼 | `aria-pressed` | `true`, `false`, `mixed` | 앱이 지정한 토글 상태를 유지합니다. 일반 버튼에는 생략합니다. |
| Button | `className` | 버튼 | `data-loading` | `true` | loading이 true일 때만 표시합니다. |
| Button | `className` | 버튼 | `aria-busy` | `true`, `false` | 로딩 중에는 true입니다. 그 밖에는 앱이 지정한 값을 유지하며 지정하지 않으면 생략합니다. |
| SplitButton | `action` | 기본 작업 버튼 | `data-loading` | `true` | loading이 true일 때만 표시합니다. |
| SplitButton | `action` | 기본 작업 버튼 | `aria-busy` | `true`, `false` | 로딩 중에는 true입니다. 그 밖에는 앱이 지정한 값을 유지하며 지정하지 않으면 생략합니다. |
| SplitButton | `trigger` | 추가 작업 버튼 | `aria-expanded` | `true`, `false` | 메뉴가 열리면 true, 닫히면 false입니다. |
| Tooltip | `wrapper` | 트리거를 감싼 요소 | `data-open` | `true` | 툴팁이 열린 상태일 때만 표시합니다. |
| Table | `className` | 표 | `data-density` | `sm`, `md`, `lg` | 항상 size를 표시하며 기본값은 md입니다. |
| Table | `className` | 표 | `data-interactive` | `true` | interactive가 true일 때만 표시합니다. |
| TableRow | `className` | 행 | `data-selected` | `true`, `false` | 앱이 지정한 값만 표시합니다. false와 생략은 선택 해제입니다. |
| DataGrid | `className` | 그리드 | `data-density` | `default`, `compact` | 항상 현재 밀도를 표시합니다. |
| DataGrid | `className` | 그리드 | `data-layout` | `cards` | 카드 모드에서만 표시합니다. |
| DataGrid | `className` | 그리드 | `data-pinning` | `released` | 고정 열 옆의 가로 공간이 부족해 고정을 해제한 표에서만 표시합니다. |
| DataGrid | `className` | 그리드 | `data-fill-height` | `true` | fillHeight가 true일 때만 표시합니다. |
| DataGrid | `className` | 그리드 | `data-virtualized` | `true` | 가상 스크롤을 사용하는 상태일 때만 표시합니다. |
| DataGrid | `selection` | 선택 작업 영역 | `aria-hidden` | `true` | 선택된 행이 없어 자리만 차지하는 상태일 때만 표시합니다. |
| DataGrid | `scroll` | 스크롤 영역 | `aria-busy` | `true`, `false` | 로딩 중이면 true, 아니면 false입니다. |
| DataGrid | `headerCell` | 열 머리글 | `aria-sort` | `ascending`, `descending`, `none` | 첫 정렬 기준에 방향을 표시합니다. 정렬하지 않은 열은 none이며 정렬 불가 열과 두 번째 이후 기준에는 생략합니다. |
| DataGrid | `headerCell` | 열 머리글 | `data-pinned` | `start`, `end` | 열에 pinned를 지정했을 때만 표시합니다. 행 선택 열에는 생략합니다. |
| DataGrid | `cell` | 본문 셀 | `data-pinned` | `start`, `end` | 열에 pinned를 지정했을 때만 표시합니다. 행 선택 열에는 생략합니다. |
| DataGrid | `row` | 데이터 행 또는 카드 | `data-row-selectable` | `true` | 행을 눌러 선택할 수 있는 상태일 때만 표시합니다. |
| DataGrid | `row` | 데이터 행 또는 카드 | `data-selected` | `true` | 선택된 행일 때만 표시합니다. |
| Tabs | `className` | 탭과 패널 묶음 | `data-orientation` | `horizontal`, `vertical` | 항상 방향을 표시하며 기본값은 horizontal입니다. |
| Tabs | `tab` | 탭 버튼 | `aria-selected` | `true`, `false` | 선택된 탭이면 true, 아니면 false입니다. |
| Tabs | `tab` | 탭 버튼 | `aria-keyshortcuts` | `Delete` | 탭에 closable과 닫기 처리 함수가 있을 때만 표시합니다. |
| Tabs | `closeButton` | 닫기 버튼 | `data-selected` | `true` | 선택된 탭일 때만 표시합니다. |
| Tabs | `closeButton` | 닫기 버튼 | `data-tab-hover` | `true` | 탭 위에 포인터가 있는 상태일 때만 표시합니다. |
| Tabs | `scrollButton` | 이동 버튼 | `aria-disabled` | `true` | 해당 방향으로 더 이동할 수 없는 상태일 때만 표시합니다. |
| Segmented | `item` | 항목 버튼 | `aria-pressed` | `true`, `false` | 선택된 항목이면 true, 아니면 false입니다. |
| TreeGrid | `row` | 상위 행 | `aria-expanded` | `true`, `false` | 펼치면 true, 접으면 false입니다. 하위 행과 조회 상태가 모두 없으면 생략합니다. |
| TreeGrid | `row` | 본문 행 | `aria-selected` | `true`, `false` | 선택한 행은 true입니다. 선택 기능을 끄거나 선택할 수 없는 행이면 생략합니다. |
| TreeGrid | `row` | 본문 행 | `data-selected` | `true` | 선택한 행에만 표시합니다. |
| TreeGrid | `headerCell` | 열 머리글 | `aria-sort` | `ascending`, `descending`, `none` | 오름차순과 내림차순을 표시합니다. 정렬하지 않은 열은 none이며 정렬할 수 없는 열에는 생략합니다. |
| TreeGrid | `headerCell` | 열 머리글 | `data-pinned` | `start` | stickyFirstColumn을 켠 첫 열에만 표시합니다. 폭이 좁아 고정이 풀려도 속성은 유지됩니다. |
| TreeGrid | `cell` | 본문 셀 | `data-pinned` | `start` | stickyFirstColumn을 켠 첫 열에만 표시합니다. 폭이 좁아 고정이 풀려도 속성은 유지됩니다. |
| TreeGrid | `statusRow` | 하위 행의 조회 상태 | `data-status` | `loading`, `error`, `empty` | 요청 대기와 조회 중에는 loading, 실패하면 error, 하위 행이 없으면 empty입니다. 상태 행에만 표시합니다. |
| Tree | `summary` | 펼침 항목 | `aria-expanded` | `true`, `false` | 펼친 상태이면 true, 아니면 false입니다. |
| Tree | `item` | 하위 목록이 없는 항목 | `aria-current` | `true`, `page` | 현재 항목에만 표시합니다. 링크는 page, 그 밖에는 true입니다. |
| Tree | `summary` | 펼침 항목 | `aria-disabled` | `true` | 비활성 항목일 때만 표시합니다. |
| Tree | `item` | 하위 목록이 없는 항목 | `aria-disabled` | `true` | 비활성 항목일 때만 표시합니다. |
| CommandPalette | `option` | 검색 결과 | `aria-selected` | `true`, `false` | 현재 실행 대상이면 true, 아니면 false입니다. |
| Select | `option` | 선택 항목 | `aria-selected` | `true`, `false` | 선택된 항목이면 true, 아니면 false입니다. |
| Select | `option` | 선택 항목 | `aria-disabled` | `true` | 비활성 항목일 때만 표시합니다. |
| Select | `option` | 선택 항목 | `data-active` | `true` | 키보드나 포인터로 가리킨 항목일 때만 표시합니다. |
| SearchSelect | `option` | 선택 항목 | `aria-selected` | `true`, `false` | 선택된 항목이면 true, 아니면 false입니다. |
| SearchSelect | `option` | 선택 항목 | `aria-disabled` | `true` | 비활성 항목일 때만 표시합니다. |
| SearchSelect | `option` | 선택 항목 | `data-active` | `true` | 키보드나 포인터로 가리킨 항목일 때만 표시합니다. |
| MultiSelect | `option` | 선택 항목 | `aria-selected` | `true`, `false` | 선택된 항목이면 true, 아니면 false입니다. |
| MultiSelect | `option` | 선택 항목 | `aria-disabled` | `true` | 비활성 항목일 때만 표시합니다. |
| MultiSelect | `option` | 선택 항목 | `data-active` | `true` | 키보드나 포인터로 가리킨 항목일 때만 표시합니다. |
| Select | `trigger` | 열기 버튼 | `aria-expanded` | `true`, `false` | 목록이 열린 상태이면 true, 아니면 false입니다. |
| TreeSelect | `trigger` | 열기 버튼 | `aria-expanded` | `true`, `false` | 목록이 열린 상태이면 true, 아니면 false입니다. |
| ColorPicker | `input` | 입력 | `aria-invalid` | `true`, `false`, `grammar`, `spelling` | 오류가 있으면 true입니다. 그 밖에는 앱이 전달한 값을 유지하며 지정하지 않으면 생략합니다. |
| DatePicker | `input` | 입력 | `aria-invalid` | `true`, `false`, `grammar`, `spelling` | 오류가 있으면 true입니다. 그 밖에는 앱이 전달한 값을 유지하며 지정하지 않으면 생략합니다. |
| DatePicker | `popup` | 팝업의 날짜 버튼 | `aria-pressed` | `true`, `false` | 선택한 날짜 또는 기간의 양 끝이면 true, 아니면 false입니다. |
| DatePicker | `popup` | 팝업의 날짜 버튼 | `aria-current` | `date` | 오늘에만 표시합니다. |
| DatePicker | `popup` | 팝업의 날짜 버튼 | `aria-disabled` | `true` | 허용 범위 안에서 isDateDisabled로 막은 날짜일 때만 표시합니다. |
| DatePicker | `popup` | 팝업의 날짜 버튼 | `data-unavailable` | `true` | 허용 범위 안에서 isDateDisabled로 막은 날에만 표시합니다. |
| DateRangePicker | `popup` | 팝업의 날짜 버튼 | `aria-disabled` | `true` | 허용 범위 안에서 선택을 막은 날이거나 그날을 지나야 하는 종료일일 때만 표시합니다. |
| DateRangePicker | `input` | 입력 | `aria-invalid` | `true`, `false`, `grammar`, `spelling` | 오류가 있으면 true입니다. 그 밖에는 앱이 전달한 값을 유지하며 지정하지 않으면 생략합니다. |
| DateRangePicker | `popup` | 팝업의 날짜 버튼 | `aria-pressed` | `true`, `false` | 선택한 날짜 또는 기간의 양 끝이면 true, 아니면 false입니다. |
| DateRangePicker | `popup` | 팝업의 날짜 버튼 | `aria-current` | `date` | 오늘에만 표시합니다. |
| DateRangePicker | `popup` | 팝업의 날짜 버튼 | `data-in-range` | `true` | 선택한 시작일과 종료일 사이의 날짜일 때만 표시합니다. |
| DateRangePicker | `popup` | 팝업의 날짜 버튼 | `data-preview-range` | `true` | 미리 보는 기간의 양 끝을 제외한 날짜일 때만 표시합니다. |
| DateTimePicker | `input` | 입력 | `aria-invalid` | `true`, `false`, `grammar`, `spelling` | 오류가 있으면 true입니다. 그 밖에는 앱이 전달한 값을 유지하며 지정하지 않으면 생략합니다. |
| DateTimePicker | `popup` | 팝업의 날짜 버튼 | `aria-pressed` | `true`, `false` | 선택한 날짜 또는 기간의 양 끝이면 true, 아니면 false입니다. |
| DateTimePicker | `popup` | 팝업의 날짜 버튼 | `aria-current` | `date` | 오늘에만 표시합니다. |
| DateTimePicker | `popup` | 팝업의 시·분·초 항목 | `aria-selected` | `true`, `false` | 현재 선택한 값이면 true, 아니면 false입니다. |
| DateTimeRangePicker | `input` | 입력 | `aria-invalid` | `true`, `false`, `grammar`, `spelling` | 오류가 있으면 true입니다. 그 밖에는 앱이 전달한 값을 유지하며 지정하지 않으면 생략합니다. |
| DateTimeRangePicker | `popup` | 팝업의 날짜 버튼 | `aria-pressed` | `true`, `false` | 선택한 날짜 또는 기간의 양 끝이면 true, 아니면 false입니다. |
| DateTimeRangePicker | `popup` | 팝업의 날짜 버튼 | `aria-current` | `date` | 오늘에만 표시합니다. |
| DateTimeRangePicker | `popup` | 팝업의 날짜 버튼 | `data-in-range` | `true` | 선택한 시작일과 종료일 사이의 날짜일 때만 표시합니다. |
| DateTimeRangePicker | `popup` | 팝업의 날짜 버튼 | `data-preview-range` | `true` | 미리 보는 기간의 양 끝을 제외한 날짜일 때만 표시합니다. |
| DateTimeRangePicker | `popup` | 팝업의 시·분·초 항목 | `aria-selected` | `true`, `false` | 현재 선택한 값이면 true, 아니면 false입니다. |
| DateRangePicker | `popup` | 팝업의 날짜 버튼 | `data-unavailable` | `true` | 허용 범위 안에서 isDateDisabled로 막은 날에만 표시합니다. |
| TimePicker | `input` | 입력 | `aria-invalid` | `true`, `false`, `grammar`, `spelling` | 오류가 있으면 true입니다. 그 밖에는 앱이 전달한 값을 유지하며 지정하지 않으면 생략합니다. |
| TimePicker | `popup` | 팝업의 시·분·초 항목 | `aria-selected` | `true`, `false` | 현재 선택한 값이면 true, 아니면 false입니다. |
