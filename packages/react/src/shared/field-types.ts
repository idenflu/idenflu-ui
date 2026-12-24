import type * as React from "react";
import type { FocusWithinProps } from "./forwarded-props";
import type { Size } from "./types";

/**
 * Classes added to a field's inner elements after the package classes.
 * className always targets the outer field that holds the label, control and
 * messages, so there is no root key.
 */
export interface FieldClassNames {
  /** 화면에 보이는 라벨입니다. */
  label?: string;
  /** 실제 input이나 textarea입니다. 기간 필드는 두 입력에 모두 적용합니다. */
  input?: string;
  /** 입력 아래의 도움말입니다. */
  helperText?: string;
  /** 입력 아래의 오류 문구입니다. */
  error?: string;
}

export interface LabelPositionProps {
  /**
   * 라벨을 입력 위(top) 또는 왼쪽(left)에 둡니다. 화면 너비가 600px 이하이거나
   * hideLabel을 지정하면 위쪽 배치를 사용합니다. 왼쪽 라벨의 너비는
   * --ids-field-label-width로 맞춥니다.
   * @defaultValue 'top'
   */
  labelPosition?: "top" | "left";
}

export type BaseField = FocusWithinProps & LabelPositionProps & {
  /** 입력의 이름입니다. 문자열이나 React 노드를 전달합니다. */
  label: React.ReactNode;
  /**
   * 화면에서 라벨을 숨기고 접근 가능한 이름은 유지합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * 입력 요소의 id이며 라벨과 설명을 연결하는 기준입니다. 기간 필드는 두 입력에
   * -start와 -end를 붙입니다.
   * @defaultValue 자동 생성
   */
  id?: string;
  /**
   * FormData에 넣을 이름입니다. 생략하면 폼에 제출하지 않습니다.
   * @defaultValue undefined
   */
  name?: string;
  /**
   * 입력을 막고 FormData에서 제외합니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 값을 바꿀 수 없지만 포커스할 수 있고 폼에 제출합니다.
   * @defaultValue false
   */
  readOnly?: boolean;
  /**
   * 빈 값의 제출을 막고 라벨 옆에 필수 표시를 추가합니다.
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
   * 입력의 높이와 여백입니다. 생략하면 DataGrid 상단 도구처럼 크기를 정하는 상위
   * 컨트롤의 크기를 따릅니다.
   * @defaultValue 상위 컨트롤 크기, 없으면 'md'
   */
  size?: Size;
  /**
   * 입력 아래에 표시하고 설명으로 연결하는 도움말입니다.
   * @defaultValue undefined
   */
  helperText?: React.ReactNode;
  /**
   * 입력 아래에 표시하는 외부 오류입니다. undefined, null, false, 빈 문자열은
   * 오류가 없는 것으로 봅니다.
   * @defaultValue undefined
   */
  error?: React.ReactNode;
  /**
   * 입력한 글자를 값으로 확정할 수 있는지가 바뀌면 호출합니다. valid가 false인 동안에는
   * onValueChange를 호출하지 않아 앱에 이전 값이 남아 있으므로 저장을 막는 데 사용하세요.
   * message는 이유를 설명하는 문구이며 유효하면 빈 문자열입니다. 처음부터 잘못된 값이거나
   * 비어 있는 필수 입력은 화면에 표시한 직후 호출합니다. 외부 error는 포함하지 않으며,
   * 비활성과 읽기 전용은 유효한 상태로 봅니다.
   * @defaultValue undefined
   */
  onValidityChange?: (valid: boolean, message: string) => void;
  /**
   * 라벨, 입력, 문구를 감싼 바깥 요소에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 클래스를 추가합니다. label, input, helperText, error 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: FieldClassNames;
  /**
   * 외부 설명의 id입니다. 내부 도움말과 오류에 이어서 연결합니다.
   * @defaultValue undefined
   */
  "aria-describedby"?: string;
  /**
   * 외부에서 지정하는 오류 상태입니다. 내부 오류가 있으면 true가 우선합니다.
   * @defaultValue undefined
   */
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
};

export interface PickerClassNames extends FieldClassNames {
  /** 열려 있는 날짜·시간 선택 팝업입니다. */
  popup?: string;
}

export interface PickerField extends BaseField {
  /**
   * 내부 요소에 클래스를 추가합니다. label, input, helperText, error, popup 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: PickerClassNames;
}
