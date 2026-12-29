export type ThemePreference = "light" | "dark" | "system";

// "pdf" is the on-paper layout and "png" is the paperless layout.
export type OutputFormat = "pdf" | "png";

export type FileFormat = "pdf" | "png";

export type PaperPresetId = "a4" | "a5" | "a3" | "letter" | "custom";

export type FramePresetId =
  | "20x20"
  | "10x15"
  | "15x15"
  | "13x18"
  | "9x13"
  | "10x10"
  | "custom";

export type BorderStyle = "dashed" | "dotted" | "solid";

export type FitMode = "fill" | "cover" | "contain";

export type ZoomMode = "fit" | 0.75 | 1 | 1.25;

export type LengthUnit = "cm" | "mm";

export interface SizeMm {
  widthMm: number;
  heightMm: number;
}

export interface RectMm extends SizeMm {
  xMm: number;
  yMm: number;
}

export interface StudioSettings {
  outputFormat: OutputFormat;
  paperlessFormat: FileFormat;
  paperPreset: PaperPresetId;
  customPaperUnit: LengthUnit;
  customPaperWidth: number;
  customPaperHeight: number;
  framePreset: FramePresetId;
  customFrameWidthCm: number;
  customFrameHeightCm: number;
  borderEnabled: boolean;
  borderStyle: BorderStyle;
  borderThicknessPx: number;
  borderColor: string;
  cornerScissors: boolean;
  fitMode: FitMode;
}

export interface QueuedImage {
  id: string;
  name: string;
  previewUrl: string;
  width: number;
  height: number;
  blob: Blob;
}

export interface FittedImageRect {
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  clip: boolean;
}
