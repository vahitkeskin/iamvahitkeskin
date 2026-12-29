import { EXPORT_DPI, MAX_PNG_PIXELS, MAX_PNG_SIDE } from "../constants";
import type { QueuedImage, SizeMm, StudioSettings } from "../types";
import { rasterizeFittedImage } from "./raster";
import { mmToPx } from "./units";

export interface PngPixelSize {
  width: number;
  height: number;
  dpi: number;
}

export function resolvePngPixelSize(size: SizeMm): PngPixelSize {
  const width = mmToPx(size.widthMm, EXPORT_DPI);
  const height = mmToPx(size.heightMm, EXPORT_DPI);
  const scale = Math.min(
    1,
    Math.sqrt(MAX_PNG_PIXELS / (width * height)),
    MAX_PNG_SIDE / width,
    MAX_PNG_SIDE / height,
  );
  const round = scale < 1 ? Math.floor : Math.round;
  return {
    width: Math.max(1, round(width * scale)),
    height: Math.max(1, round(height * scale)),
    dpi: EXPORT_DPI * scale,
  };
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const PHYS_TYPE = 0x70485973;
const IHDR_END = 8 + 25;

function pixelsPerMeter(pixels: number, mm: number): number {
  return Math.round((pixels / mm) * 1000);
}

export function withPngDensity(png: Uint8Array, pixels: PngPixelSize, size: SizeMm): Uint8Array {
  const chunk = new Uint8Array(21);
  const chunkView = new DataView(chunk.buffer);
  chunkView.setUint32(0, 9);
  chunkView.setUint32(4, PHYS_TYPE);
  chunkView.setUint32(8, pixelsPerMeter(pixels.width, size.widthMm));
  chunkView.setUint32(12, pixelsPerMeter(pixels.height, size.heightMm));
  chunkView.setUint8(16, 1);
  chunkView.setUint32(17, crc32(chunk.subarray(4, 17)));

  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const parts: Uint8Array[] = [png.subarray(0, IHDR_END), chunk];
  let offset = IHDR_END;
  while (offset + 12 <= png.byteLength) {
    const end = offset + 12 + view.getUint32(offset);
    if (view.getUint32(offset + 4) !== PHYS_TYPE) {
      parts.push(png.subarray(offset, end));
    }
    offset = end;
  }

  const result = new Uint8Array(parts.reduce((total, part) => total + part.byteLength, 0));
  let cursor = 0;
  for (const part of parts) {
    result.set(part, cursor);
    cursor += part.byteLength;
  }
  return result;
}

export async function renderFramePng(image: QueuedImage, size: SizeMm, fitMode: StudioSettings["fitMode"]) {
  const pixels = resolvePngPixelSize(size);
  const raster = await rasterizeFittedImage(image, { xMm: 0, yMm: 0, ...size }, fitMode, pixels);
  return withPngDensity(raster.bytes, pixels, size);
}
