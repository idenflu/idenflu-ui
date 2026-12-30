import { NumberField, Select, Switch, TextField } from "@idenflu/idf-ui-react";
import type { Setting, SettingValues } from "./data";
import { settingId, valueText, type SettingErrors } from "./rules";

/** 설정 하나를 종류에 맞는 입력으로 표시합니다. 바꾼 설정에는 지금 적용된 값을 함께 적습니다. */
export function SettingField({ setting, values, applied, errors, onChange, onValidityChange }: {
  setting: Setting;
  values: SettingValues;
  applied: SettingValues;
  errors: SettingErrors;
  onChange: (change: Partial<SettingValues>) => void;
  /** 숫자 입력은 범위를 벗어나거나 읽을 수 없는 값을 onChange로 알리지 않고 앞의 값을 유지합니다. */
  onValidityChange: (valid: boolean) => void;
}) {
  const { key, label } = setting, value = values[key];
  const changed = value !== applied[key];
  const helper = changed || setting.hint ? (
    <>
      {changed && <strong className="set-current">바꿈 · 현재 적용값 {valueText(setting, applied[key])}</strong>}
      {setting.hint && <span className="set-hint">{setting.hint}</span>}
    </>
  ) : undefined;
  if (setting.kind === "switch") return (
    <Switch className="app-wide" id={settingId(key)} label={label} description={helper} checked={value === true} onChange={(event) => onChange({ [key]: event.target.checked })} />
  );
  const shared = { id: settingId(key), label, helperText: helper, error: errors[key] };
  if (setting.kind === "select") return (
    <Select {...shared} options={setting.options} value={String(value)} onValueChange={(next) => onChange({ [key]: next })} />
  );
  if (setting.kind === "number") return (
    <NumberField {...shared} unit={setting.unit} onValidityChange={onValidityChange} min={String(setting.min)} max={String(setting.max)} changeOnInput
      value={value === null ? null : String(value)} onValueChange={(next) => onChange({ [key]: next === null ? null : Number(next) })} />
  );
  return (
    <TextField {...shared} type={setting.type ?? "text"} required={setting.required} autoComplete="off"
      value={String(value)} onChange={(event) => onChange({ [key]: event.target.value })} />
  );
}
