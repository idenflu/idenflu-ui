import { Button, DescriptionList, DescriptionListItem } from "@idenflu/idf-ui-react";

type Customer = { name: string; phone: string | null; discount: number; manager: string | null };

const customer: Customer = { name: "한빛물류", phone: null, discount: 0, manager: null };

export function CustomerDetailExample({ onAssign }: { onAssign?: () => void }) {
  return (
    <DescriptionList columns={2} aria-label="거래처 정보">
      <DescriptionListItem label="거래처">{customer.name}</DescriptionListItem>
      <DescriptionListItem label="전화번호">{customer.phone}</DescriptionListItem>
      <DescriptionListItem label="할인율(%)">{customer.discount}</DescriptionListItem>
      <DescriptionListItem
        label="담당자"
        emptyValue={<Button size="sm" variant="outline" onClick={onAssign}>담당자 지정</Button>}
      >
        {customer.manager}
      </DescriptionListItem>
    </DescriptionList>
  );
}
