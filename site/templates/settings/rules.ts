import { settingGroups, type GroupId, type Setting, type SettingKey, type SettingValues } from "./data";

export const allSettings: Setting[] = settingGroups.flatMap(({ settings }) => settings);
export const settingOf = (key: SettingKey) => allSettings.find((item) => item.key === key)!;
export const settingId = (key: SettingKey) => `setting-${key}`;

/** 비교 표, 현재값 안내와 이력에 같은 글을 표시합니다. */
export function valueText(setting: Setting, value: SettingValues[SettingKey]) {
  if (setting.kind === "switch") return value ? "사용" : "사용 안 함";
  if (value === null || value === "") return "없음";
  if (setting.kind === "number") return `${Number(value).toLocaleString("ko-KR")}${setting.unit}`;
  if (setting.kind === "select") return setting.options.find((option) => option.value === value)?.label ?? String(value);
  return String(value);
}

/** 두 값에서 다른 설정만 화면 순서로 찾습니다. 손으로 원래 값을 다시 입력해도 변경에서 빠집니다. */
export const changedSettings = (before: SettingValues, after: SettingValues, group?: GroupId) =>
  (group ? settingGroups.find(({ id }) => id === group)!.settings : allSettings).filter(({ key }) => before[key] !== after[key]);

/** 한 그룹만 source의 값으로 바꿉니다. 다른 그룹에서 편집하던 값은 그대로 둡니다. */
export function replaceGroup(values: SettingValues, source: SettingValues, group: GroupId): SettingValues {
  const keys = settingGroups.find(({ id }) => id === group)!.settings.map(({ key }) => key);
  return { ...values, ...Object.fromEntries(keys.map((key) => [key, source[key]])) };
}

/** 앞뒤 공백 때문에 바뀐 것으로 보이지 않게 정리합니다. */
export const cleaned = (values: SettingValues): SettingValues => ({
  ...values, serviceName: values.serviceName.trim(), loginNotice: values.loginNotice.trim(), senderEmail: values.senderEmail.trim(),
});

export type SettingErrors = Partial<Record<SettingKey, string>>;
/** 화면과 서버가 같은 기준으로 확인합니다. */
export function settingErrors(values: SettingValues): SettingErrors {
  const errors: SettingErrors = {};
  for (const setting of allSettings) {
    const value = values[setting.key];
    if (setting.kind === "number" && (typeof value !== "number" || !Number.isInteger(value) || value < setting.min || value > setting.max))
      errors[setting.key] = `${setting.min}~${setting.max.toLocaleString("ko-KR")}${setting.unit} 사이로 입력해주세요.`;
    if (setting.kind === "text" && setting.required && !String(value).trim()) errors[setting.key] = `${setting.label}을 입력해주세요.`;
  }
  const email = values.senderEmail.trim();
  // 메일을 보내지 않으면 주소가 비어 있어도 됩니다.
  if (email ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) : values.emailAlerts)
    errors.senderEmail = email ? "name@example.com 형식으로 입력해주세요." : "알림 메일을 보내려면 주소를 입력해주세요.";
  return errors;
}

/** 적용하기 전에 한 번 더 알려야 하는 영향입니다. */
export function changeWarnings(before: SettingValues, after: SettingValues): string[] {
  return [
    !before.twoFactor && after.twoFactor && "2단계 인증을 등록하지 않은 사용자는 다음 로그인 때 등록해야 합니다.",
    before.twoFactor && !after.twoFactor && "비밀번호만으로 로그인할 수 있게 됩니다.",
    (after.logDays ?? 0) < (before.logDays ?? 0) && `${after.logDays}일이 지난 접속 기록을 삭제합니다. 삭제한 기록은 설정을 되돌려도 복구되지 않습니다.`,
    before.emailAlerts && !after.emailAlerts && "승인 요청과 처리 결과를 메일로 보내지 않습니다.",
  ].filter((text): text is string => !!text);
}
