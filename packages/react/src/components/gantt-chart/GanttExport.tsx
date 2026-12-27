import * as React from "react";
import { DownloadIcon } from "../../icons";
import { downloadFile } from "../../shared/download-file";
import { safeFileName } from "../../shared/file-name";
import { Button } from "../button/Button";
import { DropdownMenu, DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import { useGroupMessages } from "../locale/locale-context";
import { enMessages, koMessages } from "../locale/gantt-chart-messages";
import type { GanttExportSource } from "./gantt-export";
import { exportTools } from "./gantt-export-tools";
import type { GanttChartExportFormat } from "./gantt-types";

const allFormats: readonly GanttChartExportFormat[] = ["xlsx", "pdf", "png"];
const formatNames: Record<GanttChartExportFormat, string> = { xlsx: "Excel", pdf: "PDF", png: "PNG" };

/** Only a chart that saves a file loads the code that makes it. */
async function createFile(format: GanttChartExportFormat, source: GanttExportSource, root: HTMLElement): Promise<Blob> {
  if (format === "xlsx") {
    const { ganttXlsx } = await import("./gantt-xlsx");
    return new Blob([ganttXlsx(source) as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  const { ganttPdf, ganttPng } = await import("./gantt-image");
  return format === "pdf" ? ganttPdf(source, root) : ganttPng(source, root);
}

/** The last button of the toolbar, with its progress and errors. */
export function GanttExport({ label, formats: given = allFormats, fileName = "gantt-chart", source }: {
  label: string;
  formats?: readonly GanttChartExportFormat[];
  fileName?: string;
  /** Read when a file is asked for, so later changes do not get into it. */
  source: () => Omit<GanttExportSource, "tools">;
}) {
  const text = useGroupMessages("ganttChart", koMessages, enMessages);
  const place = React.useRef<HTMLDivElement>(null);
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState("");
  const formats = [...new Set(given.filter((format) => allFormats.includes(format)))];
  if (!formats.length) return null;

  const save = async (format: GanttChartExportFormat) => {
    const root = place.current?.closest<HTMLElement>(".idsGanttChart-root");
    if (!root || saving) return;
    const name = formatNames[format];
    setError("");
    setSaving(true);
    setMessage(text.exporting(name));
    try {
      const blob = await createFile(format, { ...source(), tools: exportTools }, root);
      downloadFile(root.ownerDocument, blob, safeFileName(fileName, format, allFormats, "gantt-chart"));
      setMessage(text.exported(name));
    } catch (reason) {
      setMessage("");
      // Files and arrays beyond their limits end in this error.
      setError((reason instanceof RangeError ? text.exportTooLarge : text.exportFailed)(name));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div ref={place}>
        <DropdownMenu
          placement="bottom-end"
          onSelect={(format) => void save(format as GanttChartExportFormat)}
          trigger={
            // Stays focusable while it is off, so the focus is not lost when a file is being made.
            <Button
              size="sm"
              variant="outline"
              color="secondary"
              className="idsGanttChart-exportButton"
              aria-label={text.exportChart(label)}
              aria-disabled={saving || undefined}
              aria-busy={saving || undefined}
              onClick={(event) => { if (saving) event.preventDefault(); }}
              onKeyDown={(event) => { if (saving && event.key.startsWith("Arrow")) event.preventDefault(); }}
            >
              <DownloadIcon />
              {text.exportLabel}
            </Button>
          }
        >
          {formats.map((format) => <DropdownMenuItem key={format} value={format}>{formatNames[format]}</DropdownMenuItem>)}
        </DropdownMenu>
        <span role="status" className="idsGanttChart-visuallyHidden">{message}</span>
      </div>
      {error && <p className="idsGanttChart-exportError" role="alert">{error}</p>}
    </>
  );
}
