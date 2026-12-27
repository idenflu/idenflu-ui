import * as React from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, EmptyState, Heading, TextField, useToast } from "@idenflu/idf-ui-react";
import { Rejection, messageOf } from "../shared/server";
import { useLast } from "../shared/hooks";
import type { QuotesApi } from "./api";
import type { Customer, CustomerValues, Workspace } from "./data";
import { checkCustomer, type CustomerIssues } from "./rules";

const fields: { name: keyof CustomerValues; label: string; required?: boolean; type?: "email"; maxLength: number }[] = [
  { name: "name", label: "거래처 이름", required: true, maxLength: 40 },
  { name: "businessNumber", label: "사업자등록번호", required: true, maxLength: 12 },
  { name: "contact", label: "담당자", required: true, maxLength: 30 },
  { name: "email", label: "이메일", type: "email", maxLength: 80 },
  { name: "address", label: "주소", maxLength: 100 },
];
const blank: CustomerValues = { name: "", businessNumber: "", contact: "", email: "", address: "" };

/** target에 customer가 없으면 등록, 있으면 수정입니다. 목록과 견적 작성 화면에서 함께 씁니다. */
export function CustomerDialog({ api, target, onClose, onSaved }: {
  api: QuotesApi;
  target: { customer?: Customer } | null;
  onClose: () => void;
  onSaved: (workspace: Workspace, id: string) => void;
}) {
  const toast = useToast();
  const customer = useLast(target)?.customer;
  const [values, setValues] = React.useState(blank);
  const [issues, setIssues] = React.useState<CustomerIssues>({});
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const inputs = React.useRef<Partial<Record<keyof CustomerValues, HTMLInputElement | null>>>({});
  const first = React.useRef<HTMLInputElement>(null);
  const formId = React.useId();
  React.useEffect(() => {
    if (!target) return;
    const { name, businessNumber, contact, email, address } = target.customer ?? blank;
    setValues({ name, businessNumber, contact, email, address });
    setIssues({});
    setFailure("");
  }, [target]);

  const report = (found: CustomerIssues) => {
    setIssues(found);
    const wrong = fields.find(({ name }) => found[name]);
    if (wrong) inputs.current[wrong.name]?.focus();
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const found = checkCustomer(values);
    if (Object.keys(found).length) return report(found);
    const trimmed = Object.fromEntries(Object.entries(values).map(([name, text]) => [name, text.trim()])) as CustomerValues;
    setPending(true);
    setFailure("");
    try {
      const result = await api.saveCustomer(customer?.id ?? null, trimmed);
      onSaved(result.workspace, result.id);
      toast.show({ severity: "success", message: customer ? `${trimmed.name} 정보를 저장했습니다.` : `${trimmed.name}을(를) 거래처로 등록했습니다.` });
      onClose();
    } catch (error) {
      if (error instanceof Rejection && error.field) report({ [error.field]: error.message });
      else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open={target !== null} size={480} initialFocusRef={first} onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogTitle>{customer ? "거래처 수정" : "거래처 등록"}</DialogTitle>
      <DialogContent>
        <form id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          {fields.map(({ name, ...field }) => (
            <TextField key={name} {...field} autoComplete="off" value={values[name]} error={issues[name]} readOnly={pending}
              ref={(node) => {
                inputs.current[name] = node;
                if (name === "name") first.current = node;
              }}
              onChange={(event) => {
                setValues({ ...values, [name]: event.target.value });
                setIssues({ ...issues, [name]: undefined });
              }} />
          ))}
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>{customer ? "저장" : "등록"}</Button>
      </DialogActions>
    </Dialog>
  );
}

export function CustomerList({ customers, onEdit }: { customers: Customer[]; onEdit: (customer: Customer) => void }) {
  return (
    <section className="app-stack" aria-labelledby="quo-customers-title">
      <Heading as="h2" size="sm" id="quo-customers-title">등록한 거래처 {customers.length}곳</Heading>
      {customers.length === 0 ? (
        <EmptyState titleAs="p" title="등록한 거래처가 없습니다" description="거래처를 등록하면 견적서를 작성할 때 고를 수 있습니다." />
      ) : (
        <ul className="quo-list">
          {customers.map((customer) => (
            <li key={customer.id}>
              <div className="quo-list-main">
                <strong>{customer.name}</strong>
                <span className="app-sub">{[customer.contact, customer.email].filter(Boolean).join(" · ")}</span>
              </div>
              <span className="app-number">{customer.businessNumber}</span>
              <span className="quo-list-state">
                <Button size="sm" variant="outline" color="secondary" aria-label={`${customer.name} 수정`} onClick={() => onEdit(customer)}>수정</Button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
