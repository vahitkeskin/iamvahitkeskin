import { DEFAULT_SETTINGS, LEGACY_SETTINGS_STORAGE_KEY, SETTINGS_STORAGE_KEY } from "../constants";
import type {
  BorderStyle,
  FitMode,
  FramePresetId,
  LengthUnit,
  PaperPresetId,
  StudioSettings,
} from "../types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPaperPreset(value: unknown): value is PaperPresetId {
  return value === "a4" || value === "a5" || value === "a3" || value === "letter" || value === "custom";
}

function isFramePreset(value: unknown): value is FramePresetId {
  return (
    value === "20x20" ||
    value === "10x15" ||
    value === "15x15" ||
    value === "13x18" ||
    value === "9x13" ||
    value === "10x10" ||
    value === "custom"
  );
}

function isBorderStyle(value: unknown): value is BorderStyle {
  return value === "dashed" || value === "dotted" || value === "solid";
}

function isFitMode(value: unknown): value is FitMode {
  return value === "fill" || value === "cover" || value === "contain";
}

function isLengthUnit(value: unknown): value is LengthUnit {
  return value === "cm" || value === "mm";
}

function readNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function readString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

export function readStoredSettings(): StudioSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY) ?? localStorage.getItem(LEGACY_SETTINGS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_SETTINGS;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return DEFAULT_SETTINGS;
    }

    return {
      outputFormat: parsed.outputFormat === "png" ? "png" : DEFAULT_SETTINGS.outputFormat,
      paperlessFormat: parsed.paperlessFormat === "pdf" ? "pdf" : DEFAULT_SETTINGS.paperlessFormat,
      paperPreset: isPaperPreset(parsed.paperPreset) ? parsed.paperPreset : DEFAULT_SETTINGS.paperPreset,
      customPaperUnit: isLengthUnit(parsed.customPaperUnit)
        ? parsed.customPaperUnit
        : DEFAULT_SETTINGS.customPaperUnit,
      customPaperWidth: readNumber(parsed.customPaperWidth, DEFAULT_SETTINGS.customPaperWidth),
      customPaperHeight: readNumber(parsed.customPaperHeight, DEFAULT_SETTINGS.customPaperHeight),
      framePreset: isFramePreset(parsed.framePreset) ? parsed.framePreset : DEFAULT_SETTINGS.framePreset,
      customFrameWidthCm: readNumber(parsed.customFrameWidthCm, DEFAULT_SETTINGS.customFrameWidthCm),
      customFrameHeightCm: readNumber(parsed.customFrameHeightCm, DEFAULT_SETTINGS.customFrameHeightCm),
      borderEnabled: readBoolean(parsed.borderEnabled, DEFAULT_SETTINGS.borderEnabled),
      borderStyle: isBorderStyle(parsed.borderStyle) ? parsed.borderStyle : DEFAULT_SETTINGS.borderStyle,
      borderThicknessPx: readNumber(parsed.borderThicknessPx, DEFAULT_SETTINGS.borderThicknessPx),
      borderColor: readString(parsed.borderColor, DEFAULT_SETTINGS.borderColor),
      cornerScissors: readBoolean(parsed.cornerScissors, DEFAULT_SETTINGS.cornerScissors),
      fitMode: isFitMode(parsed.fitMode) ? parsed.fitMode : DEFAULT_SETTINGS.fitMode,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function persistSettings(settings: StudioSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota / private-mode failures.
  }
}
