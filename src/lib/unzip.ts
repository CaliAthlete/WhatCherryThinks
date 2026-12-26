/**
 * Minimal browser-side ZIP reader for WhatsApp chat exports.
 * Supports stored (method 0) and deflate (method 8) entries using the native
 * DecompressionStream API — no external dependency and no server upload.
 */

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

function findEndOfCentralDirectory(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const min = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= min; i--) {
    if (view.getUint32(i, true) === EOCD_SIGNATURE) return i;
  }
  return -1;
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Your browser does not support ZIP decompression. Please upload the extracted .txt file instead.");
  }
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  const stream = new Blob([copy.buffer]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

export async function readChatZip(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = findEndOfCentralDirectory(bytes);
  if (eocd < 0) throw new Error("That doesn't look like a valid .zip file.");

  const totalEntries = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);

  let best: { name: string; size: number; content: string } | null = null;
  const decoder = new TextDecoder("utf-8", { fatal: false });

  for (let i = 0; i < totalEntries; i++) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== CENTRAL_SIGNATURE) break;

    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));

    offset += 46 + nameLen + extraLen + commentLen;

    if (!name.toLowerCase().endsWith(".txt")) continue;
    if (name.startsWith("__MACOSX/") || name.split("/").pop()?.startsWith("._")) continue;

    if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== LOCAL_SIGNATURE) continue;
    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const compressed = bytes.subarray(dataStart, dataStart + compressedSize);

    let content: string;
    if (method === 0) {
      content = decoder.decode(compressed);
    } else if (method === 8) {
      content = decoder.decode(await inflateRaw(compressed));
    } else {
      continue;
    }

    if (!best || content.length > best.content.length) {
      best = { name, size: compressedSize, content };
    }
  }

  if (!best) {
    throw new Error("Couldn't find a WhatsApp .txt chat file inside that .zip archive.");
  }
  return best.content;
}
