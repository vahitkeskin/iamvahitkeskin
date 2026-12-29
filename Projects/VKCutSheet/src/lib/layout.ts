import {
  FRAME_PRESETS,
  MAX_FRAME_CM,
  MAX_PAPER_MM,
  MIN_FRAME_CM,
  MIN_PAPER_MM,
  PAPER_PRESETS,
} from "../constants";
import type { FileFormat, FittedImageRect, RectMm, SizeMm, StudioSettings } from "../types";
import { clamp, cmToMm, unitToMm } from "./units";

export function resolveFileFormat(settings: StudioSettings): FileFormat {
  return settings.outputFormat === "png" ? settings.paperlessFormat : "pdf";
}

export function resolvePaperSize(settings: StudioSettings): SizeMm {
  if (settings.paperPreset !== "custom") {
    const preset = PAPER_PRESETS[settings.paperPreset];
    return { widthMm: preset.widthMm, heightMm: preset.heightMm };
  }

  return {
    widthMm: clamp(
      unitToMm(settings.customPaperWidth, settings.customPaperUnit),
      MIN_PAPER_MM,
      MAX_PAPER_MM,
    ),
    heightMm: clamp(
      unitToMm(settings.customPaperHeight, settings.customPaperUnit),
      MIN_PAPER_MM,
      MAX_PAPER_MM,
    ),
  };
}

export function resolveFrameSize(settings: StudioSettings): SizeMm {
  if (settings.framePreset !== "custom") {
    const preset = FRAME_PRESETS[settings.framePreset];
    return {
      widthMm: cmToMm(preset.widthCm),
      heightMm: cmToMm(preset.heightCm),
    };
  }

  return {
    widthMm: cmToMm(clamp(settings.customFrameWidthCm, MIN_FRAME_CM, MAX_FRAME_CM)),
    heightMm: cmToMm(clamp(settings.customFrameHeightCm, MIN_FRAME_CM, MAX_FRAME_CM)),
  };
}

export function centerFrame(paper: SizeMm, frame: SizeMm): RectMm {
  return {
    xMm: (paper.widthMm - frame.widthMm) / 2,
    yMm: (paper.heightMm - frame.heightMm) / 2,
    widthMm: frame.widthMm,
    heightMm: frame.heightMm,
  };
}

export function frameFitsPaper(paper: SizeMm, frame: SizeMm): boolean {
  return frame.widthMm <= paper.widthMm + 0.01 && frame.heightMm <= paper.heightMm + 0.01;
}

export function fitImageInFrame(
  imageWidth: number,
  imageHeight: number,
  frame: RectMm,
  fitMode: StudioSettings["fitMode"],
): FittedImageRect {
  if (imageWidth <= 0 || imageHeight <= 0) {
    return { ...frame, clip: false };
  }

  if (fitMode === "fill") {
    return { ...frame, clip: false };
  }

  const imageRatio = imageWidth / imageHeight;
  const frameRatio = frame.widthMm / frame.heightMm;

  if (fitMode === "contain") {
    if (imageRatio > frameRatio) {
      const heightMm = frame.widthMm / imageRatio;
      return {
        xMm: frame.xMm,
        yMm: frame.yMm + (frame.heightMm - heightMm) / 2,
        widthMm: frame.widthMm,
        heightMm,
        clip: false,
      };
    }
    const widthMm = frame.heightMm * imageRatio;
    return {
      xMm: frame.xMm + (frame.widthMm - widthMm) / 2,
      yMm: frame.yMm,
      widthMm,
      heightMm: frame.heightMm,
      clip: false,
    };
  }

  if (imageRatio > frameRatio) {
    const widthMm = frame.heightMm * imageRatio;
    return {
      xMm: frame.xMm + (frame.widthMm - widthMm) / 2,
      yMm: frame.yMm,
      widthMm,
      heightMm: frame.heightMm,
      clip: true,
    };
  }

  const heightMm = frame.widthMm / imageRatio;
  return {
    xMm: frame.xMm,
    yMm: frame.yMm + (frame.heightMm - heightMm) / 2,
    widthMm: frame.widthMm,
    heightMm,
    clip: true,
  };
}

export function paperCssSize(paper: SizeMm): string {
  return `${paper.widthMm}mm ${paper.heightMm}mm`;
}
