import { Section } from "../../../../components/Section";
import { ExampleCode } from "../../../../components/ExampleCode";
import { documentHref } from "../../../../document-routes";
import completeExamples from "../../../../dist/complete-examples.json";
import sources from "../../../../dist/demo-sources.json";
import { ContactForm } from "../contact-form";
import { PreferencesPattern } from "../preferences/page";
import { ProfilePattern } from "../profile/page";
import { FormStatesPattern } from "../states/page";
import { RequiredMarkExample } from "./required-mark.example";

// The copied example. It stays apart from the page so the copy has no other example or document link.
export function BasicFormPattern() {
  return <ContactForm />;
}

export function BasicFormPage() {
  return (
    <>
      <Section id="form-basic" title="기본 정보" description="비워 둔 채 확인을 누르면 첫 오류로 이동하고, 고치는 동안 오류가 바로 바뀝니다.">
        <ExampleCode id="form-basic-code" title="기본 정보 전체 코드" code={completeExamples["patterns/form/basic"]}>
          <BasicFormPattern />
        </ExampleCode>
      </Section>
      <Section
        id="form-basic-usage"
        numbered={false}
        title="사용 기준"
        description="한 화면에서 끝나는 등록·수정 폼에 사용합니다. 값을 새로 받는지, 저장된 값을 고치는지에 따라 초깃값과 초기화 결과를 정합니다."
      >
        <ul>
          <li><strong>새로 입력할 때</strong>는 빈 값으로 시작합니다. 필수 항목은 required로, 선택 항목은 레이블의 ‘선택’으로 구분합니다.</li>
          <li><strong>저장된 값을 고칠 때</strong>는 현재 값을 채워 엽니다. 초기화는 입력을 비우지 않고 저장된 값으로 되돌리며, 저장에 성공하면 서버가 받은 값을 새 기준으로 삼습니다.</li>
          <li><strong>오류는 첫 제출 뒤부터</strong> 표시합니다. 제출에 실패하면 입력을 유지한 채 첫 오류로 포커스를 옮기고, 이후에는 고칠 때마다 다시 검사합니다.</li>
          <li><strong>보여주되 바꿀 수 없는 값</strong>은 읽기 전용으로 둡니다. 포커스와 복사가 가능하고 제출값에 포함됩니다. 지금 쓸 수 없는 입력은 비활성으로 두고 다시 쓸 수 있는 조건을 적습니다. 비활성 값은 제출되지 않습니다.</li>
          <li>읽기 전용 값도 브라우저에서 바뀔 수 있으므로 서버는 수정 권한과 받은 값을 다시 확인합니다.</li>
        </ul>
        <h3>관련 패턴</h3>
        <ul>
          <li><a href={documentHref("patterns/form/project")}>입력 검증과 오류 처리</a> · 입력 항목이 많아 오류 요약이 필요하거나 서버가 값을 거절할 수 있을 때 봅니다.</li>
          <li><a href={documentHref("patterns/save-form")}>등록과 저장</a> · 저장 실패 후 재시도와 저장하지 않은 변경을 다룹니다.</li>
        </ul>
      </Section>
      <Section id="form-profile" numbered={false} title="내 정보" description="저장한 뒤 값을 다시 고치고 초기화를 누르면 마지막으로 저장한 값으로 돌아갑니다. 이 예제는 서버에 저장하지 않아 페이지를 새로 열면 처음 값이 표시됩니다.">
        <ExampleCode id="form-profile-code" title="내 정보 전체 코드" code={completeExamples["patterns/form/profile"]}>
          <ProfilePattern />
        </ExampleCode>
      </Section>
      <Section id="form-preferences" numbered={false} title="선택과 환경 설정" description="여러 개를 고르는 알림 채널과 하나만 고르는 연락 방법을 구분합니다. 선택하지 않으면 그룹마다 오류가 표시됩니다.">
        <ExampleCode id="form-preferences-code" title="선택과 환경 설정 전체 코드" code={completeExamples["patterns/form/preferences"]}>
          <PreferencesPattern />
        </ExampleCode>
      </Section>
      <Section id="form-states" numbered={false} title="읽기 전용과 비활성" description="제출값 확인을 눌러 읽기 전용 값은 포함되고 비활성 값은 빠지는지 비교하세요.">
        <ExampleCode id="form-states-code" title="읽기 전용과 비활성 전체 코드" code={completeExamples["patterns/form/states"]}>
          <FormStatesPattern />
        </ExampleCode>
      </Section>
      <Section
        id="form-required-mark"
        numbered={false}
        title="필수 표시 바꾸기"
        description="LocaleProvider의 requiredMark로 폼 전체에 별표를 쓰고, 필드의 requiredMark로 한 필드만 바꿉니다. ‘점검 요청’을 누르면 표시와 관계없이 모든 필수 항목을 검증합니다."
      >
        <ExampleCode id="form-required-mark-code" title="필수 표시 바꾸기 전체 코드" code={sources["patterns/form/basic/required-mark"]}>
          <RequiredMarkExample />
        </ExampleCode>
      </Section>
    </>
  );
}
