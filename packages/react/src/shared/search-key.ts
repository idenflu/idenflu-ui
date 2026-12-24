/**
 * Text as searches compare it: case and spaces do not matter, so 강남점 finds 강남 점.
 * People space Korean compounds differently, and both the label and the query do.
 */
export const searchKey = (text: string) =>
  text.toLocaleLowerCase().replace(/\s+/g, "");

/** Where a search key starts and ends in the label it was found in, spaces between included. */
export function searchRange(label: string, needle: string) {
  let key = "";
  // Where each character of the key starts and ends in the label.
  const from: number[] = [];
  const to: number[] = [];
  let index = 0;
  for (const char of label) {
    const part = searchKey(char);
    key += part;
    for (let i = 0; i < part.length; i++) {
      from.push(index);
      to.push(index + char.length);
    }
    index += char.length;
  }
  const start = needle ? key.indexOf(needle) : -1;
  if (start < 0) return null;
  return [from[start], to[start + needle.length - 1]] as const;
}
