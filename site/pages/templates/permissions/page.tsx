import { Section } from "../../../components/Section";
import { TemplateExample } from "../template-example";

export function PermissionsTemplate() {
  return (
    <Section id="permissions-example" numbered={false} title="권한 변경부터 이력 확인까지">
      <TemplateExample id="permissions" />
    </Section>
  );
}
