import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, FileUpload, Heading } from "@idenflu/idf-ui-react";
import { DownloadIcon } from "@idenflu/idf-ui-react/icons";
import type { Source } from "./Import";
import { download, samples } from "./samples";
import { limits } from "./xlsx";

export function FileStep({ files, source, reading, failure, onFilesChange, onNext }: {
  files: File[];
  source: Source | null;
  reading: boolean;
  failure: string;
  onFilesChange: (files: File[]) => void;
  onNext: () => void;
}) {
  const upload = React.useRef<HTMLInputElement>(null);
  const [missing, setMissing] = React.useState(false);
  const next = () => {
    if (source) return onNext();
    setMissing(!files.length);
    upload.current?.focus();
  };
  return (
    <>
      <div className="app-stack">
        <FileUpload ref={upload} label="엑셀 파일" required accept=".xlsx" files={files} maxSizeBytes={limits.bytes} invalidFileBehavior="keep"
          error={missing && !files.length ? "등록할 파일을 골라주세요." : undefined} helperText={`.xlsx 파일 1개를 ${limits.bytes / 1024 / 1024}MB까지 올립니다.`}
          onFilesChange={(chosen) => { setMissing(false); onFilesChange(chosen); }} />
        {failure && (
          <Alert severity="danger" role="alert">
            <AlertTitle>파일을 읽지 못했습니다</AlertTitle>
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        )}
        <p role="status" className="app-note imp-status">
          {reading ? "파일을 읽고 있습니다." : source ? `시트 ${source.book.sheets.length}개를 찾았습니다. 다음 단계에서 열을 연결하세요.` : ""}
        </p>
      </div>
      <section className="app-stack" aria-labelledby="imp-samples">
        <Heading as="h3" size="sm" id="imp-samples">샘플로 시험하기</Heading>
        <div className="app-row">
          {samples.map(({ label, name, create }) => (
            <Button key={name} variant="outline" color="secondary" onClick={() => download(name, create())}><DownloadIcon />{label} 내려받기</Button>
          ))}
        </div>
      </section>
      <section className="app-stack" aria-labelledby="imp-limits">
        <Heading as="h3" size="sm" id="imp-limits">읽는 범위</Heading>
        <ul className="imp-limits">
          <li>시트 하나에서 제목을 포함해 {limits.rows}행, {limits.columns}열까지 읽습니다.</li>
          <li>글자, 숫자, 날짜와 저장된 수식 결과를 읽습니다. 서식, 그림과 매크로는 읽지 않습니다.</li>
          <li>병합한 셀은 왼쪽 위 칸의 값만 읽고, 숨기거나 필터로 가린 행도 포함합니다.</li>
          <li>.xls, .xlsb와 암호가 걸린 파일은 Excel에서 암호 없이 .xlsx로 다시 저장해주세요.</li>
          <li>파일은 브라우저에서만 읽습니다. 서버에는 연결한 열의 값만 보냅니다.</li>
        </ul>
      </section>
      <div className="imp-actions"><Button loading={reading} onClick={next}>다음</Button></div>
    </>
  );
}
