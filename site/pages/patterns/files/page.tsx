import { Section } from "../../../components/Section";
import { ExampleCode } from "../../../components/ExampleCode";
import { documentHref } from "../../../document-routes";
import completeExamples from "../../../dist/complete-examples.json";
import { InquiryPattern } from "../form/inquiry/page";
import { FilesDemo } from "./example";

export function FilesPattern() {
  return (
    <>
      <Section
        id="files-example"
        title="업로드 진행과 실패 복구, 다운로드와 삭제"
        description="예제 파일 추가를 누르면 형식·크기·중복 기준에 맞는 파일만 전송 목록에 남고 제외한 이유가 표시됩니다. 전송 시작 뒤 한 파일을 취소하거나 이름에 ‘실패’가 들어간 파일이 실패해도 다른 전송은 이어지고, 재시도는 해당 파일만 다시 보냅니다."
      >
        <FilesDemo />
        <p className="site-caption">파일은 브라우저 안에서만 처리하며 서버로 전송하지 않습니다. 진행률은 예제가 계산한 값입니다. 기존 첨부와 예제 파일은 내려받아 내용을 확인할 수 있는 텍스트 파일입니다.</p>
      </Section>
      <Section
        id="files-usage-guide"
        numbered={false}
        title="사용 기준"
        description="이미 저장된 첨부와 새로 고른 파일을 한 화면에서 관리하고, 파일마다 전송 결과를 처리할 때 사용합니다. 전송 진행을 따로 보여줄 필요가 없으면 아래 상세 문의처럼 폼과 함께 보냅니다."
      >
        <ul>
          <li>FileUpload는 파일을 고르는 데만 쓰고 files를 빈 배열로 제어합니다. 형식, 크기, 개수와 중복은 앱이 파일마다 확인해 한 파일이 제한에 걸려도 나머지는 목록에 남깁니다. 한 번에 고른 파일 전체를 거부하려면 FileUpload의 accept, maxSizeBytes, maxFiles를 사용합니다.</li>
          <li>같은 이름의 파일은 같은 첨부로 보고 다시 추가하지 않습니다. 새 버전을 올리려면 기존 파일을 삭제한 뒤 추가하도록 안내합니다. 서버가 버전을 관리한다면 덮어쓰기 확인으로 바꿀 수 있습니다.</li>
          <li>전송 상태는 파일마다 따로 둡니다. 취소·실패한 파일은 진행률을 남기고 재시도와 제거를 제공하며, 다른 파일의 전송은 멈추지 않습니다.</li>
          <li>전송 전 파일은 서버에 없으므로 확인 없이 목록에서 제거합니다. 저장된 파일은 삭제 확인을 거치며, 취소하면 삭제 버튼으로 포커스가 돌아가고 삭제하면 다음 파일로 이동합니다.</li>
          <li>실제 앱에서는 전송 요청마다 AbortController로 취소를 연결하고, 서버가 형식과 크기를 다시 검사합니다. 화면의 제한은 안내일 뿐 보안 검사를 대신하지 않습니다.</li>
        </ul>
        <h3>관련 패턴</h3>
        <ul>
          <li><a href={documentHref("components/file-upload")}>FileUpload</a> · 파일 선택, 개수·용량 제한과 선택 유지 방식을 컴포넌트 단위로 설명합니다.</li>
          <li><a href={documentHref("patterns/bulk-actions")}>일괄 처리</a> · 여러 항목의 처리 결과 중 실패한 항목만 다시 시도하는 흐름을 목록 단위로 다룹니다.</li>
          <li><a href={documentHref("patterns/save-form")}>등록과 저장</a> · 첨부 외의 입력을 저장할 때 변경 감지와 저장 실패 복구를 함께 적용합니다.</li>
          <li>컴포넌트: <a href={documentHref("components/progress")}>Progress</a>, <a href={documentHref("components/dialog")}>Dialog</a></li>
        </ul>
      </Section>
      <Section
        id="form-inquiry"
        numbered={false}
        title="상세 문의"
        description="긴 글과 파일 하나를 폼 제출 한 번으로 보냅니다. 제출에 실패하면 글과 고른 파일을 그대로 두고 다시 보내게 합니다."
      >
        <InquiryPattern />
        <ExampleCode id="form-inquiry-code" title="상세 문의 전체 코드" code={completeExamples["patterns/form/inquiry"]} />
      </Section>
    </>
  );
}
