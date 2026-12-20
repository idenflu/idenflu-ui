# DataGrid 기능 범위의 근거

`DataGrid`의 기능 범위와 검증 항목은 아래 공식 문서를 비교해 선정했습니다. 구현의 우선순위와 공개 API는 이 디자인 시스템에 맞춘 결정입니다. 현재 속성과 동작은 [Data grid 문서](https://idenflu.github.io/idenflu-ui/#/components/data-grid)를 기준으로 합니다.

| 영역 | 참고 문서 | 확인한 내용 |
| --- | --- | --- |
| 필터 | [MUI Data Grid 필터](https://mui.com/x/react-data-grid/filtering/) | 열별 연산과 제어 상태 구분 |
| 열 크기 | [AG Grid 열 크기](https://www.ag-grid.com/react-data-grid/column-sizing/) | 드래그와 키보드 리사이즈 |
| 열 고정 | [TanStack Table 열 고정](https://tanstack.com/table/v8/docs/guide/column-pinning) | 고정 열의 너비와 순서 관리 |
| 내보내기 | [MUI Data Grid 내보내기](https://mui.com/x/react-data-grid/export/) | 표시 열·필터 결과·선택 행 구분과 수식 보호 |
| 편집 | [AG Grid 편집 시작·종료](https://www.ag-grid.com/react-data-grid/cell-editing-start-stop/) | 확정·취소 계약 |
| 역할 | [WAI APG Grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) | 실제 동작과 접근성 역할 일치 |
| 가상 스크롤 | [TanStack Virtual](https://tanstack.com/virtual/latest/docs/framework/react/react-virtual) | 런타임 의존성으로 사용하는 가상화 |
| 행 수·행 인덱스 | [WAI 행 수·행 인덱스](https://www.w3.org/WAI/ARIA/apg/practices/grid-and-table-properties/) | 부분 렌더링한 표의 `aria-rowcount`·`aria-rowindex` |
| 가상화와 보조기기 | [AG Grid 접근성 지침](https://www.ag-grid.com/react-data-grid/accessibility/) | 가상 모드의 행 수 정보와 실제 탐색 가능한 행의 차이 |

방향키 셀 이동이 없는 표에 `role="grid"`를 불완전하게 붙이지 않기 위해 native `table`과 Tab 탐색을 선택했습니다. 보조기기로 모든 행을 차례로 탐색해야 하는 화면에는 가상 스크롤 대신 페이지 이동을 권장합니다.
