import { useEffect, useRef, useState } from "react";
import { previewPdfFilename } from "../lib/filename";
import type { QueuedImage, RectMm, SizeMm, StudioSettings, ZoomMode } from "../types";
import { SheetView } from "./SheetView";

interface PreviewStageProps {
  paper: SizeMm;
  frame: RectMm;
  image: QueuedImage | null;
  settings: StudioSettings;
  zoom: ZoomMode;
  onZoomChange: (zoom: ZoomMode) => void;
  fits: boolean;
}

const ZOOM_OPTIONS: Array<{ id: ZoomMode; label: string }> = [
  { id: "fit", label: "Sığdır" },
  { id: 0.75, label: "75%" },
  { id: 1, label: "100%" },
  { id: 1.25, label: "125%" },
];

export function PreviewStage({
  paper,
  frame,
  image,
  settings,
  zoom,
  onZoomChange,
  fits,
}: PreviewStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(0.45);
  const [filename, setFilename] = useState(() => previewPdfFilename());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFilename(previewPdfFilename());
    }, 250);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) {
      return;
    }

    const update = () => {
      const padding = 48;
      const availableWidth = Math.max(120, node.clientWidth - padding);
      const availableHeight = Math.max(120, node.clientHeight - padding);
      const paperWidthPx = (paper.widthMm / 25.4) * 96;
      const paperHeightPx = (paper.heightMm / 25.4) * 96;
      setFitScale(Math.min(availableWidth / paperWidthPx, availableHeight / paperHeightPx, 1));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [paper.heightMm, paper.widthMm]);

  const scale = zoom === "fit" ? fitScale : zoom;

  return (
    <section className="glass flex min-h-[460px] flex-1 flex-col overflow-hidden rounded-[28px] md:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] px-4 py-3">
        <div>
          <p className="text-sm font-semibold">Canlı sayfa önizlemesi</p>
          <p className="text-xs text-[var(--muted)]">Dosya adı: {filename}</p>
        </div>
        <div className="flex rounded-full bg-black/5 p-1 dark:bg-white/8">
          {ZOOM_OPTIONS.map((option) => (
            <button
              key={String(option.id)}
              type="button"
              className={`pressable rounded-full px-3 py-1.5 text-xs font-medium ${
                zoom === option.id ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"
              }`}
              onClick={() => onZoomChange(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {!fits ? (
        <div className="mx-4 mt-3 rounded-2xl bg-[color-mix(in_srgb,var(--danger)_16%,transparent)] px-3 py-2 text-sm text-[var(--danger)]">
          Kesim çerçevesi seçilen kağıda sığmıyor. Ölçüleri küçültün veya kağıdı büyütün.
        </div>
      ) : null}

      <div ref={stageRef} className="relative flex flex-1 items-center justify-center overflow-auto p-6">
        <div
          style={{
            width: `${(paper.widthMm / 25.4) * 96 * scale}px`,
            height: `${(paper.heightMm / 25.4) * 96 * scale}px`,
          }}
        >
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            <SheetView
              paper={paper}
              frame={frame}
              image={image}
              settings={settings}
              showGuides
            />
          </div>
        </div>
      </div>
    </section>
  );
}
