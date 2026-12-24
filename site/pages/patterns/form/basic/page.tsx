import { Section } from "../../../../components/Section";
import { ContactForm } from "../contact-form";
import { RequiredMarkDemo } from "./required-mark-demo";

export function BasicFormPattern() {
  return (
    <>
      <Section title="기본 정보 입력" description="필수 정보를 입력한 후 확인을 눌러보세요.">
        <ContactForm />
      </Section>
      <RequiredMarkDemo />
    </>
  );
}
