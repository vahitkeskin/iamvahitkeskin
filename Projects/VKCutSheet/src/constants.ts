import type {
  BorderStyle,
  FileFormat,
  FitMode,
  FramePresetId,
  OutputFormat,
  PaperPresetId,
  StudioSettings,
} from "./types";

export const THEME_STORAGE_KEY = "vkcutsheet-theme";
export const SETTINGS_STORAGE_KEY = "vkcutsheet-settings";
export const LEGACY_THEME_STORAGE_KEY = "cutsheet-theme";
export const LEGACY_SETTINGS_STORAGE_KEY = "cutsheet-settings";

export const ACCEPTED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".bmp"] as const;
export const ACCEPTED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/bmp",
  "image/x-ms-bmp",
] as const;

export const EXPORT_DPI = 300;
// Keeps PNG canvases within the limits of mobile browsers such as iOS Safari.
export const MAX_PNG_PIXELS = 16_777_216;
export const MAX_PNG_SIDE = 8192;

export const OUTPUT_FORMATS: Record<OutputFormat, string> = {
  pdf: "PDF",
  png: "PNG/PDF",
};

export const FILE_FORMATS: Record<FileFormat, string> = {
  png: "PNG",
  pdf: "PDF",
};
export const MM_PER_INCH = 25.4;
export const PT_PER_INCH = 72;

export const PAPER_PRESETS: Record<
  Exclude<PaperPresetId, "custom">,
  { label: string; widthMm: number; heightMm: number }
> = {
  a4: { label: "A4", widthMm: 210, heightMm: 297 },
  a5: { label: "A5", widthMm: 148, heightMm: 210 },
  a3: { label: "A3", widthMm: 297, heightMm: 420 },
  letter: { label: "Letter", widthMm: 215.9, heightMm: 279.4 },
};

export const FRAME_PRESETS: Record<
  Exclude<FramePresetId, "custom">,
  { widthCm: number; heightCm: number }
> = {
  "20x20": { widthCm: 20, heightCm: 20 },
  "10x15": { widthCm: 10, heightCm: 15 },
  "15x15": { widthCm: 15, heightCm: 15 },
  "13x18": { widthCm: 13, heightCm: 18 },
  "9x13": { widthCm: 9, heightCm: 13 },
  "10x10": { widthCm: 10, heightCm: 10 },
};

export const BORDER_STYLES: BorderStyle[] = ["dashed", "dotted", "solid"];

export const FIT_MODES: FitMode[] = ["fill", "cover", "contain"];

export const DEFAULT_SETTINGS: StudioSettings = {
  outputFormat: "pdf",
  paperlessFormat: "png",
  paperPreset: "a4",
  customPaperUnit: "mm",
  customPaperWidth: 210,
  customPaperHeight: 297,
  framePreset: "20x20",
  customFrameWidthCm: 20,
  customFrameHeightCm: 20,
  borderEnabled: true,
  borderStyle: "dashed",
  borderThicknessPx: 1,
  borderColor: "#111111",
  cornerScissors: true,
  fitMode: "fill",
};

export const MIN_PAPER_MM = 50;
export const MAX_PAPER_MM = 600;
export const MIN_FRAME_CM = 1;
export const MAX_FRAME_CM = 80;
