import * as React from "react";
import { Box, Button, Caption, Checkbox, Grid, Heading, Select, TextField } from "@idenflu/idf-ui-react";

type Partner = {
  name: string; businessNumber: string; category: string;
  manager: string; email: string; phone: string;
  orderNotice: boolean; settlementNotice: boolean;
};
type RequiredKey = "name" | "manager" | "email";
type Errors = Partial<Record<RequiredKey, string>>;

const initialPartner: Partner = {
  name: "한빛물산", businessNumber: "000-00-00000", category: "distribution",
  manager: "김하늘", email: "sky@example.com", phone: "02-0000-0000",
  orderNotice: true, settlementNotice: false,
};
const categoryOptions = [
  { value: "distribution", label: "유통" },
  { value: "manufacturing", label: "제조" },
  { value: "logistics", label: "물류" },
];
const requiredKeys: RequiredKey[] = ["name", "manager", "email"];

function validate(partner: Partner): Errors {
  const errors: Errors = {};
  if (!partner.name.trim()) errors.name = "거래처명을 입력해주세요.";
  if (!partner.manager.trim()) errors.manager = "담당자 이름을 입력해주세요.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(partner.email.trim())) errors.email = "이메일 주소를 확인해주세요.";
  return errors;
}

// One step below body text: 13px at the default size.
const descriptionStyle: React.CSSProperties = {
  margin: "var(--ids-space-01) 0 0",
  fontSize: "max(10px, calc(var(--ids-font-size-base) - 1px))",
  lineHeight: "calc(var(--ids-line-height-base) - 2px)",
};

/** Title and guidance on the left, fields on the right; one column on narrow screens. A light line separates it from the section above. */
function FormSection({ title, description, first = false, children }: {
  title: string; description: string; first?: boolean; children: React.ReactNode;
}) {
  const id = React.useId();
  return (
    <Box as="section" aria-labelledby={id} minWidth={0} paddingBlock="var(--ids-space-06)"
      style={{ borderTop: first ? undefined : "1px solid var(--ids-border-subtle)" }}>
      <Grid container columns={{ xs: 1, md: 3 }} gap="space-05">
        <div>
          <Heading as="h3" size="md" id={id} style={{ margin: 0 }}>{title}</Heading>
          <Caption as="p" style={descriptionStyle}>{description}</Caption>
        </div>
        <Grid size={{ xs: 1, md: 2 }} minWidth={0}>{children}</Grid>
      </Grid>
    </Box>
  );
}

export function PartnerFormDemo() {
  // Cancel returns to saved; only a successful save replaces it.
  const [saved, setSaved] = React.useState(initialPartner);
  const [draft, setDraft] = React.useState(initialPartner);
  const [errors, setErrors] = React.useState<Errors>({});
  const [message, setMessage] = React.useState("");
  const inputs = {
    name: React.useRef<HTMLInputElement>(null),
    manager: React.useRef<HTMLInputElement>(null),
    email: React.useRef<HTMLInputElement>(null),
  };
  const dirty = (Object.keys(draft) as (keyof Partner)[]).some((key) => draft[key] !== saved[key]);

  const update = (change: Partial<Partner>) => {
    const next = { ...draft, ...change };
    setDraft(next);
    setMessage("");
    // After a failed save, each correction clears its own message.
    if (Object.keys(errors).length) setErrors(validate(next));
  };
  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const issues = validate(draft);
    setErrors(issues);
    const first = requiredKeys.find((key) => issues[key]);
    if (first) {
      setMessage("");
      inputs[first].current?.focus();
      return;
    }
    // Send the draft to the API here and keep this part for its successful response.
    const accepted = { ...draft, name: draft.name.trim(), manager: draft.manager.trim(), email: draft.email.trim() };
    setSaved(accepted);
    setDraft(accepted);
    setMessage(`${accepted.name} 정보를 저장했습니다.`);
  };
  const cancel = () => {
    setDraft(saved);
    setErrors({});
    setMessage(dirty ? "변경을 취소하고 저장된 값으로 되돌렸습니다." : "취소할 변경 사항이 없습니다.");
  };

  return (
    <Box as="form" aria-label="거래처 정보" noValidate onSubmit={save} minWidth={0} maxWidth={1040} color="var(--ids-text)">
      <FormSection first title="기본 정보" description="주문서와 세금계산서에 표시됩니다.">
        <Grid container columns={{ xs: 1, sm: 2 }} gap="space-04">
          <Grid size="full">
            <TextField ref={inputs.name} label="거래처명" required value={draft.name} error={errors.name}
              onChange={(event) => update({ name: event.target.value })} />
          </Grid>
          <TextField label="사업자등록번호" value={draft.businessNumber}
            onChange={(event) => update({ businessNumber: event.target.value })} />
          <Select label="업종" options={categoryOptions} value={draft.category}
            onValueChange={(category) => update({ category })} />
        </Grid>
      </FormSection>

      <FormSection title="담당자" description="주문과 정산을 확인할 연락처입니다.">
        <Grid container columns={{ xs: 1, sm: 2 }} gap="space-04">
          <TextField ref={inputs.manager} label="담당자 이름" required value={draft.manager} error={errors.manager}
            onChange={(event) => update({ manager: event.target.value })} />
          <TextField label="연락처" type="tel" value={draft.phone}
            onChange={(event) => update({ phone: event.target.value })} />
          <Grid size="full">
            <TextField ref={inputs.email} label="이메일" type="email" required value={draft.email} error={errors.email}
              onChange={(event) => update({ email: event.target.value })} />
          </Grid>
        </Grid>
      </FormSection>

      <FormSection title="알림" description="담당자 이메일로 보냅니다.">
        <Box display="grid" gap="var(--ids-space-03)" justifyItems="start">
          <Checkbox label="주문 상태가 바뀔 때" checked={draft.orderNotice}
            onChange={(event) => update({ orderNotice: event.target.checked })} />
          <Checkbox label="월 정산서를 발행할 때" checked={draft.settlementNotice}
            onChange={(event) => update({ settlementNotice: event.target.checked })} />
        </Box>
      </FormSection>

      <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="var(--ids-space-03)"
        paddingBlock="var(--ids-space-05)" style={{ borderTop: "1px solid var(--ids-border)" }}>
        <Caption as="p" role="status" style={{ margin: 0 }}>
          {message || (dirty ? "저장하지 않은 변경이 있습니다." : "저장된 내용과 같습니다.")}
        </Caption>
        <Box display="flex" gap="var(--ids-space-02)" style={{ marginInlineStart: "auto" }}>
          <Button type="button" variant="outline" color="secondary" onClick={cancel}>취소</Button>
          <Button type="submit">저장</Button>
        </Box>
      </Box>
    </Box>
  );
}
