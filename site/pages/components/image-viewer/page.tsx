import { CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference, KeyboardReference } from "./api-reference";
import { PrivateOriginal } from "./download.example";
import { PhotoAttachment } from "./file-upload.example";
import { InspectionImages } from "./gallery.example";

export function ImageViewerPage() {
  return (
    <>
      <Section
        id="image-viewer-gallery"
        title="이미지 열어 보기"
        description="이미지를 누르면 화면 전체에 엽니다. 휠이나 두 손가락으로 확대하고 끌어서 옮깁니다. 이전·다음 버튼, ←·→ 키, 옆으로 밀기로 이미지를 넘깁니다."
      >
        <InspectionImages />
        <CodeBlock
          language="tsx"
          copy
          maxHeight={320}
          aria-label="이미지 열어 보기 코드"
          code={sources["image-viewer/gallery"]}
        />
      </Section>
      <Section
        id="image-viewer-usage-guide"
        numbered={false}
        title="사용 기준"
        description="도면, 스캔본, 현장 사진처럼 크게 보거나 여러 장을 비교해야 하는 이미지에 ImageViewer를 사용합니다."
      >
        <ul>
          <li>
            목록이나 본문에는 작은 이미지를 두고, 자세히 볼 때만 ImageViewer를 엽니다. 닫혀
            있는 동안에는 이미지를 요청하지 않습니다.
          </li>
          <li>
            이미지 옆에 입력란이나 승인 버튼이 필요하면{" "}
            <a className="foundation-token-link" href="#/components/dialog">Dialog</a>나{" "}
            <a className="foundation-token-link" href="#/components/drawer">Drawer</a> 안에
            이미지를 배치합니다. ImageViewer에는 다른 내용을 넣을 수 없습니다.
          </li>
          <li>
            안내 문구와 함께 정해진 순서로 넘기는 화면은{" "}
            <a className="foundation-token-link" href="#/components/slider">Slides</a>를
            사용합니다.
          </li>
          <li>
            alt에는 이미지의 내용을 적습니다. 생략하면 파일 이름을 읽으므로 ‘IMG_0412.jpg’처럼
            뜻이 없는 이름이면 꼭 지정합니다.
          </li>
          <li>
            PDF와 동영상은 표시하지 않습니다. 이미지 파일만 골라 images에 전달합니다.
          </li>
        </ul>
      </Section>
      <Section
        id="image-viewer-file-upload"
        title="FileUpload로 고른 이미지 보기"
        description="이미지를 여러 장 고른 뒤 ‘이미지 보기’를 누릅니다. 고른 파일은 이 브라우저 안에서만 읽고 어디에도 전송하지 않습니다."
      >
        <PhotoAttachment />
        <ul>
          <li>
            File을 src에 그대로 전달합니다. 로컬 주소는 이미지를 표시할 때 만들고, 다른
            이미지로 넘기거나 닫으면 해제하므로 앱에서 URL.createObjectURL을 호출하지 않습니다.
          </li>
          <li>
            열어 둔 동안 첨부가 바뀌면 순번을 남은 목록 안으로 맞춥니다. 순번이 기준이므로 앞쪽
            파일을 지우면 같은 순번의 다음 이미지를 표시합니다.
          </li>
          <li>
            accept는 파일 이름과 브라우저가 알려 준 형식만 확인합니다. 손상된 파일은 ‘이미지를
            표시할 수 없습니다.’로 안내하고, 서버에서도 형식을 다시 검사합니다.
          </li>
        </ul>
        <CodeBlock
          language="tsx"
          copy
          maxHeight={320}
          aria-label="첨부한 이미지 보기 코드"
          code={sources["image-viewer/file-upload"]}
        />
      </Section>
      <Section
        id="image-viewer-download"
        title="원본 다운로드"
        description="송장을 열고 다운로드 버튼을 두 번 눌러 보세요. 이 예제는 첫 요청이 실패해 오류를 안내하고, 다시 누르면 성공합니다. 실제 파일은 내려받지 않습니다."
      >
        <PrivateOriginal />
        <ul>
          <li>
            downloadable만 지정하면 원본을 내려받아 name으로 저장합니다. 화면에 줄인 이미지를
            표시한다면 downloadSrc에 원본을 지정합니다.
          </li>
          <li>
            다른 도메인의 이미지는 표시되더라도 서버가 CORS(Access-Control-Allow-Origin)를 허용하지
            않으면 내려받을 수 없습니다. 이때 새 탭으로 이동하지 않고 오류를 안내합니다. CORS를
            설정할 수 없다면 onDownload에서 앱의 서버를 거쳐 받습니다.
          </li>
          <li>
            기본 다운로드에는 인증 헤더를 넣을 수 없고, 다른 도메인에는 쿠키를 보내지 않습니다.
            권한 확인이 필요한 원본은 onDownload에서 요청합니다.
          </li>
        </ul>
        <CodeBlock
          language="tsx"
          copy
          maxHeight={320}
          aria-label="원본 다운로드 코드"
          code={sources["image-viewer/download"]}
        />
      </Section>
      <Section
        id="image-viewer-safety"
        numbered={false}
        title="이미지 주소와 보안"
        description="이미지는 img 요소로만 표시하므로 SVG 안의 스크립트와 외부 요청은 실행되지 않습니다."
      >
        <ul>
          <li>
            사용자가 입력한 주소를 src에 넣으면 이미지를 볼 때 그 서버로 요청이 갑니다. 접속
            기록을 남기지 않으려면 허용한 도메인인지 먼저 확인합니다.
          </li>
          <li>
            기본 다운로드는 http, https, blob, data 주소만 받습니다. HTML 응답은 로그인 화면이나
            오류 화면으로 보고 저장하지 않습니다.
          </li>
          <li>
            콘텐츠 보안 정책(CSP)을 쓰는 앱에서 File이나 Blob을 표시하려면 img-src에 blob:을
            허용합니다. 다른 도메인의 원본을 내려받으려면 connect-src에도 그 도메인을 추가합니다.
          </li>
          <li>
            내려받은 SVG를 브라우저에서 직접 열면 스크립트가 실행될 수 있습니다. 신뢰할 수 없는
            SVG는 서버에서 정리하거나 PNG로 바꿔 제공합니다.
          </li>
        </ul>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}
