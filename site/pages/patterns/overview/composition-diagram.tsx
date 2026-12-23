import type { Composition, DiagramBlock } from "./compositions";

// Number of shapes each kind draws. The stylesheet decides how they are arranged.
const shapes: Record<DiagramBlock["kind"], number> = {
  fields: 3, rows: 4, picked: 4, detail: 4, tree: 5, tabs: 4, form: 4, actions: 2, cards: 6, metrics: 4, chart: 7, total: 3,
};

/** A schematic of the regions. The card text says the same, so it is hidden from assistive technology. */
export function CompositionDiagram({ composition }: { composition: Composition }) {
  const { areas, columns, rows, blocks } = composition;
  return (
    <div className="composition-diagram" aria-hidden="true"
      style={{ gridTemplateAreas: areas, gridTemplateColumns: columns, gridTemplateRows: rows }}>
      {blocks.map(({ area, label, kind }) => (
        <div key={area} className="composition-block" data-kind={kind} data-area={area} style={{ gridArea: area }}>
          <span className="composition-block-label">{label}</span>
          <span className="composition-shapes">
            {Array.from({ length: shapes[kind] }, (_, index) => <i key={index} />)}
          </span>
        </div>
      ))}
    </div>
  );
}
