export const fieldId = (field: string) => `srv-field-${field}`;

/** 오류가 있거나 방금 추가한 입력으로 포커스를 옮깁니다. 입력을 감싼 요소나 버튼의 id를 찾습니다. */
export function focusField(field: string) {
  const place = document.getElementById(fieldId(field));
  (place?.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, button') ?? place)?.focus();
}
