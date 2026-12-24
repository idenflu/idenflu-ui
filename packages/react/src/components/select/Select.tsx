import { useInheritedControlSize } from "../../shared/control-size";
import * as React from "react";
import { cva } from "class-variance-authority";
import { RequiredMark } from "../../shared/RequiredMark";
import { hasFieldError } from "../../shared/field-error";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import type { LabelPositionProps } from "../../shared/field-types";
import { type Size } from "../../shared/types";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useValue } from "../../shared/use-value";
import { useFormReset } from "../../shared/use-form-reset";
import { searchKey } from "../../shared/search-key";
import { useSearchText } from "../../shared/use-search-text";
import { useTypeahead } from "../../shared/use-typeahead";
import { useOutsidePress } from "../../shared/use-outside-press";
import { InlineSelectTags } from "./InlineSelectTags";
import { useEscapeLayer } from "../../shared/escape-layer";
import { PopupLayer } from "../../shared/PopupLayer";
import { inertProps } from "../../shared/inert";
import { clampPopupPosition, popupViewport } from "../../shared/popup-position";
import { Button } from "../button/Button";
import { KeyboardArrowDownIcon, XIcon } from "../../icons";
import { useLocale } from "../locale/LocaleProvider";
import { NativeSelect } from "./NativeSelect";
import { SelectOptionRow } from "./SelectOptionRow";

const selectClasses = cva("idsControl idsSelect-root", {
  variants: {
    search: { true: "idsSelect-search" },
    open: { true: "idsSelect-open" },
    variant: { default: null, fill: "idsSelect-fill" },
  },
});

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
   * 입력 영역의 스타일입니다. fill은 채운 배경을 사용하고 테두리는 호버와 포커스에서만
   * 표시합니다. 목록과 팝업 검색창의 스타일은 바꾸지 않습니다.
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
   * 0은 개수만 표시합니다.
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
  const [query, setQuery] = React.useState("");
  const searchText = useSearchText(query);
  const typeahead = useTypeahead();
  const [active, setActive] = React.useState<string | null>(null);
  const [attempted, setAttempted] = React.useState(false);
  // Counts clear-button activations so the commit that applies one can restore focus.
  const [clearRequest, setClearRequest] = React.useState(0);
  // The search text last reported to onQueryChange, so each change is reported once.
  const reportedQuery = React.useRef("");
  const changeQuery = (next: string) => {
    setQuery(next);
    searchText.release();
    if (reportedQuery.current === next) return;
    reportedQuery.current = next;
    onQueryChange?.(next);
  };
  // Server results replace options on every search, so a selection may be missing from them.
  const server = Boolean(searchable) && searchMode === "server";
  const status = searchable ? searchStatus : "success";
  // Results that do not belong to the current search text can neither be shown nor chosen.
  const resultsPending = status !== "success";
  const retryAvailable =
    status === "error" && Boolean(onRetry) && !disabled && !readOnly;
  // The option last shown for each selected value. Its disabled flag is the
  // latest availability: only a successful result, the user's choice or a
  // change in saved availability updates it, so a value missing from the results or
  // stale options shown while loading or after an error never re-enables it.
  // Saved values stay after deselection because form reset can bring them back.
  const remembered = React.useRef(new Map<string, SelectOption>());
  // The disabled flag of each saved option as last applied.
  const savedDisabled = React.useRef(new Set<string>());
  const remember = (items: readonly SelectOption[]) => {
    if (server) for (const item of items) remembered.current.set(item.value, item);
  };
  // A bulk selection may contain every option. Look up each value once per row.
  const selectedSet = new Set(selected);
  const selectedOptions: SelectOption[] = [];
  const custom = Boolean(searchable) && allowCustomValue;
  // A server value without a record or a custom value has no app-specific fields. Never
  // pass this temporary label to a typed renderer or cache it as a real option.
  let unresolved: Set<string> | undefined;
  const savedByValue = new Map<string, SelectOption>();
  if (server) {
    // Index once per result set, even when every row is selected.
    const current = new Map<string, SelectOption>();
    for (const option of knownOptions ?? []) savedByValue.set(option.value, option);
    for (const option of options)
      if (selectedSet.has(option.value)) current.set(option.value, option);
    for (const value of selectedSet) {
      if (value === "") continue;
      const saved = savedByValue.get(value);
      const memory = remembered.current.get(value);
      // Labels: the current results take precedence over the saved and remembered options.
      const shown = current.get(value) ?? saved ?? memory;
      if (!shown) {
        (unresolved ??= new Set()).add(value);
        selectedOptions.push({ value, label: value });
        continue;
      }
      // A saved option that newly arrives disabled, or whose flag the app flips, is new
      // information. One that arrives with only a label keeps what is already known.
      const savedChange =
        saved !== undefined && savedDisabled.current.has(value) !== Boolean(saved.disabled);
      const result = status === "success" ? current.get(value) : undefined;
      const availability = result ?? (savedChange ? saved : memory) ?? saved;
      const unavailable = Boolean(availability?.disabled);
      selectedOptions.push(
        Boolean(shown.disabled) === unavailable ? shown : { ...shown, disabled: unavailable }
      );
    }
  } else {
    for (const option of options)
      if (selectedSet.has(option.value)) selectedOptions.push(option);
    if (custom && selectedOptions.length < selectedSet.size) {
      const found = new Set(selectedOptions.map((option) => option.value));
      for (const value of selectedSet) {
        if (value === "" || found.has(value)) continue;
        (unresolved ??= new Set()).add(value);
        selectedOptions.push({ value, label: value });
      }
    }
  }
  useClientLayoutEffect(() => {
    const memory = remembered.current,
      seen = savedDisabled.current;
    if (!server) {
      memory.clear();
      seen.clear();
      return;
    }
    for (const value of [...memory.keys()])
      if (!selectedSet.has(value) && !savedByValue.has(value)) memory.delete(value);
    for (const value of seen)
      if (!savedByValue.has(value)) seen.delete(value);
    // Keep labels provided with saved values even if the parent later drops that list.
    for (const option of selectedOptions) {
      if (unresolved?.has(option.value)) continue;
      memory.set(option.value, option);
      if (savedByValue.get(option.value)?.disabled) seen.add(option.value);
      else seen.delete(option.value);
    }
  });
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
  const customOptions: SelectOption[] = [];
  if (custom) {
    const values = new Set([...openCustom.current, ...(unresolved ?? [])]);
    if (values.size) for (const option of options) values.delete(option.value);
    for (const value of values) customOptions.push({ value, label: value });
  }
  const listed = customOptions.length ? [...provided, ...customOptions] : provided;
  // Typed text that names no listed option. Text that differs only in case or spacing, or
  // equals the value of an option, belongs to that option.
  const customText = (typed: string) => {
    const value = typed.trim();
    if (!custom || !value) return null;
    const key = searchKey(value);
    return listed.some((option) => option.value === value || searchKey(option.label) === key)
      ? null
      : value;
  };
  const isSelected = (option: SelectOption) =>
    option === emptyOption ? !selected.length : selectedSet.has(option.value);
  // The empty item is a starting position only for an empty field, so Enter pressed right after
  // opening the list never removes a selection.
  const firstOf = (items: readonly SelectOption[]) =>
    items.find((option) => option !== emptyOption || !selected.length)?.value ?? null;
  // The first enabled option whose label matches typed text. Server results are not known yet.
  const localMatch = (next: string) => {
    if (server) return null;
    const key = searchKey(next);
    const matches = listed.filter(
      (option) => !option.disabled && searchKey(option.label).includes(key)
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
    : filter
    ? listed.filter((option) => searchKey(option.label).includes(filter))
    : server && query.trim()
    ? // The empty item is not a result of the search, and the app does not search custom values.
      listed.filter(
        (option) =>
          option !== emptyOption &&
          (!customOptions.includes(option) ||
            searchKey(option.label).includes(searchKey(query)))
      )
    : listed;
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
  const bulkDeselect =
    bulkValues.length > 0 &&
    bulkValues.every((value) => selectedSet.has(value));
  const applyBulk = () => {
    if (disabled || readOnly || !onSelectMany || !bulkValues.length) return;
    const next = new Set(selectedSet);
    for (const value of bulkValues) {
      if (bulkDeselect) next.delete(value);
      else next.add(value);
    }
    if (!bulkDeselect) remember(enabled.filter(isProvided));
    onSelectMany([...next]);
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
  useClientLayoutEffect(() => {
    const field = root.current;
    if (!clearRequest || selected.length || !field) return;
    // The clear button is now disabled or hidden. Replace only the focus it loses,
    // never focus the user or the parent already moved elsewhere.
    const owner = field.ownerDocument,
      focused = owner.activeElement;
    if (focused && focused !== owner.body && !field.contains(focused)) return;
    (searchInput || (open && searchable) ? search : trigger).current?.focus();
  }, [clearRequest]);
  // The closed SearchSelect input shows the selected label. Selecting it lets the next
  // key start a new search instead of adding to that label, as after a move with Tab.
  const shownLabel = selectedLabels[0];
  useClientLayoutEffect(() => {
    const input = search.current;
    if (searchInput && !open && input && input.ownerDocument.activeElement === input)
      input.select();
  }, [searchInput, open, shownLabel, emptyShown]);
  useFormReset(root, () => {
    onReset();
    setOpen(false);
    setValuesOpen(false);
    changeQuery("");
    setActive(null);
    setAttempted(false);
  });

  useClientLayoutEffect(() => {
    const popup = popupElement.current,
      anchor = root.current,
      win = popup?.ownerDocument.defaultView;
    if (!open || popupStrategy !== "absolute" || !popup || !anchor || !win) return;
    const update = () => {
      // Measure from the stylesheet position so a wider list can shift back inside the viewport.
      popup.style.left = "";
      const bounds = popup.getBoundingClientRect(),
        anchorBounds = anchor.getBoundingClientRect();
      if (!bounds.width) return;
      const rtl = win.getComputedStyle(anchor).direction === "rtl";
      const viewport = popupViewport(popup, win);
      const left = clampPopupPosition(
        rtl ? anchorBounds.right - bounds.width : anchorBounds.left,
        viewport.left,
        viewport.right,
        bounds.width
      );
      const scale = popup.offsetWidth ? bounds.width / popup.offsetWidth : 1;
      if (Math.abs(left - bounds.left) >= 0.5)
        popup.style.left = `${(left - bounds.left) / (scale || 1)}px`;
    };
    update();
    win.addEventListener("resize", update);
    return () => {
      win.removeEventListener("resize", update);
      popup.style.left = "";
    };
  }, [open, popupStrategy, options, query, visible.length, status]);

  // Leaving a SearchSelect that accepts custom values keeps the text the field shows. Only
  // Escape goes back to the previous value.
  const keepTypedText = () => {
    if (!custom || !searchInput || !open || disabled || readOnly || !query.trim()) return;
    const key = searchKey(query);
    const enabledOptions = listed.filter((option) => !option.disabled);
    const option =
      enabledOptions.find((item) => searchKey(item.label) === key) ??
      enabledOptions.find((item) => item.value === query.trim());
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
  const closeValues = (restoreFocus = false) => {
    setValuesOpen(false);
    if (restoreFocus)
      root.current?.querySelector<HTMLButtonElement>("button.idsSelect-more")?.focus();
  };
  useEscapeLayer(showValues, valuesPopup, () => closeValues(true));
  React.useEffect(() => {
    if (!valuesAvailable) setValuesOpen(false);
  }, [valuesAvailable]);
  React.useEffect(() => {
    const owner = root.current?.ownerDocument;
    if (!showValues || !owner) return;
    const dismiss = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setValuesOpen(false);
    };
    owner.addEventListener("pointerdown", dismiss);
    owner.addEventListener("focusin", dismiss);
    return () => {
      owner.removeEventListener("pointerdown", dismiss);
      owner.removeEventListener("focusin", dismiss);
    };
  }, [showValues]);
  const move = (delta: number) => {
    if (!enabled.length) {
      setActive(null);
      return;
    }
    const index = enabled.findIndex((option) => option.value === activeValue);
    setActive(
      enabled[
        index < 0
          ? delta > 0
            ? 0
            : enabled.length - 1
          : (index + delta + enabled.length) % enabled.length
      ].value
    );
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
  const retry = () => {
    if (!retryAvailable || !onRetry) return;
    // The retry action leaves with the error, so focus stays in the search with its text.
    search.current?.focus();
    onRetry(query);
  };
  // Tab from the popup search reaches the search clear and bulk buttons before leaving the list.
  const popupActionAfterSearch =
    bulkAvailable && (query !== "" || bulkValues.length > 0);
  const closeOnTabOut = (event: React.KeyboardEvent, last: boolean) => {
    if (event.key === "Tab" && !event.shiftKey && last) {
      keepTypedText();
      setOpen(false);
      changeQuery("");
    }
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (readOnly) return;
    if (event.key === "Tab") {
      // The retry action follows the search, after the search clear and bulk buttons.
      if (
        !event.shiftKey &&
        open &&
        event.currentTarget === search.current &&
        ((multiple && popupActionAfterSearch) || retryAvailable)
      )
        return;
      keepTypedText();
      setOpen(false);
      changeQuery("");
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
  const activeIndex = visible.findIndex((option) => option.value === activeValue);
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
  React.useEffect(() => {
    const list = popupOptions.current;
    if (!open || !list || activeIndex < 0) return;
    const option = list.ownerDocument.getElementById(`${id}-option-${activeIndex}`);
    if (!option) return;
    const listBounds = list.getBoundingClientRect();
    const optionBounds = option.getBoundingClientRect();
    if (optionBounds.top < listBounds.top)
      list.scrollTop += optionBounds.top - listBounds.top;
    else if (optionBounds.bottom > listBounds.bottom)
      list.scrollTop += optionBounds.bottom - listBounds.bottom;
  }, [open, activeIndex, id]);
  // Select places it over the trigger, which cannot hold a button; SearchSelect ends its search group with it.
  const valueClear =
    clearable && !multiple ? (
      <button
        type="button"
        tabIndex={0}
        className="idsField-action idsSelect-valueClear"
        aria-label={text.clearSelection(label)}
        hidden={!canClear}
        onClick={clearSelection}
      >
        <XIcon className="idsSelect-clearIcon" />
      </button>
    ) : null;
  const triggerClass = classNames?.trigger ? ` ${classNames.trigger}` : "";
  const popupClass = classNames?.popup ? ` ${classNames.popup}` : "";
  const optionClass = classNames?.option ? ` ${classNames.option}` : "";
  // Only a search that succeeded without results is reported as empty.
  const listStatus =
    status === "loading"
      ? text.searching
      : status === "error"
      ? text.searchFailed
      : visible.some((option) => option === newOption || isProvided(option)) ||
        (visible.length && !server)
      ? null
      : server && !query.trim()
      ? text.searchPrompt
      : text.noResults;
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
      className={`idsSelect-popup${popupClass}`}
      data-popup-strategy={popupStrategy === "fixed" ? "fixed" : undefined}
      onMouseDown={(event) => {
        // A pointer press keeps focus where it is, so the search keeps its text and the
        // field does not lose focus to a message or the space around the options.
        if (!(event.target as Element).closest("input")) event.preventDefault();
      }}
    >
      {popupSearch && (
        <div className="idsField-group idsSelect-popupSearch">
          <input
            ref={search}
            className="idsField-input idsSelect-popupInput"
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
                  bulkAvailable && !bulkValues.length && !retryAvailable
                )
              }
            >
              <XIcon className="idsSelect-clearIcon" />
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
          onKeyDown={(event) => closeOnTabOut(event, !retryAvailable)}
        >
          {(bulkDeselect ? text.deselectResults : text.selectResults)(
            bulkValues.length
          )}
        </button>
      )}
      <ul
        ref={popupOptions}
        id={listId}
        className="idsSelect-options"
        role="listbox"
        aria-label={label}
        hidden={visible.length === 0 && status !== "loading"}
        aria-multiselectable={multiple || undefined}
        aria-busy={status === "loading" || undefined}
      >
        {/* A closed list keeps only its element, so aria-controls resolves without any options. */}
        {open &&
          visible.map((option, index) => (
            <SelectOptionRow
              key={option.value}
              id={`${id}-option-${index}`}
              option={option}
              selected={option !== newOption && isSelected(option)}
              isNew={option === newOption}
              active={activeValue === option.value}
              checkbox={checkbox}
              className={`idsSelect-option${optionClass}`}
              renderOption={isProvided(option) ? renderOption : undefined}
              onActivate={setActive}
              onSelect={selectRow}
            />
          ))}
      </ul>
      {listStatus != null && (
        <p
          className="idsSelect-empty"
          role="status"
          data-status={status === "success" ? undefined : status}
        >
          {listStatus}
        </p>
      )}
      {noteId && (
        <p id={noteId} className="idsSelect-note" role="status">
          {listNote}
        </p>
      )}
      {retryAvailable && (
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
      className={`idsSelect-field${hideLabel ? " idsField-labelHidden" : ""}${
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
        className={selectClasses({
          search: searchInput,
          open,
          variant,
        })}
        data-size={size}
        data-multiselect={multiple ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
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
              <KeyboardArrowDownIcon className="idsSelect-chevron" />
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
                (event.target as Element).closest("button, .idsSelect-tag")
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
                <XIcon className="idsSelect-clearIcon" />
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
              <KeyboardArrowDownIcon className="idsSelect-chevron" />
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
            className={`idsSelect-trigger${triggerClass}`}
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
            <span data-select-label className="idsSelect-valueContent">
              {prefix}
              {!multiple && customValues?.[0] == null && selectedOptions[0]?.icon && (
                <span className="idsSelect-optionIcon" aria-hidden="true">
                  {selectedOptions[0].icon}
                </span>
              )}
              <span
                className="idsSelect-valueText"
                data-placeholder={displayValue == null ? "" : undefined}
              >
                {displayValue ?? placeholder}
              </span>
            </span>
            <KeyboardArrowDownIcon className="idsSelect-chevron" />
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
            className={`idsSelect-popup idsSelect-valuesPopup${popupClass}`}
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
                  data-unavailable={option.disabled ? "" : undefined}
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
      onSelect={(next) =>
        setSelected(
          selected.includes(next)
            ? selected.filter((item) => item !== next)
            : [...selected, next]
        )
      }
      onReset={reset}
    />
  );
}) as <Option extends SelectOption = SelectOption>(
  props: MultiSelectProps<Option> & React.RefAttributes<HTMLButtonElement>
) => React.ReactElement | null;
