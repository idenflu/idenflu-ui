import * as React from "react";
import { Button } from "../button/Button";
import { Chip } from "../chip/Chip";
import { useLocale } from "../locale/LocaleProvider";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useFocusAfterReset } from "../../shared/use-focus-after-reset";

/** 결과에 적용된 조건 하나입니다. */
export interface FilterBarFilter {
  /** 조건을 구분하는 고유 값입니다. 해제 이벤트에서 어떤 조건인지 확인할 때 사용합니다. */
  id: string;
  /** 조건 이름입니다. 예: 담당 팀 */
  label: string;
  /** 적용한 값을 사람이 읽을 수 있는 문구로 표시합니다. 예: 플랫폼 개발 */
  value: string;
  /**
   * false면 해제 버튼 없이 표시합니다. 화면이 고정한 조건처럼 사용자가 지울 수
   * 없는 조건에 사용합니다.
   * @defaultValue true
   */
  removable?: boolean;
}

export interface FilterBarClassNames {
  /** 검색 필드를 감싼 영역입니다. */
  fields?: string;
  /** 조회·초기화 등 작업을 감싼 영역입니다. */
  actions?: string;
}

export interface FilterBarProps extends FocusWithinProps {
  /** 검색 영역(role="search")의 접근 가능한 이름입니다. */
  label: string;
  /** 검색 조건을 입력하는 필드입니다. 작업과 같은 줄에 배치하고 공간이 모자라면 다음 줄로 넘깁니다. */
  children?: React.ReactNode;
  /**
   * 필드 뒤에 놓는 조회·초기화·추가 작업입니다. 작업은 함께 묶여 마지막 필드 줄의 끝에 놓이고,
   * 공간이 모자라면 다음 줄로 함께 이동합니다.
   * @defaultValue undefined
   */
  actions?: React.ReactNode;
  /**
   * Enter나 type="submit" 버튼으로 제출하면 호출합니다. 페이지 이동은 항상 막으며,
   * 생략하면 Enter로 아무것도 제출하지 않는 즉시 반영형으로 동작합니다.
   * @defaultValue undefined
   */
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
  /**
   * 현재 결과에 적용된 조건입니다. 편집 중인 필드 값이 아니라 마지막으로 반영한
   * 조건을 전달합니다. 비어 있으면 요약 영역을 표시하지 않습니다.
   * @defaultValue []
   */
  filters?: readonly FilterBarFilter[];
  /**
   * 적용 조건 요약의 제목입니다. 요약 묶음의 접근 가능한 이름으로도 사용하므로
   * filters를 표시할 때 지정합니다.
   * @defaultValue undefined
   */
  filtersLabel?: React.ReactNode;
  /**
   * 조건 하나의 해제 버튼을 누르면 해당 조건과 함께 호출합니다. 조건 값과 다시
   * 조회할지는 호출 화면에서 정합니다. 조건이 사라지면 포커스를 다음 조건, 이전
   * 조건, 첫 필드 순서로 옮깁니다. 생략하면 조건을 표시만 합니다.
   * @defaultValue undefined
   */
  onFilterRemove?: (filter: FilterBarFilter) => void;
  /**
   * 지정하면 적용 조건 끝에 전체 해제 버튼을 표시하고, 누르면 호출합니다. 요약이
   * 사라지면 포커스를 첫 필드로 옮깁니다.
   * @defaultValue undefined
   */
  onFiltersClear?: () => void;
  /**
   * 전체 해제 버튼의 문구입니다.
   * @defaultValue 지역화 메시지의 dataGrid.resetFilters
   */
  clearFiltersLabel?: string;
  /**
   * 검색 영역의 id입니다. 요약 제목의 id도 이 값으로 만듭니다.
   * @defaultValue 자동 생성 ID
   */
  id?: string;
  /**
   * 바깥 form에 클래스를 추가합니다. 테두리·배경·여백 같은
   * 화면 전용 외형을 지정합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 검색 필드와 작업 영역에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  classNames?: FilterBarClassNames;
}

const isRendered = (node: React.ReactNode) =>
  node != null && node !== false && node !== true && node !== "";

const focusableControls =
  'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), [tabindex]';

/** First control in the area that Tab would reach, skipping hidden measuring copies. */
function firstControl(area: Element | null | undefined) {
  return Array.from(
    area?.querySelectorAll<HTMLElement>(focusableControls) ?? []
  ).find(
    (element) =>
      element.tabIndex >= 0 &&
      !element.closest('[hidden], [inert], [aria-hidden="true"]')
  );
}

/**
 * 검색 필드와 조회·초기화 작업, 결과에 적용된 조건을 한 영역에 배치합니다. 조건
 * 값, 조회 시점, 초기값, 로딩과 권한은 호출 화면이 관리합니다.
 *
 * @example
 * ```tsx
 * <FilterBar label="프로젝트 검색" onSubmit={search}
 *   actions={<Button type="submit">검색</Button>}
 *   filters={applied} filtersLabel="적용된 조건" onFilterRemove={remove}>
 *   <TextField label="프로젝트명" type="search" value={draft} onChange={change} />
 * </FilterBar>
 * ```
 */
export const FilterBar = React.forwardRef<HTMLFormElement, FilterBarProps>(
  function FilterBar(
    {
      label,
      children,
      actions,
      onSubmit,
      filters = [],
      filtersLabel,
      onFilterRemove,
      onFiltersClear,
      clearFiltersLabel,
      id,
      className,
      classNames,
      onFocus,
      onBlur,
      ...rest
    },
    ref
  ) {
    const text = useLocale().messages.dataGrid;
    const generatedId = React.useId();
    const baseId = id ?? generatedId;
    const filtersLabelId = `${baseId}-filters`;
    const visit = focusWithin({ onFocus, onBlur });
    const root = React.useRef<HTMLFormElement | null>(null);
    const summary = React.useRef<HTMLDivElement | null>(null);
    const removedIndex = React.useRef(0);
    React.useImperativeHandle(ref, () => root.current!, []);

    // When the pressed button leaves the DOM, keep focus in the bar: the chip that took the
    // removed one's place, the previous chip, or else the first field so the next condition
    // can be entered. Owners may apply the change later (after a query), so the request
    // waits for that commit. A bar without controls focuses the search landmark itself.
    const focusAfterRemoval = useFocusAfterReset(() => {
      const buttons = Array.from(
        summary.current?.querySelectorAll<HTMLButtonElement>(
          "[data-ids-remove-filter]:not(:disabled)"
        ) ?? []
      );
      const form = root.current;
      const next =
        buttons[Math.min(removedIndex.current, buttons.length - 1)] ??
        firstControl(form?.querySelector(".idsFilterBar-fields")) ??
        firstControl(form?.querySelector(".idsFilterBar-actions"));
      if (next) return next;
      if (form && !form.hasAttribute("tabindex")) {
        form.setAttribute("tabindex", "-1");
        form.addEventListener("blur", () => form.removeAttribute("tabindex"), {
          once: true,
        });
      }
      return form;
    });

    let removableIndex = 0;
    const items = filters.map((filter) => {
      const content = `${filter.label} · ${filter.value}`;
      if (!onFilterRemove || filter.removable === false) {
        return (
          <li key={filter.id}>
            <Chip
              className="idsFilterBar-filter idsFilterBar-staticFilter"
              variant="outline"
              size="md"
            >
              {content}
            </Chip>
          </li>
        );
      }
      const index = removableIndex++;
      return (
        <li key={filter.id}>
          <Chip
            className="idsFilterBar-filter"
            closable
            data-ids-remove-filter="true"
            closeLabel={text.removeFilter(filter.label, filter.value)}
            onClose={(event) => {
              removedIndex.current = index;
              focusAfterRemoval(event.currentTarget);
              onFilterRemove(filter);
            }}
          >
            {content}
          </Chip>
        </li>
      );
    });
    const labelled = isRendered(filtersLabel);

    return (
      <form
        {...dataAttributes(rest)}
        ref={root}
        id={id}
        role="search"
        aria-label={label}
        className={
          className ? `idsFilterBar-root ${className}` : "idsFilterBar-root"
        }
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.(event);
        }}
        {...visit}
      >
        {isRendered(children) && (
          <div className={`idsFilterBar-fields${classNames?.fields ? ` ${classNames.fields}` : ""}`}>{children}</div>
        )}
        {isRendered(actions) && (
          <div className={`idsFilterBar-actions${classNames?.actions ? ` ${classNames.actions}` : ""}`}>{actions}</div>
        )}
        {filters.length > 0 && (
          <div
            ref={summary}
            className="idsFilterBar-filters"
            role="group"
            aria-labelledby={labelled ? filtersLabelId : undefined}
          >
            {labelled && (
              <span id={filtersLabelId} className="idsFilterBar-filtersLabel">
                {filtersLabel}
              </span>
            )}
            <ul className="idsFilterBar-filterList">{items}</ul>
            {onFiltersClear && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(event) => {
                  removedIndex.current = 0;
                  focusAfterRemoval(event.currentTarget);
                  onFiltersClear();
                }}
              >
                {clearFiltersLabel ?? text.resetFilters}
              </Button>
            )}
          </div>
        )}
      </form>
    );
  }
);
