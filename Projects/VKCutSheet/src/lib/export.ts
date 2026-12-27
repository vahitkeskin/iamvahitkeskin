import JSZip from "jszip";
import type { QueuedImage, SizeMm, StudioSettings } from "../types";
import { createPdfFilename, createZipFilename } from "./filename";
import { centerFrame, frameFitsPaper, resolveFrameSize, resolvePaperSize } from "./layout";
import { buildSheetPdf } from "./pdf";
import { rasterizeFittedImage } from "./raster";

function copyBytes(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy;
}

function isIosDevice(): boolean {
  const ua = navigator.userAgent;
  const iOs = /iPad|iPhone|iPod/.test(ua);
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return iOs || iPadOs;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  if (isIosDevice()) {
    anchor.target = "_blank";
  }
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function renderSheetPdf(
  image: QueuedImage,
  settings: StudioSettings,
): Promise<{ bytes: Uint8Array; filename: string }> {
  const paper = resolvePaperSize(settings);
  const frameSize = resolveFrameSize(settings);
  if (!frameFitsPaper(paper, frameSize)) {
    throw new Error("Kesim çerçevesi seçilen kağıda sığmıyor.");
  }
  const frame = centerFrame(paper, frameSize);
  const raster = await rasterizeFittedImage(image, frame, settings.fitMode);
  const bytes = await buildSheetPdf(raster.bytes, paper, frame, settings);
  return { bytes, filename: createPdfFilename() };
}

export async function downloadSinglePdf(
  image: QueuedImage,
  settings: StudioSettings,
): Promise<string> {
  const result = await renderSheetPdf(image, settings);
  downloadBlob(new Blob([copyBytes(result.bytes)], { type: "application/pdf" }), result.filename);
  return result.filename;
}

export async function downloadBatchZip(
  images: QueuedImage[],
  settings: StudioSettings,
  onProgress?: (done: number, total: number) => void,
): Promise<string> {
  const zip = new JSZip();
  for (const [index, image] of images.entries()) {
    const result = await renderSheetPdf(image, settings);
    zip.file(result.filename, copyBytes(result.bytes));
    onProgress?.(index + 1, images.length);
  }
  const blob = await zip.generateAsync({ type: "blob" });
  const filename = createZipFilename();
  downloadBlob(blob, filename);
  return filename;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function downloadSequentialPdfs(
  images: QueuedImage[],
  settings: StudioSettings,
  onProgress?: (done: number, total: number) => void,
): Promise<string[]> {
  const filenames: string[] = [];
  for (const [index, image] of images.entries()) {
    const result = await renderSheetPdf(image, settings);
    downloadBlob(new Blob([copyBytes(result.bytes)], { type: "application/pdf" }), result.filename);
    filenames.push(result.filename);
    onProgress?.(index + 1, images.length);
    if (index < images.length - 1) {
      await wait(350);
    }
  }
  return filenames;
}

export function applyPrintPageSize(paper: SizeMm): void {
  const styleId = "vkcutsheet-page-size";
  const existing = document.getElementById(styleId);
  const css = `@page { size: ${paper.widthMm}mm ${paper.heightMm}mm; margin: 0; }`;
  if (existing) {
    existing.textContent = css;
    return;
  }
  const style = document.createElement("style");
  style.id = styleId;
  style.textContent = css;
  document.head.append(style);
}

export function printSheets(paper: SizeMm): void {
  applyPrintPageSize(paper);
  window.print();
}
