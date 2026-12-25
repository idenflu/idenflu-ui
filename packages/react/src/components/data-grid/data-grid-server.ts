import type { DataGridFilters, DataGridSortModel } from './data-grid-types';

/** 서버에 요청할 조회 조건입니다. 한 번의 조작에서 바뀐 값을 모두 담습니다. */
export interface DataGridServerRequest {
  /** 검색어입니다. 입력한 글자 그대로 전달하며 검색 방법은 서버에서 정합니다. */
  query: string;
  /** 열 ID별 필터 값입니다. 형식은 DataGrid의 filters와 같습니다. */
  filters: DataGridFilters;
  /** 정렬 조건 목록입니다. 앞의 조건부터 적용합니다. */
  sortModel: DataGridSortModel;
  /** 1부터 시작하는 페이지입니다. */
  page: number;
  /** 페이지당 행 수입니다. */
  pageSize: number;
}

/** 서버가 검색, 필터, 정렬과 페이지 분할을 마친 행을 표시할 때 사용합니다. */
export interface DataGridServerOptions {
  /** 앱이 관리하는 현재 조회 조건입니다. onRequestChange로 받은 값을 그대로 다시 전달합니다. */
  request: DataGridServerRequest;
  /**
   * 조건을 적용한 서버의 전체 건수입니다. 표시 건수와 페이지 수를 계산합니다. 새 결과를 불러오는
   * 동안에는 이전 건수를 유지해야 페이지 이동이 사라지지 않습니다.
   */
  rowCount: number;
  /**
   * 사용자가 조회 조건을 바꿀 때 다음 조건 전체를 한 번 전달합니다. 검색, 필터, 정렬과 페이지당 행
   * 수를 바꾸면 1페이지로, 페이지를 이동하면 조건을 유지한 채 전달합니다. rowCount가 줄어 현재 페이지가
   * 없어지면 마지막 페이지를 전달합니다. 처음 표시할 때는 호출하지 않습니다.
   */
  onRequestChange: (request: DataGridServerRequest) => void;
}

/** The request after a change of its criteria, or undefined when they stay the same. */
export function nextDataGridRequest(request: DataGridServerRequest, criteria: Partial<Omit<DataGridServerRequest, 'page'>>): DataGridServerRequest | undefined {
  const next = {...request, ...criteria};
  return JSON.stringify(next) === JSON.stringify(request) ? undefined : {...next, page:1};
}
