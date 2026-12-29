import { AppError } from "../i18n/errors";
import { EXPORT_DPI } from "../constants";
import type { FittedImageRect, QueuedImage, RectMm, StudioSettings } from "../types";
import { fitImageInFrame } from "./layout";
import { mmToPx } from "./units";

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new AppError((t) => t.imageReadFailed));
    image.src = url;
  });
}

export async function rasterizeFittedImage(
  image: QueuedImage,
  frame: RectMm,
  fitMode: StudioSettings["fitMode"],
  pixelSize?: { width: number; height: number },
): Promise<{ bytes: Uint8Array; fitted: FittedImageRect }> {
  const fitted = fitImageInFrame(image.width, image.height, frame, fitMode);
  const canvas = document.createElement("canvas");
  canvas.width = pixelSize?.width ?? Math.max(1, Math.round(mmToPx(frame.widthMm, EXPORT_DPI)));
  canvas.height = pixelSize?.height ?? Math.max(1, Math.round(mmToPx(frame.heightMm, EXPORT_DPI)));
  const context = canvas.getContext("2d");
  if (!context) {
    throw new AppError((t) => t.canvasFailed);
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const htmlImage = await loadHtmlImage(image.previewUrl);
  const scaleX = canvas.width / frame.widthMm;
  const scaleY = canvas.height / frame.heightMm;
  const drawX = (fitted.xMm - frame.xMm) * scaleX;
  const drawY = (fitted.yMm - frame.yMm) * scaleY;
  const drawW = fitted.widthMm * scaleX;
  const drawH = fitted.heightMm * scaleY;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.save();
  context.beginPath();
  context.rect(0, 0, canvas.width, canvas.height);
  context.clip();
  context.drawImage(htmlImage, drawX, drawY, drawW, drawH);
  context.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (!result) {
        reject(new AppError((t) => t.renderFailed));
        return;
      }
      resolve(result);
    }, "image/png");
  });

  canvas.width = 0;
  canvas.height = 0;

  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    fitted,
  };
}
