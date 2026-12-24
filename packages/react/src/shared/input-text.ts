/**
 * Typed text with the full-width characters of a Korean or Japanese input method
 * (１２３，．：／) and the typographic minus replaced by the ASCII ones they stand for.
 */
export const halfWidth = (text: string) =>
  text
    .replace(/[\uff01-\uff5e]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0xfee0)
    )
    .replace(/\u3000/g, " ")
    .replace(/\uffe6/g, "₩")
    .replace(/\u2212/g, "-");
