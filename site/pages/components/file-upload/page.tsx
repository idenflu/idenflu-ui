import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { FileUpload } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";
import { AppendFilesDemo } from "./append-files-demo";
import { KeepFilesDemo } from "./keep-files-demo";
import { FileLimitsDemo } from "./limits-demo";
import { FileUploadPlaygroundDemos } from "./playground-demo";
import { AttachmentEditExample } from "./attachments.example";
import { PhotoAttachment } from "../image-viewer/file-upload.example";
import sources from "../../../dist/demo-sources.json";

function formatFileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileDemos() {
  const [files, setFiles] = React.useState<File[]>([]);
  return (
    <>
      <Section
        title="파일 선택"
        description="파일을 끌어다 놓거나 파일 선택 버튼으로 첨부합니다."
      >
        <ExampleSource id="doc-components-file-upload-section-3" code={usage}>
          <FileUpload
            label="첨부 파일"
            required
            multiple
            helperText="PNG, JPG 또는 PDF 파일을 최대 5MB까지 선택할 수 있습니다."
            accept="image/png,image/jpeg,application/pdf"
            maxSizeBytes={5 * 1024 * 1024}
            onFilesChange={setFiles}
          />
          <p className="component-helper" role="status">
            {files.length
              ? `${files.length}개 파일을 선택했습니다. 크기: ${formatFileSize(
                files.reduce((total, file) => total + file.size, 0)
              )}. X 버튼으로 파일을 하나씩 제거할 수 있습니다.`
              : "선택한 파일이 없습니다. 이 예시는 파일을 전송하지 않습니다."}
          </p>
        </ExampleSource>
      </Section>
      <Section
        id="file-upload-usage-guide"
        numbered={false}
        title="사용 기준"
        description="사용자의 기기에서 파일을 골라 폼에 첨부할 때 FileUpload를 사용합니다."
      >
        <ul>
          <li>
            허용할 형식은 accept로, 파일 하나의 최대 크기는 maxSizeBytes로
            지정합니다. 같은 기준을 helperText에도 적습니다.
          </li>
          <li>
            여러 파일을 받을 때만 multiple을 지정합니다. 폼으로 제출하려면
            name을 지정합니다.
          </li>
          <li>
            검증에 실패해도 이전 파일을 유지하려면 invalidFileBehavior를
            "keep"으로 지정합니다.
          </li>
          <li>
            여러 폴더에서 파일을 모아야 하면 multiple과 append를 함께 지정하고,
            잘못 고른 파일 때문에 모은 파일이 사라지지 않도록 invalidFileBehavior를
            "keep"으로 지정합니다.
          </li>
          <li>
            제출할 수 있는 개수나 전체 용량이 정해져 있으면 maxFiles와
            maxTotalSizeBytes를 지정합니다. 버튼 아래에 사용량을 표시하므로
            helperText에는 한도의 이유나 파일 하나의 기준을 적습니다.
          </li>
          <li>
            수정 화면에서 이미 저장된 첨부를 함께 보여 줄 때는 attachments로
            전달합니다. File 객체를 새로 만들어 files에 넣지 않습니다.
          </li>
          <li>
            파일을 고르면 버튼 옆에 목록을 표시합니다. 좁은 패널이나 모바일처럼
            파일 영역의 폭이 부족하면 목록을 버튼 아래에 표시합니다.
          </li>
          <li>
            파일이 아닌 링크나 텍스트를 받을 때는 TextField를 사용합니다.
          </li>
          <li>고른 파일의 전송 상태와 재시도까지 관리하는 화면은 <a className="foundation-token-link" href="#/patterns/files">파일 관리</a>에서 확인합니다.</li>
        </ul>
      </Section>
      <FileUploadPlaygroundDemos />
      <Section
        title="비활성 상태"
        description="첨부할 수 없는 상태에서는 파일 선택과 드롭을 막습니다."
      >
        <ExampleFrame language="tsx" label="비활성 파일 업로드 예제 코드" code={disabledUsage}>
          <FileUpload
            label="비활성 첨부 파일"
            accept="image/png,image/jpeg,application/pdf"
            disabled
          />
        </ExampleFrame>
      </Section>
      <KeepFilesDemo />
      <AppendFilesDemo />
      <FileLimitsDemo />
      <Section
        id="file-upload-attachments"
        numbered={false}
        title="저장된 첨부와 새 파일"
        description="같은 이름의 계약서 하나를 삭제하고 새 파일을 더한 뒤 ‘변경 취소’나 ‘저장’을 누릅니다. 취소하거나 서버가 삭제를 거부하면 첨부가 원래 위치로 돌아오고 그 삭제 버튼에 포커스가 놓입니다."
      >
        <ExampleSource id="file-upload-attachments-code" title="저장된 첨부 전체 코드" label="저장된 첨부 예제 코드" code={sources["file-upload/attachments"]}>
          <AttachmentEditExample />
        </ExampleSource>
        <ul>
          <li>저장된 첨부는 files, input.files, FormData와 onFilesChange에 넣지 않습니다. 삭제 버튼은 onAttachmentRemove만 호출하며 저장과 삭제는 앱이 처리합니다.</li>
          <li>maxFiles는 저장된 첨부와 새 파일을 합쳐 셉니다. append가 아니면 새 파일만 바꾸고 저장된 첨부는 그대로 셉니다.</li>
          <li>maxTotalSizeBytes는 크기를 아는 첨부와 새 파일을 더합니다. size를 생략한 첨부는 개수에만 넣고 사용량 옆에 제외한 수를 표시합니다.</li>
          <li>accept와 maxSizeBytes는 새 파일만 검사합니다. 파일명이 같아도 저장된 첨부와는 다른 파일이며, append의 중복 제외는 새 파일끼리 적용합니다.</li>
          <li>삭제를 되돌려 한도를 넘으면 고른 파일을 지우지 않고 오류를 표시해 제출을 막습니다. 화면의 검사와 별개로 서버에서 다시 검사합니다.</li>
          <li>폼 초기화는 새 파일만 비웁니다. 삭제 예정인 첨부를 되돌리려면 앱이 attachments를 다시 전달합니다.</li>
        </ul>
      </Section>
      <Section
        id="file-upload-image-viewer"
        numbered={false}
        title="고른 이미지 크게 보기"
        description="이미지를 여러 장 고른 뒤 ‘이미지 보기’를 누르면 화면 전체에 엽니다. 확대, 회전하거나 다음 이미지로 넘길 수 있습니다. 파일은 전송하지 않습니다."
      >
        <ExampleSource
          id="file-upload-image-viewer-code"
          title="첨부한 이미지 보기 전체 코드"
          label="첨부한 이미지 보기 예제 코드"
          code={sources["image-viewer/file-upload"]}
        >
          <PhotoAttachment />
        </ExampleSource>
        <p>
          FileUpload의 files를 ImageViewer에 그대로 전달합니다. 로컬 주소의 수명과 손상된 파일
          처리는 <a className="foundation-token-link" href="#/components/image-viewer?section=image-viewer-file-upload-title">ImageViewer</a>에서 확인합니다.
        </p>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}

export const usage = `import { useState } from 'react';
import { FileUpload } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function FileExample() {
  const [files, setFiles] = useState<File[]>([]);
  return <>
    <FileUpload label="첨부 파일" required multiple
                helperText="PNG, JPG 또는 PDF 파일을 최대 5MB까지 선택할 수 있습니다."
                accept="image/png,image/jpeg,application/pdf"
                maxSizeBytes={5 * 1024 * 1024} onFilesChange={setFiles} />
    <p role="status">{files.length ? files.map(file => file.name).join(', ') :
                     '선택한 파일이 없습니다.'}</p>
  </>;
}`;

const disabledUsage = `import { FileUpload } from '@idenflu/idf-ui-react';

export function DisabledFileExample() {
  return (
    <FileUpload
      label="비활성 첨부 파일"
      accept="image/png,image/jpeg,application/pdf"
      disabled
    />
  );
}`;
