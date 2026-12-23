const name = (key: string) => (/^[\w$]+$/.test(key) ? key : JSON.stringify(key));

/** Plain data as it is written in copied code. A list of objects gets one line per object. */
export function literal(value: unknown, indent = ""): string {
  if (Array.isArray(value)) {
    const items = value.map((item) => literal(item, `${indent}  `));
    return value.some((item) => item && typeof item === "object")
      ? `[\n${items.map((item) => `${indent}  ${item},\n`).join("")}${indent}]`
      : `[${items.join(", ")}]`;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value).filter(([, item]) => item !== undefined);
    return `{ ${entries.map(([key, item]) => `${name(key)}: ${literal(item, indent)}`).join(", ")} }`;
  }
  return JSON.stringify(value) ?? "undefined";
}

/** One attribute per line. undefined leaves the prop at its default. */
export function attributeLines(props: Readonly<Record<string, unknown>>, indent: string): string[] {
  return Object.entries(props).flatMap(([key, value]) => {
    if (value === undefined) return [];
    if (value === true) return [`${indent}${key}`];
    return [`${indent}${key}=${typeof value === "string" ? `"${value}"` : `{${literal(value, indent)}}`}`];
  });
}
