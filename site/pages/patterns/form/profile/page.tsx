import { Section } from "../../../../components/Section";
import { ContactForm } from "../contact-form";

export function ProfilePattern() { return <Section title="프로필 수정" description="이름, 이메일과 제품 소식 수신 여부를 수정합니다."><ContactForm profile /></Section>; }
