import { Section } from "../../../components/Section";
import { ReferenceTable, fieldClassProps } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="file-upload-api"
      numbered={false}
      title="FileUpload API"
      description={"파일 선택과 드래그앤드롭에 같은 검증 규칙을 적용합니다. 폼으로 제출하려면 파일 입력에 name을 지정합니다. 실제 업로드는 하지 않으므로 전송은 애플리케이션에서 연결합니다."}
    >
      <ReferenceTable
        label="FileUpload 속성"
        contracts="FileUpload"
        rows={[
          ["label", "첨부 파일", "파일 입력의 레이블입니다."],
          ["triggerLabel", "파일 선택", "파일을 선택하는 화면의 버튼 문구입니다. 지정하지 않으면 append로 기존 파일에 추가할 때 ‘파일 추가’를 표시합니다."],
          ["accept", "undefined", "허용할 MIME 타입, 와일드카드 MIME 타입, 확장자를 쉼표로 구분합니다."],
          ["maxSizeBytes", "undefined", "파일 하나에 허용하는 최대 바이트 수입니다."],
          ["maxFiles", "undefined", "목록에 둘 수 있는 최대 파일 수입니다. 교체 방식은 새로 고른 파일만, append는 이미 있는 파일을 건너뛴 뒤 기존 목록과 합친 결과로 셉니다. 넘으면 그 선택이나 드롭 전체를 거부하고 개수 한도에 걸렸다고 안내하며, 이후 처리는 invalidFileBehavior를 따릅니다. 버튼 아래에 ‘2/3개’처럼 사용량을 표시하고 파일 입력의 aria-describedby에 연결합니다. 생략하면 개수 한도와 표시가 없습니다."],
          ["maxTotalSizeBytes", "undefined", "목록의 모든 파일을 합친 최대 바이트 수입니다. accept와 maxSizeBytes, maxFiles 다음에 같은 방식으로 검사하고 합계 한도에 걸렸다고 안내합니다. 사용량은 1KB = 1,024바이트 기준의 B·KB·MB·GB로 ‘640 KB/1 MB’처럼 표시합니다. 생략하면 합계 한도와 표시가 없습니다."],
          ["attachments", "undefined", "서버에 저장된 첨부입니다. 새 파일 앞에 같은 목록으로 표시하고 ‘저장됨’과 ‘새 파일’로 구분합니다. maxFiles와 maxTotalSizeBytes에 포함하지만 files·input.files·FormData·onFilesChange에는 넣지 않습니다. 첨부가 하나라도 있으면 required를 채운 것으로 봅니다. 생략하면 목록과 제출 동작은 새 파일만 다룹니다."],
          ["onAttachmentRemove", "undefined", "저장된 첨부의 삭제 버튼을 누르면 그 첨부를 전달합니다. 목록은 앱이 갱신합니다. 생략하면 삭제 버튼이 없습니다. 목록에서 뺀 뒤 다시 전달할 때 포커스가 파일 입력에 있으면 해당 삭제 버튼으로 옮깁니다."],
          ["multiple", "false", "여러 파일을 한 번에 선택할 수 있습니다."],
          ["append", "false", "multiple일 때 새로 선택하거나 끌어다 놓은 파일을 기존 목록 뒤에 추가합니다. 이름·크기·수정 시각이 모두 같은 파일은 다시 추가하지 않고, 새로 추가할 파일만 검증합니다. 파일이 있으면 버튼 문구가 ‘파일 추가’로 바뀌고 같은 문구를 파일 입력의 aria-describedby에 연결합니다. multiple이 없으면 무시하고 기본값은 기존처럼 교체합니다."],
          ["name / form", "undefined", "제출 필드의 이름과 필요한 경우 연결할 폼의 ID를 지정합니다."],
          ["required / disabled", "false", "파일을 필수 입력으로 지정하거나 파일 선택과 제거를 막습니다. disabled이거나 비활성 fieldset 안에 있으면 파일을 끌어다 놓아도 받지 않습니다. required는 라벨에 필수 표시를 추가합니다."],
          ["helperText / error", "undefined", "입력 도움말과 외부 오류 메시지를 연결합니다. 파일 검증 오류가 외부 오류보다 우선합니다. 검증 오류를 해소하면 전달한 error 또는 helperText를 다시 표시합니다."],
          ["files", "undefined", "제어형 선택 파일입니다. 화면 목록과 input.files·FormData가 이 배열을 따르므로 onFilesChange의 값을 반영하고, 업로드 성공 후 []를 전달해 비웁니다. 다른 파일로 바꾸면 남은 검증 안내도 지웁니다. 생략하면 내부에서 관리합니다."],
          ["invalidFileBehavior", "'clear'", "'clear'는 기존처럼 선택을 비우고 오류 상태로 표시하며 onFilesChange([])를 호출합니다. 'keep'은 무효 파일이 하나라도 섞인 선택 전체를 거부하고 이전 파일을 유지합니다. 오류를 안내하지만 유지한 파일로 제출할 수 있고 onFilesChange는 호출하지 않습니다. append에서도 새로 추가할 파일만 검증하며 'clear'는 이미 추가한 파일까지 비우고 'keep'은 그대로 둡니다. maxFiles·maxTotalSizeBytes 한도를 넘는 선택도 같은 규칙을 따릅니다."],
          ["onFilesChange", "undefined", "선택하거나 제거한 뒤 현재 파일 배열을 전달합니다. append에서는 누적한 전체 배열을 전달하고, 이미 있는 파일만 다시 골라 목록이 바뀌지 않으면 호출하지 않습니다. 'clear'에서 검증에 실패하면 빈 배열을 전달합니다. 비제어 폼 초기화는 기존처럼 호출하지 않으며, files를 제어하면 폼 초기화 때 []를 요청합니다. 고른 파일을 수정한 뒤 같은 파일을 다시 고르면 새 내용을 전달합니다. 이를 위해 선택 창이 열려 있는 동안에는 input.files가 비며, 고르지 않고 닫으면 되돌립니다. append에서는 수정 시각이나 크기가 달라진 파일을 새 항목으로 추가합니다."],
          ["onInvalidFiles", "undefined", "파일 유형·크기 검증이나 maxFiles·maxTotalSizeBytes 한도에 걸리면 첫 번째 사유의 오류 메시지를 한 번 전달합니다. 파일 대화상자와 드롭에 같은 규칙을 적용합니다."],
          ["labelPosition", "top", "라벨을 위(top) 또는 왼쪽(left)에 둡니다."],
          ...fieldClassProps,
          ["ref", "undefined", "실제 file input을 가리킵니다. ref.current?.focus()로 오류가 있는 필드로 이동합니다."],
        ]}
      />
      <ReferenceTable
        label="FileUploadAttachment 항목"
        contracts="FileUploadAttachment"
        rows={[
          ["id", "필수", "첨부를 구분하는 안정적인 식별자입니다. 파일명이 같은 첨부도 서로 달라야 합니다. DOM에는 넣지 않습니다."],
          ["name", "필수", "화면에 표시하는 파일명입니다."],
          ["size", "undefined", "바이트 수입니다. 생략하면 ‘크기 알 수 없음’으로 표시하고 합계 용량에서 제외합니다."],
          ["description", "undefined", "저장한 날짜처럼 파일명 아래에 덧붙이는 정보입니다. 삭제 버튼의 설명에도 포함됩니다."],
          ["removable", "true", "false면 삭제 버튼을 표시하지 않습니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="file-upload-keyboard"
      numbered={false}
      title="키보드"
      description="파일 선택 버튼은 네이티브 file input입니다. 선택한 파일마다 제거 버튼을 표시합니다."
    >
      <ReferenceTable
        label="FileUpload 키보드"
        rows={[
          ["Tab / Shift+Tab", "파일 입력·제거 버튼", "이동", "파일 입력과 각 파일의 제거 버튼, 저장된 첨부의 삭제 버튼으로 이동합니다. disabled이면 모두 건너뜁니다."],
          ["Enter / Space", "파일 입력·제거 버튼", "선택·제거", "파일 입력에서는 브라우저의 파일 선택 창을 엽니다. 제거 버튼에서는 해당 파일을 빼고 onFilesChange에 남은 파일을 전달한 뒤 파일 입력으로 포커스를 옮깁니다."],
          ["Enter / Space", "저장된 첨부의 삭제 버튼", "삭제 요청", "onAttachmentRemove를 호출합니다. 앱이 목록에서 빼면 파일 입력으로 포커스를 옮깁니다. 목록에 남기거나 확인 창을 열면 포커스를 옮기지 않습니다."],
        ]}
      />
    </Section>
  );
}
