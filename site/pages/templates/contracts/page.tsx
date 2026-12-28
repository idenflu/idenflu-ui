import { Section } from "../../../components/Section";
import { TemplateExample } from "../template-example";

export function ContractsTemplate() {
  return (
    <Section id="contracts-example" numbered={false} title="단계별 입력부터 수정까지">
      <TemplateExample id="contracts" />
    </Section>
  );
}
