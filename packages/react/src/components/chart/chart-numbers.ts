/** Keep significant digits at either end of the scale. Do not round an integer balance. */
export function chartNumber(locale: string) {
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 20 });
  const small = new Intl.NumberFormat(locale, { notation: "scientific", maximumSignificantDigits: 6 });
  return (value: number) => value !== 0 && Math.abs(value) < 1e-6
    ? small.format(value)
    : number.format(Number.isInteger(value) ? value : Number(value.toPrecision(15)));
}

/** Reserve the endpoints for a genuinely empty part or the whole total. */
export function chartPercent(locale: string, digits: number) {
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: digits }).format;
  const unit = 10 ** (-2 - digits);
  return (share: number) => {
    const label = percent(share);
    if (share > 0 && label === percent(0)) return "<" + percent(unit);
    if (share < 1 && label === percent(1)) return ">" + percent(1 - unit);
    return label;
  };
}
