import { MM_PER_INCH, PT_PER_INCH } from "../constants";

export function mmToPt(mm: number): number {
  return (mm / MM_PER_INCH) * PT_PER_INCH;
}

export function cmToMm(cm: number): number {
  return cm * 10;
}

export function mmToCm(mm: number): number {
  return mm / 10;
}

export function unitToMm(value: number, unit: "cm" | "mm"): number {
  return unit === "cm" ? cmToMm(value) : value;
}

export function mmToPx(mm: number, dpi: number): number {
  return (mm / MM_PER_INCH) * dpi;
}

export function pxThicknessToPt(px: number): number {
  return px * 0.75;
}

export function pxThicknessToMm(px: number): number {
  return (pxThicknessToPt(px) / PT_PER_INCH) * MM_PER_INCH;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatMm(mm: number): string {
  const rounded = Math.round(mm * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded} mm` : `${rounded.toFixed(1)} mm`;
}

export function formatCm(cm: number): string {
  const rounded = Math.round(cm * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded} cm` : `${rounded.toFixed(2)} cm`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = hex.replace("#", "").trim();
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : normalized.padEnd(6, "0").slice(0, 6);
  const value = Number.parseInt(full, 16);
  if (Number.isNaN(value)) {
    return { r: 17, g: 17, b: 17 };
  }
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}
