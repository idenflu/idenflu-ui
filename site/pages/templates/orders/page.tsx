import { Section } from "../../../components/Section";
import { TemplateExample } from "../template-example";

export function OrdersTemplate() {
  return (
    <Section id="orders-example" numbered={false} title="출고부터 재고 확인까지">
      <TemplateExample id="orders" />
    </Section>
  );
}
