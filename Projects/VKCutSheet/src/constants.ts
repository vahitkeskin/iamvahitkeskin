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

export const OUTPUT_FORMATS: Record<OutputFormat, { label: string; hint: string }> = {
  pdf: { label: "Kağıtlı", hint: "PDF" },
  png: { label: "Kağıtsız", hint: "PNG/PDF" },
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
  a4: { label: "A4 (210 × 297 mm)", widthMm: 210, heightMm: 297 },
  a5: { label: "A5 (148 × 210 mm)", widthMm: 148, heightMm: 210 },
  a3: { label: "A3 (297 × 420 mm)", widthMm: 297, heightMm: 420 },
  letter: { label: "Letter (8.5 × 11 in)", widthMm: 215.9, heightMm: 279.4 },
};

export const FRAME_PRESETS: Record<
  Exclude<FramePresetId, "custom">,
  { label: string; widthCm: number; heightCm: number }
> = {
  "20x20": { label: "20 × 20 cm", widthCm: 20, heightCm: 20 },
  "10x15": { label: "10 × 15 cm", widthCm: 10, heightCm: 15 },
  "15x15": { label: "15 × 15 cm", widthCm: 15, heightCm: 15 },
  "13x18": { label: "13 × 18 cm", widthCm: 13, heightCm: 18 },
  "9x13": { label: "9 × 13 cm", widthCm: 9, heightCm: 13 },
  "10x10": { label: "10 × 10 cm", widthCm: 10, heightCm: 10 },
};

export const BORDER_STYLES: Record<BorderStyle, { label: string; preview: string }> = {
  dashed: { label: "Kesikli", preview: "- - - - - -" },
  dotted: { label: "Noktalı", preview: "· · · · · ·" },
  solid: { label: "Düz", preview: "───────" },
};

export const FIT_MODES: Record<FitMode, { label: string; hint: string }> = {
  fill: { label: "Doldur", hint: "Görsel ölçüye tam yayılır." },
  cover: { label: "Kapla", hint: "Oran korunur, taşan kenarlar kırpılır." },
  contain: { label: "Sığdır", hint: "Görselin tamamı oranı korunarak sığar." },
};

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
