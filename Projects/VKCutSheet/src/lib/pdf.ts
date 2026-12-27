import { LineCapStyle, PDFDocument, rgb, type PDFPage } from "pdf-lib";
import type { RectMm, SizeMm, StudioSettings } from "../types";
import { hexToRgb, mmToPt, pxThicknessToPt } from "./units";

interface DrawBorderOptions {
  page: PDFPage;
  paper: SizeMm;
  frame: RectMm;
  settings: StudioSettings;
}

function pageY(paperHeightMm: number, yMmFromTop: number): number {
  return mmToPt(paperHeightMm - yMmFromTop);
}

function dashPattern(style: StudioSettings["borderStyle"], thicknessPt: number): number[] | undefined {
  if (style === "dashed") {
    return [mmToPt(3.05), mmToPt(2.03)];
  }
  if (style === "dotted") {
    return [Math.max(0.4, thicknessPt), mmToPt(1.6)];
  }
  return undefined;
}

function drawScissors(
  page: PDFPage,
  x: number,
  y: number,
  color: ReturnType<typeof rgb>,
  size: number,
): void {
  const half = size / 2;
  page.drawCircle({
    x: x - half * 0.35,
    y: y + half * 0.15,
    size: size * 0.18,
    borderColor: color,
    borderWidth: Math.max(0.4, size * 0.08),
  });
  page.drawCircle({
    x: x - half * 0.35,
    y: y - half * 0.15,
    size: size * 0.18,
    borderColor: color,
    borderWidth: Math.max(0.4, size * 0.08),
  });
  page.drawLine({
    start: { x: x - half * 0.15, y: y + half * 0.12 },
    end: { x: x + half * 0.7, y: y - half * 0.35 },
    thickness: Math.max(0.5, size * 0.08),
    color,
  });
  page.drawLine({
    start: { x: x - half * 0.15, y: y - half * 0.12 },
    end: { x: x + half * 0.7, y: y + half * 0.35 },
    thickness: Math.max(0.5, size * 0.08),
    color,
  });
}

function drawCutBorder({ page, paper, frame, settings }: DrawBorderOptions): void {
  if (!settings.borderEnabled) {
    return;
  }

  const { r, g, b } = hexToRgb(settings.borderColor);
  const color = rgb(r / 255, g / 255, b / 255);
  const thickness = Math.max(0.3, pxThicknessToPt(settings.borderThicknessPx));
  const dashArray = dashPattern(settings.borderStyle, thickness);
  const left = mmToPt(frame.xMm);
  const right = mmToPt(frame.xMm + frame.widthMm);
  const top = pageY(paper.heightMm, frame.yMm);
  const bottom = pageY(paper.heightMm, frame.yMm + frame.heightMm);

  const stroke = {
    thickness,
    color,
    dashArray,
    lineCap: settings.borderStyle === "dotted" ? LineCapStyle.Round : LineCapStyle.Butt,
  };

  page.drawLine({ start: { x: left, y: top }, end: { x: right, y: top }, ...stroke });
  page.drawLine({ start: { x: right, y: top }, end: { x: right, y: bottom }, ...stroke });
  page.drawLine({ start: { x: right, y: bottom }, end: { x: left, y: bottom }, ...stroke });
  page.drawLine({ start: { x: left, y: bottom }, end: { x: left, y: top }, ...stroke });

  if (settings.cornerScissors) {
    const size = Math.max(7, thickness * 8);
    drawScissors(page, left, top, color, size);
    drawScissors(page, right, top, color, size);
    drawScissors(page, right, bottom, color, size);
    drawScissors(page, left, bottom, color, size);
  }
}

export async function buildSheetPdf(
  pngBytes: Uint8Array,
  paper: SizeMm,
  frame: RectMm,
  settings: StudioSettings,
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([mmToPt(paper.widthMm), mmToPt(paper.heightMm)]);
  const image = await pdf.embedPng(pngBytes);

  page.drawImage(image, {
    x: mmToPt(frame.xMm),
    y: pageY(paper.heightMm, frame.yMm + frame.heightMm),
    width: mmToPt(frame.widthMm),
    height: mmToPt(frame.heightMm),
  });

  drawCutBorder({ page, paper, frame, settings });
  return pdf.save();
}
