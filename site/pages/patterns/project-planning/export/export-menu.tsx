import * as React from "react";
import { Alert, Box, Button, Caption, DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from "@idenflu/idf-ui-react";
import { DownloadIcon } from "@idenflu/idf-ui-react/icons";
import { createMeasure, csvText, fileName, outputPrintSize, pngBlob, printPages, saveFile, svgText, type OutputCell, type OutputMeasure, type OutputPage } from "./output-file";
import { readOutputColors, type OutputHeading, type OutputOptions } from "./output-drawing";

export type ExportSource = {
  heading: OutputHeading;
  /** ganttPages, boardPages처럼 쪽을 만드는 함수에 데이터를 연결합니다. */
  draw: (options: OutputOptions) => OutputPage[];
  /** 첫 줄은 열 제목입니다. */
  rows: readonly (readonly OutputCell[])[];
};
type ExportFormat = "png" | "svg" | "csv" | "print";
const exportNames: Record<ExportFormat, string> = { png: "PNG", svg: "SVG", csv: "CSV", print: "인쇄" };

/** 메뉴를 고른 순간의 데이터로 파일을 만듭니다. 받지 못하면 이유와 다시 시도할 방법을 알립니다. */
export function useExport(name: string, source: () => ExportSource) {
  const [state, setState] = React.useState<{ format: ExportFormat; busy: boolean; message: string; failed: boolean } | null>(null);
  const working = React.useRef(false);
  const run = async (format: ExportFormat) => {
    if (working.current) return;
    working.current = true;
    setState({ format, busy: true, message: `${exportNames[format]} 파일을 만들고 있습니다.`, failed: false });
    try {
      const { heading, draw, rows } = source();
      if (format === "csv") saveFile(new Blob([csvText(rows)], { type: "text/csv;charset=utf-8" }), fileName(name, "csv"));
      else {
        const family = getComputedStyle(document.documentElement).getPropertyValue("--ids-font-family-body").trim() || "sans-serif";
        // 글꼴을 받기 전에 재면 글자가 칸을 벗어날 수 있습니다.
        await Promise.all([400, 600].map((weight) => document.fonts?.load(`${weight} 13px ${family}`, "가A1"))).catch(() => undefined);
        const measure: OutputMeasure = createMeasure();
        const pages = draw({ heading, family, measure, colors: readOutputColors(), paper: format === "print" ? outputPrintSize : undefined });
        if (format === "print") await printPages(pages, heading.title, measure);
        else saveFile(format === "png" ? await pngBlob(pages[0]) : new Blob([svgText(pages[0], heading.title, measure)], { type: "image/svg+xml" }), fileName(name, format));
      }
      setState({ format, busy: false, message: format === "print" ? "인쇄 창을 열었습니다." : `${exportNames[format]} 파일의 다운로드를 요청했습니다.`, failed: false });
    } catch (error) {
      setState({ format, busy: false, message: error instanceof Error ? error.message : "파일을 만들지 못했습니다.", failed: true });
    } finally {
      working.current = false;
    }
  };
  return { state, run, close: () => setState(null) };
}

export function ExportMenu({ exporter: { state, run }, disabled, size = "md" }: { exporter: ReturnType<typeof useExport>; disabled?: boolean; size?: "sm" | "md" }) {
  return (
    <DropdownMenu label="내보내기" placement="bottom-end" onSelect={(format) => void run(format as ExportFormat)}
      trigger={<Button size={size} variant="outline" color="secondary" disabled={disabled} loading={state?.busy}><DownloadIcon />내보내기</Button>}>
      <DropdownMenuItem value="png">PNG 이미지</DropdownMenuItem>
      <DropdownMenuItem value="svg">SVG 이미지</DropdownMenuItem>
      <DropdownMenuItem value="csv">CSV 데이터</DropdownMenuItem>
      <DropdownMenuDivider />
      <DropdownMenuItem value="print">인쇄</DropdownMenuItem>
    </DropdownMenu>
  );
}

/** 메뉴는 고르면 닫히므로 결과는 메뉴 밖에 표시합니다. */
export function ExportStatus({ exporter: { state, run, close } }: { exporter: ReturnType<typeof useExport> }) {
  return (
    <Box minWidth={0}>
      <Caption as="p" role="status" style={{ margin: 0 }}>{state && !state.failed ? state.message : ""}</Caption>
      {state?.failed && (
        <Alert severity="danger" role="alert" action={
          <Box as="span" display="flex" gap="var(--ids-space-02)">
            <Button size="sm" variant="outline" color="secondary" onClick={() => void run(state.format)}>다시 시도</Button>
            <Button size="sm" variant="ghost" color="secondary" onClick={close}>닫기</Button>
          </Box>
        }>{state.message}</Alert>
      )}
    </Box>
  );
}
