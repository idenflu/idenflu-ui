import type { PaintedText } from "./gantt-paint";

/** Letters whose shape fills a square, such as Hangul and Chinese characters. Half of a surrogate pair is narrow. */
const wide = /[\u1100-\u11ff\u2e80-\ud7af\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60]/g;
/** Codes outside of `wide`, which are half as wide. */
const narrow = "0 4351 500 4608 11903 500 55216 63743 500 64256 65071 500 65136 65279 500 65377 65535 500";
/**
 * A TrueType font with one empty glyph, 1000 units wide. Programs do not search texts without an embedded font,
 * and macOS does not read those of a Type 3 font.
 */
const emptyFont = "AAEAAAAHAEAAAgAwY21hcAAHABcAAAB8AAAAFmdseWYAAAAAAAAAlAAAAARoZWFkYv9DogAAAJgAAAA2aGhlYQduAyIAAADQAAAAJGhtdHgD6AAAAAAA9AAAAAZsb2NhAAAAAAAAAPwAAAAIbWF4cAACAAEAAAEEAAAAIAAAAAEAAQAAAAAADAAGAAoAAAAAAAAAAAAAAAAAAQAAAAEAAAAAAABfDzz1AAMD6AAAAAAAAAAAAAAAAAAAAAAAAP84A+gDhAAAAAgAAgABAAAAAAABAAADhP84AAAD6AAAAAAD6AABAAAAAAAAAAAAAAAAAAAAAQPoAAAAAAAAAAAAAAAAAAAAAQAAAAEAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAA==";

const utf16 = (value: string) => Array.from({ length: value.length }, (_, at) => value.charCodeAt(at).toString(16).toUpperCase().padStart(4, "0")).join("");
const number = (value: number) => `${Math.round(value * 1000) / 1000}`;

/**
 * Writes a PDF of JPEG pages. A PDF needs a font file for Korean, and a page cannot read the ones it uses. So the
 * page is an image, and empty characters lie over it for searching, copying and screen readers.
 */
export function createPdf({ title, lang, width, height, unit }: {
  title: string;
  lang: string;
  /** Page size in pt, and the pt of one px of the texts. */
  width: number;
  height: number;
  unit: number;
}) {
  const parts: BlobPart[] = [], offsets: number[] = [];
  let length = 0;
  const encoder = new TextEncoder();
  const write = (part: string | Blob) => {
    const piece = typeof part === "string" ? encoder.encode(part) : part;
    parts.push(piece);
    length += typeof part === "string" ? (piece as Uint8Array).byteLength : (piece as Blob).size;
  };
  const object = (id: number, ...body: (string | Blob)[]) => {
    offsets[id] = length;
    write(`${id} 0 obj\n`);
    body.forEach(write);
    write("\nendobj\n");
  };
  const stream = (id: number, content: string | Blob, entries = "") =>
    object(id, `<<${entries} /Length ${typeof content === "string" ? encoder.encode(content).byteLength : content.size} >>\nstream\n`, content, "\nendstream");
  // Written last, once all pages are known.
  const catalog = 1, tree = 2, info = 3, font = 4, shapes = 5, descriptor = 6, fontFile = 7, characters = 8;
  let last = 8;
  const pages: number[] = [];

  const textOperators = ({ text, x, y, width: real, size }: PaintedText) => {
    if (!text) return "";
    const nominal = (text.length + (text.match(wide)?.length ?? 0)) / 2 * size;
    // Mode 3 draws nothing. The line is as wide as the one in the image, so a selection covers it.
    return `BT 3 Tr /Text ${number(size * unit)} Tf ${number((real / nominal) * 100)} Tz 1 0 0 1 ${number(x * unit)} ${number(height - y * unit)} Tm <${utf16(text)}> Tj ET\n`;
  };

  write("%PDF-1.7\n");
  // Four bytes above 127 tell programs that the file is not plain text.
  write("%\u00e2\u00e3\n");
  return {
    addPage(image: Blob, pixelWidth: number, pixelHeight: number, texts: readonly PaintedText[]) {
      const page = last + 1, picture = last + 2, content = last + 3;
      last += 3;
      pages.push(page);
      object(page, `<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 ${number(width)} ${number(height)}] /Resources << /XObject << /Page ${picture} 0 R >> /Font << /Text ${font} 0 R >> >> /Contents ${content} 0 R >>`);
      stream(picture, image, ` /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`);
      stream(content, `q ${number(width)} 0 0 ${number(height)} 0 0 cm /Page Do Q\n${texts.map(textOperators).join("")}`);
    },
    finish(date = new Date()): Blob {
      // The codes are UTF-16, so every character keeps its own.
      object(font, `<< /Type /Font /Subtype /Type0 /BaseFont /Empty /Encoding /Identity-H /DescendantFonts [${shapes} 0 R] /ToUnicode ${characters} 0 R >>`);
      object(shapes, `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /Empty /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 1000 /W [${narrow}] /CIDToGIDMap /Identity /FontDescriptor ${descriptor} 0 R >>`);
      object(descriptor, `<< /Type /FontDescriptor /FontName /Empty /Flags 4 /FontBBox [0 -200 1000 900] /ItalicAngle 0 /Ascent 900 /Descent -200 /CapHeight 900 /StemV 80 /FontFile2 ${fontFile} 0 R >>`);
      const program = Uint8Array.from(atob(emptyFont), (character) => character.charCodeAt(0));
      stream(fontFile, new Blob([program]), ` /Length1 ${program.length}`);
      stream(characters, "/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n1 beginbfrange\n<0000> <FFFF> <0000>\nendbfrange\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend");
      object(tree, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((page) => `${page} 0 R`).join(" ")}] >>`);
      object(info, `<< /Title <FEFF${utf16(title)}> /CreationDate (D:${date.toISOString().replace(/\D/g, "").slice(0, 14)}Z) >>`);
      object(catalog, `<< /Type /Catalog /Pages ${tree} 0 R${/^[A-Za-z0-9-]+$/.test(lang) ? ` /Lang (${lang})` : ""} /ViewerPreferences << /DisplayDocTitle true >> >>`);
      const start = length;
      const entries = Array.from({ length: last }, (_, at) => `${`${offsets[at + 1]}`.padStart(10, "0")} 00000 n \n`);
      write(`xref\n0 ${last + 1}\n0000000000 65535 f \n${entries.join("")}trailer\n<< /Size ${last + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${start}\n%%EOF\n`);
      return new Blob(parts, { type: "application/pdf" });
    },
  };
}
