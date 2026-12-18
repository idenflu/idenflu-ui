import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { FileUpload } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";
import { KeepFilesDemo } from "./keep-files-demo";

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
        title="비활성 상태"
        description="첨부할 수 없는 상태에서는 파일 선택과 드롭을 막습니다."
      >
        <FileUpload
          label="비활성 첨부 파일"
          accept="image/png,image/jpeg,application/pdf"
          disabled
        />
      </Section>
      <KeepFilesDemo />
      <APIReference />
    </>
  );
}

export const usage = `import { useState } from 'react';
import { FileUpload } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function FileExample() {
  const [files, setFiles] = useState<File[]>([]);
  return <>
    <FileUpload label="첨부 파일" required
                helperText="PNG, JPG 또는 PDF 파일을 최대 5MB까지 선택할 수 있습니다."
                accept="image/png,image/jpeg,application/pdf"
                maxSizeBytes={5 * 1024 * 1024} onFilesChange={setFiles} />
    <p role="status">{files.length ? files.map(file => file.name).join(', ') :
                     '선택한 파일이 없습니다.'}</p>
  </>;
}`;
