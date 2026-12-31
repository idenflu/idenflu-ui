import * as React from "react";
import { Button, Chip, useToast } from "@idenflu/idf-ui-react";
import { BellIcon, CheckCircleIcon, FolderIcon, HomeIcon, ShieldCheckIcon } from "@idenflu/idf-ui-react/icons";
import { useEnhancedLayout } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useFocusFallback } from "../shared/hooks";
import type { SettingsApi } from "./api";
import { defaultSettings, settingGroups, type GroupId, type SettingGroup, type SettingKey, type SettingsStore, type SettingValues } from "./data";
import { SettingsPreview } from "./Preview";
import { ReviewDialog } from "./ReviewDialog";
import { allSettings, changedSettings, cleaned, replaceGroup, settingErrors, settingId, type SettingErrors } from "./rules";
import { SettingField } from "./SettingFields";

const groupIcons = { general: HomeIcon, security: ShieldCheckIcon, alerts: BellIcon, files: FolderIcon };

/** 그룹마다 따로 편집하고 한 번에 적용합니다. 적용된 값, 편집 중인 값과 제품 기본값을 섞지 않습니다. */
export function Settings({ api, applied, onApplied, onDirtyChange }: {
  api: SettingsApi;
  applied: SettingValues;
  onApplied: (store: SettingsStore) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const toast = useToast();
  const enhanced = useEnhancedLayout();
  const [current, setCurrent] = React.useState<GroupId>("general");
  const [invalid, setInvalid] = React.useState<SettingKey | null>(null);
  // 숨긴 그룹도 마운트한 채로 둬 숫자 입력 중인 값과 오류를 보존합니다.
  React.useLayoutEffect(() => {
    if (!invalid) return;
    document.getElementById(settingId(invalid))?.focus();
    setInvalid(null);
  }, [invalid]);
  const [draft, setDraft] = React.useState(applied);
  const [errors, setErrors] = React.useState<SettingErrors>({});
  const [reviewing, setReviewing] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const [message, setMessage] = React.useState("");
  /** 입력란에는 보이지만 편집한 값에 넣을 수 없는 입력입니다. 모르고 빠뜨리지 않게 변경으로 세고 확인을 막습니다. */
  const [unread, setUnread] = React.useState<ReadonlySet<SettingKey>>(new Set());
  /** 값을 되돌려도 입력란의 읽을 수 없는 글자가 남지 않게 입력을 새로 만듭니다. */
  const [resets, setResets] = React.useState(0);
  const titles = React.useRef(new Map<string, HTMLHeadingElement>());
  const focusTitle = React.useRef<HTMLHeadingElement>(null);
  // 적용하거나 취소하면 창을 연 버튼을 사용할 수 없으므로 보이는 그룹에서 이어서 탐색하게 합니다.
  const focusGroup = useFocusFallback(focusTitle, reviewing || cancelling);
  const changes = changedSettings(applied, draft);
  const pending = allSettings.filter((setting) => changes.includes(setting) || unread.has(setting.key));
  const dirty = pending.length > 0;
  const countIn = (group: SettingGroup) => group.settings.filter((setting) => pending.includes(setting)).length;
  React.useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  /** 편집한 값을 바꿉니다. 이미 오류를 표시했으면 고친 입력의 오류를 바로 지웁니다. */
  const edit = (next: SettingValues) => {
    setDraft(next);
    setMessage("");
    setErrors((current) => {
      if (!Object.keys(current).length) return current;
      const left = settingErrors(next);
      return Object.fromEntries(Object.entries(left).filter(([key]) => key in current));
    });
  };
  const readable = (key: SettingKey, valid: boolean) => {
    setUnread((current) => {
      if (current.has(key) !== valid) return current;
      const next = new Set(current);
      if (valid) next.delete(key);
      else next.add(key);
      return next;
    });
    if (valid) setErrors(({ [key]: _, ...left }) => left);
  };
  const discardUnread = (keys: SettingKey[]) => {
    if (!keys.some((key) => unread.has(key))) return;
    setUnread(new Set([...unread].filter((key) => !keys.includes(key))));
    setResets(resets + 1);
  };
  const restoreGroup = (group: SettingGroup) => {
    discardUnread(group.settings.map(({ key }) => key));
    edit(replaceGroup(draft, defaultSettings, group.id));
    setMessage(`${group.title}의 값을 기본값으로 바꿨습니다.`);
    // 기본값이 되면 누른 버튼을 사용할 수 없으므로 그룹 제목에서 이어서 탐색하게 합니다.
    titles.current.get(group.id)?.focus();
  };
  const review = () => {
    const next = cleaned(draft), problems = settingErrors(next);
    setDraft(next);
    setErrors(problems);
    const first = allSettings.find(({ key }) => problems[key] || unread.has(key));
    if (first) {
      const group = settingGroups.find((item) => item.settings.includes(first));
      if (enhanced && group) setCurrent(group.id);
      setInvalid(first.key);
    } else if (changedSettings(applied, next).length) setReviewing(true);
  };
  const apply = async (reason: string) => {
    const sent = Object.fromEntries(changes.map(({ key }) => [key, draft[key]]));
    const store = await api.apply({ changes: sent, reason });
    setReviewing(false);
    setDraft(store.applied);
    onApplied(store);
    toast.show({ message: `설정 ${changes.length}건을 적용했습니다.` });
    focusGroup();
  };

  return (
    <>
      <div className="set-layout">
        {enhanced && (
          <nav className="set-nav" aria-label="설정 종류">
            {settingGroups.map((group) => {
              const Icon = groupIcons[group.id];
              const count = countIn(group);
              return (
                <button key={group.id} type="button" aria-current={current === group.id || undefined}
                  aria-controls={`panel-${group.id}`} onClick={() => setCurrent(group.id)}>
                  <Icon />{group.title}
                  {count > 0 && <span className="count"><span className="app-hidden">변경 </span>{count}</span>}
                </button>
              );
            })}
          </nav>
        )}
        <div className="app-stack">
          {settingGroups.map((group, index) => {
            const count = countIn(group);
            const isDefault = !changedSettings(defaultSettings, draft, group.id).length && !group.settings.some(({ key }) => unread.has(key));
            const active = enhanced ? current === group.id : !index;
            return (
              <section key={group.id} id={`panel-${group.id}`} hidden={enhanced && !active} className="set-group app-stack" aria-labelledby={`settings-${group.id}`}>
                <div className="set-head">
                  <div className="app-row">
                    <h2 className="set-title" id={`settings-${group.id}`} tabIndex={-1}
                      ref={(element) => {
                        if (element) titles.current.set(group.id, element);
                        else titles.current.delete(group.id);
                        if (active) focusTitle.current = element;
                      }}>{group.title}</h2>
                    {count > 0 && <Chip size="sm" color="warning">변경 {count}건</Chip>}
                    <p className="app-note">{group.description}</p>
                  </div>
                  <Button size="sm" variant="ghost" color="secondary" disabled={isDefault} aria-label={`${group.title} 기본값으로 복원`}
                    onClick={() => restoreGroup(group)}>기본값으로 복원</Button>
                </div>
                <div className="app-fields">
                  {group.settings.map((setting) => (
                    <SettingField key={`${setting.key}:${resets}`} setting={setting} values={draft} applied={applied} errors={errors}
                      onChange={(change) => edit({ ...draft, ...change })} onValidityChange={(valid) => readable(setting.key, valid)} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        <SettingsPreview applied={applied} draft={draft} />
      </div>
      <div className="set-bar" data-changed={dirty || undefined} role="group" aria-label="변경한 설정">
        <p role="status">{enhanced && !dirty && <CheckCircleIcon />}{message} {dirty ? `적용하지 않은 변경 ${pending.length}건` : !message && "모든 설정이 적용된 상태입니다."}</p>
        <div className="app-row">
          <Button variant="outline" color="secondary" disabled={!dirty} onClick={() => setCancelling(true)}>변경 취소</Button>
          <Button disabled={!dirty} onClick={review}>변경 확인</Button>
        </div>
      </div>
      {reviewing && <ReviewDialog applied={applied} draft={draft} onApply={apply} onClose={() => setReviewing(false)} />}
      <ConfirmAction open={cancelling} onClose={() => setCancelling(false)} title="변경을 모두 취소할까요?" confirmLabel="변경 취소" cancelLabel="계속 편집" destructive
        onConfirm={() => {
          discardUnread([...unread]);
          edit(applied);
          setErrors({});
          setMessage("변경을 취소하고 마지막으로 적용한 값으로 되돌렸습니다.");
          setCancelling(false);
          focusGroup();
        }}>
        편집한 {pending.length}건이 사라지고 마지막으로 적용한 값으로 돌아갑니다.
      </ConfirmAction>
    </>
  );
}
