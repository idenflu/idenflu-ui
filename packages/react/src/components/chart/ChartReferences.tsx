import type { ChartReferences } from "./chart-types";

/** The domain, visible key and accessible description all use the same valid limits. */
export function references({ referenceLines = [], referenceBands = [] }: ChartReferences) {
  const lines = referenceLines.filter((line) => Number.isFinite(line.value));
  const bands = referenceBands.filter(({ from, to }) => Number.isFinite(from) && Number.isFinite(to) && from < to);
  return { lines, bands, values: [...lines.map((line) => line.value), ...bands.flatMap(({ from, to }) => [from, to])] };
}

type Limits = ReturnType<typeof references>;
const dash = (index: number) => ["6 3", "2 3", "8 3 2 3"][index % 3];

export function ReferenceMarks({ limits, position, start, end, vertical = false }: {
  limits: Limits; position: (value: number) => number; start: number; end: number; vertical?: boolean;
}) {
  if (!limits.values.length || start >= end) return null;
  return (
    <g>
      {limits.bands.map(({ from, to, tone }, index) => {
        const a = position(from), b = position(to), first = Math.min(a, b), length = Math.abs(a - b);
        return <rect key={index} className="idsChart-zone" data-tone={tone} {...(vertical
          ? { x: first, y: start, width: length, height: end - start }
          : { x: start, y: first, width: end - start, height: length })} />;
      })}
      {limits.lines.map(({ value }, index) => {
        const at = position(value);
        return <line key={index} className="idsChart-reference" strokeDasharray={dash(index)} {...(vertical
          ? { x1: at, x2: at, y1: start, y2: end }
          : { x1: start, x2: end, y1: at, y2: at })} />;
      })}
    </g>
  );
}

/** Keep names and values off the data, including when several limits coincide. */
export function ReferenceKey({ limits, format, id, axis }: {
  limits: Limits; format: (value: number) => string; id: string; axis?: string;
}) {
  if (!limits.values.length) return null;
  return (
    <div id={id} className="idsChart-limits">
      {axis && <span>{axis}</span>}
      {limits.bands.map(({ from, to, label, tone }, index) => (
        <span key={index} className="idsChart-key">
          <svg className="idsChart-svg idsChart-mark" width="16" height="12" aria-hidden="true">
            <rect className="idsChart-zone" data-tone={tone} x="1" y="1" width="14" height="10" />
          </svg>
          {label} {format(from)} – {format(to)}
        </span>
      ))}
      {limits.lines.map(({ label, value }, index) => (
        <span key={index} className="idsChart-key">
          <svg className="idsChart-svg idsChart-mark" width="18" height="12" aria-hidden="true">
            <line className="idsChart-reference" strokeDasharray={dash(index)} x1="0" x2="18" y1="6" y2="6" />
          </svg>
          {label} {format(value)}
        </span>
      ))}
    </div>
  );
}
