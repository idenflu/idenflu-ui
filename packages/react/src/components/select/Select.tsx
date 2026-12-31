import { useInheritedControlSize } from "../../shared/control-size";
import * as React from "react";
import { selectClasses, selectSlots } from "./select-styles";
import { RequiredMark } from "../../shared/RequiredMark";
import { hasFieldError } from "../../shared/field-error";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import type { LabelPositionProps } from "../../shared/field-types";
import { type Size } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { useFormReset } from "../../shared/use-form-reset";
import { searchKey } from "../../shared/search-key";
import { useTypeahead } from "../../shared/use-typeahead";
import { useOutsidePress } from "../../shared/use-outside-press";
import { InlineSelectTags } from "./InlineSelectTags";
import { useEscapeLayer } from "../../shared/escape-layer";
import { PopupLayer } from "../../shared/PopupLayer";
import { inertProps } from "../../shared/inert";
import { Button } from "../button/Button";
import { KeyboardArrowDownIcon, XIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";
import { NativeSelect } from "./NativeSelect";
import { SelectOptionRow } from "./SelectOptionRow";
import { SelectVirtualOptions } from "./SelectVirtualOptions";
import {
  applyBulkValues,
  bulkDeselects,
  customOptionsOf,
  firstValue,
  matchesSearch,
  newCustomValue,
  optionForText,
  searchResults,
  stepValue,
  toggleValue,
} from "./select-model";
import { useSelectQuery } from "./use-select-query";
import { useSelectedOptions } from "./use-selected-options";
import {
  useActiveOptionScroll,
  useLoadMore,
  usePopupPlacement,
  useSelectFocus,
  useValuesPopupDismiss,
} from "./use-select-dom";

/** 선택 목록의 옵션 하나입니다. */
export interface SelectOption {
  /**
   * 상태, 콜백과 폼 제출에 사용하는 고유한 값입니다. 빈 문자열은 선택하지 않은
   * 상태이므로 실제 옵션에는 비어 있지 않은 값을 사용합니다.
   */
  value: string;
  /** 필드와 목록에 표시하는 문구이며 검색 대상입니다. */
  label: string;
  /**
   * 목록에서 고를 수 없게 하고 키보드 이동에서 제외합니다. 이미 선택된 값이면 선택
   * 표시는 남기고 제출에서 제외합니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 기본 목록에 표시하는 보조 설명입니다. renderOption으로 바꾼 옵션에는 표시하지
   * 않습니다.
   * @defaultValue undefined
   */
  description?: string;
  /**
   * 기본 목록과 선택값 앞에 표시하는 장식 아이콘입니다. renderOption이나
   * renderValue로 바꾼 곳에는 표시하지 않습니다.
   * @defaultValue undefined
   */
  icon?: React.ReactNode;
}

/** renderOption에 전달하는 옵션의 상태입니다. 포커스와 선택은 목록이 관리합니다. */
export interface SelectOptionState {
  /** 선택한 옵션인지 나타냅니다. */
  selected: boolean;
  /** 방향키나 포인터로 가리키는 옵션인지 나타냅니다. Enter를 누르면 이 옵션을 고릅니다. */
  active: boolean;
  /** 고를 수 없는 옵션인지 나타냅니다. */
  disabled: boolean;
}

/**
 * Select의 내부 요소에 기본 클래스 뒤로 추가하는 클래스입니다. className은 다른
 * 필드처럼 바깥 요소에 적용합니다. 네이티브 입력이 없으므로 input 대신 trigger를
 * 사용합니다.
 */
export interface SelectClassNames {
  /** 화면에 보이는 라벨입니다. */
  label?: string;
  /** 보이는 입력 상자입니다. 트리거 버튼, SearchSelect의 검색 그룹이나 태그형 입력 상자입니다. */
  trigger?: string;
  /** 옵션 목록 팝업입니다. 읽기 전용 태그의 전체 값 팝업에도 적용합니다. */
  popup?: string;
  /** 목록의 각 옵션입니다. */
  option?: string;
  /** 필드 아래의 도움말입니다. */
  helperText?: string;
  /** 필드 아래의 오류와 필수 안내 문구입니다. */
  error?: string;
}

interface SelectShared<Option extends SelectOption = SelectOption>
  extends FocusWithinProps, LabelPositionProps {
  /** 고유하고 안정적인 value를 가진 옵션 목록입니다. */
  options: readonly Option[];
  /**
   * 목록의 옵션 내용을 바꿉니다. 목록이 열려 있을 때만 호출합니다. 반환한 내용이
   * 옵션의 접근 가능한 이름이 되므로 label을 포함하고 버튼 같은 조작 요소는 넣지
   * 않습니다. null이나 undefined를 반환하면 기본 내용을 표시합니다.
   * @defaultValue undefined
   */
  renderOption?: (option: Option, state: SelectOptionState) => React.ReactNode;
  /**
   * 필드나 태그에 표시하는 선택값을 옵션마다 바꿉니다. SearchSelect에서는 목록을
   * 닫았을 때 적용합니다. null이나 undefined를 반환하면 label을 표시합니다.
   * @defaultValue undefined
   */
  renderValue?: (option: Option) => React.ReactNode;
  /** 필드의 이름입니다. 트리거와 목록의 접근 가능한 이름에도 사용합니다. */
  label: string;
  /**
   * 화면에서 라벨을 숨기고 접근 가능한 이름은 유지합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * 트리거 버튼이나 SearchSelect 검색 입력의 id이며 라벨과 설명을 연결하는 기준입니다.
   * @defaultValue 자동 생성
   */
  id?: string;
  /**
   * FormData에 넣을 이름입니다. MultiSelect는 선택한 값마다 같은 이름으로
   * 제출합니다. 생략하면 폼에 제출하지 않습니다.
   * @defaultValue undefined
   */
  name?: string;
  /**
   * 필드를 조작할 수 없게 하고 FormData에서 제외합니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 선택을 바꿀 수 없지만 포커스할 수 있고 폼에 제출합니다.
   * @defaultValue false
   */
  readOnly?: boolean;
  /**
   * 선택한 값이 없을 때 표시하는 안내입니다. label을 대신하지 않습니다.
   * @defaultValue 현재 언어의 select.placeholder 문구
   */
  placeholder?: string;
  /**
   * 라벨, 선택 영역, 문구를 감싼 바깥 요소에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 클래스를 추가합니다. label, trigger, popup, option, helperText,
   * error 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: SelectClassNames;
  /**
   * 트리거와 옵션의 높이와 여백입니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: Size;
  /**
   * 선택이 없으면 제출을 막고 라벨 옆에 필수 표시를 추가합니다. 비활성 옵션만
   * 선택된 상태도 선택이 없는 것으로 봅니다.
   * @defaultValue false
   */
  required?: boolean;
  /**
   * 필수 라벨 옆에 표시할 내용입니다. LocaleProvider의 requiredMark보다 우선하며
   * false나 null은 표시를 숨깁니다. 필수 검증에는 영향을 주지 않습니다.
   * @defaultValue LocaleProvider의 requiredMark, 없으면 현재 언어의 필수 문구
   */
  requiredMark?: React.ReactNode;
  /**
   * 필드 아래에 표시하고 설명으로 연결하는 도움말입니다.
   * @defaultValue undefined
   */
  helperText?: React.ReactNode;
  /**
   * 필드 아래에 표시하는 외부 오류이며 내부 필수 오류보다 우선합니다. undefined,
   * null, false, 빈 문자열은 오류가 없는 것으로 봅니다.
   * @defaultValue undefined
   */
  error?: React.ReactNode;
  /**
   * 값이나 안내 문구 앞에 표시하는 장식 아이콘입니다.
   * @defaultValue undefined
   */
  prefixIcon?: React.ReactNode;
  /**
   * true이면 모든 옵션 앞에 체크박스를, false이면 선택한 옵션 앞에만 체크
   * 아이콘을 표시합니다.
   * @defaultValue MultiSelect는 true, Select와 SearchSelect는 false
   */
  checkbox?: boolean;
  /**
   * fixed는 목록을 화면 기준으로 최상위 레이어에 표시하고, absolute는 필드 안에
   * 배치합니다. absolute 목록은 스크롤 영역에서 잘릴 수 있습니다.
   * @defaultValue 'fixed'
   */
  popupStrategy?: "absolute" | "fixed";
  /**
   * 목록 아래에 고정해 표시하는 짧은 안내입니다. "앞쪽 20건만 표시합니다"처럼 목록을
   * 보면서 알아야 할 내용을 적습니다. 목록이 열려 있으면 조작 중인 입력의 설명으로
   * 연결하고, 서버 검색의 대기와 실패 중에는 숨깁니다. 누를 수 있는 요소는 넣지
   * 않습니다.
   * @defaultValue undefined
   */
  listNote?: React.ReactNode;
  /**
   * 입력 영역의 스타일입니다. fill은 채운 배경과 얇은 하단선을 사용하고 전체 테두리는
   * 호버에서 표시합니다. 목록과 팝업 검색창의 스타일은 바꾸지 않습니다.
   * @defaultValue 'default'
   */
  variant?: "default" | "fill";
  /**
   * 외부 설명의 id입니다. 내부 도움말과 오류에 이어서 연결합니다.
   * @defaultValue undefined
   */
  "aria-describedby"?: string;
  /**
   * 외부에서 지정하는 오류 상태입니다. 내부 오류가 있으면 true가 우선합니다.
   * @defaultValue undefined
   */
  "aria-invalid"?: boolean | "true" | "false";
}

export interface SelectProps<Option extends SelectOption = SelectOption> extends SelectShared<Option> {
  /**
   * 선택한 옵션의 value입니다. 지정하면 앱이 선택을 제어하며, 빈 문자열은 선택하지
   * 않은 상태입니다.
   * @defaultValue undefined
   */
  value?: string;
  /**
   * 앱이 제어하지 않을 때의 처음 선택값입니다. 폼을 초기화하면 이 값으로 돌아갑니다.
   * @defaultValue ''
   */
  defaultValue?: string;
  /**
   * 옵션을 고르면 새 value를, 선택을 지우면 빈 문자열을 전달합니다. 검색어 입력으로는
   * 호출하지 않습니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string) => void;
  /**
   * 필드 안에 선택을 지우는 버튼을 표시합니다. 값이 없거나 disabled, readOnly이면
   * 숨깁니다. 검색어 지우기는 선택을 유지합니다.
   * @defaultValue false
   */
  clearable?: boolean;
  /**
   * 목록 맨 앞에 표시하는 빈 값 항목의 문구입니다. "지정 안 함"처럼 고르지 않은 상태도
   * 하나의 선택일 때 사용합니다. 이 항목을 고르면 onValueChange에 빈 문자열을
   * 전달하고, 값이 비어 있는 필드에는 placeholder 대신 이 문구를 표시합니다. 폼에는 빈
   * 문자열로 제출하며 required 필드에서는 선택이 없는 것으로 봅니다.
   * @defaultValue undefined
   */
  emptyOptionLabel?: string;
}

/**
 * Search shared by SearchSelect and searchable MultiSelect. The app owns requests,
 * cancellation and response order; the field reports the search text, shows the
 * results it receives with their status and offers a retry.
 */
interface SelectSearch<Option extends SelectOption = SelectOption> {
  /**
   * local은 대소문자와 띄어쓰기를 구분하지 않고 label로 옵션을 거르고, server는 앱이
   * 검색어로 조회해 전달한 options를 그대로 표시합니다.
   * @defaultValue 'local'
   */
  searchMode?: "local" | "server";
  /**
   * 검색어가 바뀔 때마다 호출합니다. 목록을 닫거나 폼을 초기화해 검색어가 비면 빈
   * 문자열을 전달합니다. 선택값은 바꾸지 않습니다.
   * @defaultValue undefined
   */
  onQueryChange?: (query: string) => void;
  /**
   * 현재 검색어의 결과 상태입니다. loading과 error에서는 목록에 상태 문구만 표시해
   * 이전 결과를 고를 수 없게 합니다.
   * @defaultValue 'success'
   */
  searchStatus?: "success" | "loading" | "error";
  /**
   * searchStatus가 error이면 목록에 다시 시도 버튼을 표시하고, 누르면 입력창에 남아
   * 있는 검색어로 호출합니다.
   * @defaultValue undefined
   */
  onRetry?: (query: string) => void;
  /**
   * searchMode="server"에서 현재 결과에 없는 선택값의 label과 icon을 찾는
   * 목록입니다. disabled를 바꾸면 선택 가능 여부에 반영하지만, label만 전달해서는
   * 비활성 선택이 다시 활성화되지 않습니다.
   * @defaultValue undefined
   */
  selectedOptions?: readonly Option[];
  /**
   * searchMode="server"에서 현재 검색어의 다음 결과가 더 있는지 나타냅니다. 마지막 페이지를
   * 받으면 false로 바꿉니다. onLoadMore와 함께 지정합니다.
   * @defaultValue false
   */
  hasMore?: boolean;
  /**
   * hasMore인 목록의 끝에 가까워지면 현재 검색어로 호출합니다. 다음 페이지를 요청해 받은
   * 옵션을 options 뒤에 붙이세요. 같은 결과에서는 한 번만 자동으로 호출하므로
   * 새 옵션이 없는 응답을 받으면 hasMore를 false로 바꾸거나 loadMoreStatus를 error로 두세요.
   * @defaultValue undefined
   */
  onLoadMore?: (query: string) => void;
  /**
   * 다음 페이지를 불러오는 상태입니다. loading과 error에서도 이미 받은 옵션을 탐색하고 고를
   * 수 있습니다. error이면 자동으로 요청하지 않고 다시 시도 버튼으로 onLoadMore를 호출합니다.
   * @defaultValue 'idle'
   */
  loadMoreStatus?: "idle" | "loading" | "error";
  /**
   * 목록에서 보이는 옵션과 앞뒤 몇 개, 활성 옵션만 렌더링합니다. 옵션이 수백 개 이상일 때
   * 켜세요. 화면 밖 옵션은 브라우저의 페이지 내 검색으로 찾을 수 없습니다.
   * @defaultValue false
   */
  virtualized?: boolean;
  /**
   * 목록에 없는 문구도 값으로 받습니다. 검색어와 이름이 같은 항목이 없으면 목록
   * 끝에 입력한 문구를 고르는 항목을 표시하고, 고르면 앞뒤 공백을 뺀 문구가 value이자
   * 표시 문구가 됩니다. SearchSelect는 고르지 않고 필드를 벗어나도 입력한 문구를
   * 값으로 남기며 Escape는 이전 값으로 되돌립니다. MultiSelect는 searchable과 함께
   * 지정합니다.
   * @defaultValue false
   */
  allowCustomValue?: boolean;
}

export interface SearchSelectProps<Option extends SelectOption = SelectOption>
  extends SelectProps<Option>, SelectSearch<Option> {}

export interface MultiSelectProps<Option extends SelectOption = SelectOption>
  extends SelectShared<Option>, SelectSearch<Option> {
  /**
   * 선택한 옵션의 value 목록입니다. 지정하면 앱이 선택을 제어합니다.
   * @defaultValue undefined
   */
  value?: readonly string[];
  /**
   * 앱이 제어하지 않을 때의 처음 선택 목록입니다. 폼을 초기화하면 이 목록으로
   * 돌아갑니다.
   * @defaultValue []
   */
  defaultValue?: readonly string[];
  /**
   * 선택이 바뀔 때마다 전체 선택 목록을 새 배열로 전달합니다. 검색어 입력으로는
   * 호출하지 않습니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: string[]) => void;
  /**
   * 옵션 목록 위에 검색창을 표시합니다.
   * @defaultValue false
   */
  searchable?: boolean;
  /**
   * default는 선택한 라벨을 한 줄로 표시하고, inline은 하나씩 제거할 수 있는 태그로
   * 표시합니다.
   * @defaultValue 'default'
   */
  presentation?: "default" | "inline";
  /**
   * 모든 선택값을 지우는 버튼을 표시합니다.
   * @defaultValue false
   */
  clearable?: boolean;
  /**
   * searchable과 함께 지정하면 검색어와 일치하는 활성 옵션을 모두 선택하는 버튼을
   * 표시합니다. 모두 선택한 상태에서는 그 옵션만 해제합니다. 검색어가 없으면 전체 활성
   * 옵션이 대상입니다.
   * @defaultValue false
   */
  showSelectAll?: boolean;
  /**
   * 표시할 라벨 수입니다. 나머지는 개수로 줄여 표시합니다. 양의 정수만 적용하며
   * presentation="inline"에서는 사용하지 않습니다.
   * @defaultValue undefined
   */
  maxVisibleLabels?: number;
  /**
   * presentation="inline"에서 표시할 태그 수입니다. responsive는 입력 너비에 맞추고,
   * 0은 개수만 표시합니다. 태그 하나도 들어가지 않는 폭에서는 첫 이름을 제거 버튼 없이 표시하며,
   * 목록에서 선택을 해제할 수 있습니다.
   * @defaultValue 'responsive'
   */
  maxVisibleTags?: number | "responsive";
}

interface SelectCoreProps extends SelectShared, SelectSearch {
  selected: readonly string[];
  onSelect: (value: string) => void;
  onReset: () => void;
  multiple?: boolean;
  searchable?: boolean;
  presentation?: "default" | "inline";
  clearable?: boolean;
  emptyOptionLabel?: string;
  maxVisibleLabels?: number;
  maxVisibleTags?: number | "responsive";
  showSelectAll?: boolean;
  onClear?: () => void;
  /** Replaces the whole multiple selection in one change. */
  onSelectMany?: (values: readonly string[]) => void;
  buttonRef?: React.ForwardedRef<HTMLButtonElement>;
  inputRef?: React.ForwardedRef<HTMLInputElement>;
}

const SelectCore = ({
  options,
  renderOption,
  renderValue,
  label,
  hideLabel = false,
  labelPosition = "top",
  id: idProp,
  name,
  disabled,
  readOnly,
  placeholder: placeholderProp,
  className,
  classNames,
  size: sizeProp,
  required,
  requiredMark,
  helperText,
  error,
  prefixIcon,
  popupStrategy,
  listNote,
  selected,
  onSelect,
  onReset,
  multiple,
  checkbox = multiple ?? false,
  searchable,
  presentation = "default",
  clearable = false,
  emptyOptionLabel,
  maxVisibleLabels,
  maxVisibleTags = "responsive",
  showSelectAll = false,
  onClear,
  onSelectMany,
  variant,
  searchMode = "local",
  onQueryChange,
  searchStatus = "success",
  onRetry,
  selectedOptions: knownOptions,
  allowCustomValue = false,
  hasMore = false,
  onLoadMore,
  loadMoreStatus = "idle",
  virtualized = false,
  buttonRef,
  inputRef,
  onFocus,
  onBlur,
  ...rest
}: SelectCoreProps) => {
  const size = useInheritedControlSize(sizeProp);
  const text = useLocale().messages.select;
  // The empty value as an item of its own. It has no application fields, so it is never
  // passed to the renderers, and it replaces an option an app gave the empty value.
  const emptyOption = React.useMemo<SelectOption | null>(
    () =>
      emptyOptionLabel && !multiple ? { value: "", label: emptyOptionLabel } : null,
    [emptyOptionLabel, multiple]
  );
  const emptyShown = emptyOption && !selected.length ? emptyOption.label : null;
  const placeholder = placeholderProp ?? text.placeholder;
  const generatedId = React.useId();
  const id = idProp ?? generatedId;
  const triggerId = idProp ?? `${id}-trigger`;
  const forwarded = dataAttributes(rest);
  const visit = focusWithin({ onFocus, onBlur });
  const labelLeft = labelPosition === "left" && !hideLabel;
  const root = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(buttonRef, () => trigger.current!, [
    presentation,
    searchable,
    multiple,
  ]);
  React.useImperativeHandle(inputRef, () => search.current!, [
    searchable,
    multiple,
  ]);
  const popupElement = React.useRef<HTMLDivElement>(null);
  const popupOptions = React.useRef<HTMLUListElement>(null);
  const control = React.useRef<HTMLDivElement>(null);
  const valuesPopup = React.useRef<HTMLDivElement>(null);
  const valuesList = React.useRef<HTMLUListElement>(null);
  const [open, setOpen] = React.useState(false);
  const [valuesOpen, setValuesOpen] = React.useState(false);
  const { query, searchText, changeQuery } = useSelectQuery(onQueryChange);
  const typeahead = useTypeahead();
  const [active, setActive] = React.useState<string | null>(null);
  const [attempted, setAttempted] = React.useState(false);
  // Counts clear-button activations so the commit that applies one can restore focus.
  const [clearRequest, setClearRequest] = React.useState(0);
  const server = Boolean(searchable) && searchMode === "server";
  const status = searchable ? searchStatus : "success";
  // Results that do not belong to the current search text can neither be shown nor chosen.
  const resultsPending = status !== "success";
  const retryAvailable =
    status === "error" && Boolean(onRetry) && !disabled && !readOnly;
  // A bulk selection may contain every option. Look up each value once per row.
  const selectedSet = new Set(selected);
  const custom = Boolean(searchable) && allowCustomValue;
  const { selectedOptions, unresolved, remember } = useSelectedOptions(
    server,
    custom,
    selectedSet,
    options,
    knownOptions,
    status
  );
  // Values shown as selected that the form cannot submit. A disabled field submits nothing.
  const unavailableOptions = disabled
    ? []
    : selectedOptions.filter((option) => option.value !== "" && option.disabled);
  const selectedLabels = selectedOptions.map((option) => option.label);
  const labelLimit =
    maxVisibleLabels !== undefined &&
    Number.isInteger(maxVisibleLabels) &&
    maxVisibleLabels > 0
      ? maxVisibleLabels
      : Infinity;
  const searchInput = searchable && !multiple;
  const inline = multiple && presentation === "inline";
  const summarized = multiple && !inline && selectedOptions.length > labelLimit;
  const shownOptions = summarized
    ? selectedOptions.slice(0, labelLimit)
    : selectedOptions;
  // Reuse the same content for visible tags, their width measurements and the read-only list.
  const customValues =
    renderValue && !(searchInput && open)
      ? shownOptions.map((option) =>
          unresolved?.has(option.value) ? null : renderValue(option)
        )
      : undefined;
  // Null while nothing is selected, so the field shows its placeholder in the muted color.
  const renderDisplayValue = () => {
    if (!selectedOptions.length) return null;
    const labels = customValues
      ? shownOptions.map((option, index) => (
          <React.Fragment key={option.value}>
            {index > 0 && ", "}
            {customValues[index] ?? option.label}
          </React.Fragment>
        ))
      : (summarized ? selectedLabels.slice(0, labelLimit) : selectedLabels).join(", ");
    if (!summarized) return labels || null;
    return (
      <span className="idsSelect-valueSummary">
        <span className="idsSelect-summaryLabels">{labels}</span>
        <span className="idsSelect-summaryCount">
          {text.moreSelected(selectedLabels.length - labelLimit)}
        </span>
      </span>
    );
  };
  const displayValue = renderDisplayValue() ?? emptyShown;
  const validSelected = selectedOptions
    .filter((option) => option.value !== "" && !option.disabled)
    .map((option) => option.value);
  const requiredInvalid = Boolean(
    attempted && required && !readOnly && !validSelected.length
  );
  const externalError = hasFieldError(error);
  // Shown as soon as a selection becomes unavailable, not only after submitting.
  const unavailableMessage = unavailableOptions.length
    ? text.unavailableSelected(unavailableOptions.map((option) => option.label))
    : null;
  const message = externalError
    ? error
    : requiredInvalid
    ? unavailableMessage
      ? `${text.required} ${unavailableMessage}`
      : text.required
    : unavailableMessage;
  const invalid =
    message != null ||
    rest["aria-invalid"] === true ||
    rest["aria-invalid"] === "true";
  // A note about results, such as how many are shown, does not apply until they arrive.
  const noteId =
    open &&
    !resultsPending &&
    listNote != null &&
    typeof listNote !== "boolean" &&
    listNote !== ""
      ? `${id}-note`
      : undefined;
  const popupSearch = Boolean(multiple && searchable);
  const describedBy =
    [
      rest["aria-describedby"],
      helperText != null && `${id}-help`,
      message != null && `${id}-error`,
      !popupSearch && noteId,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  // Server results already match the search text, such as an employee number missing from the label.
  const filter = searchable && !server && searchKey(searchText.text);
  const provided = React.useMemo(
    () =>
      emptyOption
        ? [emptyOption, ...options.filter((option) => option.value !== "")]
        : options,
    [emptyOption, options]
  );
  // Selected values without an option follow the options, so they can be deselected in the
  // list. One deselected by mistake stays there until the list closes.
  const openCustom = React.useRef(new Set<string>());
  useClientLayoutEffect(() => {
    if (!open || !custom) openCustom.current.clear();
    else unresolved?.forEach((value) => openCustom.current.add(value));
  });
  const customOptions = custom
    ? customOptionsOf([...openCustom.current, ...(unresolved ?? [])], options)
    : [];
  const listed = customOptions.length ? [...provided, ...customOptions] : provided;
  const customText = (typed: string) => (custom ? newCustomValue(typed, listed) : null);
  const isSelected = (option: SelectOption) =>
    option === emptyOption ? !selected.length : selectedSet.has(option.value);
  const firstOf = (items: readonly SelectOption[]) =>
    firstValue(items, emptyOption, selected.length > 0);
  // The first enabled option whose label matches typed text. Server results are not known yet.
  const localMatch = (next: string) => {
    if (server) return null;
    const key = searchKey(next);
    const matches = listed.filter(
      (option) => !option.disabled && matchesSearch(option, key)
    );
    return key ? matches[0]?.value ?? customText(next) : firstOf(matches);
  };
  const typeQuery = (event: React.ChangeEvent<HTMLInputElement>) => {
    changeQuery(event.target.value);
    // Results kept during a composition keep their active option too.
    const next = searchText.read(event);
    if (server || next !== searchText.text) setActive(localMatch(next));
  };
  const endComposition = (event: React.CompositionEvent<HTMLInputElement>) => {
    const { value } = event.currentTarget;
    if (!open || value === searchText.text) return;
    searchText.release();
    setActive(localMatch(value));
  };
  const results = resultsPending
    ? []
    : searchResults(listed, filter, server && query, emptyOption, customOptions);
  const newValue = resultsPending ? null : customText(searchText.text);
  const newOption: SelectOption | null =
    newValue === null ? null : { value: newValue, label: text.customValue(newValue) };
  const visible = newOption ? [...results, newOption] : results;
  /** Whether the app provided the option, so its renderers and records apply. */
  const isProvided = (option: SelectOption) =>
    option !== emptyOption && option !== newOption && !customOptions.includes(option);
  const enabled = visible.filter((option) => !option.disabled);
  // New server results arrive without a keyboard position; start from the first enabled result.
  const activeValue =
    server && !enabled.some((option) => option.value === active)
      ? firstOf(enabled)
      : active;
  // The bulk action covers enabled options matching the search among those provided, never unloaded data.
  const bulkAvailable = Boolean(
    multiple && searchable && showSelectAll && onSelectMany
  );
  const bulkValues = bulkAvailable
    ? enabled
        .filter((option) => option !== newOption)
        .map((option) => option.value)
        .filter(Boolean)
    : [];
  const bulkDeselect = bulkDeselects(bulkValues, selectedSet);
  const applyBulk = () => {
    if (disabled || readOnly || !onSelectMany || !bulkValues.length) return;
    if (!bulkDeselect) remember(enabled.filter(isProvided));
    onSelectMany(applyBulkValues(selectedSet, bulkValues, bulkDeselect));
  };
  // Single selection hides its clear button when nothing visible is selected.
  const canClear =
    !disabled &&
    !readOnly &&
    (multiple ? selected.length > 0 : selectedOptions.length > 0);
  const clearSelection = () => {
    if (!canClear || !onClear) return;
    setClearRequest((count) => count + 1);
    onClear();
  };
  const shownLabel = selectedLabels[0];
  useSelectFocus(
    root,
    search,
    trigger,
    open,
    searchable,
    searchInput,
    selected.length,
    clearRequest,
    shownLabel,
    emptyShown
  );
  useFormReset(root, () => {
    onReset();
    setOpen(false);
    setValuesOpen(false);
    changeQuery("");
    setActive(null);
    setAttempted(false);
  });

  usePopupPlacement(open, popupStrategy, root, popupElement, [
    options,
    query,
    visible.length,
    status,
    loadMoreStatus,
  ]);

  // Leaving a SearchSelect that accepts custom values keeps the text the field shows. Only
  // Escape goes back to the previous value.
  const keepTypedText = () => {
    if (!custom || !searchInput || !open || disabled || readOnly || !query.trim()) return;
    const option = optionForText(listed, query);
    const next = option ? option.value : customText(query);
    if (next === null || (option && isSelected(option))) return;
    if (option && isProvided(option)) remember([option]);
    onSelect(next);
  };
  useOutsidePress(open, root, "pointerdown", () => {
    keepTypedText();
    setOpen(false);
    changeQuery("");
  });
  React.useEffect(() => {
    if (disabled || readOnly) {
      if (
        readOnly &&
        open &&
        popupElement.current?.contains(
          popupElement.current.ownerDocument.activeElement
        )
      )
        trigger.current?.focus();
      setOpen(false);
      changeQuery("");
      setActive(null);
      setAttempted(false);
    }
  }, [disabled, readOnly]);
  React.useEffect(() => {
    if (open && multiple && searchable)
      search.current?.focus({ preventScroll: true });
  }, [open, multiple, searchable]);
  const openMenu = () => {
    if (disabled || readOnly) return;
    setOpen(true);
    setActive(
      enabled.find(isSelected)?.value ?? firstOf(enabled)
    );
  };
  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    changeQuery("");
    if (!restoreFocus) return;
    (searchInput ? search : trigger).current?.focus();
  };
  // The icons beside the SearchSelect input belong to it, so pressing them opens the list too.
  const openSearch = () => {
    search.current?.focus();
    if (!open) openMenu();
  };
  const focusInlineControl = () => {
    if (open && searchable) search.current?.focus();
    else trigger.current?.focus();
  };
  const openInlineMenu = () => {
    if (disabled || readOnly) return;
    focusInlineControl();
    if (!open) openMenu();
  };
  useEscapeLayer(open, root, () => closeMenu(true));
  // Read-only inline tags list every selected value from the count without changing them.
  const valuesAvailable = Boolean(inline && readOnly && !disabled);
  const showValues = valuesOpen && valuesAvailable;
  const valuesId = `${id}-values`;
  const closeValues = useValuesPopupDismiss(
    root,
    valuesPopup,
    showValues,
    valuesAvailable,
    setValuesOpen
  );
  const activeIndex = visible.findIndex((option) => option.value === activeValue);
  // More results of the current search text, which the app adds behind those it already has.
  const paged = server && Boolean(onLoadMore) && !resultsPending && !disabled && !readOnly;
  const more = paged && hasMore;
  const moreFailed = more && loadMoreStatus === "error";
  const loadMore = useLoadMore(
    open && paged ? query : null,
    more && loadMoreStatus === "idle",
    popupOptions,
    `${options.length} ${options[options.length - 1]?.value}`,
    visible.length - 1 - activeIndex,
    () => onLoadMore?.(query)
  );
  // Read aloud, because new options behind the active one are not noticed otherwise.
  const [arrived, setArrived] = React.useState(0);
  const waiting = React.useRef<{ query: string; count: number } | null>(null);
  React.useEffect(() => {
    if (!open || !paged || waiting.current?.query !== query) {
      waiting.current = null;
      setArrived(0);
    }
    if (open && more && loadMoreStatus === "loading") {
      waiting.current ??= { query, count: options.length };
    } else if (waiting.current && loadMoreStatus === "idle") {
      setArrived(options.length - waiting.current.count);
      waiting.current = null;
    }
  }, [open, paged, more, loadMoreStatus, query, options.length]);
  const move = (delta: number) => {
    // The last option leads to the next page instead of back to the first one.
    if (more && delta > 0 && activeValue !== null && activeValue === enabled[enabled.length - 1]?.value) return;
    setActive(stepValue(enabled, activeValue, delta));
  };
  const selectOption = (value: string) => {
    if (newOption && value === newOption.value) {
      if (readOnly) return;
      onSelect(value);
      if (!multiple) return closeMenu(true);
      // Ready for the next one. Enter pressed again must not remove the value just added.
      changeQuery("");
      setActive(null);
      return;
    }
    const option = listed.find((item) => item.value === value);
    if (readOnly || resultsPending || !option || option.disabled) return;
    if (isProvided(option)) remember([option]);
    onSelect(value);
    if (!multiple) closeMenu(true);
  };
  const latestSelectOption = React.useRef(selectOption);
  latestSelectOption.current = selectOption;
  const selectRow = React.useCallback(
    (value: string) => latestSelectOption.current(value),
    []
  );
  const retryShown = retryAvailable || moreFailed;
  const retry = () => {
    if (!retryShown) return;
    // The retry action leaves with the error, so focus stays in the search with its text.
    search.current?.focus();
    if (moreFailed) loadMore();
    else onRetry?.(query);
  };
  // Tab from the popup search reaches the search clear and bulk buttons before leaving the list.
  const popupActionAfterSearch =
    bulkAvailable && (query !== "" || bulkValues.length > 0);
  const tabOut = () => {
    keepTypedText();
    setOpen(false);
    changeQuery("");
  };
  const closeOnTabOut = (event: React.KeyboardEvent, last: boolean) => {
    if (event.key === "Tab" && !event.shiftKey && last) tabOut();
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (readOnly) return;
    if (event.key === "Tab") {
      // The retry action follows the search, after the search clear and bulk buttons.
      if (
        !event.shiftKey &&
        open &&
        event.currentTarget === search.current &&
        ((multiple && popupActionAfterSearch) || retryShown)
      )
        return;
      tabOut();
      return;
    }
    // Keys pressed while an input method composes text, including Safari's Enter
    // that ends the composition (keyCode 229), belong to the input method.
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)
      return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) openMenu();
      else move(event.key === "ArrowDown" ? 1 : -1);
    } else if (
      open &&
      (event.key === "Home" || event.key === "End") &&
      !(event.target instanceof HTMLInputElement)
    ) {
      event.preventDefault();
      setActive(
        (event.key === "Home" ? enabled[0] : enabled[enabled.length - 1])
          ?.value ?? null
      );
    } else if (
      open &&
      event.key === "Enter" &&
      retryAvailable &&
      event.currentTarget === search.current
    ) {
      // A failed search has no options, so Enter in its search repeats the request.
      event.preventDefault();
      retry();
    } else if (
      open &&
      (event.key === "Enter" ||
        (event.key === " " && !(event.target instanceof HTMLInputElement)))
    ) {
      event.preventDefault();
      // Without emptyOptionLabel an option with the empty value is only a placeholder.
      if (activeValue || (emptyOption && activeValue === "")) selectOption(activeValue);
    } else if (!searchable && typeahead.accepts(event)) {
      // Without a search, typing the start of a label opens the list on that option.
      event.preventDefault();
      const index = typeahead.find(
        event,
        enabled.map((option) => option.label),
        enabled.findIndex((option) =>
          open ? option.value === activeValue : isSelected(option)
        )
      );
      if (!open) openMenu();
      if (enabled[index]) setActive(enabled[index].value);
    }
  };
  const listId = `${id}-list`;
  const prefix =
    prefixIcon != null ? (
      <span
        className={searchInput ? "idsField-prefix idsSelect-prefixIcon" : "idsSelect-prefixIcon"}
        aria-hidden="true"
        onMouseDown={searchInput ? (event) => event.preventDefault() : undefined}
        onClick={searchInput && !disabled ? openSearch : undefined}
      >
        {prefixIcon}
      </span>
    ) : null;
  // A virtualized list scrolls itself, together with the heights it reads.
  useActiveOptionScroll(open && !virtualized, popupOptions, activeIndex, id);
  // Select places it over the trigger, which cannot hold a button; SearchSelect ends its search group with it.
  const valueClear =
    clearable && !multiple ? (
      <button
        type="button"
        tabIndex={0}
        className={`idsField-action ${selectSlots.valueClear}`}
        aria-label={text.clearSelection(label)}
        hidden={!canClear}
        onClick={clearSelection}
      >
        <XIcon className={selectSlots.clearIcon} />
      </button>
    ) : null;
  const triggerClass = classNames?.trigger ? ` ${classNames.trigger}` : "";
  const popupClass = classNames?.popup ? ` ${classNames.popup}` : "";
  const moreStatus = moreFailed
    ? text.loadMoreFailed
    : more && loadMoreStatus === "loading"
    ? text.loadingMore
    : null;
  // Only a search that succeeded without results is reported as empty.
  const listStatus =
    status === "loading"
      ? text.searching
      : status === "error"
      ? text.searchFailed
      : visible.some((option) => option === newOption || isProvided(option)) ||
        (visible.length && !server) ||
        moreStatus
      ? null
      : server && !query.trim()
      ? text.searchPrompt
      : query.trim()
      ? text.noResults
      : text.noOptions;
  const optionClass = classNames?.option ? ` ${classNames.option}` : "";
  const renderRow = (index: number) => {
    const option = visible[index];
    return (
      <SelectOptionRow
        key={option.value}
        id={`${id}-option-${index}`}
        option={option}
        selected={option !== newOption && isSelected(option)}
        isNew={option === newOption}
        active={activeValue === option.value}
        checkbox={checkbox}
        className={`idsSelect-option${optionClass}`}
        position={virtualized || more ? index + 1 : undefined}
        total={more ? -1 : virtualized ? visible.length : undefined}
        renderOption={isProvided(option) ? renderOption : undefined}
        onActivate={setActive}
        onSelect={selectRow}
      />
    );
  };
  const popup = (
    <PopupLayer
      open={open}
      anchorRef={searchInput || inline ? control : trigger}
      popupRef={popupElement}
      scrollAreaRef={popupOptions}
      matchAnchorWidth
      onAnchorHidden={() => {
        keepTypedText();
        closeMenu();
      }}
      strategy={popupStrategy}
      data-size={size ?? "md"}
      className={`idsControl ${selectSlots.popup}${popupClass}`}
      data-popup-strategy={popupStrategy === "fixed" ? "fixed" : undefined}
      onMouseDown={(event) => {
        // A pointer press keeps focus where it is, so the search keeps its text and the
        // field does not lose focus to a message or the space around the options.
        if (!(event.target as Element).closest("input")) event.preventDefault();
      }}
    >
      {popupSearch && (
        <div className={`idsField-group ${selectSlots.popupSearch}`}>
          <input
            ref={search}
            className={`idsField-input ${selectSlots.popupInput}`}
            type="search"
            role="combobox"
            aria-label={text.search(label)}
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={
              open && activeIndex >= 0
                ? `${id}-option-${activeIndex}`
                : undefined
            }
            aria-describedby={noteId}
            value={query}
            onChange={typeQuery}
            onCompositionEnd={endComposition}
            onKeyDown={onKeyDown}
          />
          {query && (
            <button
              type="button"
              tabIndex={0}
              className="idsField-action"
              aria-label={text.clearSearch}
              onClick={() => {
                changeQuery("");
                setActive(localMatch(""));
                search.current?.focus();
              }}
              onKeyDown={(event) =>
                closeOnTabOut(
                  event,
                  bulkAvailable && !bulkValues.length && !retryShown
                )
              }
            >
              <XIcon className={selectSlots.clearIcon} />
            </button>
          )}
        </div>
      )}
      {bulkAvailable && (
        <button
          type="button"
          tabIndex={0}
          className="idsSelect-bulkAction"
          disabled={!bulkValues.length}
          onClick={applyBulk}
          onKeyDown={(event) => closeOnTabOut(event, !retryShown)}
        >
          {(more
            ? bulkDeselect
              ? text.deselectLoadedResults
              : text.selectLoadedResults
            : bulkDeselect
            ? text.deselectResults
            : text.selectResults)(bulkValues.length)}
        </button>
      )}
      <ul
        ref={popupOptions}
        id={listId}
        className="idsSelect-options"
        role="listbox"
        aria-label={label}
        // Browsers stop at a scrolling list with Tab, which would come before the retry button.
        tabIndex={moreFailed ? -1 : undefined}
        hidden={visible.length === 0 && status !== "loading"}
        data-virtualized={virtualized || undefined}
        aria-multiselectable={multiple || undefined}
        aria-busy={status === "loading" || undefined}
      >
        {/* A closed list keeps only its element, so aria-controls resolves without any options. */}
        {open &&
          (virtualized ? (
            <SelectVirtualOptions
              listRef={popupOptions}
              values={visible.map((option) => option.value)}
              activeIndex={activeIndex}
              idPrefix={`${id}-option-`}
              renderRow={renderRow}
            />
          ) : (
            visible.map((_, index) => renderRow(index))
          ))}
        {/* The place of the next page. The status below the list says the same to screen readers. */}
        {open && more && !moreFailed && visible.length > 0 && (
          <li className="idsSelect-more" role="presentation" aria-hidden="true">
            {moreStatus}
          </li>
        )}
      </ul>
      {listStatus != null && (
        <p
          className={selectSlots.empty}
          role="status"
          data-status={status === "success" ? undefined : status}
        >
          {listStatus}
        </p>
      )}
      {paged && (
        <p
          className={
            moreFailed || (moreStatus && !visible.length)
              ? selectSlots.empty
              : "idsSelect-visuallyHidden"
          }
          role="status"
          data-status={moreFailed ? "error" : undefined}
        >
          {moreStatus ?? (arrived > 0 ? text.moreLoaded(arrived) : null)}
        </p>
      )}
      {noteId && (
        <p id={noteId} className="idsSelect-note" role="status">
          {listNote}
        </p>
      )}
      {retryShown && (
        <button
          type="button"
          tabIndex={0}
          className="idsSelect-retry"
          onClick={retry}
          onKeyDown={(event) => closeOnTabOut(event, true)}
        >
          {text.retry}
        </button>
      )}
    </PopupLayer>
  );
  return (
    <div
      className={`${selectSlots.field}${hideLabel ? " idsField-labelHidden" : ""}${
        labelLeft ? " idsField-horizontal idsControl" : ""
      }${className ? ` ${className}` : ""}`}
      data-size={labelLeft ? size ?? "md" : undefined}
    >
      <label
        className={`idsField-label${
          classNames?.label ? ` ${classNames.label}` : ""
        }`}
        htmlFor={triggerId}
      >
        {label}
        {required && !hideLabel && <RequiredMark mark={requiredMark} />}
      </label>
      <div
        ref={root}
        data-open={open || undefined}
        className={selectClasses({
          search: searchInput,
          variant,
        })}
        data-size={size}
        data-multiselect={multiple ? true : undefined}
        data-readonly={readOnly ? true : undefined}
        {...visit}
      >
        <NativeSelect
          name={name}
          multiple={multiple}
          required={required && !readOnly}
          disabled={disabled}
          value={multiple ? validSelected : validSelected[0] ?? ""}
          controlRef={searchInput ? search : trigger}
          onInvalid={() => setAttempted(true)}
        >
          {!multiple && <option value="">{placeholder}</option>}
          {/* The form needs only the selection, not every option it was chosen from. */}
          {selectedOptions
            .filter((option) => option.value !== "")
            .map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                {option.label}
              </option>
            ))}
        </NativeSelect>
        {searchInput ? (
          <div
            className={`idsField-group idsSelect-searchControl${triggerClass}`}
            ref={control}
          >
            {prefix}
            <input
              {...forwarded}
              id={triggerId}
              ref={search}
              className="idsField-input idsSelect-searchInput"
              role="combobox"
              aria-label={label}
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={listId}
              aria-activedescendant={
                open && activeIndex >= 0
                  ? `${id}-option-${activeIndex}`
                  : undefined
              }
              aria-required={(required && !readOnly) || undefined}
              aria-readonly={readOnly || undefined}
              aria-describedby={describedBy}
              aria-invalid={invalid || rest["aria-invalid"]}
              disabled={disabled}
              readOnly={readOnly}
              // An empty search keeps the current selection readable while the list is open.
              placeholder={
                (open && shownLabel) || (placeholderProp ?? emptyShown ?? placeholder)
              }
              value={open ? query : shownLabel ?? emptyShown ?? ""}
              onFocus={(event) => {
                // Focus alone only reads the field. A press, typing or an arrow key opens the list.
                if (!open && !readOnly) event.currentTarget.select();
              }}
              onClick={() => {
                if (!open) openMenu();
              }}
              onChange={(event) => {
                typeQuery(event);
                setOpen(true);
              }}
              onCompositionEnd={endComposition}
              onKeyDown={onKeyDown}
            />
            {customValues?.[0] != null && (
              <span className="idsSelect-searchValue" aria-hidden="true" {...inertProps}>
                {customValues[0]}
              </span>
            )}
            {valueClear}
            <span
              className="idsSelect-searchOpen"
              aria-hidden="true"
              onMouseDown={(event) => event.preventDefault()}
              onClick={
                disabled
                  ? undefined
                  : () => {
                      if (!open) return openSearch();
                      keepTypedText();
                      closeMenu(true);
                    }
              }
            >
              <KeyboardArrowDownIcon className={selectSlots.chevron} />
            </span>
          </div>
        ) : inline ? (
          <div
            className={`idsSelect-inlineControl${triggerClass}`}
            ref={control}
            onMouseDown={(event) => {
              // Read-only tags stay selectable text; only editable fields keep focus on the trigger.
              if (
                !disabled &&
                !readOnly &&
                event.button === 0 &&
                !(event.target as Element).closest("button")
              )
                event.preventDefault();
            }}
            onClick={(event) => {
              if (
                disabled ||
                readOnly ||
                // A tag without its remove button opens the list, where the value can be removed.
                (event.target as Element).closest(
                  "button, .idsSelect-tags:not([data-compact]) .idsSelect-tag"
                )
              )
                return;
              openInlineMenu();
            }}
          >
            {prefix}
            <InlineSelectTags
              label={label}
              placeholder={placeholder}
              options={selectedOptions}
              customValues={customValues}
              size={size}
              disabled={disabled}
              readOnly={readOnly}
              maxVisibleTags={maxVisibleTags}
              open={open}
              listId={listId}
              valuesOpen={showValues}
              valuesId={valuesAvailable ? valuesId : undefined}
              onValuesOpenChange={setValuesOpen}
              onRemove={(value) => {
                onSelect(value);
                focusInlineControl();
              }}
              onOpen={openInlineMenu}
              onFocusControl={focusInlineControl}
            />
            {clearable && (
              <button
                type="button"
                tabIndex={0}
                className="idsField-action idsSelect-inlineClear"
                aria-label={text.clearAllLabel(label)}
                disabled={!canClear}
                onClick={clearSelection}
              >
                <XIcon className={selectSlots.clearIcon} />
              </button>
            )}
            <button
              {...forwarded}
              id={triggerId}
              ref={trigger}
              type="button"
              tabIndex={0}
              className="idsField-action idsSelect-inlineTrigger"
              role="combobox"
              aria-label={`${label}: ${
                selectedLabels.join(", ") || placeholder
              }`}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={listId}
              aria-activedescendant={
                open && activeIndex >= 0
                  ? `${id}-option-${activeIndex}`
                  : undefined
              }
              aria-required={(required && !readOnly) || undefined}
              aria-readonly={readOnly || undefined}
              aria-describedby={describedBy}
              aria-invalid={invalid || rest["aria-invalid"]}
              disabled={disabled}
              onClick={() => (open ? closeMenu() : openMenu())}
              onKeyDown={onKeyDown}
            >
              <KeyboardArrowDownIcon className={selectSlots.chevron} />
            </button>
          </div>
        ) : (
          <button
            {...forwarded}
            id={triggerId}
            ref={trigger}
            type="button"
            // Safari focuses a clicked button, here or in the list, only when it has a tabindex.
            tabIndex={0}
            className={`${selectSlots.trigger}${triggerClass}`}
            role="combobox"
            aria-label={`${label}: ${
              selectedLabels.join(", ") || (emptyShown ?? placeholder)
            }`}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={
              open && activeIndex >= 0
                ? `${id}-option-${activeIndex}`
                : undefined
            }
            aria-required={(required && !readOnly) || undefined}
            aria-readonly={readOnly || undefined}
            aria-describedby={describedBy}
            aria-invalid={invalid || rest["aria-invalid"]}
            disabled={disabled}
            onClick={() => (open ? closeMenu() : openMenu())}
            onKeyDown={onKeyDown}
          >
            <span data-select-label className={selectSlots.valueContent}>
              {prefix}
              {!multiple && customValues?.[0] == null && selectedOptions[0]?.icon && (
                <span className="idsSelect-optionIcon" aria-hidden="true">
                  {selectedOptions[0].icon}
                </span>
              )}
              <span
                className={selectSlots.valueText}
                data-placeholder={displayValue == null ? true : undefined}
              >
                {displayValue ?? placeholder}
              </span>
            </span>
            <KeyboardArrowDownIcon className={selectSlots.chevron} />
          </button>
        )}
        {!searchable && valueClear}
        {popup}
        {valuesAvailable && (
          <PopupLayer
            open={showValues}
            anchorRef={control}
            popupRef={valuesPopup}
            scrollAreaRef={valuesList}
            matchAnchorWidth
            onAnchorHidden={closeValues}
            strategy={popupStrategy}
            data-size={size ?? "md"}
            className={`idsControl ${selectSlots.popup} idsSelect-valuesPopup${popupClass}`}
            id={valuesId}
            data-popup-strategy={popupStrategy === "fixed" ? "fixed" : undefined}
          >
            {/* Focusable so a long list can scroll from the keyboard; values remain selectable text. */}
            <ul
              ref={valuesList}
              className="idsSelect-values"
              aria-label={text.selectedCount(label, selectedOptions.length)}
              tabIndex={0}
            >
              {selectedOptions.map((option, index) => (
                <li
                  key={option.value}
                  className="idsSelect-value"
                  data-unavailable={option.disabled ? true : undefined}
                >
                  {customValues?.[index] == null && option.icon && (
                    <span className="idsSelect-optionIcon" aria-hidden="true">
                      {option.icon}
                    </span>
                  )}
                  <span className="idsSelect-valueLabel">{customValues?.[index] ?? option.label}</span>
                </li>
              ))}
            </ul>
          </PopupLayer>
        )}
        {multiple && !inline && clearable && (
          <Button
            variant="ghost"
            color="secondary"
            size={size}
            className="idsSelect-clear"
            tabIndex={0}
            disabled={!canClear}
            onClick={clearSelection}
          >
            {text.clearAll}
          </Button>
        )}
      </div>
      {helperText != null && (
        <p
          id={`${id}-help`}
          className={`idsField-helper${
            classNames?.helperText ? ` ${classNames.helperText}` : ""
          }`}
        >
          {helperText}
        </p>
      )}
      {message != null && (
        <p
          id={`${id}-error`}
          className={`idsField-helper idsField-error${
            classNames?.error ? ` ${classNames.error}` : ""
          }`}
          role={!externalError && requiredInvalid ? "alert" : undefined}
        >
          {message}
        </p>
      )}
    </div>
  );
};

// Restore the option type erased by forwardRef so both renderers infer application fields.
export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  function Select({ value, defaultValue = "", onValueChange, ...props }, ref) {
    const [selected, setSelected, reset] = useValue(
      value,
      defaultValue,
      onValueChange
    );
    return (
      <SelectCore
        {...props}
        buttonRef={ref}
        selected={selected ? [selected] : []}
        onSelect={setSelected}
        onClear={() => setSelected("")}
        onReset={reset}
      />
    );
  }
) as <Option extends SelectOption = SelectOption>(
  props: SelectProps<Option> & React.RefAttributes<HTMLButtonElement>
) => React.ReactElement | null;

export const SearchSelect = React.forwardRef<HTMLInputElement, SearchSelectProps>(
  function SearchSelect(
    { value, defaultValue = "", onValueChange, ...props },
    ref
  ) {
    const [selected, setSelected, reset] = useValue(
      value,
      defaultValue,
      onValueChange
    );
    return (
      <SelectCore
        {...props}
        inputRef={ref}
        searchable
        selected={selected ? [selected] : []}
        onSelect={setSelected}
        onClear={() => setSelected("")}
        onReset={reset}
      />
    );
  }
) as <Option extends SelectOption = SelectOption>(
  props: SearchSelectProps<Option> & React.RefAttributes<HTMLInputElement>
) => React.ReactElement | null;

export const MultiSelect = React.forwardRef<
  HTMLButtonElement,
  MultiSelectProps
>(function MultiSelect(
  { value, defaultValue = [], onValueChange, ...props },
  ref
) {
  const [selected, setSelected, reset] = useValue<readonly string[]>(
    value,
    defaultValue,
    (next) => onValueChange?.([...next])
  );
  return (
    <SelectCore
      {...props}
      buttonRef={ref}
      multiple
      selected={selected}
      onClear={() => setSelected([])}
      onSelectMany={setSelected}
      onSelect={(next) => setSelected(toggleValue(selected, next))}
      onReset={reset}
    />
  );
}) as <Option extends SelectOption = SelectOption>(
  props: MultiSelectProps<Option> & React.RefAttributes<HTMLButtonElement>
) => React.ReactElement | null;
