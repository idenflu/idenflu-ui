/** Given by the caller, because this module loads later and must not import what an app loads first. */
type Checksum = (bytes: Uint8Array) => number;

/** Rows that are encoded at once, and the widest canvas that draws them. */
const tileWidth = 4096, stripPixels = 8_000_000;

const makeChunk = (crc32: Checksum, type: string, data: Uint8Array) => {
  const result = new Uint8Array(data.length + 12), view = new DataView(result.buffer);
  view.setUint32(0, data.length);
  for (let at = 0; at < 4; at += 1) result[4 + at] = type.charCodeAt(at);
  result.set(data, 8);
  view.setUint32(data.length + 8, crc32(result.subarray(4, data.length + 8)));
  return result;
};

export const canStreamPng = () => typeof CompressionStream === "function";

/**
 * A PNG larger than any canvas of the browser. It is drawn piece by piece on a small one, so the whole image is
 * never in memory. `draw` fills the given part and leaves no pixel transparent.
 */
export async function streamPng(
  document: Document, width: number, height: number, draw: (context: CanvasRenderingContext2D, left: number, top: number, width: number, height: number) => void,
  crc32: Checksum
): Promise<Blob> {
  const chunk = (type: string, data: Uint8Array) => makeChunk(crc32, type, data);
  const stripHeight = Math.min(height, Math.max(16, Math.min(1024, Math.floor(stripPixels / width))));
  const canvas = document.createElement("canvas"), context = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  if (!context) throw new Error("이 브라우저에서는 이미지를 만들 수 없습니다.");
  canvas.width = Math.min(width, tileWidth);
  canvas.height = stripHeight;
  const header = new Uint8Array(13), view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  // 8 bits of red, green and blue.
  header.set([8, 2], 8);
  const parts: BlobPart[] = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header)];

  const stream = new CompressionStream("deflate"), writer = stream.writable.getWriter(), reader = stream.readable.getReader();
  const collect = async () => {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      parts.push(chunk("IDAT", value) as BlobPart);
    }
  };
  const line = width * 3;
  let above = new Uint8Array(line);
  const produce = async () => {
    try {
      for (let top = 0; top < height; top += stripHeight) {
        const rows = Math.min(stripHeight, height - top), strip = new Uint8Array(line * rows), data = new Uint8Array((line + 1) * rows);
        for (let left = 0; left < width; left += tileWidth) {
          const columns = Math.min(tileWidth, width - left);
          draw(context, left, top, columns, rows);
          const { data: pixels } = context.getImageData(0, 0, columns, rows);
          for (let row = 0, from = 0; row < rows; row += 1) {
            for (let to = row * line + left * 3, end = to + columns * 3; to < end; from += 4) {
              strip[to++] = pixels[from];
              strip[to++] = pixels[from + 1];
              strip[to++] = pixels[from + 2];
            }
          }
        }
        // Each row keeps only its difference from the one above, which is mostly nothing in a chart.
        for (let row = 0, to = 0; row < rows; row += 1) {
          const start = row * line, before = row ? strip.subarray(start - line, start) : above;
          data[to++] = 2;
          for (let at = 0; at < line; at += 1) data[to++] = strip[start + at] - before[at];
        }
        above = strip.slice(line * (rows - 1));
        await writer.write(data);
        // The page answers between two strips.
        await new Promise((resolve) => setTimeout(resolve));
      }
      await writer.close();
    } catch (error) {
      // Ends the reader too.
      await writer.abort(error).catch(() => {});
      throw error;
    }
  };
  try {
    await Promise.all([produce(), collect()]);
  } finally {
    // Safari keeps the memory of a canvas until it is collected.
    canvas.width = canvas.height = 0;
  }
  parts.push(chunk("IEND", new Uint8Array(0)));
  return new Blob(parts, { type: "image/png" });
}
