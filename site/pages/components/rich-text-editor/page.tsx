import { Alert, AlertDescription, AlertTitle } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference, KeyboardReference } from "./api-reference";
import { NoticeForm } from "./form.example";
import { StoredHtml } from "./html.example";
import { InspectionReport } from "./report.example";
import { ImageUpload } from "./upload.example";

export function RichTextEditorPage() {
  return (
    <>
      <Alert severity="info">
        <AlertTitle>실험 단계의 리치 텍스트 편집기</AlertTitle>
        <AlertDescription>
          실험 단계에서는 속성 이름과 기본 스타일이 바뀔 수 있으니 업데이트할 때 변경 이력을 확인하세요.
        </AlertDescription>
      </Alert>
      <Section
        id="rich-text-editor-report"
        title="서식 있는 글 쓰기"
        description="글자를 선택해 서식을 바꾸고 목록, 링크, 이미지와 표를 넣어 보세요. 표 안에 커서를 두면 표 도구에서 행과 열을 더하거나 지웁니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="서식 있는 글 쓰기 코드" code={sources["rich-text-editor/report"]}>
          <div data-document-example>
            <InspectionReport />
          </div>
        </ExampleFrame>
      </Section>
      <Section
        id="rich-text-editor-usage-guide"
        numbered={false}
        title="사용 기준"
        description="보고서, 공지, 회의록처럼 제목과 목록, 표, 사진으로 구조를 만들어야 하는 글에 RichTextEditor를 사용합니다."
      >
        <ul>
          <li>
            메모나 반려 사유처럼 서식이 필요 없는 글은{" "}
            <a className="foundation-token-link" href="#/components/text-fields">TextArea</a>로 받습니다.
          </li>
          <li>
            날짜, 금액, 담당자처럼 따로 조회하거나 집계할 값은 본문의 표가 아니라 별도 입력란으로 받습니다.
          </li>
          <li>
            글과 별개로 보관할 파일은{" "}
            <a className="foundation-token-link" href="#/components/file-upload">FileUpload</a>로 첨부합니다.
          </li>
          <li>
            글자 색과 크기, 셀 병합, 동영상, 여러 사람이 동시에 하는 편집은 지원하지 않습니다. 붙여넣은
            글에서도 이런 서식은 제외합니다.
          </li>
          <li>
            병합한 셀이 있는 표를 붙여넣으면 첫 칸에 내용을 두고 나머지는 빈 셀로 채웁니다. 1,000행, 100열, 전체
            10,000셀을 넘는 표는 행마다 한 문단으로 넣습니다.
          </li>
        </ul>
      </Section>
      <Section
        id="rich-text-editor-upload"
        title="이미지를 서버에 올리기"
        description="이미지를 첨부해 보세요. 이 예제는 첫 요청이 실패하고 ‘다시 시도’를 누르면 성공합니다. 파일은 전송하지 않고 준비한 그림을 대신 표시합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="이미지를 서버에 올리기 코드" code={sources["rich-text-editor/upload"]}>
          <div data-document-example>
            <ImageUpload />
          </div>
        </ExampleFrame>
        <ul>
          <li>
            onImageUpload를 생략하면 이미지를 base64로 문서에 넣습니다. 문서가 커지므로 저장하는 앱에서는
            서버에 올리고 주소를 돌려주세요.
          </li>
          <li>
            올리는 동안에도 글을 계속 쓸 수 있습니다. 이미지는 첨부를 시작한 문단 아래에 고른 순서대로
            들어갑니다.
          </li>
          <li>
            value를 다른 문서로 바꾸면 올리던 이미지를 취소합니다. onValueChange로 받은 값을 그대로 돌려주거나
            복사해 돌려주면 계속 올립니다. 내용이 같은 문서로 바꿀 때는 구분할 수 없으므로 문서 id를 key로
            지정하세요.
          </li>
          <li>
            폼 제출은 이미지를 모두 올릴 때까지 막습니다. 폼 없이 저장하면 onUploadingChange로 저장
            버튼을 비활성화합니다.
          </li>
          <li>
            파일 형식은 PNG, JPG, GIF, WebP, AVIF인지 브라우저가 알려 준 값으로만 확인합니다. 서버에서
            실제 내용을 다시 검사하세요.
          </li>
        </ul>
      </Section>
      <Section
        id="rich-text-editor-form"
        title="폼에서 필수 입력과 오류 처리"
        description="본문을 비운 채 등록하면 편집기로 이동합니다. 글만 쓰고 등록하면 서버 오류를 흉내 낸 문구를 표시합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="필수 입력과 오류 처리 코드" code={sources["rich-text-editor/form"]}>
          <div data-document-example>
            <NoticeForm />
          </div>
        </ExampleFrame>
      </Section>
      <Section
        id="rich-text-editor-html"
        title="HTML을 불러와 읽기 전용으로 표시"
        description="버튼을 누르면 저장된 HTML에서 스크립트, 이벤트 속성과 javascript: 주소를 빼고 표시합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="HTML 불러오기 코드" code={sources["rich-text-editor/html"]}>
          <div data-document-example>
            <StoredHtml />
          </div>
        </ExampleFrame>
      </Section>
      <Section
        id="rich-text-editor-safety"
        numbered={false}
        title="저장과 보안"
        description="편집기는 화면에 표시할 내용을 정리하지만, 서버로 들어온 요청까지 믿을 수 있게 만들지는 않습니다."
      >
        <ul>
          <li>
            서버에서도 받은 JSON의 구조, 주소와 크기를 검사합니다. 사용자는 편집기를 거치지 않고 요청을
            보낼 수 있습니다.
          </li>
          <li>
            다른 화면에 표시할 때는 readOnly 편집기나 richTextToHtml의 결과를 사용합니다. 저장된 HTML
            문자열을 그대로 화면에 넣지 않습니다.
          </li>
          <li>
            링크는 http, https, mailto, tel과 /, ./, ../, #으로 시작하는 주소만 남깁니다. 이미지는 http,
            https, 상대 주소와 base64 이미지만 표시합니다.
          </li>
          <li>
            다른 사이트에서 붙여넣은 이미지는 원래 주소를 유지합니다. 글을 열면 그 서버로 요청이 가므로,
            막으려면 콘텐츠 보안 정책(CSP)의 img-src를 제한합니다. base64 이미지를 쓰려면 img-src에 data:를
            허용합니다.
          </li>
        </ul>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}
