import { Section } from "../../../components/Section";
import { TemplateExample } from "../template-example";

export function DashboardTemplate() {
  return (
    <Section id="dashboard-example" numbered={false} title="실적 비교부터 요청 처리까지">
      <TemplateExample id="dashboard" />
    </Section>
  );
}
