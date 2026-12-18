import * as React from "react";

export function DetailRows({
  items,
  style,
}: {
  items: readonly (readonly [string, string])[];
  style?: React.CSSProperties;
}) {
  return (
    <dl className="detail-list" style={style}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
