import type { TemplateScene } from "./guide";

type Tone = "soft" | "line" | "accent";
type Shape = readonly [x: number, y: number, width: number, height: number, tone: Tone];

const rows = (x: number, y: number, width: number, count: number, step = 8, tone: Tone = "soft"): Shape[] =>
  Array.from({ length: count }, (_, index) => [x, y + index * step, width, 4, tone]);
const cells = (x: number, y: number, columns: number, lines: number, width: number, height: number, tone: (column: number, line: number) => Tone): Shape[] =>
  Array.from({ length: columns * lines }, (_, index) => {
    const column = index % columns, line = Math.floor(index / columns);
    return [x + column * (width + 2), y + line * (height + 2), width, height, tone(column, line)];
  });

/** Each screen on a 120 × 72 page, below the same 10px app header. */
const scenes: Record<TemplateScene, readonly Shape[]> = {
  chart: [...cells(8, 16, 4, 1, 24, 10, () => "soft"), ...rows(80, 34, 32, 4)],
  table: [[8, 16, 40, 6, "line"], [96, 16, 16, 6, "accent"], [8, 27, 104, 5, "soft"], ...[37, 45, 53, 61].flatMap((y): Shape[] => [[8, y, 4, 4, "line"], [18, y, 34, 4, "soft"], [60, y, 22, 4, "soft"], [94, y, 18, 4, "soft"]])],
  split: [[8, 17, 25, 4, "line"], [18, 28, 18, 4, "line"], [25, 39, 14, 4, "accent"], [25, 50, 14, 4, "soft"], [18, 61, 18, 4, "line"], [46, 16, 1, 50, "line"], [54, 16, 34, 6, "line"], ...rows(54, 28, 58, 3), [54, 54, 58, 10, "soft"]],
  matrix: [[8, 16, 28, 6, "line"], ...rows(8, 28, 26, 5), ...cells(42, 27, 5, 5, 12, 6, (column, line) => column === 2 && line === 1 ? "accent" : column === 2 || line === 1 ? "line" : "soft")],
  steps: [[8, 18, 22, 4, "accent"], [35, 18, 22, 4, "accent"], [62, 18, 22, 4, "line"], [89, 18, 22, 4, "line"], [8, 30, 48, 8, "soft"], [64, 30, 48, 8, "soft"], [8, 43, 104, 8, "soft"], [92, 58, 20, 7, "accent"]],
  document: [[28, 16, 64, 52, "soft"], [34, 21, 26, 5, "line"], ...rows(34, 32, 52, 3, 7, "line"), [66, 57, 20, 6, "accent"]],
  feed: [17, 31, 45, 59].flatMap((y, index): Shape[] => [[8, y, 5, 5, index < 2 ? "accent" : "line"], [18, y, 52, 4, "line"], [18, y + 6, 78, 3, "soft"], [100, y, 12, 4, "soft"]]),
  query: [[8, 16, 104, 24, "soft"], [12, 20, 24, 5, "line"], [40, 20, 14, 5, "line"], [58, 20, 34, 5, "accent"], [12, 30, 24, 5, "line"], [40, 30, 14, 5, "line"], [58, 30, 34, 5, "accent"], ...rows(8, 46, 104, 3)],
  calendar: [[8, 15, 26, 5, "line"], ...cells(8, 24, 7, 4, 13, 9, () => "soft"), [23, 35, 28, 4, "accent"], [83, 46, 13, 4, "accent"], [38, 57, 13, 4, "line"]],
  slots: [...rows(8, 24, 20, 4, 11, "line"), ...cells(34, 22, 6, 4, 11, 9, (column, line) => ((column + line * 2) % 5 === 1 ? "accent" : "soft"))],
  builder: [[8, 16, 70, 14, "soft"], [12, 20, 36, 4, "line"], [8, 34, 70, 14, "soft"], [12, 38, 28, 4, "line"], [8, 52, 70, 14, "soft"], [12, 56, 40, 4, "line"], [86, 16, 26, 4, "line"], [86, 24, 22, 4, "accent"], [86, 32, 14, 4, "accent"], [86, 40, 8, 4, "accent"]],
  checklist: [17, 30, 43, 56].flatMap((y, index): Shape[] => [[8, y, 50, 4, "line"], [8, y + 6, 36, 3, "soft"], [74, y, 16, 7, index === 2 ? "soft" : "accent"], [94, y, 16, 7, index === 2 ? "line" : "soft"]]),
  gantt: [...rows(8, 20, 26, 5, 10, "line"), [40, 14, 1, 54, "line"], [46, 20, 18, 5, "accent"], [58, 30, 24, 5, "accent"], [70, 40, 16, 5, "line"], [80, 50, 24, 5, "line"], [102, 60, 8, 5, "line"]],
  board: [8, 44, 80].flatMap((x, column): Shape[] => [[x, 15, 18, 4, "line"], ...Array.from({ length: 3 - column }, (_, index): Shape => [x, 23 + index * 15, 32, 12, "soft"]), [x + 3, 26, 14, 3, column === 1 ? "accent" : "line"]]),
  settings: [...rows(8, 18, 24, 4, 9), [8, 27, 24, 4, "accent"], [38, 16, 1, 50, "line"], ...[18, 30, 42].flatMap((y, index): Shape[] => [[46, y, 34, 4, "line"], [98, y, 14, 5, index === 1 ? "line" : "accent"]]), [46, 56, 66, 9, "soft"]],
};

/** A still outline of the screen. The document of the template runs the real one. */
export function SceneImage({ scene }: { scene: TemplateScene }) {
  return (
    <svg className="template-scene" viewBox="0 0 120 72" aria-hidden="true" focusable="false">
      <rect y="9" width="120" height="1" data-tone="line" />
      <rect x="8" y="3" width="18" height="3" data-tone="line" />
      <rect x="100" y="3" width="12" height="3" data-tone="line" />
      {scene === "chart" && (
        <>
          {[33, 43, 53, 63].map((y) => <rect key={y} x="8" y={y} width="62" height="1" data-tone="soft" />)}
          <path d="M8 58 L21 48 L32 53 L46 38 L56 43 L69 32" strokeWidth="2" data-stroke="" />
          <circle cx="69" cy="32" r="2.5" data-tone="accent" />
        </>
      )}
      {scene === "split" && <path d="M10 21 V63 H16 M10 30 H16 M19 32 V52 H23 M19 41 H23" data-stroke="" />}
      {scenes[scene].map(([x, y, width, height, tone], index) => <rect key={index} x={x} y={y} width={width} height={height} data-tone={tone} />)}
    </svg>
  );
}
