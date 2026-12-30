import * as React from "react";
import {
  Alert, Button, Checkbox, Drawer, DrawerActions, DrawerContent, DrawerTitle, Heading, IconButton, SearchSelect, Select,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useUnloadGuard } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { BulkChanges, Directory, MembersApi } from "./api";
import { roles, toOptions, workplaces, type Member } from "./data";
import { pathOf, toChoices } from "./tree";

type Field = keyof BulkChanges;
const fields: { id: Field; label: string }[] = [{ id: "organization", label: "소속 조직" }, { id: "role", label: "권한" }, { id: "workplace", label: "근무지" }];

/** 현재 값을 '일반 구성원 2명, 조회 전용 1명'처럼 묶어 적습니다. */
const countValues = (values: readonly string[]) =>
  [...new Set(values)].map((value) => `${value} ${values.filter((other) => other === value).length}명`).join(", ");

function Form({ api, data, members, onSaved, onCancel, onDirtyChange, onPendingChange }: {
  api: MembersApi;
  data: Directory;
  members: readonly Member[];
  onSaved: (data: Directory, count: number) => void;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onPendingChange: (pending: boolean) => void;
}) {
  // 키가 있는 항목만 바꿉니다. 빈 값은 바꾸기로 했지만 아직 고르지 않은 상태입니다.
  const [changes, setChanges] = React.useState<Partial<Record<Field, string>>>({});
  const [issues, setIssues] = React.useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const inputs = { organization: React.useRef<HTMLInputElement>(null), role: React.useRef<HTMLButtonElement>(null), workplace: React.useRef<HTMLButtonElement>(null) };
  const first = React.useRef<HTMLInputElement>(null);
  const formId = React.useId();
  const chosen = fields.filter(({ id }) => id in changes);
  React.useLayoutEffect(() => onDirtyChange(chosen.length > 0), [chosen.length, onDirtyChange]);
  React.useEffect(() => onPendingChange(pending), [pending, onPendingChange]);

  const nameOf = (field: Field, value: string): string =>
    field === "organization" ? pathOf(data.organizations, value).pop() ?? value
      : field === "role" ? roles[value as Member["role"]] : workplaces[value as Member["workplace"]];
  const ready = chosen.filter(({ id }) => changes[id]);
  const changesFor = (member: Member) => ready.filter(({ id }) => member[id] !== changes[id]);
  const affected = members.filter((member) => changesFor(member).length > 0);

  const set = (field: Field, value: string | undefined) => {
    setChanges(({ [field]: _removed, ...rest }) => (value === undefined ? rest : { ...rest, [field]: value }));
    setIssues(({ [field]: _removed, ...rest }) => rest);
    setFailure("");
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (!chosen.length) {
      setFailure("바꿀 항목을 하나 이상 선택해주세요.");
      return first.current?.focus();
    }
    const missing = chosen.filter(({ id }) => !changes[id]);
    if (missing.length) {
      setIssues(Object.fromEntries(missing.map(({ id, label }) => [id, `새 ${label}${id === "workplace" ? "를" : "을"} 골라주세요.`])));
      return inputs[missing[0].id].current?.focus();
    }
    setPending(true);
    setFailure("");
    try {
      onSaved(await api.updateMany(members.map((member) => member.id), changes as BulkChanges), affected.length);
    } catch (error) {
      setFailure(`${messageOf(error)} 아무도 바꾸지 않았으며 고른 대상과 값은 그대로 있습니다.`);
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <DrawerContent>
        <form id={formId} noValidate className="app-stack mem-bulk" onSubmit={(event) => void submit(event)}>
          <p className="app-note">체크한 항목만 바꿉니다. 체크하지 않은 항목은 사람마다 지금 값을 그대로 둡니다.</p>
          {fields.map(({ id, label }, index) => {
            const on = id in changes, value = changes[id] ?? "";
            const common = { label: `새 ${label}`, required: true, value, error: issues[id], readOnly: pending, onValueChange: (next: string) => set(id, next) };
            return (
              <div key={id} className="mem-bulk-field" role="group" aria-label={label}>
                <Checkbox ref={index === 0 ? first : undefined} label={`${label} 바꾸기`} checked={on} disabled={pending} onChange={(event) => set(id, event.target.checked ? "" : undefined)} />
                <span className="app-sub">지금 {countValues(members.map((member) => nameOf(id, member[id])))}{!on && " · 변경 안 함"}</span>
                {on && (id === "organization"
                  ? <SearchSelect ref={inputs.organization} options={toChoices(data.organizations)} {...common} />
                  : id === "role"
                    ? <Select ref={inputs.role} options={toOptions(roles)} {...common} />
                    : <Select ref={inputs.workplace} options={toOptions(workplaces)} {...common} />)}
              </div>
            );
          })}
          <section className="app-stack" aria-labelledby="mem-bulk-targets">
            <div>
              <Heading as="h3" size="sm" id="mem-bulk-targets">대상 {members.length}명</Heading>
              <p className="app-note" role="status">
                {!ready.length ? "바꿀 값을 고르면 사람마다 변경 전후를 표시합니다."
                  : `${affected.length}명이 바뀝니다.${affected.length < members.length ? ` ${members.length - affected.length}명은 이미 같은 값입니다.` : ""}`}
              </p>
            </div>
            <ul className="mem-targets">
              {members.map((member) => {
                const list = changesFor(member);
                return (
                  <li key={member.id}>
                    <span>{member.name}<span className="app-sub">{pathOf(data.organizations, member.organization).slice(-2).join(" / ")}</span></span>
                    <span className="mem-diff">
                      {list.map(({ id, label }) => (
                        <span key={id}><span className="app-sub">{label}</span>{nameOf(id, member[id])} <span aria-hidden="true">→</span><span className="app-hidden">에서</span> <strong>{nameOf(id, changes[id]!)}</strong></span>
                      ))}
                      {!list.length && <span className="app-sub">{ready.length ? "바뀌는 값 없음" : "변경 전"}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
          {failure && <Alert severity="danger" role="alert">{failure}</Alert>}
        </form>
      </DrawerContent>
      <DrawerActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onCancel}>취소</Button>
        <Button type="submit" form={formId} loading={pending} disabled={ready.length > 0 && ready.length === chosen.length && !affected.length}>
          {ready.length ? `${affected.length}명 변경` : "변경"}
        </Button>
      </DrawerActions>
    </>
  );
}

/** 고른 구성원의 공통 항목을 한 번에 바꿉니다. 저장하기 전에 사람마다 바뀌는 값을 보여 줍니다. */
export function BulkEdit({ open, onClose, ...props }: {
  api: MembersApi; data: Directory; members: readonly Member[]; open: boolean; onSaved: (data: Directory, count: number) => void; onClose: () => void;
}) {
  const [dirty, setDirty] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  useUnloadGuard(open && dirty);
  const close = () => {
    setLeaving(false);
    setDirty(false);
    onClose();
  };
  const askToClose = () => {
    if (pending) return;
    if (dirty) setLeaving(true);
    else close();
  };
  return (
    <>
      <Drawer open={open} size="lg" onOpenChange={(next) => { if (!next) askToClose(); }}>
        <header>
          <DrawerTitle>정보 일괄 편집</DrawerTitle>
          <IconButton label="일괄 편집 닫기" variant="ghost" color="secondary" disabled={pending} onClick={askToClose}><XIcon /></IconButton>
        </header>
        {open && <Form {...props} onCancel={askToClose} onDirtyChange={setDirty} onPendingChange={setPending} onSaved={(data, count) => { close(); props.onSaved(data, count); }} />}
      </Drawer>
      <ConfirmAction open={leaving} onClose={() => setLeaving(false)} title="고른 값을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 편집" destructive onConfirm={close}>
        아직 아무도 바꾸지 않았습니다. 구성원 선택은 그대로 남습니다.
      </ConfirmAction>
    </>
  );
}
