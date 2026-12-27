import * as React from "react";
import { Alert, Button, DatePicker, Heading, IconButton, NumberField, Radio, RadioGroup, SearchSelect, TextArea, TextField, useToast } from "@idenflu/idf-ui-react";
import { PlusIcon, TrashIcon } from "@idenflu/idf-ui-react/icons";
import { PageHead } from "../shared/AppFrame";
import { useAfterPress, useMedia } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { QuotesApi } from "./api";
import { CustomerDialog } from "./Customers";
import { createItem, taxModes, type Customer, type Item, type QuoteValues, type TaxMode, type Workspace } from "./data";
import { SheetScreen, Totals } from "./QuoteSheet";
import { check, itemField, lineOf, maxItems, money, type Issue } from "./rules";

/** 오류가 난 입력이나 추가한 품목으로 포커스를 옮길 수 있도록 감쌉니다. */
const Field = ({ name, wide, children }: { name: string; wide?: boolean; children: React.ReactNode }) =>
  <div data-field={name} className={wide ? "app-wide" : undefined}>{children}</div>;
const inputOf = (field: Element | null | undefined) => field?.querySelector<HTMLInputElement>('input:not([type="hidden"]), textarea, button');

/**
 * 값을 고친 입력의 오류를 늦게 지웁니다. 숫자와 날짜는 포커스를 잃을 때 값을 알리므로, 오류 문구가 바로 사라지면
 * 누르던 버튼이 움직여 클릭이 빠집니다. 터치 화면은 손가락을 뗀 뒤에 포커스를 옮기므로 그 뒤까지 기다립니다.
 */
function useLateClear() {
  const afterPress = useAfterPress();
  const round = React.useRef(0);
  return React.useMemo(() => ({
    run: (work: () => void) => {
      const started = round.current;
      setTimeout(() => afterPress.run(() => { if (started === round.current) work(); }));
    },
    /** 새 오류를 표시할 때 미뤄 둔 일을 버립니다. */
    cancel: () => { round.current += 1; },
  }), [afterPress]);
}

export function QuoteEditor({ api, id: savedId, initial, customers, onChange, onIssued, onCancel, onDirtyChange }: {
  api: QuotesApi;
  id: string | null;
  initial: QuoteValues;
  customers: Customer[];
  onChange: (workspace: Workspace) => void;
  onIssued: (id: string) => void;
  onCancel: (id: string | null) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const toast = useToast();
  const lateClear = useLateClear();
  // 넓은 화면에서는 첫 품목 위의 제목이 이름표를 대신하고, 좁은 화면에서는 입력마다 표시합니다.
  const wide = useMedia("(min-width: 1001px)");
  // 처음 저장하면 번호를 받고, 다음부터는 같은 견적을 고칩니다.
  const [id, setId] = React.useState(savedId);
  const [values, setValues] = React.useState(initial);
  const [saved, setSaved] = React.useState(initial);
  const [issues, setIssues] = React.useState<Issue[]>([]);
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState<"draft" | "issue" | null>(null);
  const [reviewing, setReviewing] = React.useState(false);
  const [adding, setAdding] = React.useState<object | null>(null);
  const [target, setTarget] = React.useState({ field: "title" });
  const form = React.useRef<HTMLFormElement>(null);
  /** 숫자나 날짜로 읽을 수 없는 입력입니다. 필드가 이유를 표시하고 앞서 확정한 값을 유지하므로 그대로 저장하면 안 됩니다. */
  const unread = React.useRef(new Set<string>());
  const readOnly = pending !== null;
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  React.useLayoutEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  // 오류나 추가한 품목을 화면에 그린 뒤 옮깁니다.
  React.useEffect(() => inputOf(form.current?.querySelector(`[data-field="${target.field}"]`))?.focus(), [target]);

  const { items } = values;
  const change = (next: Partial<QuoteValues>, fields = Object.keys(next)) => {
    setValues((current) => ({ ...current, ...next }));
    // 추가 할인의 한도와 합계는 품목에 따라 달라집니다.
    lateClear.run(() => {
      setIssues((current) => current.filter(({ field }) => !fields.includes(field) && !(next.items && field === "discount")));
      setFailure("");
    });
  };
  const changeItem = (item: Item, name: Parameters<typeof itemField>[1] | "unit", value: string | null) =>
    change({ items: items.map((other) => (other.key === item.key ? { ...other, [name]: value } : other)) }, [`${item.key}-${name}`]);
  const field = (name: string) => ({
    error: issues.find((issue) => issue.field === name)?.message,
    readOnly,
  });
  const typed = (name: string) => ({
    ...field(name),
    onValidityChange: (valid: boolean) => { if (valid) unread.current.delete(name); else unread.current.add(name); },
  });
  const report = (found: Issue[]) => {
    lateClear.cancel();
    setIssues(found);
    setReviewing(false);
    setTarget({ field: found[0].field });
  };
  const focusUnread = () => {
    const input = [...(form.current?.querySelectorAll<HTMLElement>("[data-field]") ?? [])]
      .filter((element) => unread.current.has(element.dataset.field!)).map(inputOf).find((element) => element?.value);
    input?.focus();
    return Boolean(input);
  };

  const review = () => {
    if (pending || focusUnread()) return;
    const found = check(values);
    if (found.length) return report(found);
    setIssues([]);
    setFailure("");
    setReviewing(true);
  };
  const save = async (kind: "draft" | "issue") => {
    if (focusUnread()) return;
    setPending(kind);
    setFailure("");
    try {
      const result = await (kind === "draft" ? api.saveDraft(id, values) : api.issue(id, values));
      onChange(result.workspace);
      toast.show({ severity: "success", message: kind === "draft" ? "견적을 임시 저장했습니다." : "견적서를 발행했습니다." });
      if (kind === "issue") return onIssued(result.id);
      setId(result.id);
      setSaved(values);
    } catch (error) {
      if (error instanceof Rejection && error.field) report([{ field: error.field, message: error.message }]);
      else setFailure(messageOf(error));
    } finally {
      setPending(null);
    }
  };

  const recipient = customers.find((customer) => customer.id === values.customerId);
  if (reviewing && recipient) return (
    <SheetScreen title="견적서 확인" description="발행하면 내용을 고칠 수 없습니다. 거래처와 금액을 확인해주세요." quote={values} recipient={recipient}
      alert={failure && <Alert severity="danger" role="alert">{failure} 작성한 내용은 그대로 있습니다.</Alert>}>
      <Button variant="outline" color="secondary" disabled={readOnly} onClick={() => { setFailure(""); setReviewing(false); setTarget({ field: "review" }); }}>계속 수정</Button>
      <Button loading={pending === "issue"} onClick={() => void save("issue")}>발행</Button>
    </SheetScreen>
  );
  return (
    <>
      <PageHead title={id ? "견적 작성" : "새 견적"} description={id ?? "저장하면 견적 번호를 받습니다."}>
        <Button variant="outline" color="secondary" disabled={readOnly} onClick={() => onCancel(id)}>목록으로</Button>
      </PageHead>
      <form ref={form} noValidate className="app-stack quo-form" onSubmit={(event) => { event.preventDefault(); review(); }}>
        <div className="app-fields">
          <Field name="title" wide>
            <TextField label="견적 이름" required maxLength={60} autoComplete="off" value={values.title} {...field("title")} onChange={(event) => change({ title: event.target.value })} />
          </Field>
          <Field name="customerId">
            <SearchSelect label="거래처" required options={customers.map(({ id: value, name, contact }) => ({ value, label: name, description: contact }))} value={values.customerId} {...field("customerId")}
              helperText={customers.length ? undefined : "등록한 거래처가 없습니다. 먼저 거래처를 등록해주세요."}
              onValueChange={(customerId) => change({ customerId, contact: customers.find((customer) => customer.id === customerId)?.contact ?? "" })} />
            <Button className="quo-new-customer" size="sm" variant="ghost" color="secondary" disabled={readOnly} onClick={() => setAdding({})}><PlusIcon />새 거래처 등록</Button>
          </Field>
          <Field name="contact">
            <TextField label="받는 사람" required maxLength={30} autoComplete="off" value={values.contact} {...field("contact")} helperText="이 견적서에만 적용합니다."
              onChange={(event) => change({ contact: event.target.value })} />
          </Field>
          <Field name="quotedOn">
            <DatePicker label="견적일" required value={values.quotedOn} {...typed("quotedOn")} onValueChange={(quotedOn) => change({ quotedOn })} />
          </Field>
          <Field name="validUntil">
            <DatePicker label="유효기한" required value={values.validUntil} {...typed("validUntil")} onValueChange={(validUntil) => change({ validUntil })} />
          </Field>
        </div>

        <section className="app-stack" aria-labelledby="quo-items-title">
          <Heading as="h2" size="sm" id="quo-items-title">품목 {items.length}개</Heading>
          {wide && <div className="quo-item quo-item-head" aria-hidden="true"><span>품목</span><span>단위</span><span>수량</span><span>단가</span><span>할인율</span><span className="quo-line-amount">금액</span></div>}
          <div className="quo-items">
            {items.map((item, index) => {
              const name = `${index + 1}번째 품목`;
              return (
                <div key={item.key} className="quo-item" role="group" aria-label={name}>
                  <Field name={itemField(item, "name")}>
                    <TextField label="품목" hideLabel={wide} required maxLength={60} autoComplete="off" value={item.name} {...field(itemField(item, "name"))}
                      onChange={(event) => changeItem(item, "name", event.target.value)} />
                  </Field>
                  <TextField label="단위" hideLabel={wide} maxLength={6} autoComplete="off" value={item.unit} readOnly={readOnly} onChange={(event) => changeItem(item, "unit", event.target.value)} />
                  <Field name={itemField(item, "quantity")}>
                    <NumberField label="수량" hideLabel={wide} required grouping decimals={2} min="0" max="99999" value={item.quantity} {...typed(itemField(item, "quantity"))}
                      onValueChange={(quantity) => changeItem(item, "quantity", quantity)} />
                  </Field>
                  <Field name={itemField(item, "price")}>
                    <NumberField label="단가" hideLabel={wide} required grouping decimals={0} min="0" max="10000000000" step="1000" unit="원" value={item.price} {...typed(itemField(item, "price"))}
                      onValueChange={(price) => changeItem(item, "price", price)} />
                  </Field>
                  <Field name={itemField(item, "discountRate")}>
                    <NumberField label="할인율" hideLabel={wide} decimals={2} min="0" max="100" unit="%" value={item.discountRate} {...typed(itemField(item, "discountRate"))}
                      onValueChange={(discountRate) => changeItem(item, "discountRate", discountRate)} />
                  </Field>
                  <span className="quo-line-amount app-number"><span className="app-hidden">금액 </span>{money(lineOf(item).amount)}</span>
                  <IconButton label={`${name} 삭제`} variant="ghost" color="secondary" disabled={readOnly || items.length === 1}
                    onClick={() => {
                      const gone = (field: string) => field.startsWith(`${item.key}-`);
                      unread.current = new Set([...unread.current].filter((field) => !gone(field)));
                      setIssues((current) => current.filter(({ field }) => !gone(field)));
                      change({ items: items.filter((other) => other.key !== item.key) });
                      setTarget({ field: "add" });
                    }}><TrashIcon /></IconButton>
                </div>
              );
            })}
          </div>
          <span data-field="add">
            <Button variant="outline" color="secondary" disabled={readOnly || items.length >= maxItems}
              onClick={() => {
                const item = createItem();
                change({ items: [...items, item] });
                setTarget({ field: itemField(item, "name") });
              }}><PlusIcon />품목 추가</Button>
          </span>
        </section>

        <div className="quo-summary">
          <div className="app-stack">
            <RadioGroup label="세금" orientation="horizontal" value={values.tax} disabled={readOnly} helperText={`입력한 단가가 ${values.tax === "included" ? "부가세를 포함한" : values.tax === "excluded" ? "부가세를 뺀" : "세금이 없는"} 금액입니다.`}
              onValueChange={(tax) => change({ tax: tax as TaxMode })}>
              {Object.entries(taxModes).map(([value, label]) => <Radio key={value} value={value} label={label} />)}
            </RadioGroup>
            <Field name="discount">
              <NumberField className="quo-discount" label="추가 할인" grouping decimals={0} min="0" max="100000000000" step="1000" unit="원" value={values.discount} {...typed("discount")}
                helperText="품목 할인을 뺀 금액에서 한 번 더 뺍니다." onValueChange={(discount) => change({ discount })} />
            </Field>
            <TextArea label="안내" rows={3} maxLength={500} value={values.note} readOnly={readOnly} helperText="납기와 결제 조건처럼 견적서에 함께 적을 내용입니다."
              onChange={(event) => change({ note: event.target.value })} />
          </div>
          <section aria-labelledby="quo-totals-title">
            <Heading as="h2" size="sm" id="quo-totals-title">견적 금액</Heading>
            <div aria-live="polite"><Totals values={values} /></div>
          </section>
        </div>

        {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        <div className="quo-actions">
          <span className="quo-saved">{dirty ? "저장하지 않은 변경 있음" : id ? "저장됨" : "아직 저장하지 않음"}</span>
          <Button variant="outline" color="secondary" loading={pending === "draft"} disabled={readOnly} onClick={() => void save("draft")}>임시 저장</Button>
          <span data-field="review"><Button type="submit" disabled={readOnly}>견적서 확인</Button></span>
        </div>
      </form>
      <CustomerDialog api={api} target={adding} onClose={() => setAdding(null)}
        onSaved={(workspace, customerId) => {
          onChange(workspace);
          change({ customerId, contact: workspace.customers.find((customer) => customer.id === customerId)?.contact ?? "" });
        }} />
    </>
  );
}
