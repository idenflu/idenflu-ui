import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { defaultSettings, operator, sampleStore, type SettingsStore, type SettingValues } from "./data";
import { changedSettings, cleaned, settingErrors, valueText } from "./rules";

/** 바뀐 값만 보냅니다. 편집하지 않은 설정까지 보내면 그사이 다른 운영자가 적용한 값을 되돌릴 수 있습니다. */
export type ApplyRequest = { changes: Partial<SettingValues>; reason: string };

export function createSettingsApi(empty: boolean) {
  let store: SettingsStore = structuredClone(empty ? { applied: defaultSettings, history: [] } : sampleStore);
  return {
    load: (signal?: AbortSignal) => respond("read", () => store, signal),
    /** 여러 그룹의 값을 한 번에 적용합니다. 하나라도 잘못되면 아무것도 바꾸지 않습니다. */
    apply: ({ changes, reason }: ApplyRequest) => respond("write", () => {
      const next = cleaned({ ...store.applied, ...changes });
      const [error] = Object.values(settingErrors(next));
      if (error) throw new Rejection(error);
      const items = changedSettings(store.applied, next).map((setting) => ({
        key: setting.key, from: valueText(setting, store.applied[setting.key]), to: valueText(setting, next[setting.key]),
      }));
      // 응답을 받지 못해 같은 요청을 다시 보내도 이력이 두 번 남지 않습니다.
      if (!items.length) return store;
      const id = `SET-${String(store.history.length + 1).padStart(2, "0")}`;
      store = { applied: next, history: [{ id, at: now(), by: operator, reason: reason.trim(), items }, ...store.history] };
      return store;
    }),
  };
}

export type SettingsApi = ReturnType<typeof createSettingsApi>;
