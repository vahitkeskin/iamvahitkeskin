import type { CSSProperties } from "react";
import type { QueuedImage, RectMm, SizeMm, StudioSettings } from "../types";
import { fitImageInFrame } from "../lib/layout";
import { pxThicknessToMm } from "../lib/units";

interface SheetViewProps {
  paper: SizeMm;
  frame: RectMm;
  image: QueuedImage | null;
  settings: StudioSettings;
  showGuides?: boolean;
  className?: string;
  style?: CSSProperties;
}

function borderCss(settings: StudioSettings): string {
  if (!settings.borderEnabled) {
    return "none";
  }
  const width = `${Math.max(0.15, pxThicknessToMm(settings.borderThicknessPx))}mm`;
  if (settings.borderStyle === "dotted") {
    return `${width} dotted ${settings.borderColor}`;
  }
  if (settings.borderStyle === "solid") {
    return `${width} solid ${settings.borderColor}`;
  }
  return `${width} dashed ${settings.borderColor}`;
}

function ScissorMark({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <circle cx="7" cy="7" r="2.4" fill="none" stroke={color} strokeWidth="1.6" />
      <circle cx="7" cy="17" r="2.4" fill="none" stroke={color} strokeWidth="1.6" />
      <path d="M9 8.2 20 16.5M9 15.8 20 7.5" stroke={color} strokeWidth="1.6" fill="none" />
    </svg>
  );
}

export function SheetView({
  paper,
  frame,
  image,
  settings,
  showGuides = false,
  className,
  style,
}: SheetViewProps) {
  const isPng = settings.outputFormat === "png";
  const fitted = image
    ? fitImageInFrame(image.width, image.height, frame, settings.fitMode)
    : null;

  return (
    <div
      className={`sheet ${className ?? ""}`}
      style={{
        width: `${paper.widthMm}mm`,
        height: `${paper.heightMm}mm`,
        ...style,
      }}
    >
      {showGuides && !isPng ? (
        <>
          <div className="pointer-events-none absolute left-2 top-2 bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
            {paper.widthMm.toFixed(1)} × {paper.heightMm.toFixed(1)} mm
          </div>
          <div
            className="pointer-events-none absolute border border-neutral-400"
            style={{
              left: `${frame.xMm}mm`,
              top: `${frame.yMm}mm`,
              width: `${frame.widthMm}mm`,
              height: `${frame.heightMm}mm`,
            }}
          />
        </>
      ) : null}

      <div
        className="absolute overflow-hidden bg-white"
        style={{
          left: `${frame.xMm}mm`,
          top: `${frame.yMm}mm`,
          width: `${frame.widthMm}mm`,
          height: `${frame.heightMm}mm`,
        }}
      >
        {image && fitted ? (
          <img
            src={image.previewUrl}
            alt={image.name}
            draggable={false}
            className="absolute max-w-none"
            style={{
              left: `${fitted.xMm - frame.xMm}mm`,
              top: `${fitted.yMm - frame.yMm}mm`,
              width: `${fitted.widthMm}mm`,
              height: `${fitted.heightMm}mm`,
              objectFit: settings.fitMode === "fill" ? "fill" : "fill",
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-neutral-400">
            Görsel yok
          </div>
        )}
      </div>

      {settings.borderEnabled && !isPng ? (
        <div
          className="pointer-events-none absolute"
          style={{
            left: `${frame.xMm}mm`,
            top: `${frame.yMm}mm`,
            width: `${frame.widthMm}mm`,
            height: `${frame.heightMm}mm`,
            border: borderCss(settings),
          }}
        >
          {settings.cornerScissors ? (
            <>
              <span className="absolute -left-2 -top-2 bg-white">
                <ScissorMark color={settings.borderColor} />
              </span>
              <span className="absolute -right-2 -top-2 bg-white">
                <ScissorMark color={settings.borderColor} />
              </span>
              <span className="absolute -bottom-2 -left-2 bg-white">
                <ScissorMark color={settings.borderColor} />
              </span>
              <span className="absolute -bottom-2 -right-2 bg-white">
                <ScissorMark color={settings.borderColor} />
              </span>
            </>
          ) : null}
        </div>
      ) : null}

      {showGuides && isPng ? (
        <div className="pointer-events-none absolute left-2 top-2 bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
          Kağıtsız · {(frame.widthMm / 10).toFixed(1)} × {(frame.heightMm / 10).toFixed(1)} cm
        </div>
      ) : null}

      {showGuides && !isPng ? (
        <div
          className="pointer-events-none absolute text-[10px] font-medium text-neutral-600"
          style={{
            left: `${frame.xMm}mm`,
            top: `calc(${frame.yMm + frame.heightMm}mm + 4px)`,
          }}
        >
          {(frame.widthMm / 10).toFixed(1)} × {(frame.heightMm / 10).toFixed(1)} cm
        </div>
      ) : null}
    </div>
  );
}
