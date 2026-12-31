import * as React from "react";
import { cva } from "class-variance-authority";
import { flushSync } from "react-dom";
import { KeyboardArrowDownIcon } from "../../icons";
import { Button } from "../button/Button";
import { Chip } from "../chip/Chip";
import { useDataGridMessages } from "../locale/data-grid-messages";
import { useLocale } from "../locale/LocaleProvider";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useFocusAfterReset } from "../../shared/use-focus-after-reset";
import { useValue } from "../../shared/use-value";

/** 결과에 적용된 조건 하나입니다. */
export interface FilterBarFilter {
  /** 조건을 구분하는 고유 값입니다. 해제 이벤트에서 어떤 조건인지 확인할 때 사용합니다. */
  id: string;
  /** 조건 이름입니다. 예: 담당 팀 */
  label: string;
  /** 적용한 값을 사람이 읽을 수 있는 문구로 표시합니다. 예: 플랫폼 개발 */
  value: string;
  /**
   * 같은 값을 지정한 조건을 한 묶음으로 표시하고 label은 한 번만 보여 줍니다. 이름이 같은
   * 다른 필드와 섞이지 않도록 'status'처럼 필드를 구분하는 값을 지정합니다. 묶음은 첫 조건의
   * 자리에 놓이고 그 조건의 label을 사용합니다. 생략하면 ‘이름 · 값’ 칩으로 따로 표시합니다.
   * @defaultValue undefined
   */
  group?: string;
  /**
   * false면 해제 버튼 없이 표시합니다. 화면이 고정한 조건처럼 사용자가 지울 수
   * 없는 조건에 사용합니다.
   * @defaultValue true
   */
  removable?: boolean;
}

/**
 * auto는 공간이 있으면 마지막 필드 줄의 끝, bottom은 필드 아래 별도 줄의 끝, stretch는
 * 필드 아래 한 줄을 같은 너비로 나눈 배치입니다.
 */
export type FilterBarActionLayout = "auto" | "bottom" | "stretch";

export interface FilterBarClassNames {
  /** 검색 필드를 감싼 영역입니다. */
  fields?: string;
  /** 접고 펼치는 상세 조건을 감싼 영역입니다. */
  details?: string;
  /** 조회·초기화 등 작업을 감싼 영역입니다. */
  actions?: string;
}

export interface FilterBarProps extends FocusWithinProps {
  /** 검색 영역(role="search")의 접근 가능한 이름입니다. */
  label: string;
  /** 검색 조건을 입력하는 필드입니다. 작업과 같은 줄에 배치하고 공간이 모자라면 다음 줄로 넘깁니다. */
  children?: React.ReactNode;
  /**
   * 접고 펼칠 상세 조건 필드입니다. 지정하면 기본 필드 뒤에 펼침 버튼을 표시합니다. 접어도
   * 필드를 유지하므로 입력값이 남고 폼 제출에 포함됩니다. 접힌 필드의 네이티브 검증 오류로
   * 제출이 막히면 영역을 엽니다.
   * @defaultValue undefined
   */
  details?: React.ReactNode;
  /**
   * 상세 조건 펼침 버튼의 문구입니다. 상세 영역의 접근 가능한 이름으로도 사용합니다.
   * @defaultValue 지역화 메시지의 filterBar.details
   */
  detailsLabel?: string;
  /**
   * 상세 조건의 펼침 여부를 앱에서 관리합니다. onDetailsOpenChange와 함께 지정합니다.
   * @defaultValue undefined
   */
  detailsOpen?: boolean;
  /**
   * 처음에 상세 조건을 펼칠지 정합니다.
   * @defaultValue false
   */
  defaultDetailsOpen?: boolean;
  /**
   * 버튼을 누르거나 접힌 필드의 오류로 펼침 여부를 바꿀 때 다음 값을 전달합니다.
   * @defaultValue undefined
   */
  onDetailsOpenChange?: (open: boolean) => void;
  /**
   * 필드 뒤에 놓는 조회·초기화·추가 작업입니다. 작업은 함께 묶여 마지막 필드 줄의 끝에 놓이고,
   * 공간이 모자라면 다음 줄로 함께 이동합니다.
   * @defaultValue undefined
   */
  actions?: React.ReactNode;
  /**
   * 작업의 위치와 너비입니다. auto는 공간이 있으면 마지막 필드 줄의 끝에, 부족하면 다음 줄에
   * 놓습니다. bottom은 항상 필드 아래 별도 줄의 끝에 놓고, stretch는 필드 아래 한 줄을 작업
   * 수만큼 같은 너비로 나눕니다.
   * @defaultValue 'auto'
   */
  actionLayout?: FilterBarActionLayout;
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

const actionsClasses = cva("idsFilterBar-actions", {
  variants: {
    layout: {
      auto: null,
      bottom: "idsFilterBar-actionsBottom",
      stretch: "idsFilterBar-actionsStretch",
    },
  },
});

/** Filters of one group together at the place of the first one, and the others on their own. */
function groupFilters(filters: readonly FilterBarFilter[]) {
  const entries: { group?: string; filters: FilterBarFilter[] }[] = [];
  const groups = new Map<string, FilterBarFilter[]>();
  for (const filter of filters) {
    const { group } = filter;
    const known = group ? groups.get(group) : undefined;
    if (known) {
      known.push(filter);
      continue;
    }
    const entry = { group, filters: [filter] };
    entries.push(entry);
    if (group) groups.set(group, entry.filters);
  }
  return entries;
}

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
      details,
      detailsLabel,
      detailsOpen,
      defaultDetailsOpen = false,
      onDetailsOpenChange,
      actions,
      actionLayout = "auto",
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
    const text = useDataGridMessages();
    const { filterBar: ownText } = useLocale().messages;
    const generatedId = React.useId();
    const baseId = id ?? generatedId;
    const filtersLabelId = `${baseId}-filters`;
    const visit = focusWithin({ onFocus, onBlur });
    const root = React.useRef<HTMLFormElement | null>(null);
    const summary = React.useRef<HTMLDivElement | null>(null);
    const removedIndex = React.useRef(0);
    const detailsToggle = React.useRef<HTMLButtonElement | null>(null);
    const detailsArea = React.useRef<HTMLDivElement | null>(null);
    const detailsId = `${baseId}-details`;
    const detailsName = detailsLabel ?? ownText.details;
    const [open, setOpen] = useValue(
      detailsOpen,
      defaultDetailsOpen,
      onDetailsOpenChange
    );
    React.useImperativeHandle(ref, () => root.current!, []);

    // A search button can close the details while one of their fields has focus.
    useClientLayoutEffect(() => {
      const area = detailsArea.current;
      if (!open && area?.contains(area.ownerDocument.activeElement))
        detailsToggle.current?.focus();
    }, [open]);

    const removeButtons = () =>
      Array.from(
        summary.current?.querySelectorAll<HTMLButtonElement>(
          "[data-ids-remove-filter]:not(:disabled)"
        ) ?? []
      );

    // When the pressed button leaves the DOM, keep focus in the bar: the chip that took the
    // removed one's place, the previous chip, or else the first field so the next condition
    // can be entered. Owners may apply the change later (after a query), so the request
    // waits for that commit. A bar without controls focuses the search landmark itself.
    const focusAfterRemoval = useFocusAfterReset(() => {
      const buttons = removeButtons();
      const form = root.current;
      const next =
        buttons[Math.min(removedIndex.current, buttons.length - 1)] ??
        firstControl(form?.querySelector(".idsFilterBar-fields")) ??
        detailsToggle.current ??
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

    const renderFilter = (filter: FilterBarFilter, content: string) => {
      if (!onFilterRemove || filter.removable === false) {
        return (
          <li key={`filter:${filter.id}`}>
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
      return (
        <li key={`filter:${filter.id}`}>
          <Chip
            className="idsFilterBar-filter"
            closable
            data-ids-remove-filter="true"
            closeLabel={text.removeFilter(filter.label, filter.value)}
            onClose={(event) => {
              removedIndex.current = removeButtons().indexOf(event.currentTarget);
              focusAfterRemoval(event.currentTarget);
              onFilterRemove(filter);
            }}
          >
            {content}
          </Chip>
        </li>
      );
    };
    const items = groupFilters(filters).map(({ group, filters: members }, index) => {
      const [first] = members;
      if (!group) return renderFilter(first, `${first.label} · ${first.value}`);
      const groupLabelId = `${filtersLabelId}-${index}`;
      return (
        <li key={`group:${group}`} className="idsFilterBar-group">
          <span id={groupLabelId} className="idsFilterBar-groupLabel">
            {first.label}
          </span>
          <ul className="idsFilterBar-filterList" aria-labelledby={groupLabelId}>
            {members.map((filter) => renderFilter(filter, filter.value))}
          </ul>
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
        // The browser moves to the first invalid field right after these events, and it
        // skips hidden ones, so the details have to be visible before the event ends.
        onInvalidCapture={(event) => {
          if (!open && detailsArea.current?.contains(event.target as Node))
            flushSync(() => setOpen(true));
        }}
        {...visit}
      >
        {isRendered(children) && (
          <div className={`idsFilterBar-fields${classNames?.fields ? ` ${classNames.fields}` : ""}`}>{children}</div>
        )}
        {isRendered(details) && (
          <>
            <Button
              ref={detailsToggle}
              variant="ghost"
              color="secondary"
              aria-expanded={open}
              aria-controls={detailsId}
              onClick={() => setOpen(!open)}
            >
              {detailsName}
              <KeyboardArrowDownIcon className="idsFilterBar-detailsIcon" />
            </Button>
            {/* Hidden, not unmounted: closed fields keep their values and still submit. */}
            <div
              ref={detailsArea}
              id={detailsId}
              role="group"
              aria-label={detailsName}
              hidden={!open}
              className={`idsFilterBar-details${classNames?.details ? ` ${classNames.details}` : ""}`}
            >
              {details}
            </div>
          </>
        )}
        {isRendered(actions) && (
          <div className={actionsClasses({ layout: actionLayout, className: classNames?.actions })}>{actions}</div>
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
