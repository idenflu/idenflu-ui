import * as React from "react";
import { FileUpload, Segmented } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const fileNames = (files: readonly File[]) =>
  files.map((file) => file.name).join(", ");

export function AppendFilesDemo() {
  const [append, setAppend] = React.useState(true);
  const [files, setFiles] = React.useState<File[]>([]);
  return (
    <Section
      id="file-upload-append"
      numbered={false}
      title="파일 추가와 교체"
      description="PDF를 고른 뒤 다른 폴더의 PDF를 다시 고르거나 끌어다 놓으세요. 추가 방식은 기존 목록 뒤에 붙이고, 교체 방식은 새로 고른 파일로 바꿉니다."
    >
      <ExampleFrame language="tsx" label="기존 파일에 추가하는 업로드 코드" code={appendFilesUsage}>
        <Segmented
          label="선택 방식"
          size="sm"
          value={append ? "append" : "replace"}
          onValueChange={(value) => setAppend(value === "append")}
          options={[
            { value: "append", label: "추가" },
            { value: "replace", label: "교체" },
          ]}
        />
        <FileUpload
          label="제출 서류"
          name="documents"
          multiple
          append={append}
          accept="application/pdf"
          maxSizeBytes={5 * 1024 * 1024}
          invalidFileBehavior="keep"
          files={files}
          onFilesChange={setFiles}
          helperText={
            append
              ? "새로 고른 PDF를 기존 목록 뒤에 추가합니다. 이미 있는 파일은 다시 추가하지 않습니다."
              : "새로 고른 PDF로 기존 목록을 바꿉니다."
          }
        />
        <p className="component-helper" role="status">
          {files.length
            ? `onFilesChange: ${files.length}개 (${fileNames(files)})`
            : "onFilesChange: 선택한 파일이 없습니다."}
        </p>
      </ExampleFrame>
      <dl className="detail-list">
        <div>
          <dt>추가와 교체</dt>
          <dd>
            append는 multiple과 함께 지정할 때만 적용합니다. 파일이 있으면 버튼 문구가 ‘파일 추가’로 바뀝니다. 교체 방식과 단일 선택은 ‘파일 선택’을 유지합니다. 버튼 문구만으로 결과를 알기 어려우므로 helperText에 추가인지 교체인지 함께 적습니다.
          </dd>
        </div>
        <div>
          <dt>중복 파일</dt>
          <dd>
            이름·크기·수정 시각이 모두 같으면 이미 추가한 파일로 보고 건너뜁니다. 이름이 같아도 크기나 수정 시각이 다르면 다른 파일로 추가합니다. 새로 추가한 파일이 없으면 목록이 바뀌지 않으므로 onFilesChange를 호출하지 않습니다.
          </dd>
        </div>
        <div>
          <dt>유효하지 않은 파일</dt>
          <dd>
            새로 고른 파일만 검사합니다. 하나라도 형식이나 크기 기준을 벗어나면 일부만 추가하지 않고 그 선택 전체를 거부합니다. 기존 파일을 유지하려면 invalidFileBehavior에 "keep"을 지정합니다. 기본값 "clear"는 기존 파일까지 비우고 오류 상태로 표시합니다.
          </dd>
        </div>
        <div>
          <dt>취소·제거·초기화</dt>
          <dd>
            선택 창을 취소하면 목록이 바뀌지 않습니다. X 버튼은 해당 파일만 제거합니다. 화면 목록과 input.files, FormData는 누적한 파일과 같고 폼 초기화와 업로드 후 비우기는 교체 방식과 같습니다.
          </dd>
        </div>
      </dl>
    </Section>
  );
}

export const appendFilesUsage = `import { useState } from 'react';
import { FileUpload } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function DocumentUpload() {
  const [files, setFiles] = useState<File[]>([]);
  return <FileUpload label="제출 서류" name="documents" multiple append
                     accept="application/pdf" maxSizeBytes={5 * 1024 * 1024}
                     invalidFileBehavior="keep" files={files} onFilesChange={setFiles}
                     helperText="새로 고른 PDF를 기존 목록 뒤에 추가합니다. 이미 있는 파일은 다시 추가하지 않습니다." />;
}`;
