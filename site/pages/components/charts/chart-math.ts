/** Geometry shared by the preview charts. Nothing here reads the DOM, so node tests can import it. */
export type ChartValue = number | null;

/** Three or fewer steps of 1, 2 or 5 × 10ⁿ from zero. A period of zeros keeps only the baseline. */
export function scaleTicks(highest: number): { max: number; ticks: number[] } {
  if (!(highest > 0)) return { max: 1, ticks: [0] };
  const rough = highest / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((unit) => unit * power).find((unit) => unit >= rough) ?? 10 * power);
  const count = Math.ceil(highest / step);
  return { max: step * count, ticks: Array.from({ length: count + 1 }, (_, index) => index * step) };
}

/** Moves line-end labels apart without changing their order. The lines keep their real positions. */
export function spreadLabels(targets: readonly number[], gap: number, bottom: number): number[] {
  const order = targets.map((_, index) => index).sort((a, b) => targets[a] - targets[b] || a - b);
  const places = [...targets];
  for (let i = 1; i < order.length; i++) places[order[i]] = Math.max(places[order[i]], places[order[i - 1]] + gap);
  let limit = bottom;
  for (let i = order.length - 1; i >= 0; i--) {
    places[order[i]] = Math.min(places[order[i]], limit);
    limit = places[order[i]] - gap;
  }
  return places;
}

/** Consecutive weeks with data. null ends a run, 0 stays an observed value. */
export function runs(values: readonly ChartValue[]): number[][] {
  const result: number[][] = [];
  values.forEach((value, index) => {
    if (value === null) return;
    const last = result[result.length - 1];
    if (last && last[last.length - 1] === index - 1) last.push(index);
    else result.push([index]);
  });
  return result;
}

/** Weeks that keep a marker on every line: both ends of each run and the weeks around a crossing. */
export function markedWeeks(series: readonly (readonly ChartValue[])[]): Set<number>[] {
  const marked = series.map((values) => new Set(runs(values).flatMap((run) => [run[0], run[run.length - 1]])));
  for (let a = 0; a < series.length; a++) {
    for (let b = a + 1; b < series.length; b++) {
      // The last week where the two lines were apart, and which one was higher.
      let before: { index: number; sign: number } | null = null;
      series[a].forEach((value, index) => {
        const other = series[b][index];
        if (value === null || other === null) { before = null; return; }
        const sign = Math.sign(value - other);
        if (!sign) return;
        if (before && before.sign !== sign) {
          for (let week = before.index; week <= index; week++) { marked[a].add(week); marked[b].add(week); }
        }
        before = { index, sign };
      });
    }
  }
  return marked;
}

/** Share of the total per value. A total of zero has no share, which differs from 0%. */
export function shares(values: readonly number[]): ChartValue[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  return values.map((value) => (total > 0 ? value / total : null));
}
