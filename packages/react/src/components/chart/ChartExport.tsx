import * as React from "react";
import { flushSync } from "react-dom";
import { DownloadIcon } from "../../icons";
import { csvText, type CsvCell } from "../../shared/csv";
import { downloadFile } from "../../shared/download-file";
import { DropdownMenu, DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import { useLocale } from "../locale/LocaleProvider";
import type { ChartValue } from "./chart-math";
import type { ChartExportFormat, ChartExportProps } from "./chart-types";

const allFormats: readonly ChartExportFormat[] = ["png", "svg", "csv"];

const chartFileName = (name: string, format: ChartExportFormat) =>
  `${name.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/\.(png|svg|csv)$/i, "") || "chart"}.${format}`;

/** The shown items as rows and the shown series as columns, with a header. */
export const chartTable = (item: string, names: readonly string[], columns: readonly { label: string; values: readonly ChartValue[] }[]): CsvCell[][] => [
  [item, ...columns.map(({ label }) => label)],
  ...names.map((name, index) => [name, ...columns.map(({ values }) => values[index])]),
];

/** The export button of a chart, and whether the chart is being copied into an image. */
export function useChartExport(label: string, { exportable = false, exportFormats = allFormats, exportFileName = "chart" }: ChartExportProps) {
  const [plain, setPlain] = React.useState(false);
  const formats = exportable ? [...new Set(exportFormats.filter((format) => allFormats.includes(format)))] : [];
  return {
    /** Draws the chart as nobody pointed at it or chose an item, with its motion finished. */
    plain,
    /** `table` makes the rows of a CSV file. null while the chart draws nothing to save. */
    control: (table: (() => CsvCell[][]) | null) => formats.length > 0
      // The key keeps the button and its focus when the chart gets or loses its plot.
      && <ChartExport key="export" fileName={exportFileName} {...{ label, formats, table, setPlain }} />,
  };
}

function ChartExport({ label, formats, fileName, table, setPlain }: {
  label: string;
  formats: readonly ChartExportFormat[];
  fileName: string;
  table: (() => CsvCell[][]) | null;
  setPlain: (plain: boolean) => void;
}) {
  const { messages: { chart: text } } = useLocale();
  const place = React.useRef<HTMLDivElement>(null);
  const [saving, setSaving] = React.useState(false);
  const [failed, setFailed] = React.useState<ChartExportFormat | null>(null);
  const blocked = saving || !table;

  const drawing = async (root: HTMLElement, format: "png" | "svg") => {
    // Only a chart that saves an image loads this code.
    const { chartImage } = await import("./chart-image");
    flushSync(() => setPlain(true));
    // It has copied the chart when it returns its promise, so nobody sees the plain one.
    try { return chartImage(root, format, label); }
    finally { flushSync(() => setPlain(false)); }
  };
  const save = async (format: ChartExportFormat) => {
    const root = place.current?.closest<HTMLElement>(".idsChart-root");
    if (!root || !table || saving) return;
    setFailed(null);
    setSaving(true);
    try {
      const blob = format === "csv" ? new Blob([csvText(table())], { type: "text/csv;charset=utf-8" }) : await drawing(root, format);
      downloadFile(root.ownerDocument, blob, chartFileName(fileName, format));
    } catch {
      setFailed(format);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={place} className="idsChart-export">
      <div className="idsChart-exportMenu">
        <DropdownMenu
          placement="bottom-end"
          onSelect={(format) => void save(format as ChartExportFormat)}
          trigger={
            // Stays focusable while it is off, so the focus is not lost when a file is being made.
            <button
              type="button"
              className="idsChart-action idsChart-exportButton"
              aria-label={text.exportChart(label)}
              aria-disabled={blocked || undefined}
              aria-busy={saving || undefined}
              onClick={(event) => { if (blocked) event.preventDefault(); }}
              onKeyDown={(event) => { if (blocked && event.key.startsWith("Arrow")) event.preventDefault(); }}
            >
              <DownloadIcon size={14} />
              {text.exportLabel}
            </button>
          }
        >
          {formats.map((format) => <DropdownMenuItem key={format} value={format}>{format.toUpperCase()}</DropdownMenuItem>)}
        </DropdownMenu>
      </div>
      {failed && <p className="idsChart-exportError" role="alert">{text.exportFailed(failed.toUpperCase())}</p>}
    </div>
  );
}
