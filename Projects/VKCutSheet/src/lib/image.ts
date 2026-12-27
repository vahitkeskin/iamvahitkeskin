import { ACCEPTED_EXTENSIONS, ACCEPTED_MIME_TYPES } from "../constants";
import type { QueuedImage } from "../types";

function hasAcceptedExtension(name: string): boolean {
  const lower = name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

export function isAcceptedImage(file: File): boolean {
  if (ACCEPTED_MIME_TYPES.includes(file.type as (typeof ACCEPTED_MIME_TYPES)[number])) {
    return true;
  }
  return file.type === "" && hasAcceptedExtension(file.name);
}

async function decodeBitmap(source: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(source, { imageOrientation: "from-image" });
  } catch {
    return await createImageBitmap(source);
  }
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Görsel işlenemedi."));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

export async function processImageBlob(source: Blob, name: string): Promise<QueuedImage> {
  const bitmap = await decodeBitmap(source);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Tuval oluşturulamadı.");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0);
  bitmap.close();

  const blob = await canvasToPngBlob(canvas);
  return {
    id: crypto.randomUUID(),
    name,
    previewUrl: URL.createObjectURL(blob),
    width: canvas.width,
    height: canvas.height,
    blob,
  };
}

export async function processImageFile(file: File): Promise<QueuedImage> {
  if (!isAcceptedImage(file)) {
    throw new Error(`${file.name} desteklenmeyen bir dosya türü.`);
  }
  return processImageBlob(file, file.name);
}

export async function loadSampleImage(path: string, name: string): Promise<QueuedImage> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error("Örnek görsel yüklenemedi.");
  }
  const blob = await response.blob();
  return processImageBlob(blob, name);
}

export function revokeQueuedImage(image: QueuedImage): void {
  URL.revokeObjectURL(image.previewUrl);
}

export function moveItem<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const next = items.slice();
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) {
    return items;
  }
  next.splice(toIndex, 0, moved);
  return next;
}
