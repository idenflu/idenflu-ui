import * as React from "react";
import { Box, Button, FileUpload, Segmented } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const fileNames = (files: readonly File[]) =>
  files.map((file) => file.name).join(", ");

export function FileLimitsDemo() {
  const [behavior, setBehavior] = React.useState<"keep" | "clear">("keep");
  const [files, setFiles] = React.useState<File[]>([]);
  // 한 번의 선택이나 드롭이 어떤 콜백을 몇 번 호출하는지 최근 세 번까지 보여 줍니다.
  const [calls, setCalls] = React.useState<string[]>([]);
  const record = (call: string) =>
    setCalls((previous) => [...previous, call].slice(-3));
  const bytes = files.reduce((total, file) => total + file.size, 0);
  return (
    <Section
      id="file-upload-limits"
      numbered={false}
      title="첨부 개수와 합계 용량 제한"
      description="파일을 여러 번 나눠 고르거나 끌어다 놓으세요. maxFiles와 maxTotalSizeBytes를 지정하면 버튼 아래에 사용량을 표시하고, 한도를 넘는 선택은 일부만 추가하지 않고 전체를 거부한 뒤 어떤 한도에 걸렸는지 안내합니다."
    >
      <ExampleFrame language="tsx" label="첨부 개수와 합계 용량 제한 코드" code={fileLimitsUsage}>
        <Segmented
          label="한도를 넘었을 때"
          size="sm"
          value={behavior}
          onValueChange={(value) => setBehavior(value === "clear" ? "clear" : "keep")}
          options={[
            { value: "keep", label: "기존 파일 유지" },
            { value: "clear", label: "모두 비우기" },
          ]}
        />
        <Box
          as="form"
          display="grid"
          gap={12}
          onSubmit={(event: React.FormEvent<HTMLFormElement>) => event.preventDefault()}
        >
          <FileUpload
            label="증빙 자료"
            name="evidence"
            multiple
            append
            maxFiles={3}
            maxTotalSizeBytes={1000}
            invalidFileBehavior={behavior}
            files={files}
            onFilesChange={(next) => {
              setFiles(next);
              record(`onFilesChange(${next.length}개)`);
            }}
            onInvalidFiles={(message) => record(`onInvalidFiles(${message})`)}
            helperText="합계 1,000바이트까지 작은 텍스트 파일을 최대 3개 첨부할 수 있습니다."
          />
          <div className="site-row">
            <Button type="reset" variant="outline">
              폼 초기화
            </Button>
          </div>
        </Box>
        <p className="component-helper" role="status" aria-label="첨부 한도 예제 선택 결과">
          {files.length
            ? `목록: ${files.length}개 (${fileNames(files)}) · 합계 ${bytes.toLocaleString("ko-KR")}바이트`
            : "목록: 선택한 파일이 없습니다."}
        </p>
        <p className="component-helper">
          최근 콜백: {calls.length ? calls.join(" → ") : "없음"}
        </p>
      </ExampleFrame>
      <dl className="detail-list">
        <div>
          <dt>한도 계산</dt>
          <dd>
            파일 선택 창과 드롭에 같은 규칙을 적용합니다. 교체 방식은 새로 고른 파일만, append는 이미 있는 파일을 건너뛴 뒤 기존 목록과 합친 결과로 개수와 합계를 계산합니다. 같은 파일을 다시 고르거나 선택 창을 취소하면 사용량이 늘지 않습니다. 형식(accept)과 파일 하나의 크기(maxSizeBytes)를 먼저 검사하고, 그다음 개수, 합계 순서로 첫 번째 사유를 안내합니다. 한도는 하나만 지정해도 되고, 둘 다 생략하면 사용량을 표시하지 않습니다.
          </dd>
        </div>
        <div>
          <dt>표시 단위</dt>
          <dd>
            사용량은 실제 목록 기준이라 제거·교체·폼 초기화·업로드 후 비우기에 맞춰 바뀌고, 파일 입력의 aria-describedby에도 연결합니다. 용량은 1KB = 1,024바이트 기준의 B·KB·MB·GB로 소수 첫째 자리까지 표시하므로 20MB 한도는 20 * 1024 * 1024로 지정합니다. 숫자 표기는 LocaleProvider의 언어를 따릅니다. 사용량 문구는 messages.fileUpload의 countUsage와 sizeUsage로 바꿀 수 있습니다.
          </dd>
        </div>
        <div>
          <dt>실패 처리</dt>
          <dd>
            한도를 넘는 선택은 일부만 추가하지 않습니다. "keep"은 이전 목록과 input.files를 그대로 두고 onInvalidFiles만 한 번 호출합니다. 기본값 "clear"는 기존 규칙대로 목록을 비우고 오류 상태로 표시하며 onInvalidFiles와 onFilesChange([])를 한 번씩 호출합니다. 서버도 같은 한도를 다시 검사해야 합니다.
          </dd>
        </div>
      </dl>
    </Section>
  );
}

export const fileLimitsUsage = `import { useState } from 'react';
import { FileUpload } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function EvidenceLimitsUpload() {
  const [files, setFiles] = useState<File[]>([]);
  // 버튼 아래에 '2/3개 · 640 B/1,000 B'처럼 사용량을 표시합니다.
  return <FileUpload label="증빙 자료" name="evidence" multiple append
                     maxFiles={3} maxTotalSizeBytes={1000}
                     invalidFileBehavior="keep" files={files} onFilesChange={setFiles}
                     onInvalidFiles={(message) => console.warn(message)}
                     helperText="합계 1,000바이트까지 작은 텍스트 파일을 최대 3개 첨부할 수 있습니다." />;
}`;
