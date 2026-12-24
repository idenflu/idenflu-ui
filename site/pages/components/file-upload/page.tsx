import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { CodeBlock, FileUpload } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";
import { AppendFilesDemo } from "./append-files-demo";
import { KeepFilesDemo } from "./keep-files-demo";
import { FileLimitsDemo } from "./limits-demo";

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
        <ExampleSource id="doc-components-file-upload-section-3" code={usage} />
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
            파일이 아닌 링크나 텍스트를 받을 때는 TextField를 사용합니다.
          </li>
          <li>고른 파일의 전송 상태와 재시도까지 관리하는 화면은 <a className="foundation-token-link" href="#/patterns/files">파일 관리</a>에서 확인합니다.</li>
        </ul>
      </Section>
      <Section
        title="비활성 상태"
        description="첨부할 수 없는 상태에서는 파일 선택과 드롭을 막습니다."
      >
        <FileUpload
          label="비활성 첨부 파일"
          accept="image/png,image/jpeg,application/pdf"
          disabled
        />
        <CodeBlock
          language="tsx"
          copy
          aria-label="비활성 파일 업로드 예제 코드"
          code={disabledUsage}
        />
      </Section>
      <KeepFilesDemo />
      <AppendFilesDemo />
      <FileLimitsDemo />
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
