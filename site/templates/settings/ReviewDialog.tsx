import * as React from "react";
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell,
  TableRow, TextField,
} from "@idenflu/idf-ui-react";
import { messageOf } from "../shared/server";
import type { SettingValues } from "./data";
import { changedSettings, changeWarnings, valueText } from "./rules";

/** 바꾼 설정만 모아 적용 전후를 비교합니다. 적용에 실패하면 창과 입력을 그대로 두고 다시 시도하게 합니다. */
export function ReviewDialog({ applied, draft, onApply, onClose }: {
  applied: SettingValues;
  draft: SettingValues;
  onApply: (reason: string) => Promise<void>;
  onClose: () => void;
}) {
  const [reason, setReason] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null);
  const formId = React.useId();
  const changes = changedSettings(applied, draft), warnings = changeWarnings(applied, draft);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await onApply(reason);
    } catch (failure) {
      setError(messageOf(failure));
      setPending(false);
    }
  };
  return (
    <Dialog open size={640} initialFocusRef={input} onOpenChange={(next) => { if (!next && !pending) onClose(); }}>
      <DialogTitle>변경 {changes.length}건을 적용할까요?</DialogTitle>
      <DialogContent>
        <form id={formId} className="app-stack" onSubmit={(event) => void submit(event)}>
          <TableContainer label="적용 전후 비교">
            <Table size="sm" className="set-compare">
              <TableHeader><TableRow>
                <TableHeaderCell scope="col">설정</TableHeaderCell>
                <TableHeaderCell scope="col">현재 적용값</TableHeaderCell>
                <TableHeaderCell scope="col">바꿀 값</TableHeaderCell>
                <TableHeaderCell scope="col">적용 시점</TableHeaderCell>
              </TableRow></TableHeader>
              <TableBody>
                {changes.map((setting) => (
                  <TableRow key={setting.key}>
                    <TableHeaderCell scope="row">{setting.label}</TableHeaderCell>
                    <TableCell>{valueText(setting, applied[setting.key])}</TableCell>
                    <TableCell><strong>{valueText(setting, draft[setting.key])}</strong></TableCell>
                    <TableCell>{setting.when}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {warnings.length > 0 && (
            <Alert severity="warning"><ul className="app-plain-list">{warnings.map((text) => <li key={text}>{text}</li>)}</ul></Alert>
          )}
          <TextField ref={input} label="변경 이유" helperText="적용 이력에 함께 남깁니다. 비워 둘 수 있습니다." autoComplete="off" maxLength={100}
            readOnly={pending} value={reason} onChange={(event) => setReason(event.target.value)} />
          {error && <Alert severity="danger" role="alert">{error} 편집한 값은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>계속 편집</Button>
        <Button type="submit" form={formId} loading={pending}>{error ? "다시 시도" : "적용"}</Button>
      </DialogActions>
    </Dialog>
  );
}
