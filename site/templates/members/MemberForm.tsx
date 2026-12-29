import * as React from "react";
import {
  Alert, Button, Drawer, DrawerActions, DrawerContent, DrawerTitle, IconButton, SearchSelect, Select, TextField, useToast,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useLast, useUnloadGuard } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { Directory, MemberInput, MembersApi } from "./api";
import { roles, statuses, toOptions, workplaces, type Member, type Role, type Workplace } from "./data";
import { toChoices } from "./tree";

/** member가 없으면 초대, 있으면 수정입니다. organization은 처음 선택해 둘 조직입니다. */
export type MemberTarget = { member?: Member; organization: string };
type Issues = Partial<Record<keyof MemberInput, string>>;

function check(input: MemberInput): Issues {
  return {
    ...(!input.name.trim() && { name: "이름을 입력해주세요." }),
    ...(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()) && { email: "name@company.com 형식으로 입력해주세요." }),
    ...(input.phone.trim() && !/^[\d-]{9,13}$/.test(input.phone.trim()) && { phone: "숫자와 하이픈(-)만 입력해주세요." }),
  };
}

function Form({ api, data, target, onSaved, onCancel, onClose, onDirtyChange, onPendingChange }: {
  api: MembersApi;
  data: Directory;
  target: MemberTarget;
  onSaved: (data: Directory) => void;
  onCancel: () => void;
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const toast = useToast();
  const { member } = target;
  const [initial] = React.useState<MemberInput>(() => ({
    name: member?.name ?? "", email: member?.email ?? "", organization: target.organization, role: member?.role ?? "staff", workplace: member?.workplace ?? "head", phone: member?.phone ?? "",
  }));
  const [input, setInput] = React.useState(initial);
  const [issues, setIssues] = React.useState<Issues>({});
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const fields = { name: React.useRef<HTMLInputElement>(null), email: React.useRef<HTMLInputElement>(null), phone: React.useRef<HTMLInputElement>(null) };
  const formId = React.useId();
  const dirty = (Object.keys(initial) as (keyof MemberInput)[]).some((key) => input[key] !== initial[key]);
  // 입력하자마자 닫아도 확인하도록 화면을 그리기 전에 알립니다.
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  React.useEffect(() => onPendingChange(pending), [pending, onPendingChange]);
  React.useEffect(() => fields.name.current?.focus(), []);

  const change = (next: Partial<MemberInput>) => {
    setInput((current) => ({ ...current, ...next }));
    setIssues((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !(key in next))));
    setFailure("");
  };
  const show = (found: Issues) => {
    setIssues(found);
    for (const key of ["name", "email", "phone"] as const) if (found[key]) return fields[key].current?.focus();
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const found = check(input);
    if (Object.keys(found).length) return show(found);
    const values = { ...input, name: input.name.trim(), email: input.email.trim(), phone: input.phone.trim() };
    setPending(true);
    setFailure("");
    try {
      onSaved(await (member ? api.update(member.id, values) : api.invite(values)));
      toast.show({ severity: "success", message: member ? `${values.name}님의 정보를 저장했습니다.` : `${values.email}로 초대했습니다.` });
      onClose();
    } catch (error) {
      if (error instanceof Rejection && error.field) show({ [error.field]: error.message });
      else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <DrawerContent>
        <form id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          {member && (
            <p className="app-note">{statuses[member.status]} · {member.joinedAt} 등록 · {member.lastSeenAt ? `${member.lastSeenAt} 마지막 접속` : "접속 기록 없음"}</p>
          )}
          <TextField ref={fields.name} label="이름" required maxLength={30} autoComplete="off" value={input.name} error={issues.name} readOnly={pending}
            onChange={(event) => change({ name: event.target.value })} />
          <TextField ref={fields.email} label="이메일" type="email" required autoComplete="off" value={input.email} error={issues.email} readOnly={pending}
            helperText={member ? undefined : "이 주소로 초대 링크를 보냅니다."} onChange={(event) => change({ email: event.target.value })} />
          <TextField ref={fields.phone} label="연락처" type="tel" autoComplete="off" value={input.phone} error={issues.phone} readOnly={pending}
            onChange={(event) => change({ phone: event.target.value })} />
          <SearchSelect label="소속 조직" required options={toChoices(data.organizations)}
            value={input.organization} readOnly={pending} onValueChange={(organization) => change({ organization })} />
          <Select label="권한" options={toOptions(roles)} value={input.role} readOnly={pending}
            helperText={input.role === "owner" ? "모든 조직과 설정을 바꿀 수 있습니다." : undefined} onValueChange={(role) => change({ role: role as Role })} />
          <Select label="근무지" options={toOptions(workplaces)} value={input.workplace} readOnly={pending} onValueChange={(workplace) => change({ workplace: workplace as Workplace })} />
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DrawerContent>
      <DrawerActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onCancel}>취소</Button>
        <Button type="submit" form={formId} loading={pending} disabled={!!member && !dirty}>{member ? "저장" : "초대 보내기"}</Button>
      </DrawerActions>
    </>
  );
}

export function MemberDrawer({ target, onClose, ...props }: {
  api: MembersApi; data: Directory; target: MemberTarget | null; onSaved: (data: Directory) => void; onClose: () => void;
}) {
  const shown = useLast(target);
  const [dirty, setDirty] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  useUnloadGuard(dirty && target !== null);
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
      <Drawer open={target !== null} onOpenChange={(open) => { if (!open) askToClose(); }}>
        <header>
          <DrawerTitle>{shown?.member ? "구성원 정보" : "구성원 초대"}</DrawerTitle>
          <IconButton label="닫기" variant="ghost" color="secondary" disabled={pending} onClick={askToClose}><XIcon /></IconButton>
        </header>
        {target && <Form key={target.member?.id ?? "new"} {...props} target={target} onDirtyChange={setDirty} onPendingChange={setPending}
          onCancel={askToClose} onClose={close} />}
      </Drawer>
      <ConfirmAction open={leaving} onClose={() => setLeaving(false)} title="작성한 내용을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 작성" destructive onConfirm={close}>
        저장하지 않은 내용은 되돌릴 수 없습니다.
      </ConfirmAction>
    </>
  );
}
