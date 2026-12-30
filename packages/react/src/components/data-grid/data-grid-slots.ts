import type * as React from 'react';
import type { DataGridToolbarItem } from './data-grid-toolbar';

export interface DataGridToolbarProps {
  /** 기본 제목과 전체 또는 선택 건수입니다. 조회 중이거나 실패하면 이전 조회의 건수임을 표시합니다. */
  heading: React.ReactNode;
  /** 활성화한 기본 도구입니다. 필요한 항목을 한 번씩 렌더링합니다. */
  tools: Readonly<Record<DataGridToolbarItem, React.ReactNode>>;
  /** toolbarOrder를 적용한 전체 도구 키의 순서입니다. */
  order: readonly DataGridToolbarItem[];
  /** 전달한 전체 행 수입니다. 서버 조회에서는 조건을 적용한 서버의 전체 건수입니다. */
  totalCount: number;
  /** 검색과 필터를 통과한 전체 건수입니다. 조회 중이거나 실패하면 0입니다. */
  filteredCount: number;
  /** 조회 조건에 가려진 행을 포함한 선택 건수입니다. */
  selectedCount: number;
  /** 데이터를 불러오는 중입니다. */
  loading: boolean;
  /** 조회 오류가 있습니다. */
  hasError: boolean;
  /** 현재 검색 결과를 내보낼 수 있습니다. server를 사용하면 현재 페이지를 뜻합니다. */
  canExport: boolean;
  /** 선택한 행을 내보낼 수 있습니다. server를 사용하면 현재 페이지에서 선택한 행이 있어야 합니다. */
  canExportSelected: boolean;
}

export type DataGridEmptyStateProps = {
  /** 화면에 표시할 기본 안내입니다. 미등록이면 emptyMessage를 반영합니다. */
  message: React.ReactNode;
} & (
  | { reason: 'empty'; onReset?: never }
  | {
      reason: 'noResults';
      /** 버튼의 onClick에 연결합니다. 검색, 열 필터와 externalConditions의 조건을 지우고 포커스를 복귀합니다. */
      onReset: React.MouseEventHandler<HTMLElement>;
    }
);

export interface DataGridPaginationProps {
  /** 페이지 이동 영역의 접근 가능한 이름입니다. */
  label: string;
  /** 1부터 시작하는 현재 페이지입니다. */
  page: number;
  /** 전체 페이지 수입니다. */
  pageCount: number;
  /** 이전 페이지가 있습니다. */
  canPrevious: boolean;
  /** 다음 페이지가 있습니다. */
  canNext: boolean;
  /** 범위 안의 다른 페이지로 이동합니다. 저장하지 않은 편집 내용이 있으면 이동하지 않습니다. */
  onPageChange: (page: number) => void;
}

/** 생략하면 기본 UI를 사용하고 null이면 해당 영역만 숨깁니다. */
export interface DataGridSlots {
  /** 기본 제목과 도구의 배치를 바꿉니다. 필터 요약과 내보내기 오류는 그리드가 관리합니다. */
  toolbar?: React.ComponentType<DataGridToolbarProps> | null;
  /** 등록된 행이 없거나 검색 결과가 없을 때 표시합니다. 로딩과 오류는 교체하지 않습니다. */
  emptyState?: React.ComponentType<DataGridEmptyStateProps> | null;
  /** 페이지 이동만 바꿉니다. footer를 지정하거나 페이지 이동을 끄면 사용하지 않습니다. */
  pagination?: React.ComponentType<DataGridPaginationProps> | null;
}
