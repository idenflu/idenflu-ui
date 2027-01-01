import * as React from "react";
import { Box, Button, Checkbox, FileUpload } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const fileNames = (files: readonly File[]) =>
  files.map((file) => file.name).join(", ");

export function KeepFilesDemo() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [disabled, setDisabled] = React.useState(false);
  const [result, setResult] = React.useState("");
  return (
    <Section
      id="file-upload-keep-files"
      title="검증 실패 시 기존 파일 유지와 제어형 사용"
      description="PDF를 선택한 뒤 TXT 또는 5MB를 넘는 파일을 선택하거나 끌어다 놓으세요. 잘못된 선택 전체를 거부하고 이전 파일을 유지합니다."
    >
      <ExampleFrame language="tsx" label="기존 파일 유지와 제어형 업로드 코드" code={keepFilesUsage}>
        <Box
          as="form"
          display="grid"
          gap={12}
          onSubmit={(event: React.FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const submitted = new FormData(event.currentTarget)
              .getAll("evidence")
              .filter((value): value is File => value instanceof File && !!value.name);
            // 이 예시는 파일을 전송하지 않고 성공한 것으로 처리한 뒤 선택을 비웁니다.
            setResult(
              `FormData ${submitted.length}개(${fileNames(submitted)})를 업로드했습니다. 선택을 비웠습니다.`
            );
            setFiles([]);
          }}
          onReset={() => setResult("폼을 초기화했습니다.")}
        >
          <FileUpload
            label="증빙 서류"
            name="evidence"
            multiple
            required
            disabled={disabled}
            accept="application/pdf"
            maxSizeBytes={5 * 1024 * 1024}
            invalidFileBehavior="keep"
            files={files}
            onFilesChange={(next) => {
              setFiles(next);
              setResult("");
            }}
            helperText="PDF 파일을 최대 5MB까지 여러 개 선택할 수 있습니다."
          />
          <div className="site-row">
            <Button type="submit">업로드</Button>
            <Button type="reset" variant="outline">
              폼 초기화
            </Button>
            <Checkbox
              label="첨부 잠금"
              checked={disabled}
              onChange={(event) => setDisabled(event.target.checked)}
            />
          </div>
        </Box>
        <p className="component-helper" role="status">
          {files.length
            ? `onFilesChange: ${files.length}개 (${fileNames(files)})`
            : "onFilesChange: 선택한 파일이 없습니다."}
        </p>
        <p className="component-helper" aria-live="polite">
          {result}
        </p>
      </ExampleFrame>
      <dl className="detail-list">
        <div>
          <dt>잘못된 선택</dt>
          <dd>
            유효·무효 파일이 섞이면 일부만 추가하지 않고 선택 전체를 거부합니다. 화면 목록, input.files, FormData와 마지막 onFilesChange 값은 이전 파일로 유지되며 onFilesChange는 호출하지 않습니다. 오류 안내는 표시하지만 유지한 파일은 유효하므로 제출할 수 있습니다. 이전 파일이 없으면 required 검사가 제출을 막습니다.
          </dd>
        </div>
        <div>
          <dt>제거·초기화</dt>
          <dd>
            X 버튼은 해당 파일만 제거합니다. 폼 초기화는 files를 제어할 때 onFilesChange([])를 요청합니다. 업로드 성공 후에는 files를 []로 바꾸면 목록과 input.files, 남은 오류 안내가 함께 비워집니다.
          </dd>
        </div>
        <div>
          <dt>비활성</dt>
          <dd>
            첨부 잠금을 켜면 파일 선택·드롭·제거를 막고 FormData에서도 제외합니다. 부모가 files를 바꾸면 목록은 계속 따라갑니다.
          </dd>
        </div>
      </dl>
    </Section>
  );
}

export const keepFilesUsage = `import { useState, type FormEvent } from 'react';
import { Button, FileUpload } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function EvidenceUpload({ upload }: { upload: (data: FormData) => Promise<void> }) {
  const [files, setFiles] = useState<File[]>([]);
  const [message, setMessage] = useState('');
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await upload(new FormData(event.currentTarget));
    // 업로드에 성공하면 목록과 input.files를 함께 비웁니다.
    setFiles([]);
    setMessage('업로드했습니다.');
  };
  return <form onSubmit={submit}>
    <FileUpload label="증빙 서류" name="evidence" multiple required
                accept="application/pdf" maxSizeBytes={5 * 1024 * 1024}
                invalidFileBehavior="keep" files={files} onFilesChange={setFiles} />
    <Button type="submit">업로드</Button>
    <Button type="reset" variant="outline">초기화</Button>
    <p role="status">{message}</p>
  </form>;
}`;
