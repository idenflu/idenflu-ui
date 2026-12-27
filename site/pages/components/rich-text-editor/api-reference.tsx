import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function APIReference() {
  return (
    <Section
      id="rich-text-editor-api"
      numbered={false}
      title="RichTextEditor API"
      description="값은 HTML이 아니라 정해진 블록만 담는 JSON 문서입니다. 지원하지 않는 블록과 안전하지 않은 주소는 화면에 표시하기 전에 버립니다."
    >
      <ReferenceTable
        label="RichTextEditor 속성"
        contracts="RichTextEditor"
        rows={[
          ["label", "필수", "편집기의 이름입니다. 문자열이나 React 노드를 전달합니다."],
          ["hideLabel", "false", "화면에서 라벨을 숨기고 접근 가능한 이름은 유지합니다."],
          ["labelPosition", "'top'", "라벨을 편집기 위(top) 또는 왼쪽(left)에 둡니다. 화면 너비가 600px 이하이면 위쪽 배치를 사용합니다."],
          ["value", "undefined", "앱이 관리하는 문서입니다. onValueChange로 받은 값을 반영해야 화면에 남습니다. 다른 문서로 바꾸면 실행 취소 기록을 비우고 올리던 이미지를 취소합니다."],
          ["defaultValue", "빈 문서", "value를 생략했을 때의 처음 문서입니다. 폼을 초기화하면 이 문서로 돌아갑니다."],
          ["onValueChange", "undefined", "내용이 바뀌면 새 문서를 전달합니다. 한글을 조합하는 동안에도 호출합니다."],
          ["onImageUpload", "undefined", "이미지를 올리고 주소를 돌려주는 함수입니다. 취소하면 signal이 중단됩니다. 생략하면 이미지를 base64로 문서에 넣습니다."],
          ["onUploadingChange", "undefined", "이미지를 올리기 시작하면 true, 모두 끝나거나 취소되면 false를 전달합니다."],
          ["allowImages", "true", "이미지 첨부, 붙여넣기, 끌어다 놓기를 허용합니다. false여도 문서에 이미 있는 이미지는 유지합니다."],
          ["maxImageBytes", "5242880 (5MB)", "첨부하거나 붙여넣을 이미지 하나의 최대 바이트 수입니다. 붙여넣은 HTML의 base64 이미지에도 적용합니다. 넘으면 이유를 안내하고 넣지 않으며, 문서에 이미 있는 이미지는 유지합니다."],
          ["placeholder", "undefined", "본문이 비어 있을 때 표시하는 안내입니다. 라벨을 대신하지 않습니다."],
          ["rows", "8, 읽기 전용이면 1", "본문 영역의 최소 높이를 본문 글자 줄 수로 정합니다."],
          ["maxRows", "undefined", "본문 영역이 늘어날 최대 줄 수입니다. 넘는 내용은 본문 안에서 스크롤합니다."],
          ["name", "undefined", "FormData에 넣을 이름입니다. 문서를 JSON 문자열로 제출하고, 내용이 없으면 빈 문자열을 제출합니다."],
          ["id", "자동 생성", "본문 요소의 id입니다. data-* 속성도 같은 요소에 전달합니다."],
          ["required", "false", "빈 내용의 제출을 막고 라벨 옆에 필수 표시를 추가합니다. 공백과 빈 줄만 있어도 빈 내용입니다."],
          ["requiredMark", "LocaleProvider의 requiredMark, 없으면 field.required 문구", "필수 라벨 옆에 표시할 내용입니다. false나 null은 표시를 숨깁니다."],
          ["readOnly", "false", "도구 모음을 숨기고 내용만 표시합니다. 포커스하고 복사하고 링크를 열 수 있으며 폼에 제출합니다."],
          ["disabled", "false", "편집을 막고 FormData에서 제외합니다. 본문의 링크는 글자만 표시하며 포커스하거나 열 수 없습니다. 본문이 스크롤될 때만 키보드로 읽을 수 있게 본문에 포커스할 수 있습니다."],
          ["helperText", "undefined", "편집기 아래에 표시하고 설명으로 연결하는 도움말입니다."],
          ["error", "undefined", "편집기 아래에 표시하는 외부 오류입니다. 폼 제출은 막지 않습니다."],
          ["onFocus / onBlur", "undefined", "포커스가 편집기에 들어오거나 도구 모음과 팝업까지 모두 벗어날 때 한 번 호출합니다."],
          ["className", "undefined", "라벨, 편집기, 문구를 감싼 바깥 요소에 클래스를 추가합니다."],
          ["classNames", "undefined", "내부 요소에 클래스를 추가합니다. label, toolbar, input, helperText, error 키를 사용합니다."],
          ["aria-describedby", "undefined", "외부 설명의 id입니다. 도움말과 오류에 이어서 연결합니다."],
          ["ref", "undefined", "글을 쓰는 본문 요소입니다. ref.current?.focus()로 마지막 커서 위치로 이동합니다."],
        ]}
      />
      <ReferenceTable
        label="RichTextDocument의 블록"
        rows={[
          ["paragraph", "{ content }", "빈 문단", "본문 문단입니다."],
          ["heading", "{ level, content }", "level 2", "제목입니다. level은 2, 3, 4이며 HTML의 h2, h3, h4와 같습니다."],
          ["quote", "{ content }", "", "인용문입니다. 이어진 인용문은 한 묶음으로 표시합니다."],
          ["listItem", "{ list, depth, content }", "bullet, 0", "목록 항목 하나입니다. list는 bullet이나 ordered이고 depth는 0부터 5까지입니다."],
          ["image", "{ src, alt }", "", "이미지입니다. alt에는 볼 수 없는 사람에게 읽어 줄 설명을 적습니다."],
          ["table", "{ headerRow, rows }", "", "표입니다. rows는 행과 열 순서로 담은 셀의 content입니다. 표와 이미지 뒤에는 항상 문단이 있습니다."],
          ["content", "RichTextSpan[]", "[]", "글자 구간의 배열입니다. 구간마다 text와 bold, italic, underline, strike, link를 담고, 줄바꿈은 text 안의 \\n입니다."],
        ]}
      />
      <ReferenceTable
        label="변환 함수"
        rows={[
          ["richTextToHtml", "(document) => string", "", "허용한 태그와 주소만 담은 HTML을 만듭니다. 서버에서도 실행할 수 있습니다."],
          ["richTextFromHtml", "(html) => RichTextDocument", "", "HTML에서 지원하는 구조와 서식만 읽습니다. 병합한 셀은 첫 칸에 내용을 두고 나머지는 빈 셀로 채웁니다. DOMParser를 쓰므로 브라우저에서 실행합니다."],
          ["richTextToText", "(document) => string", "", "서식을 뺀 글자만 돌려줍니다. 글자 수를 세거나 검색용 글을 만들 때 사용합니다."],
          ["isRichTextEmpty", "(document) => boolean", "", "글자, 이미지, 표가 하나도 없는지 확인합니다."],
        ]}
      />
      <ClassNamesTable
        label="RichTextEditor classNames"
        rows={[
          ["label", "화면에 보이는 라벨입니다.", "1개"],
          ["toolbar", "본문 위의 서식 도구 모음입니다.", "읽기 전용이 아닐 때 1개"],
          ["input", "글을 쓰는 본문 영역입니다.", "1개"],
          ["helperText", "편집기 아래의 도움말입니다.", "helperText가 있을 때 1개"],
          ["error", "편집기 아래의 오류 문구입니다.", "오류가 있을 때 1개"],
        ]}
      />
      <StateTable
        label="RichTextEditor 상태 속성"
        rows={[
          ["input", 'aria-invalid="true"', "오류가 있을 때", "속성을 생략합니다. 읽기 전용에서도 생략합니다."],
          ["input", 'aria-disabled="true"', "비활성일 때", "속성을 생략합니다."],
          ["input", 'data-empty="true"', "빈 문단 하나만 있을 때", "속성을 생략합니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="rich-text-editor-keyboard"
      numbered={false}
      title="키보드"
      description="Mod는 macOS의 Command, Windows의 Ctrl입니다. 도구를 실행하면 포커스가 본문의 선택 위치로 돌아옵니다."
    >
      <ReferenceTable
        label="RichTextEditor 키보드"
        rows={[
          ["Alt+F10", "본문", "도구 모음으로 이동", "마지막에 사용한 도구로 이동합니다. Shift+Tab으로도 갈 수 있습니다."],
          ["ArrowLeft / ArrowRight", "도구 모음", "도구 사이 이동", "처음과 끝에서 이어집니다. Home과 End는 첫 도구와 마지막 도구로 이동합니다."],
          ["Escape", "도구 모음", "본문으로 이동", "툴팁이나 팝업이 열려 있으면 먼저 닫습니다."],
          ["Mod+B / I / U", "본문", "굵게·기울임·밑줄", "선택한 글자에 적용합니다. 선택하지 않았으면 다음에 입력할 글자에 적용합니다."],
          ["Mod+Shift+X", "본문", "취소선", "굵게와 같은 방식으로 적용합니다."],
          ["Mod+K", "본문", "링크", "선택한 글자에 링크를 걸거나 커서가 있는 링크를 고칩니다."],
          ["Mod+Alt+0 / 1 / 2 / 3", "본문", "문단 종류", "본문, 큰 제목, 중간 제목, 작은 제목으로 바꿉니다."],
          ["Mod+Shift+7 / 8", "본문", "목록", "번호 목록이나 글머리 기호 목록을 켜고 끕니다."],
          ["Mod+Z / Mod+Shift+Z", "본문", "실행 취소·다시 실행", "이어서 입력한 글자는 한 번에 되돌립니다. Ctrl+Y로도 다시 실행합니다."],
          ["Enter / Shift+Enter", "본문", "새 문단·줄바꿈", "빈 목록 항목에서 Enter를 누르면 한 단계씩 목록을 벗어납니다. 표의 셀에서는 줄을 바꿉니다."],
          ["Tab / Shift+Tab", "목록", "들여쓰기·내어쓰기", "더 바꿀 단계가 없으면 편집기 밖으로 이동합니다."],
          ["Tab / Shift+Tab", "표", "다음·이전 셀", "마지막 셀이나 첫 셀에서는 편집기 밖으로 이동합니다."],
          ["Escape, Tab", "본문", "편집기 벗어나기", "목록이나 표 안에서도 Tab을 이동에 사용합니다. Dialog 안의 목록이나 표에서는 Escape를 한 번 더 눌러야 창이 닫힙니다."],
          ["방향키", "이미지 옆", "이미지 선택", "이미지를 선택한 뒤 Delete로 지우고 Enter로 아래에 문단을 추가합니다."],
          ["ArrowUp / ArrowLeft", "맨 앞의 표나 이미지", "앞에 문단 추가", "첫 셀의 맨 앞이나 선택한 이미지에서 누릅니다."],
        ]}
      />
    </Section>
  );
}
