import * as React from "react";
import {
  Button, Checkbox, DatePicker, DescriptionList, DescriptionListItem, FileUpload, Heading, IconButton, List, ListItem, NumberField, Radio, RadioGroup,
  SearchSelect, Select, TextArea, TextField,
} from "@idenflu/idf-ui-react";
import { PlusIcon, TrashIcon } from "@idenflu/idf-ui-react/icons";
import { won } from "../shared/format";
import { useFocusFallback, useMedia } from "../shared/hooks";
import { contractTypes, createItem, partners, staff, type ContractType, type ContractValues, type Item } from "./data";
import { amountOf, totalsOf } from "./rules";

export type StepProps = {
  values: ContractValues;
  files: File[];
  readOnly: boolean;
  errorOf: (field: string) => string | undefined;
  onChange: (next: Partial<ContractValues>) => void;
  onFilesChange: (files: File[]) => void;
  onOpenStep: (step: number) => void;
};
export const fieldId = (field: string) => `con-field-${field}`;

/** 오류 요약에서 이동할 수 있도록 입력을 감쌉니다. */
const Field = ({ name, wide, children }: { name: string; wide?: boolean; children: React.ReactNode }) =>
  <div id={fieldId(name)} className={wide ? "app-wide" : undefined}>{children}</div>;

export function BasicStep({ values, onChange, errorOf, readOnly }: StepProps) {
  return (
    <div className="app-fields">
      <Field name="type" wide>
        <RadioGroup label="계약 유형" orientation="horizontal" required value={values.type} disabled={readOnly} onValueChange={(type) => onChange({ type: type as ContractType })}>
          {Object.entries(contractTypes).map(([value, label]) => <Radio key={value} value={value} label={label} />)}
        </RadioGroup>
      </Field>
      <Field name="title">
        <TextField label="계약 이름" required maxLength={60} autoComplete="off" value={values.title} error={errorOf("title")} readOnly={readOnly}
          onChange={(event) => onChange({ title: event.target.value })} />
      </Field>
      <Field name="partner">
        <SearchSelect label="거래처" required options={partners} value={values.partner} error={errorOf("partner")} readOnly={readOnly} onValueChange={(partner) => onChange({ partner })} />
      </Field>
      <Field name="startsOn">
        <DatePicker label="시작일" required value={values.startsOn} error={errorOf("startsOn")} readOnly={readOnly} onValueChange={(startsOn) => onChange({ startsOn })} />
      </Field>
      <Field name="endsOn">
        <DatePicker label="종료일" required value={values.endsOn} error={errorOf("endsOn")} readOnly={readOnly} onValueChange={(endsOn) => onChange({ endsOn })} />
      </Field>
      {values.type === "service" && (
        <Field name="acceptance" wide>
          <TextArea label="검수 기준" required rows={3} maxLength={300} value={values.acceptance} error={errorOf("acceptance")} readOnly={readOnly}
            helperText="산출물을 어떤 기준으로 확인하고 승인하는지 적습니다." onChange={(event) => onChange({ acceptance: event.target.value })} />
        </Field>
      )}
      {values.type === "supply" && (
        <>
          <Field name="deliveryOn">
            <DatePicker label="납품일" required value={values.deliveryOn} error={errorOf("deliveryOn")} readOnly={readOnly} onValueChange={(deliveryOn) => onChange({ deliveryOn })} />
          </Field>
          <Field name="deliveryPlace">
            <TextField label="납품 장소" required maxLength={100} value={values.deliveryPlace} error={errorOf("deliveryPlace")} readOnly={readOnly}
              onChange={(event) => onChange({ deliveryPlace: event.target.value })} />
          </Field>
        </>
      )}
      {values.type === "lease" && (
        <Field name="deposit">
          <NumberField label="보증금" required grouping decimals={0} min="0" max="100000000000" unit="원" value={values.deposit} error={errorOf("deposit")} readOnly={readOnly}
            onValueChange={(deposit) => onChange({ deposit })} />
        </Field>
      )}
    </div>
  );
}

export function ItemStep({ values, onChange, errorOf, readOnly }: StepProps) {
  // 넓은 화면에서는 첫 행 위의 제목이 이름표를 대신하고, 좁은 화면에서는 입력마다 표시합니다.
  const wide = useMedia("(min-width: 861px)");
  const add = React.useRef<HTMLButtonElement>(null);
  const keepFocus = useFocusFallback(add);
  const { items } = values;
  const totals = totalsOf(values);
  const update = (key: string, next: Partial<Item>) => onChange({ items: items.map((item) => (item.key === key ? { ...item, ...next } : item)) });
  return (
    <div className="app-stack">
      {wide && <div className="con-item con-item-head" aria-hidden="true"><span>품목</span><span>수량</span><span>단가</span><span className="con-amount">금액</span></div>}
      <ul className="con-items" aria-label="계약 품목">
        {items.map((item, index) => (
          <li key={item.key}>
            <div className="con-item" role="group" aria-label={`${index + 1}번째 품목`}>
              <Field name={`${item.key}-name`}>
                <TextField label="품목" hideLabel={wide} required maxLength={60} autoComplete="off" value={item.name} error={errorOf(`${item.key}-name`)} readOnly={readOnly}
                  onChange={(event) => update(item.key, { name: event.target.value })} />
              </Field>
              <Field name={`${item.key}-quantity`}>
                <NumberField label="수량" hideLabel={wide} required decimals={0} min="1" max="99999" value={item.quantity} error={errorOf(`${item.key}-quantity`)} readOnly={readOnly}
                  onValueChange={(quantity) => update(item.key, { quantity })} />
              </Field>
              <Field name={`${item.key}-price`}>
                <NumberField label="단가" hideLabel={wide} required grouping decimals={0} min="0" max="10000000000" unit="원" value={item.price} error={errorOf(`${item.key}-price`)} readOnly={readOnly}
                  onValueChange={(price) => update(item.key, { price })} />
              </Field>
              <span className="con-amount app-number"><span className="app-hidden">금액 </span>{won(amountOf(item))}</span>
              <IconButton label={`${index + 1}번째 품목 삭제`} variant="ghost" color="secondary" disabled={readOnly || items.length === 1}
                onClick={() => { onChange({ items: items.filter((other) => other !== item) }); keepFocus(); }}><TrashIcon /></IconButton>
            </div>
          </li>
        ))}
      </ul>
      <div className="app-section-head">
        <Button ref={add} variant="outline" color="secondary" disabled={readOnly} onClick={() => onChange({ items: [...items, createItem()] })}><PlusIcon />품목 추가</Button>
        <Checkbox label="부가가치세 10% 포함해 계산" checked={values.taxable} disabled={readOnly} onChange={(event) => onChange({ taxable: event.target.checked })} />
      </div>
      <dl className="con-totals" aria-live="polite">
        <div><dt>공급가액</dt><dd>{won(totals.supply)}</dd></div>
        <div><dt>세액</dt><dd>{won(totals.tax)}</dd></div>
        <div><dt>합계</dt><dd><strong>{won(totals.total)}</strong></dd></div>
      </dl>
    </div>
  );
}

const sizeOf = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))}KB` : `${(bytes / 1024 / 1024).toFixed(1)}MB`);

export function AssigneeStep({ values, files, onChange, onFilesChange, errorOf, readOnly }: StepProps) {
  const upload = React.useRef<HTMLInputElement>(null);
  const keepFocus = useFocusFallback(upload);
  return (
    <div className="app-fields">
      <Field name="manager">
        <Select label="담당자" required options={staff} value={values.manager} error={errorOf("manager")} readOnly={readOnly} onValueChange={(manager) => onChange({ manager })} />
      </Field>
      <Field name="approver">
        <Select label="승인자" required options={staff} value={values.approver} error={errorOf("approver")} readOnly={readOnly} onValueChange={(approver) => onChange({ approver })} />
      </Field>
      {values.attachments.length > 0 && (
        <section className="app-wide app-stack" aria-labelledby="con-attachments">
          <Heading as="h3" size="sm" id="con-attachments">저장한 첨부 파일</Heading>
          <List>
            {values.attachments.map((file, index) => (
              <ListItem key={`${file.name}-${index}`}>
                <span>{file.name}<span className="app-sub">{sizeOf(file.size)}</span></span>
                <IconButton label={`${file.name} 삭제`} variant="ghost" color="secondary" disabled={readOnly}
                  onClick={() => { onChange({ attachments: values.attachments.filter((other) => other !== file) }); keepFocus(); }}><TrashIcon /></IconButton>
              </ListItem>
            ))}
          </List>
        </section>
      )}
      <Field name="files" wide>
        <FileUpload ref={upload} label="첨부 파일 추가" multiple append files={files} onFilesChange={onFilesChange} disabled={readOnly}
          accept=".pdf,.xlsx,.docx,.png,.jpg" maxFiles={5} maxSizeBytes={10 * 1024 * 1024} invalidFileBehavior="keep"
          helperText="PDF, Excel, Word와 이미지를 10MB까지 첨부합니다. 이 예제는 파일 이름과 크기만 보관합니다." />
      </Field>
      <Field name="memo" wide>
        <TextArea label="메모" rows={3} maxLength={500} value={values.memo} readOnly={readOnly} onChange={(event) => onChange({ memo: event.target.value })} />
      </Field>
    </div>
  );
}

function ReviewSection({ title, step, onOpenStep, readOnly, children }: { title: string; step: number; children: React.ReactNode } & Pick<StepProps, "onOpenStep" | "readOnly">) {
  return (
    <section className="app-stack" aria-label={title}>
      <div className="app-section-head">
        <Heading as="h3" size="sm">{title}</Heading>
        <Button size="sm" variant="ghost" color="secondary" aria-label={`${title} 수정`} disabled={readOnly} onClick={() => onOpenStep(step)}>수정</Button>
      </div>
      {children}
    </section>
  );
}

export function ReviewStep({ values, files, onOpenStep, readOnly }: StepProps) {
  const labelOf = (options: readonly { value: string; label: string }[], value: string) => options.find((option) => option.value === value)?.label;
  const totals = totalsOf(values);
  const section = { onOpenStep, readOnly };
  return (
    <div className="app-stack con-review">
      <ReviewSection title="기본 정보" step={0} {...section}>
        <DescriptionList labelPosition="left">
          <DescriptionListItem label="계약 유형">{contractTypes[values.type]}</DescriptionListItem>
          <DescriptionListItem label="계약 이름">{values.title}</DescriptionListItem>
          <DescriptionListItem label="거래처">{labelOf(partners, values.partner)}</DescriptionListItem>
          <DescriptionListItem label="계약 기간">{values.startsOn} ~ {values.endsOn}</DescriptionListItem>
          {values.type === "service" && <DescriptionListItem label="검수 기준">{values.acceptance}</DescriptionListItem>}
          {values.type === "supply" && <DescriptionListItem label="납품">{values.deliveryOn} · {values.deliveryPlace}</DescriptionListItem>}
          {values.type === "lease" && <DescriptionListItem label="보증금">{won(Number(values.deposit))}</DescriptionListItem>}
        </DescriptionList>
      </ReviewSection>
      <ReviewSection title="품목과 금액" step={1} {...section}>
        <List>
          {values.items.map((item) => (
            <ListItem key={item.key}>
              <span>{item.name}<span className="app-sub">{won(Number(item.price))} × {item.quantity}</span></span>
              <span className="app-number">{won(amountOf(item))}</span>
            </ListItem>
          ))}
        </List>
        <p className="con-review-total"><span>합계 (세액 {won(totals.tax)} 포함)</span><strong className="app-number">{won(totals.total)}</strong></p>
      </ReviewSection>
      <ReviewSection title="첨부와 담당자" step={2} {...section}>
        <DescriptionList labelPosition="left">
          <DescriptionListItem label="담당자">{labelOf(staff, values.manager)}</DescriptionListItem>
          <DescriptionListItem label="승인자">{labelOf(staff, values.approver)}</DescriptionListItem>
          <DescriptionListItem label="첨부 파일">{[...values.attachments, ...files].map((file) => file.name).join(", ") || "없음"}</DescriptionListItem>
          <DescriptionListItem label="메모">{values.memo || "없음"}</DescriptionListItem>
        </DescriptionList>
      </ReviewSection>
    </div>
  );
}
