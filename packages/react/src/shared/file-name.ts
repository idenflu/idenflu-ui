const unusable = /[\\/:*?"<>|\u0000-\u001f\u007f]/g;
/** Marks that hide or turn around part of a name, such as the real extension. */
const invisible = /[\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
/** Windows opens devices under these names, with any extension. */
const reserved = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i;
/** File systems stop at 255 bytes. One Hangul syllable takes three of them. */
const maxBytes = 240;

/**
 * A name that Windows, macOS and Linux all accept, with the extension of its format. `extensions` are the
 * ones that an app may have written itself.
 */
export function safeFileName(name: string, extension: string, extensions: readonly string[], fallback: string) {
  const known = new RegExp(`\\.(${extensions.join("|")})$`, "i");
  const clean = name.normalize("NFC").replace(invisible, "").trim().replace(known, "").replace(unusable, "_");
  let size = 0, short = "";
  for (const character of clean) {
    const code = character.codePointAt(0)!;
    size += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (size > maxBytes) break;
    // Half of a surrogate pair belongs to no character.
    short += code >= 0xd800 && code <= 0xdfff ? "_" : character;
  }
  // Windows drops dots and spaces at the end, and a dot in front hides the file elsewhere.
  short = short.replace(/^[. ]+|[. ]+$/g, "");
  return `${reserved.test(short) ? "_" : ""}${short || fallback}.${extension}`;
}
